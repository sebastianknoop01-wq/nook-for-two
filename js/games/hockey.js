import {h, canvas, css, clamp, Smooth, rr} from '../kit.js';
import {on3d} from '../table/table.js';
import {hockey} from '../table/field.js';
export const W = 1000, H = 560, PR = 20, MR = 38, GOAL = 200, MAXV = 1400, WIN = 7;
export const bound = (seat, x, y) => ({x: clamp(x, seat ? W / 2 + MR : MR, seat ? W - MR : W / 2 - MR), y: clamp(y, MR, H - MR)});
const idle = new WeakMap(); // host-only: how long the puck has been going nowhere
const still = (x = W / 2, y = H / 2) => ({x, y, vx: 0, vy: 0});
function collide(p, m, mvx, mvy) {
  const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy), min = PR + MR;
  if (d >= min) return false;
  const nx = d ? dx / d : 1, ny = d ? dy / d : 0;
  p.x = m.x + nx * min; p.y = m.y + ny * min;
  const rel = (p.vx - mvx) * nx + (p.vy - mvy) * ny;
  if (rel < 0) { p.vx -= 1.85 * rel * nx; p.vy -= 1.85 * rel * ny; }
  return true;
}
function walls(p) {
  if (p.y < PR) { p.y = PR; p.vy = Math.abs(p.vy) * .92; }
  if (p.y > H - PR) { p.y = H - PR; p.vy = -Math.abs(p.vy) * .92; }
  if (Math.abs(p.y - H / 2) < GOAL / 2 - PR) return;
  if (p.x < PR) { p.x = PR; p.vx = Math.abs(p.vx) * .92; }
  if (p.x > W - PR) { p.x = W - PR; p.vx = -Math.abs(p.vx) * .92; }
}
const CSS = `.hockey{width:100%;height:100%;display:flex;align-items:center;justify-content:center}
.hockey canvas{touch-action:none;cursor:none}`;
export default {
  create(ctx) {
    const a = {x: 150, y: H / 2}, b = {x: W - 150, y: H / 2};
    return {puck: still(ctx.first ? W / 2 + 150 : W / 2 - 150), t0: a, t1: b, pad0: {...a}, pad1: {...b}, score: [0, 0], wait: 0, to: ctx.first};
  },
  act(s, a, seat) {
    if (s.over || (seat !== 0 && seat !== 1) || a?.t !== 'p' || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return;
    s['t' + seat] = bound(seat, a.x, a.y);
  },
  tick(s, dt, ctx) {
    if (s.over) return;
    dt = Math.min(dt, .05);
    const p = {...s.puck}, pads = [{...s.pad0}, {...s.pad1}], goals = [s.t0, s.t1];
    const n = Math.max(1, Math.ceil(2600 * dt / 8));
    const step = dt / n;
    let scorer = null;
    if (s.wait > 0) { s.wait = Math.max(0, s.wait - dt); if (!s.wait) Object.assign(p, still(s.to ? W / 2 + 150 : W / 2 - 150)); }
    for (let k = 0; k < n; k++) {
      const vel = pads.map((m, i) => {
        const dx = goals[i].x - m.x, dy = goals[i].y - m.y, d = Math.hypot(dx, dy), f = d ? Math.min(1, 2400 * step / d) : 0;
        m.x += dx * f; m.y += dy * f;
        return [dx * f / step, dy * f / step];
      });
      if (s.wait > 0 || scorer !== null) continue;
      p.x += p.vx * step; p.y += p.vy * step;
      walls(p);
      pads.forEach((m, i) => { if (collide(p, m, ...vel[i])) walls(p); });
      const v = Math.hypot(p.vx, p.vy);
      if (v > MAXV) { p.vx *= MAXV / v; p.vy *= MAXV / v; }
      if (p.x < -PR) scorer = 1; else if (p.x > W + PR) scorer = 0;
    }
    p.vx *= 1 - .25 * dt; p.vy *= 1 - .25 * dt;
    if (Math.hypot(p.vx, p.vy) < 6) p.vx = p.vy = 0;
    if (scorer !== null) {
      s.score = s.score.map((v, i) => v + (i === scorer ? 1 : 0));
      s.to = 1 - scorer; s.wait = 1; Object.assign(p, still());
      idle.delete(s);
      if (s.score[scorer] >= WIN) s.over = {winner: scorer, text: `${ctx.names[scorer]} wins ${s.score[scorer]} to ${s.score[1 - scorer]}`};
    } else if (!(s.wait > 0)) {
      // A puck that has stayed in one small patch for six seconds is dropped back in the middle.
      let q = idle.get(s);
      if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 60) idle.set(s, q = {x: p.x, y: p.y, t: 0});
      if ((q.t += dt) > 6) {
        Object.assign(p, still(), {vx: p.x < W / 2 ? 260 : -260, vy: (ctx.rand() - .5) * 300});
        idle.delete(s);
      }
    }
    pads.forEach((m, i) => { const old = s['pad' + i]; if (m.x !== old.x || m.y !== old.y) s['pad' + i] = m; });
    if (['x', 'y', 'vx', 'vy'].some(k => p[k] !== s.puck[k])) s.puck = p;
  },
  status(s) { return `${s.score[0]} : ${s.score[1]}, first to ${WIN}`; },
  mount: on3d(hockey, flat)
};
function flat(el, api) {
    css('hockey', CSS);
    const box = h('div', {class: 'hockey'}); el.append(box);
    const cv = canvas(box, W, H), sm = new Smooth(), me = api.seat;
    const mx = x => me ? W - x : x; // seat 1 sees the table mirrored, so everyone defends the left
    let cur = null, own = null, dirty = false, sent = 0, goals = 0;
    cv.el.addEventListener('pointermove', e => { const q = cv.pos(e); own = bound(me, mx(q.x), q.y); dirty = true; });
    cv.el.addEventListener('pointerdown', e => { const q = cv.pos(e); own = bound(me, mx(q.x), q.y); dirty = true; });
    function disc(g, x, y, r, col) {
      g.fillStyle = '#0005'; g.beginPath(); g.arc(x + 3, y + 5, r, 0, 7); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.strokeStyle = '#fff6'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r * .6, 0, 7); g.stroke();
    }
    return {
      update(s) {
        cur = s;
        const n = s.score[0] + s.score[1];
        if (n > goals) api.sfx(s.to === me ? 'bad' : 'good');
        goals = n;
      },
      frame(s, dt) {
        const now = performance.now();
        if (dirty && now - sent >= 34) { api.send({t: 'p', ...own}); sent = now; dirty = false; }
        const c = s || cur; if (!c) return;
        const g = cv.begin();
        g.fillStyle = '#1c4a3a'; rr(g, 0, 0, W, H, 30); g.fill();
        g.strokeStyle = '#f6ead455'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
        g.beginPath(); g.arc(W / 2, H / 2, 80, 0, 7); g.stroke();
        for (const [x, seat] of [[0, me], [W - 14, 1 - me]]) { g.fillStyle = api.colors[seat]; g.fillRect(x, H / 2 - GOAL / 2, 14, GOAL); }
        g.fillStyle = '#f6ead4'; g.font = '700 56px system-ui'; g.textAlign = 'center';
        g.fillText(c.score[me], W / 2 - 60, 70); g.fillText(c.score[1 - me], W / 2 + 60, 70);
        for (const i of [0, 1]) {
          const m = i === me && own ? own : {x: sm.to('x' + i, c['pad' + i].x, dt, 25), y: sm.to('y' + i, c['pad' + i].y, dt, 25)};
          disc(g, mx(m.x), m.y, MR, api.colors[i]);
        }
        disc(g, mx(sm.to('px', c.puck.x, dt, 30, 120)), sm.to('py', c.puck.y, dt, 30, 120), PR, '#f2b35b');
      },
      destroy() {}
    };
}
