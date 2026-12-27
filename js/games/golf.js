import {css, canvas, clamp, Smooth, rr} from '../kit.js';
import {on3d} from '../table/table.js';
import {golf} from '../table/field.js';
const W = 960, H = 520, R = 9, CUP = 15, MAX = 10;
export {MAX};
// walls [x,y,w,h], ponds [x,y,rx,ry], sand likewise, bumps [x,y,r], mills [x,y,len,speed], movers [x,y,w,h,dx,dy,speed]
export const HOLES = [
  {name: 'Warm-up', tee: [110, 260], cup: [840, 260], walls: [[450, 130, 24, 110], [450, 290, 24, 110]], sand: [[650, 150, 70, 34], [650, 380, 70, 34]]},
  {name: 'Round the pond', tee: [110, 420], cup: [850, 110], walls: [[300, 300, 24, 220]], ponds: [[560, 260, 130, 82]], bumps: [[800, 330, 26]]},
  {name: 'The windmill', tee: [110, 260], cup: [860, 260], walls: [[470, 0, 28, 170], [470, 350, 28, 170]], mills: [[484, 260, 82, 1.5]], sand: [[720, 260, 44, 80]]},
  {name: 'Pinball', tee: [110, 100], cup: [850, 420], walls: [[250, 0, 22, 330], [690, 190, 22, 330]], bumps: [[400, 130, 30], [540, 250, 30], [400, 380, 30], [580, 90, 22], [580, 420, 22]]},
  {name: 'Sliding doors', tee: [110, 260], cup: [850, 260], walls: [[330, 0, 24, 190], [330, 330, 24, 190], [620, 0, 24, 190], [620, 330, 24, 190]], movers: [[330, 190, 24, 70, 0, 70, 1.6], [620, 190, 24, 70, 0, 70, 2.3]], ponds: [[487, 90, 70, 38], [487, 430, 70, 38]]},
  {name: 'The long way home', tee: [90, 440], cup: [480, 260], walls: [[180, 150, 22, 370], [180, 150, 600, 22], [760, 150, 22, 230], [330, 360, 452, 22], [330, 260, 22, 122]], mills: [[860, 90, 55, -1.8]], bumps: [[560, 215, 15]], sand: [[870, 440, 50, 40]]}
];
const start = (s, i) => { const [x, y] = HOLES[i].tee; s.hole = i; s.balls = [0, 1].map(k => ({x, y: y + (k ? 22 : -22), vx: 0, vy: 0, n: 0, in: 0, lx: x, ly: y + (k ? 22 : -22), g: 0})); s.wait = 0; };
export const mover = (m, t) => { const k = (Math.sin(t * m[6]) + 1) / 2; return [m[0] + m[4] * k, m[1] + m[5] * k, m[2], m[3]]; };
const E = .82;
function rect(b, [x, y, w, h]) {
  const cx = clamp(b.x, x, x + w), cy = clamp(b.y, y, y + h); let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
  if (d >= R) return false;
  if (d < 1e-6) { const l = b.x - x, r = x + w - b.x, t = b.y - y, o = y + h - b.y, m = Math.min(l, r, t, o); if (m === l) { b.x = x - R; dx = -1; dy = 0; } else if (m === r) { b.x = x + w + R; dx = 1; dy = 0; } else if (m === t) { b.y = y - R; dx = 0; dy = -1; } else { b.y = y + h + R; dx = 0; dy = 1; } }
  else { dx /= d; dy /= d; b.x = cx + dx * R; b.y = cy + dy * R; }
  const v = b.vx * dx + b.vy * dy; if (v < 0) { b.vx -= (1 + E) * v * dx; b.vy -= (1 + E) * v * dy; } return true;
}
const inside = (b, [x, y, a, c]) => ((b.x - x) / a) ** 2 + ((b.y - y) / c) ** 2 < 1;
export default {
  create() { const s = {t: 0, card: [[], []]}; start(s, 0); return s; },
  act(s, a, seat) {
    const b = s.balls[seat]; if (a.k !== 'putt' || b.in || b.vx || b.vy || s.wait || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return;
    const l = Math.hypot(a.x, a.y); if (l < .03) return; const p = Math.min(l, 1) * 900; b.lx = b.x; b.ly = b.y; b.vx = a.x / l * p; b.vy = a.y / l * p; b.n++; b.g = 0;
  },
  tick(s, dt) {
    const C = HOLES[s.hole]; if (C.mills || C.movers || s.balls.some(b => b.vx || b.vy)) s.t += dt;
    const live = s.balls.filter(b => !b.in);
    for (let q = 0; q < 4; q++) { const h = dt / 4;
      for (const b of live) {
        if (b.in) continue; const hitMove = () => { for (const m of C.movers || []) rect(b, mover(m, s.t)); for (const [x, y, len, sp] of C.mills || []) for (let k = 0; k < 2; k++) { const an = s.t * sp + k * Math.PI / 2, ux = Math.cos(an), uy = Math.sin(an), p = clamp((b.x - x) * ux + (b.y - y) * uy, -len, len); let dx = b.x - x - ux * p, dy = b.y - y - uy * p; const d = Math.hypot(dx, dy); if (d < R + 5 && d > 1e-6) { dx /= d; dy /= d; b.x += dx * (R + 5 - d); b.y += dy * (R + 5 - d); const wx = -uy * p * sp, wy = ux * p * sp, v = (b.vx - wx) * dx + (b.vy - wy) * dy; if (v < 0) { b.vx -= 1.7 * v * dx; b.vy -= 1.7 * v * dy; } } } };
        hitMove(); if (!b.vx && !b.vy) continue;
        b.x += b.vx * h; b.y += b.vy * h; const sp = Math.hypot(b.vx, b.vy), drag = (C.sand || []).some(z => inside(b, z)) ? 900 : 190, ns = Math.max(0, sp - drag * h);
        if (sp) { b.vx *= ns / sp; b.vy *= ns / sp; } if (ns < 6) b.vx = b.vy = 0;
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * E; } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * E; } if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * E; } if (b.y > H - R) { b.y = H - R; b.vy = -Math.abs(b.vy) * E; }
        for (const w of C.walls) rect(b, w);
        for (const [x, y, r] of C.bumps || []) { let dx = b.x - x, dy = b.y - y; const d = Math.hypot(dx, dy) || 1; if (d < r + R) { dx /= d; dy /= d; b.x = x + dx * (r + R); b.y = y + dy * (r + R); const v = b.vx * dx + b.vy * dy; if (v < 0) { b.vx -= 2 * v * dx; b.vy -= 2 * v * dy; b.vx += dx * 90; b.vy += dy * 90; } } }
        if ((C.ponds || []).some(z => inside(b, z))) { b.x = b.lx; b.y = b.ly; b.vx = b.vy = 0; b.n++; b.g++; }
        const dx = C.cup[0] - b.x, dy = C.cup[1] - b.y, d = Math.hypot(dx, dy); if (d < CUP && Math.hypot(b.vx, b.vy) < 430) { b.in = 1; b.x = C.cup[0]; b.y = C.cup[1]; b.vx = b.vy = 0; } else if (d < CUP + 8 && d) { b.vx += dx / d * 380 * h; b.vy += dy / d * 380 * h; }
      }
      const [p, o] = s.balls; if (!p.in && !o.in) { let dx = o.x - p.x, dy = o.y - p.y; const d = Math.hypot(dx, dy); if (d < R * 2 && d > 1e-6) { dx /= d; dy /= d; const k = (R * 2 - d) / 2; p.x -= dx * k; p.y -= dy * k; o.x += dx * k; o.y += dy * k; const v = (p.vx - o.vx) * dx + (p.vy - o.vy) * dy; if (v > 0) { p.vx -= v * dx * .95; p.vy -= v * dy * .95; o.vx += v * dx * .95; o.vy += v * dy * .95; } } }
    }
    for (const b of s.balls) if (!b.in && b.n >= MAX && !b.vx && !b.vy) b.in = 2;
    if (s.balls.every(b => b.in)) { s.wait += dt; if (s.wait > 2.2) { s.balls.forEach((b, i) => s.card[i].push(b.n)); if (s.hole === HOLES.length - 1) { const [x, y] = s.card.map(c => c.reduce((p, q) => p + q, 0)); s.over = {winner: x === y ? 'draw' : x < y ? 0 : 1, text: `${x} strokes to ${y}.`}; } else start(s, s.hole + 1); } }
  },
  status(s, seat, n) { const b = s.balls[seat]; return `Hole ${s.hole + 1}, ${HOLES[s.hole].name}. ` + (b.in ? (s.balls[1 - seat].in ? 'Next hole coming up' : `Done in ${b.n}. Waiting for ${n[1 - seat]}`) : `Stroke ${b.n + 1}`); },
  mount: on3d(golf, flat)
};
function flat(el, api) {
    css('golf', '.stage canvas.golf{cursor:crosshair;box-shadow:0 20px 50px #0007}'); const cv = canvas(el, W, H); cv.el.classList.add('golf'); const sm = new Smooth(); let aim = null, S = null, prev = '';
    const vec = p => { const b = S.balls[api.seat]; return {x: (b.x - p.x) / 190, y: (b.y - p.y) / 190}; }, can = () => { const b = S?.balls[api.seat]; return b && !b.in && !b.vx && !b.vy && !S.over; };
    cv.el.addEventListener('pointerdown', e => { if (!can()) return; cv.el.setPointerCapture(e.pointerId); aim = cv.pos(e); }); cv.el.addEventListener('pointermove', e => { if (aim) aim = cv.pos(e); });
    cv.el.addEventListener('pointerup', () => { if (aim && can()) { const v = vec(aim); if (Math.hypot(v.x, v.y) > .05) { api.send({k: 'putt', ...v}); api.sfx('tap'); } } aim = null; });
    return {
      update(s) { S = s; const k = s.balls.map(b => b.in).join(); if (k !== prev) { if (/1/.test(k)) api.sfx('good'); prev = k; } },
      frame(s, dt) {
        const g = cv.begin(), C = HOLES[s.hole]; g.fillStyle = '#4f8a4c'; g.fillRect(0, 0, W, H); g.fillStyle = '#589656'; for (let i = 0; i < 12; i += 2) g.fillRect(i * 80, 0, 80, H);
        const oval = (z, f, l) => { g.beginPath(); g.ellipse(z[0], z[1], z[2], z[3], 0, 0, 7); g.fillStyle = f; g.fill(); if (l) { g.strokeStyle = l; g.lineWidth = 5; g.stroke(); } };
        (C.sand || []).forEach(z => oval(z, '#e2cc94', '#cdb478')); (C.ponds || []).forEach(z => { oval(z, '#4a9fc0', '#dcc896'); g.strokeStyle = '#ffffff50'; g.lineWidth = 3; g.beginPath(); g.arc(z[0] - z[2] * .3, z[1], 16 + Math.sin(performance.now() / 700) * 4, .3, 2.5); g.stroke(); });
        g.fillStyle = '#12261f'; g.beginPath(); g.arc(C.cup[0], C.cup[1], CUP, 0, 7); g.fill();
        const block = (w, f) => { g.fillStyle = '#0003'; rr(g, w[0] + 4, w[1] + 7, w[2], w[3], 5); g.fill(); g.fillStyle = f; rr(g, ...w, 5); g.fill(); g.fillStyle = '#fff2'; g.fillRect(w[0] + 3, w[1] + 3, w[2] - 6, 4); }; C.walls.forEach(w => block(w, '#8a5630')); const t = sm.to('t', s.t, dt, 14, .5); (C.movers || []).forEach(m => block(mover(m, t), '#d9533c'));
        (C.bumps || []).forEach(([x, y, r]) => { oval([x + 3, y + 6, r, r], '#0003'); oval([x, y, r, r], '#ef7a5f'); oval([x, y, r * .62, r * .62], '#f6ead4'); });
        (C.mills || []).forEach(([x, y, len, sp]) => { g.save(); g.translate(x, y); g.rotate(t * sp); g.lineCap = 'round'; g.strokeStyle = '#f6ead4'; g.lineWidth = 11; g.beginPath(); g.moveTo(-len, 0); g.lineTo(len, 0); g.moveTo(0, -len); g.lineTo(0, len); g.stroke(); g.restore(); oval([x, y, 11, 11], '#a4463a'); });
        s.balls.forEach((b, i) => { const x = sm.to(s.hole + 'x' + i, b.x, dt, 24, 160), y = sm.to(s.hole + 'y' + i, b.y, dt, 24, 160); if (b.in) return; oval([x + 2, y + 5, R, R * .8], '#0004'); oval([x, y, R, R], api.colors[i], '#fff'); if (i === api.seat && can()) { g.strokeStyle = '#ffffffa0'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 17 + Math.sin(performance.now() / 250) * 2, 0, 7); g.stroke(); if (aim) { const v = vec(aim), l = Math.hypot(v.x, v.y), p = Math.min(l, 1); if (l > .03) { g.strokeStyle = `hsl(${45 - p * 40} 90% 62%)`; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + v.x / l * p * 150, y + v.y / l * p * 150); g.stroke(); } } } });
        g.strokeStyle = '#f6ead4'; g.lineWidth = 4; g.beginPath(); g.moveTo(C.cup[0], C.cup[1]); g.lineTo(C.cup[0], C.cup[1] - 62); g.stroke(); g.fillStyle = '#f2b35b'; g.beginPath(); g.moveTo(C.cup[0], C.cup[1] - 62); g.lineTo(C.cup[0] + 34, C.cup[1] - 50); g.lineTo(C.cup[0], C.cup[1] - 38); g.fill();
        g.font = '600 17px Figtree,sans-serif'; [0, 1].forEach(i => { const sum = s.card[i].reduce((p, q) => p + q, 0) + s.balls[i].n; g.fillStyle = '#12261fd0'; rr(g, 12 + i * 170, H - 40, 160, 29, 8); g.fill(); g.fillStyle = api.colors[i]; g.fillText(`${api.names[i]}: ${sum}`, 22 + i * 170, H - 19, 140); });
      }
    };
}
