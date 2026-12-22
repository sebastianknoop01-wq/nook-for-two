import {h, css, canvas, keys, Smooth, rr} from '../kit.js';
// # wall, F/B starts, c crate, E exit, x spikes. Group n: light plate 1-4, heavy plate q w e r, door ! @ $ %, _ bridge for group 3.
export const LEVELS = [
  {name: 'After you', map: ['########################', ...Array(8).fill('#..............#.......#'), '#.......#......#.......#', '#.......!......@.......#', '#.F.B...!..1.w.@..2..E.#', '########################']},
  {name: 'Heavy lifting', map: ['########################', ...Array(6).fill('#....#.......#.........#'), '#....#.......#.........#', '#2...#.......#.........#', '###..#.......#.......E.#', '#....@.......!....######', '#..FB@w.c.q..!.c..######', '########################']},
  {name: 'Mind the gap', map: ['########################', ...Array(7).fill('#......................#'), '#................#.....#', '#................!.....#', '#.B.F.........3..!.1.E.#', '#########_____##########', '#########xxxxx##########']},
  {name: 'Stand on my head', map: ['########################', ...Array(7).fill('#..................#...#'), '#.........#........#...#', '#.........#........#...#', '#.........!........@...#', '#.F.B.....!..1.c.w.@.E.#', '########################']},
  {name: 'Upstairs, downstairs', map: ['########################', ...Array(6).fill('#........#......#......#'), '#........@......%......#', '#.....1..@...3..%......#', '#...###############....#', '#.......!....$.........#', '#.F.B...!.w..$..r....E.#', '########################']}
];
const LIGHT = '1234', HEAVY = 'qwer', DOOR = '!@$%';
const G = 40, SPEC = [{w: .7, h: .8, v: 6.6, j: 12.6, n: 2}, {w: .86, h: .94, v: 5.4, j: 12, n: 1}];
const at = (l, x, y) => LEVELS[l].map[y]?.[x] ?? '#';
export function load(s, l) {
  s.level = l; s.crates = []; s.open = [0, 0, 0, 0]; s.done = 0; s.p = [];
  LEVELS[l].map.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'c') s.crates.push({x, y, vy: 0}); if (c === 'F' || c === 'B') { const i = c === 'F' ? 0 : 1, k = SPEC[i]; s.p[i] = {x: x + (1 - k.w) / 2, y: y + 1 - k.h, vy: 0, on: 0, j: 0, f: 1, sx: x, sy: y}; } }));
}
const solidTile = (s, x, y) => { const c = at(s.level, x, y); if (c === '#') return true; const d = DOOR.indexOf(c); if (d >= 0) return !s.open[d]; return c === '_' && !!s.open[2]; };
const hits = (a, b) => a.x < b.x + b.w - 1e-6 && a.x + a.w > b.x + 1e-6 && a.y < b.y + b.h - 1e-6 && a.y + a.h > b.y + 1e-6;
const box = c => ({x: c.x, y: c.y, w: 1, h: 1});
function blocked(s, b, skip) {
  for (let y = Math.floor(b.y + 1e-6); y <= Math.floor(b.y + b.h - 1e-6); y++) for (let x = Math.floor(b.x + 1e-6); x <= Math.floor(b.x + b.w - 1e-6); x++) if (solidTile(s, x, y)) return {x, y, w: 1, h: 1};
  for (const c of s.crates) if (c !== skip && hits(b, box(c))) return {...box(c), crate: c}; return null;
}
const pbox = (s, i) => ({x: s.p[i].x, y: s.p[i].y, w: SPEC[i].w, h: SPEC[i].h});
function fall(s, o, w, hh, dt, i) {
  o.vy = Math.min(o.vy + G * dt, 20); const ny = o.y + o.vy * dt, b = {x: o.x, y: ny, w, h: hh}; o.on = 0; let hit = blocked(s, b, i === undefined ? o : null);
  if (hit) { if (o.vy > 0) { o.y = hit.y - hh; o.on = 1; } else o.y = hit.y + hit.h; o.vy = 0; return; }
  if (i !== undefined && o.vy > 0) { const q = pbox(s, 1 - i); if (o.y + hh <= q.y + .08 && hits(b, q)) { o.y = q.y - hh; o.vy = 0; o.on = 2; return; } } o.y = ny;
}
export default {
  create() { const s = {in: [{x: 0}, {x: 0}], falls: 0}; load(s, 0); return s; },
  act(s, a, seat) {
    if (a.k === 'in' && [-1, 0, 1].includes(a.x)) s.in[seat] = {x: a.x};
    else if (a.k === 'jump' && !s.done) { const p = s.p[seat], k = SPEC[seat]; if (p.on) p.j = 0; else if (!p.j) p.j = 1; if (p.j < k.n) { p.j++; p.vy = -k.j; p.on = 0; } }
    else if (a.k === 'cut') { const p = s.p[seat]; if (p.vy < -5) p.vy = -5; }
    else if (a.k === 'reset') load(s, s.level);
  },
  tick(s, dt) {
    if (s.done) { s.done += dt; if (s.done > 1.6) { if (s.level === LEVELS.length - 1) s.over = {winner: 'team', text: s.falls ? `Out at last, with ${s.falls} ${s.falls === 1 ? 'tumble' : 'tumbles'} on the spikes.` : 'Out at last, without a single tumble.'}; else load(s, s.level + 1); } return; }
    const press = [0, 0, 0, 0], W = LEVELS[s.level].map[0].length;
    const feet = (b, heavy) => { const y = Math.floor(b.y + b.h - .05); for (let x = Math.floor(b.x + .2); x <= Math.floor(b.x + b.w - .2); x++) { const c = at(s.level, x, y); let n = LIGHT.indexOf(c); if (n < 0 && heavy) n = HEAVY.indexOf(c); if (n >= 0) press[n] = 1; } };
    [0, 1].forEach(i => feet(pbox(s, i), i === 1)); s.crates.forEach(c => feet(box(c), true));
    press.forEach((v, n) => { if (!v && s.open[n] && n !== 2 || !v && s.open[n]) { const all = [pbox(s, 0), pbox(s, 1), ...s.crates.map(box)]; const stuck = LEVELS[s.level].map.some((row, y) => [...row].some((c, x) => c === DOOR[n] && all.some(b => hits(b, {x, y, w: 1, h: 1})))); if (stuck) press[n] = 1; } }); if (press.join() !== s.open.join()) s.open = press;
    for (const c of s.crates) fall(s, c, 1, 1, dt);
    for (const i of [1, 0]) {
      const p = s.p[i], k = SPEC[i]; let dx = s.in[i].x * k.v * dt; if (dx) p.f = Math.sign(dx);
      if (p.on === 2) { const q = s.p[1 - i]; dx += s.moved?.[1 - i] || 0; if (!q) dx = 0; } const x0 = p.x;
      if (dx) { const b = {...pbox(s, i), x: p.x + dx}, hit = blocked(s, b); if (hit?.crate && i === 1 && p.on) { const c = hit.crate, m = dx * .55; if (!blocked(s, {x: c.x + m, y: c.y, w: 1, h: 1}, c) && !hits({x: c.x + m, y: c.y, w: 1, h: 1}, pbox(s, 0)) && !s.crates.some(o => o !== c && hits({x: c.x, y: c.y - .1, w: 1, h: 1}, box(o)))) { c.x += m; p.x = dx > 0 ? c.x - k.w : c.x + 1; } } else if (hit) p.x = dx > 0 ? hit.x - k.w : hit.x + hit.w; else p.x = b.x; }
      (s.moved ??= [0, 0])[i] = p.x - x0; fall(s, p, k.w, k.h, dt, i); if (p.on) p.j = 0;
      const b = pbox(s, i), y = Math.floor(b.y + b.h - .3); if (at(s.level, Math.floor(b.x + b.w / 2), y) === 'x' || b.y > 14) { s.falls++; Object.assign(p, {x: p.sx, y: p.sy + 1 - k.h, vy: 0}); }
    }
    const home = i => { const b = pbox(s, i); for (let y = 0; y < 13; y++) for (let x = 0; x < W; x++) if (at(s.level, x, y) === 'E') return hits(b, {x: x - .3, y: y - 1, w: 1.6, h: 2}); return false; };
    if (home(0) && home(1)) s.done = .001;
  },
  status: (s, seat) => `${s.level + 1} of ${LEVELS.length}: ${LEVELS[s.level].name}. You are the ${seat ? 'bear' : 'fox'}`,
  mount(el, api) {
    css('brains', '.brains{position:relative;display:grid}.brains .btn{position:absolute;right:12px;bottom:12px}'); const wrap = h('div', {class: 'brains'}); el.append(wrap); const U = 40, cv = canvas(wrap, 24 * U, 13 * U); wrap.append(h('button', {class: 'btn', 'data-cur': 'reset', onclick: e => { e.target.blur(); api.send({k: 'reset'}); }}, 'Reset level'));
    const sm = new Smooth(); let lx = 0, last = '', lvl = -1; const off = keys((k, w, v) => { const x = (k.right ? 1 : 0) - (k.left ? 1 : 0); if (x !== lx) api.send({k: 'in', x: lx = x}); if (w === 'up' || w === 'act') { if (v) { api.send({k: 'jump'}); api.sfx('tick'); } else api.send({k: 'cut'}); } }); const GC = ['#f2b35b', '#c65f93', '#8fce7a', '#b79cf0'];
    return {
      destroy: off, update(s) { const o = s.open.join() + (s.done ? 'd' : ''); if (o !== last) { if (last) api.sfx(s.done ? 'good' : 'pop'); last = o; } },
      frame(s, dt) {
        const g = cv.begin(); if (lvl !== s.level) { sm.m = {}; lvl = s.level; } const gr = g.createLinearGradient(0, 0, 0, 520); gr.addColorStop(0, '#2c4f5c'); gr.addColorStop(1, '#6b7f6a'); g.fillStyle = gr; g.fillRect(0, 0, 960, 520); g.fillStyle = '#ffffff0d'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(90 + i * 170, 470, 130, 0, 7); g.fill(); }
        LEVELS[s.level].map.forEach((row, y) => [...row].forEach((c, x) => { const X = x * U, Y = y * U;
          if (c === '#') { g.fillStyle = '#21382f'; g.fillRect(X, Y, U + .5, U + .5); if (y && at(s.level, x, y - 1) !== '#') { g.fillStyle = '#6fa85a'; g.fillRect(X, Y, U + .5, 8); g.fillStyle = '#588a47'; for (let i = 0; i < 4; i++) g.fillRect(X + i * 10 + 2, Y + 8, 5, 4); } }
          const d = DOOR.indexOf(c); if (d >= 0) { const o = sm.to('d' + x + y, s.open[d], dt, 10); g.globalAlpha = 1 - o * .8; g.fillStyle = GC[d]; rr(g, X + 6, Y, U - 12, U, 4); g.fill(); g.fillStyle = '#0003'; g.fillRect(X + 17, Y + 4, 6, U - 8); g.globalAlpha = 1; }
          if (c === '_') { const o = sm.to('b' + x, s.open[2], dt, 10); g.globalAlpha = .18 + o * .82; g.fillStyle = GC[2]; rr(g, X + 1, Y, U - 2, 13, 3); g.fill(); g.globalAlpha = 1; }
          if (c === 'x') { g.fillStyle = '#cfd7d2'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X + i * 13.3, Y + U); g.lineTo(X + i * 13.3 + 6.6, Y + 14); g.lineTo(X + i * 13.3 + 13.3, Y + U); g.fill(); } }
          let n = LIGHT.indexOf(c), heavy = false; if (n < 0) { n = HEAVY.indexOf(c); heavy = n >= 0; } if (n >= 0) { const dn = s.open[n] ? 3 : 0; g.fillStyle = GC[n]; rr(g, X + 3, Y + U - 8 + dn, U - 6, 8 - dn, 3); g.fill(); if (heavy) { g.fillStyle = '#17211e'; g.font = '700 12px Figtree'; g.textAlign = 'center'; g.fillStyle = GC[n]; g.fillText('BEAR', X + 20, Y + U - 13); g.textAlign = 'left'; } }
          if (c === 'E') { g.fillStyle = '#7a4b2c'; rr(g, X - 4, Y - 32, 48, 72, [22, 22, 0, 0]); g.fill(); g.fillStyle = s.done ? '#ffe9a8' : '#4b2d16'; rr(g, X + 3, Y - 25, 34, 65, [16, 16, 0, 0]); g.fill(); g.fillStyle = '#f2b35b'; g.beginPath(); g.arc(X + 30, Y + 8, 3.5, 0, 7); g.fill(); } }));
        s.crates.forEach((c, i) => { const x = sm.to('cx' + i, c.x, dt, 22, 2) * U, y = sm.to('cy' + i, c.y, dt, 22, 2) * U; g.fillStyle = '#a9723f'; rr(g, x + 1, y + 1, 38, 38, 4); g.fill(); g.strokeStyle = '#6d431f'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, 30, 30); g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + 34, y + 34); g.stroke(); });
        s.p.forEach((p, i) => { const k = SPEC[i], x = sm.to('x' + i, p.x, dt, 24, 2) * U, y = sm.to('y' + i, p.y, dt, 24, 2) * U; critter(g, i, x + k.w * U / 2, y + k.h * U, k.h * U / 36, p.f, s.in[i].x && p.on ? performance.now() / 90 : 0); });
      }
    };
  }
};
// Fox (0) and bear (1), standing with their feet at x,y.
export function critter(g, who, x, y, z = 1, face = 1, walk = 0) {
  const A = who ? '#74c0dc' : '#ef7a5f', C = '#f6ead4', K = '#17211e'; g.save(); g.translate(x, y); g.scale(z * (face < 0 ? -1 : 1), z);
  const o = (a, b, c, d, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(a, b, c, d, 0, 0, 7); g.fill(); }, st = Math.sin(walk) * 3; o(0, 0, 14, 3, '#0003');
  o(-6 + st, -3, 5, 4, who ? '#4b98b6' : '#c95b43'); o(6 - st, -3, 5, 4, who ? '#4b98b6' : '#c95b43'); if (!who) { g.save(); g.translate(-12, -9); g.rotate(-.5 + st * .05); o(-5, 0, 10, 5, A); o(-12, 0, 4, 3.4, C); g.restore(); }
  o(0, -11, who ? 14 : 11.5, 10, A); o(3, -9, 6, 6.5, C);
  if (who) { o(-8, -34, 4.6, 4.6, A); o(9, -34, 4.6, 4.6, A); } else { g.fillStyle = A; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * 3 + 1, -32); g.lineTo(e * 9 + 1, -42); g.lineTo(e * 12 + 1, -28); g.fill(); } }
  o(1, -25, 13.5, 11, A); o(5, -20.5, who ? 6.5 : 8, 5, C); o(-2, -27, 1.8, 2.3, K); o(8, -27, 1.8, 2.3, K); o(5.5, -22.5, 2.3, 1.7, K); g.restore();
}
