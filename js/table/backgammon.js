// Backgammon on the table: a leather case, inlaid points, lacquer checkers and two dice.
import {h, css} from '../kit.js';
import {Table, M4, at, spin, die, DIE, slab, mark, grain, plates, calm, ease, lerp, rnd, rgb} from './table.js';
import {Tumble} from './play.js';
import {moves, count, pips, BAR, OFF} from '../games/backgammon.js';

const H = .5, W = 13, D = 11, OX = -.75, TRAY = 7.45, R = .44, TH = .22;
// Where a point, the bar or a tray sits on the board, seen from seat 0.
const col = i => i < 6 ? 6 - i : i < 12 ? 5 - i : i < 18 ? i - 18 : i - 17;
function paintFelt(g, w, hh) {
  const u = w / W;
  g.fillStyle = '#1f4a3c'; g.fillRect(0, 0, w, hh);
  for (let i = 0; i < 5200; i++) { g.fillStyle = i & 1 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.08)'; g.fillRect(rnd(i) * w, rnd(i + 7777) * hh, 2.5, 2.5); }
  for (let i = 0; i < 24; i++) {
    const x = (col(i) + W / 2) * u, top = i >= 12, y0 = top ? 6 : hh - 6, y1 = top ? u * 4.55 : hh - u * 4.55;
    g.save(); g.beginPath(); g.moveTo(x - u * .45, y0); g.lineTo(x + u * .45, y0); g.lineTo(x, y1); g.closePath(); g.clip();
    grain(g, x - u / 2, Math.min(y0, y1), u, Math.abs(y1 - y0), i & 1 ? '#e7cd9c' : '#a2432f', i + 3, .22); g.restore();
    g.strokeStyle = '#d9b867'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - u * .45, y0); g.lineTo(x, y1); g.lineTo(x + u * .45, y0); g.stroke();
  }
  g.strokeStyle = 'rgba(217,184,103,.7)'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, hh - 16);
  g.fillStyle = 'rgba(233,200,130,.28)'; g.textAlign = 'center'; g.font = `italic ${u * .62}px Georgia,serif`;
  g.fillText('for two', w / 2 - u * 3.5, hh / 2 + u * .2); g.fillText('\u2665', w / 2 + u * 3.5, hh / 2 + u * .2);
}
const checker = (s, c) => {
  spin(s, M4.id(), [[0, 0], [R - .04, 0, 1], [R, .04], [R, TH - .05], [R - .04, TH, 1], [R - .1, TH, 1], [R - .13, TH - .045, 1], [R - .2, TH - .045, 1], [R - .23, TH - .01, 1], [.1, TH - .01, 1], [0, TH + .015]], c, 'lacquer', 40);
  s.torus(at(0, TH - .02, 0), R - .165, .016, '#e9c879', 'metal', 40, 6);
  s.ball(at(0, TH - .01, 0, {sx: .07, sy: .03, sz: .07}), '#e9c879', 'metal', 14);
};

export function backgammon(el, api) {
  css('bg3d', `.bg-say{left:50%;top:14px;transform:translateX(-50%);max-width:min(460px,56%);padding:8px 16px;border-radius:12px;background:#0e1f19e6;border:1px solid #f6ead433;color:#f6ead4;font-weight:600;text-align:center;pointer-events:none}.bg-say:empty{display:none}.bg-lay button{position:absolute;padding:0;cursor:default}.bg-lay button.can{cursor:pointer}@media(max-width:700px){.bg-say{top:56px;max-width:92%;width:max-content}}`);
  const me = api.seat, flip = me === 1 ? -1 : 1;
  let S = null, sel = null, over = null, rolls = -1, men = null, T = null;
  const P2 = (x, z) => [flip * (x + OX), flip * z];
  // Position of the k-th checker on a place.
  function seat(p, loc, k) {
    if (loc === OFF) { const [x, z] = P2(TRAY, (p ? -1 : 1) * (5.25 - k * .25)); return {x, y: H + .1 + R, z, up: 1}; }
    if (loc === BAR) { const [x, z] = P2(0, (p ? 1 : -1) * (1.0 + (k % 5) * .62)); return {x, y: H + .14 + (k / 5 | 0) * TH, z, up: 0}; }
    const top = loc >= 12 ? -1 : 1, l = k / 5 | 0, [x, z] = P2(col(loc), top * (D / 2 - .5 - (k % 5) * .9 - l * .45));
    return {x, y: H + .006 + l * TH, z, up: 0};
  }
  T = new Table(el, {w: 15.6, d: 12.2, h: .9, pitch: 1.02, fov: .4, left: 150, right: 20, top: 40, bottom: 64, under: 76, wood: '#4a3226', props: [['candle', -10.2, -3.2, 0, 1.15], ['mugblue', 10.3, -2.4, -2.5, 1.15], ['plate', -10.8, 3, .4, 1.15], ['tealight', 10, 3.4]], draw});
  const P = plates(api), D2 = [new Tumble(3), new Tumble(4)];
  const sayEl = h('div', {class: 't3-ui bg-say', role: 'status'});
  const btn = (id, label, primary) => h('button', {class: 'btn' + (primary ? ' primary' : ''), 'data-cur': 'bg-' + id, onclick: () => { api.sfx('tap'); sel = null; api.send({k: id}); }}, label);
  const roll = btn('roll', 'Roll', true), undo = btn('undo', 'Undo'), ok = btn('confirm', 'Confirm', true);
  T.el.append(P.el, sayEl, h('div', {class: 't3-bar'}, undo, roll, ok));
  // Invisible buttons over every point, the bar and the trays.
  const U = 48, LW = 17, lay = h('div', {class: 'bg-lay'}), spots = new Map();
  const area = (key, x, z, w, d, id, label) => { const [a, b] = P2(x, z), e = h('button', {'data-cur': id, 'aria-label': label, style: {left: (a + LW / 2 - w / 2) * U + 'px', top: (b + D / 2 - d / 2) * U + 'px', width: w * U + 'px', height: d * U + 'px'}, onclick: () => click(key)}); e.addEventListener('pointerenter', () => { over = key; T.wake(); }); e.addEventListener('pointerleave', () => { over = null; T.wake(); }); lay.append(e); spots.set(key, e); };
  for (let i = 0; i < 24; i++) area(i, col(i), (i >= 12 ? -1 : 1) * (D / 2 - 2.35), .96, 4.7, 'pt' + i, 'point ' + (i + 1));
  area(BAR, 0, 0, 1, 7.4, 'bg-bar', 'the bar'); area(OFF, TRAY, (me ? -1 : 1) * 2.9, 1.2, 5.2, 'bg-off', 'your tray');
  T.put(lay, {w: LW, d: D, y: H + .03, px: U});
  function click(key) {
    if (!S || S.turn !== me || S.phase !== 'move' || S.over) return;
    const all = moves(S);
    if (sel !== null && all.some(m => m.from === sel && m.to === key)) { api.send({k: 'move', from: sel, to: key}); sel = null; }
    else if (key !== sel && all.some(m => m.from === key)) { sel = key; api.sfx('tick'); }
    else sel = null;
    ui(); T.wake(.6);
  }
  // Keeps thirty checkers, moving the ones whose place changed.
  function sync(s) {
    const first = !men; men ||= [0, 1].flatMap(p => Array.from({length: 15}, () => ({p, loc: null, k: 0})));
    let hop = 0;
    for (const p of [0, 1]) {
      const want = new Map();
      for (const loc of [BAR, OFF, ...Array(24).keys()]) for (let k = 0; k < count(s, p, loc); k++) want.set(loc + ':' + k, {loc, k});
      const free = men.filter(m => m.p === p && !(want.has(m.loc + ':' + m.k) && want.delete(m.loc + ':' + m.k)));
      for (const t of want.values()) {
        const to = seat(p, t.loc, t.k);
        // The one that has to travel least.
        free.sort((a, b) => first ? 0 : Math.hypot(b.x - to.x, b.z - to.z) - Math.hypot(a.x - to.x, a.z - to.z));
        const m = free.pop(), wait = first ? rnd(t.loc * 7 + t.k + p) * .5 : t.loc === BAR ? .3 : hop++ * .08;
        Object.assign(m, {loc: t.loc, k: t.k, to, from: first ? {...to, y: to.y + 2.4} : {x: m.x, y: m.y, z: m.z, up: m.up}, t: 0, wait});
        if (first) Object.assign(m, m.from);
      }
    }
    T.wake(1.4);
  }
  function ui() {
    if (!S) return;
    const mine = S.turn === me && !S.over, all = mine ? moves(S) : [];
    roll.hidden = !(S.phase === 'open' || (mine && S.phase === 'roll')) || !!S.over;
    roll.textContent = S.phase === 'open' ? 'Roll for the start' : 'Roll';
    undo.hidden = !(mine && S.phase === 'move' && S.hist.length);
    ok.hidden = !(mine && S.phase === 'move' && !all.length);
    const note = S.msg || (mine && S.phase === 'move' && !all.length ? (S.left.length ? 'No other move to make.' : '') : '');
    if (sayEl.textContent !== note) sayEl.textContent = note;
    if (sel !== null && !all.some(m => m.from === sel)) sel = null;
    // With checkers on the bar there is only one place to start from.
    if (sel === null && all.length && all.every(m => m.from === BAR)) sel = BAR;
    for (const [key, e] of spots) {
      const can = all.some(m => m.from === key || (sel !== null && m.from === sel && m.to === key));
      e.classList.toggle('can', can);
      const n = key === BAR ? `${S.bar[me]} yours` : key === OFF ? `${S.off[me]} borne off` : `${count(S, me, key)} yours, ${count(S, 1 - me, key)} theirs`;
      e.setAttribute('aria-label', (key === BAR ? 'the bar' : key === OFF ? 'your tray' : 'point ' + (key + 1)) + ', ' + n);
    }
    for (const p of [0, 1]) P.set(p, pips(S, p) + ' pips', !S.over && S.phase !== 'open' && S.turn === p);
  }
  function draw(dt, t) {
    if (!S) return false;
    let busy = false;
    // The case: play area, then a tray for the checkers that are home.
    const [cx, cz] = P2(0, 0), [tx, tz] = P2(TRAY, 0);
    slab(T, 'bg', W, D, H, '#5a2c20', null, {rim: .3, trim: '#c89a4a', mat: 'lacquer', x: cx, z: cz});
    // Laid a little proud of the case, so it cannot flicker through from far away.
    T.face('bg', W, D, H + .016, T.picture('bgfelt', 1040, 880, paintFelt), {mat: 'matte', x: cx, z: cz});
    T.add(T.mesh('bg-case', s => {
      const leather = '#6a3324', stitch = '#e8c987';
      for (const q of [-1, 1]) { s.box(at(0, H + .12, q * (D / 2 + .34)), W + 1, .5, .42, leather, 'cloth', .18); s.box(at(q * (W / 2 + .3), H + .12, 0), .4, .5, D + .9, leather, 'cloth', .18); for (let i = 0; i < 44; i++) s.box(at((i - 21.5) * .3, H + .375, q * (D / 2 + .34)), .15, .012, .03, stitch, 'matte', .004); }
      s.box(at(0, H + .09, 0), .82, .22, D, leather, 'cloth', .08);
      for (const z of [-2.6, 2.6]) { s.box(at(0, H + .2, z), .5, .08, .9, '#d9ae52', 'metal', .03); for (const q of [-.3, .3]) s.ball(at(0, H + .25, z + q, {sx: .07, sy: .04, sz: .07}), '#fff0c4', 'metal', 8); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(at(a * (W / 2 + .3), H + .34, b * (D / 2 + .34)), .62, .14, .62, '#d9ae52', 'metal', .05);
    }), at(cx, 0, cz));
    T.add(T.mesh('bg-tray', s => {
      s.box(at(0, H / 2, 0), 1.5, H, D + 1.1, '#5a2c20', 'lacquer', .12);
      for (const q of [-1, 1]) { s.box(at(q * .68, H + .14, 0), .16, .34, D + 1.1, '#6a3324', 'cloth', .07); s.box(at(0, H + .14, q * (D / 2 + .46)), 1.5, .34, .18, '#6a3324', 'cloth', .07); }
      s.box(at(0, H + .14, 0), 1.3, .34, .34, '#6a3324', 'cloth', .1);
      for (const q of [-1, 1]) s.box(at(0, H + .012, q * 2.85), 1.14, .02, 5.2, '#163a30', 'matte', .004);
    }), at(tx, 0, tz));
    const mine = S.turn === me && !S.over && S.phase === 'move', all = mine ? moves(S) : [];
    // Where the last moves ended up.
    for (const i of new Set(S.last.map(l => l.to))) if (i < 24) { const p = count(S, 0, i) ? 0 : 1, n = count(S, p, i); if (n && sel !== i) { const q = seat(p, i, n - 1); mark(T, 'ring', q.x, q.y + TH + .01, q.z, [.5, .22, .02], .72); } }
    // Highlights: where you may start from, and where the chosen one may go.
    const tri = (key, c) => T.add(T.mesh('bg-tri', s => { const P = [[-.46, 0, 0], [0, 0, -4.5], [.46, 0, 0]]; for (let k = 0; k < 3; k++) s.tube(M4.id(), [P[k], P[(k + 1) % 3]], .035, '#ffffff', 'glow', 6); }), at(P2(col(key), 0)[0], H + .03, P2(0, (key >= 12 ? -1 : 1) * (D / 2 - .03))[1], {ry: (key >= 12 ? Math.PI : 0) + (flip < 0 ? Math.PI : 0)}), {ghost: 1, tint: c});
    const topOf = key => seat(me, key, Math.max(0, count(S, me, key) - 1));
    if (mine) {
      if (sel === null) for (const f of new Set(all.map(m => m.from))) { const q = topOf(f); mark(T, 'ring', q.x, q.y + TH + .03, q.z, over === f ? [1.3, .95, .4] : [.75, .55, .2], 1.02); }
      else {
        const q = topOf(sel); mark(T, 'ring', q.x, q.y + TH + .3, q.z, [1.3, .95, .4], 1.08);
        for (const m of all) if (m.from === sel) {
          const k = .85 + .15 * Math.sin(t * 5), c = over === m.to ? [1.4, .8, .12] : [.08 * k, .75 * k, .22 * k];
          if (m.to === OFF) { const [x, z] = P2(TRAY, (me ? -1 : 1) * 2.85); T.add(T.mesh('bg-home', s => { for (const a of [-1, 1]) { s.box(at(a * .56, 0, 0), .06, .05, 5.2, '#ffffff', 'glow', .01); s.box(at(0, 0, a * 2.6), 1.18, .05, .06, '#ffffff', 'glow', .01); } }), at(x, H + .36, z), {ghost: 1, tint: c}); }
          else { tri(m.to, c); const n = count(S, me, m.to), q = seat(me, m.to, n); mark(T, 'ring', q.x, q.y + .08, q.z, c, .98); }
          busy = true;
        }
      }
    }
    // Checkers.
    for (const m of men) {
      const lifted = mine && sel === m.loc && m.k === count(S, m.p, m.loc) - 1 && m.p === me;
      if (m.wait > 0) { m.wait -= dt; busy = true; }
      else if (m.t < 1) {
        busy = true; m.t = Math.min(1, m.t + dt / (calm() ? .01 : .42)); const e = ease(m.t), a = m.from, b = m.to;
        m.x = lerp(a.x, b.x, e); m.z = lerp(a.z, b.z, e); m.y = lerp(a.y, b.y, e) + Math.sin(m.t * Math.PI) * Math.min(1.8, .2 + Math.hypot(b.x - a.x, b.z - a.z) * .22); m.up = lerp(a.up || 0, b.up, e);
        if (m.t === 1) { api.sfx('clack'); if (m.loc !== OFF) T.burst(m.x, H + .1, m.z, 4, '#e9d3a8', .8, .35, .05, 2); else T.burst(m.x, m.y + .3, m.z, 10, ['#ffd98a', '#fff2c8'], 1.4, .6, .09, 2); if (m.loc === BAR) api.sfx('bad'); }
      } else { const b = m.to; m.x = b.x; m.y = b.y; m.z = b.z; m.up = b.up; }
      const lift = T.to('c' + men.indexOf(m), lifted ? .3 : 0, dt);
      T.add(T.mesh('bg-man' + m.p, s => checker(s, api.colors[m.p])), at(m.x, m.y + lift, m.z, {rx: (m.up || 0) * Math.PI / 2}), lifted ? {glow: [.09, .06, .02]} : {});
    }
    // Dice: the thrower's half of the board. Used ones go dim.
    const side = S.turn === me ? 1 : -1, spent = S.phase !== 'move' ? 0 : S.dice[0] === S.dice[1] ? (4 - S.left.length) / 2 : null;
    D2.forEach((d, i) => {
      if (d.step(dt, () => api.sfx('clack'))) busy = true;
      if (S.phase === 'open') return;
      const used = spent === null ? !S.left.includes(S.dice[i]) : spent > i, x = T.to('dx' + i, side * (2.9 + i * 1.4), dt, 9);
      T.add(T.mesh('bg-die', s => die(s)), d.m(x, H, i ? .18 : -.18, .86), {tint: used && d.t >= 1 ? [.42, .42, .45] : [1, 1, 1]});
    });
    if (mine && sel !== null) busy = true;
    return busy;
  }
  return T.view({update(s) {
    const fresh = S === null;
    S = s;
    if (s.rolls !== rolls) {
      if (rolls >= 0 && s.rolls > rolls) { D2.forEach((d, i) => d.roll(s.dice[i], i * .08)); api.sfx('roll'); sel = null; }
      else D2.forEach((d, i) => { d.v = s.dice[i]; d.t = 1; });
      rolls = s.rolls;
    }
    const sig = JSON.stringify([s.points, s.bar, s.off]);
    if (fresh || sig !== T.sig) { T.sig = sig; sync(s); }
    ui(); T.wake(.8);
  }});
}
