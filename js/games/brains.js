import {h, css, canvas, keys, Smooth, rr} from '../kit.js';
import {sheet, oval, dot, block, shape, noise, glow, kisser, buddy, still} from '../art2d.js';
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
    css('brains', '.brains{position:relative;display:grid}.brains .btn{position:absolute;right:12px;top:12px}@container (max-width:600px){.brains .btn{position:static;justify-self:center;margin-top:12px}}.stage:has(.brains){background:radial-gradient(ellipse at 50% 45%,#24424a,#0b1518)}.brains canvas.fit{box-shadow:0 24px 60px #000b}'); const wrap = h('div', {class: 'brains'}); el.append(wrap); const U = 40, cv = canvas(wrap, 24 * U, 13 * U); wrap.append(h('button', {class: 'btn', 'data-cur': 'reset', onclick: e => { e.target.blur(); api.send({k: 'reset'}); }}, 'Reset level'));
    const sm = new Smooth(), dust = [], was = [], kiss = kisser(); let lx = 0, last = '', lvl = -1, art = null, title = 0, falls = null; const off = keys((k, w, v) => { const x = (k.right ? 1 : 0) - (k.left ? 1 : 0); if (x !== lx) api.send({k: 'in', x: lx = x}); if (w === 'up' || w === 'act') { if (v) { api.send({k: 'jump'}); api.sfx('tick'); } else api.send({k: 'cut'}); } }); const GC = ['#f2b35b', '#e070ac', '#8fde7a', '#b79cf0'];
    const poof = (x, y, c, n, sp = 45) => { for (let i = 0; i < n && dust.length < 140; i++) dust.push({x: x + Math.random() * 20 - 10, y, vx: Math.random() * sp * 2 - sp, vy: -20 - Math.random() * sp, t: 1, c}); };
    return {
      destroy: off, kiss: seat => kiss.kiss(seat),
      update(s) { const o = s.open.join() + (s.done ? 'd' : ''); if (o !== last) { if (last) api.sfx(s.done ? 'good' : 'pop'); last = o; } },
      frame(s, dt) {
        const g = cv.begin(), calm = still(), now = performance.now() / 1000, t = calm ? 0 : now; if (lvl !== s.level) { sm.m = {}; lvl = s.level; dust.length = 0; was.length = 0; art = scene(lvl); title = 2.6; }
        const T = art.theme; g.drawImage(art.back, 0, 0, 960, 520);
        // two layers of scenery slide past each other as the pair moves
        const mid = sm.to('cam', (s.p[0].x + s.p[1].x) / 24 - 1, dt, 2);
        g.drawImage(art.far, -40 - mid * 14, 0, 1040, 520); T.live?.(g, t, mid, art); g.drawImage(art.near, -40 - mid * 34, 0, 1040, 520);
        // drifting motes: fireflies, glitter, petals, snow or dust
        for (let i = 0; i < T.mote.n; i++) {
          const fall = T.mote.fall, x = (((i * 137.3 + Math.sin(t * .6 + i) * 30 + t * (T.mote.wind + i % 5 * 2)) % 960) + 960) % 960, y = fall ? (i * 83 + t * (fall + i % 7 * 5)) % 520 : 70 + (i * 83) % 410 + Math.sin(t * .8 + i * 2) * 16, a = fall ? .75 : .25 + .65 * Math.max(0, Math.sin(t * 1.5 + i * 1.9));
          if (!fall) glow(g, x, y, 9, T.mote.c, a * .7); g.globalAlpha = a; dot(g, x, y, 1.2 + i % 3 * .6, T.mote.core); g.globalAlpha = 1;
        }
        const map = LEVELS[s.level].map;
        // lamps swinging from the roof
        for (const [x, len, i] of art.lamps) { const a = Math.sin(t * 1.3 + i * 2) * .09, ex = x + Math.sin(a) * len, ey = U + Math.cos(a) * len; glow(g, ex, ey + 10, 74, T.lamp, .55 + Math.sin(t * 7 + i) * .05); g.strokeStyle = '#1a1210'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, U); g.lineTo(ex, ey); g.stroke(); block(g, ex - 8, ey, 16, 4, 2, '#4a3524'); block(g, ex - 6, ey + 4, 12, 15, 4, '#ffe9a8'); g.fillStyle = '#4a3524'; g.fillRect(ex - 1, ey + 4, 2, 15); block(g, ex - 8, ey + 18, 16, 4, 2, '#4a3524'); }
        map.forEach((row, y) => [...row].forEach((c, x) => { const X = x * U, Y = y * U;
          if (c === 'E') { const ready = [0, 1].map(i => Math.abs(s.p[i].x + .4 - x - .5) < 1 && Math.abs(s.p[i].y + 1 - y - 1) < 1.2), k = sm.to('ex', s.done ? 1 : ready.filter(Boolean).length * .35 + .2, dt, 5); glow(g, X + 20, Y - 4, 120, '#ffd27a', .25 + k * .7);
            for (let i = 0; i < 9; i++) { const a = (t * .25 + i / 9) % 1; g.globalAlpha = (1 - a) * (.3 + k * .7); dot(g, X + 20 + Math.sin(i * 7 + t) * 30, Y + 34 - a * 100, 1.8, '#fff2b8'); g.globalAlpha = 1; }
            block(g, X - 11, Y - 43, 62, 83, [31, 31, 0, 0], '#4f5f5c'); for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; g.save(); g.translate(X + 20 + Math.cos(a) * 26, Y - 12 + Math.sin(a) * 26); g.rotate(a); block(g, -4.500, -6, 9, 12, 2, i % 2 ? '#7d918a' : '#93a79f'); g.restore(); } for (const q of [-10, 41]) for (let i = 0; i < 4; i++) block(g, X + q, Y - 9 + i * 12.500, 9, 11, 2, i % 2 ? '#7d918a' : '#93a79f');
            const q = g.createLinearGradient(0, Y - 30, 0, Y + 40); q.addColorStop(0, '#fff6c8'); q.addColorStop(1, '#f7a53f'); block(g, X, Y - 32, 40, 72, [20, 20, 0, 0], q); const w = 40 * (1 - (s.done ? Math.min(1, s.done * 2) : 0) * .85); block(g, X, Y - 32, w, 72, [20, w > 30 ? 20 : 2, 0, 0], '#6d4123'); if (w > 30) { for (let i = 0; i < 3; i++) block(g, X + 4 + i * 12, Y - 20 + (i === 1 ? -7 : 0), 9, 59 + (i === 1 ? 7 : 0), 2, i === 1 ? '#96603a' : '#89552f'); for (const q of [-8, 24]) block(g, X, Y + q, 40, 4, 1, '#4b3a30'); dot(g, X + 31, Y + 9, 3.500, '#ffd27a'); }
            for (const i of [0, 1]) { if (ready[i]) glow(g, X + 12 + i * 16, Y - 52, 18, api.colors[i]); dot(g, X + 12 + i * 16, Y - 52, 6, '#101a18'); dot(g, X + 12 + i * 16, Y - 52, 4.500, ready[i] ? api.colors[i] : '#31433f'); } }
          const d = DOOR.indexOf(c); if (d >= 0) { const o = sm.to('d' + x + y, s.open[d], dt, 9), a = 1 - o; if (at(s.level, x, y - 1) !== c) { block(g, X + 1, Y - 7, 38, 13, 4, '#5a6a66'); block(g, X + 3, Y - 6, 34, 3, 2, '#8fa29c'); glow(g, X + 20, Y + 1, 14, GC[d], s.open[d] ? .2 : .9); dot(g, X + 20, Y + 1, 4, s.open[d] ? '#23322e' : GC[d]); }
              if (at(s.level, x, y + 1) !== c) block(g, X + 5, Y + U - 5, 30, 5, 2, '#5a6a66');
              if (a > .02) { glow(g, X + 20, Y + 20, 40, GC[d], a * .5); g.globalAlpha = a; const q = g.createLinearGradient(X + 7, 0, X + 33, 0); q.addColorStop(0, GC[d] + '20'); q.addColorStop(.5, GC[d]); q.addColorStop(1, GC[d] + '20'); g.fillStyle = q; g.fillRect(X + 7, Y, 26, U + .5); g.strokeStyle = '#ffffffd0'; g.lineWidth = 2; for (const side of [-1, 1]) { g.beginPath(); for (let k = 0; k <= U; k += 8) g.lineTo(X + 20 + side * (5 + Math.sin(t * 14 + k + x * 3 + side) * 3), Y + k); g.stroke(); } sign(g, d, X + 20, Y + 20, 8, '#17211edd'); g.globalAlpha = 1; } }
          if (c === '_') { const o = sm.to('b' + x, s.open[2], dt, 8 + x % 5 * 2); g.globalAlpha = .18 + o * .82; if (o > .3) glow(g, X + 20, Y + 8, 36, GC[2], o * .6); const dy = (1 - o) * 7 + (o > .9 ? Math.sin(t * 2 + x) * .8 : 0); block(g, X + 1, Y + dy + 4, U - 2, 12, 4, '#2f6a3a'); block(g, X + 1, Y + dy, U - 2, 10, 4, GC[2]); g.fillStyle = '#ffffff80'; g.fillRect(X + 5, Y + dy + 2, U - 10, 2); for (const q of [8, 32]) dot(g, X + q, Y + dy + 6, 1.800, '#1e4a2a'); g.globalAlpha = 1; }
          if (c === 'x' && at(s.level, x, y - 1) !== 'x') { glow(g, X + 20, Y + 30, 40, '#ff5a3c', .35 + Math.sin(t * 3 + x) * .1); for (let i = 0; i < 3; i++) { const a = X + i * 13.300, top = Y + 10 + (i % 2) * 5; shape(g, T.spike[0], a, Y + U, a + 6.600, top, a + 6.600, Y + U); shape(g, T.spike[1], a + 13.300, Y + U, a + 6.600, top, a + 6.600, Y + U); dot(g, a + 6.600, top + 1, 1.200, '#fff'); } }
          let n = LIGHT.indexOf(c), heavy = false; if (n < 0) { n = HEAVY.indexOf(c); heavy = n >= 0; } if (n >= 0) { const o = sm.to('pl' + x + y, s.open[n], dt, 14), dn = o * 6; glow(g, X + 20, Y + U - 8, 36 + o * 22, GC[n], .45 + o * .4); if (o > .2) { const q = g.createLinearGradient(0, Y - 30, 0, Y + U); q.addColorStop(0, GC[n] + '00'); q.addColorStop(1, GC[n] + '80'); g.globalAlpha = o; g.fillStyle = q; g.fillRect(X + 4, Y - 30, U - 8, U + 22); g.globalAlpha = 1; }
              block(g, X - 3, Y + U - 6, U + 6, 8, 3, '#55655f'); block(g, X - 1, Y + U - 5, U + 2, 2, 1, '#9db0a8'); block(g, X + 2, Y + U - 14 + dn, U - 4, 11, [7, 7, 2, 2], GC[n]); g.fillStyle = '#ffffff99'; g.fillRect(X + 8, Y + U - 12 + dn, U - 16, 2.500); const by = Y + U - 36 + Math.sin(t * 2 + x) * 3; if (o < .5) { if (heavy) { block(g, X - 3, by - 11, 46, 20, 7, '#14231ee8'); g.fillStyle = GC[n]; g.font = '700 13px Figtree'; g.textAlign = 'center'; g.fillText('BEAR', X + 20, by + 3.500); g.textAlign = 'left'; } else sign(g, n, X + 20, by, 7, GC[n]); } } }));
        g.drawImage(art.solid, 0, 0, 960, 520);
        s.crates.forEach((c, i) => { const x = sm.to('cx' + i, c.x, dt, 22, 2) * U, y = sm.to('cy' + i, c.y, dt, 22, 2) * U; block(g, x + 2, y + 35, 40, 7, 3, '#0005'); const q = g.createLinearGradient(x, y, x + 40, y + 40); q.addColorStop(0, '#e2a461'); q.addColorStop(1, '#945828'); block(g, x, y, 40, 40, 5, q); g.fillStyle = '#5f3717'; for (const k of [13, 26]) g.fillRect(x + 6, y + k, 28, 1.600); g.save(); g.translate(x + 20, y + 20); g.rotate(-.785); block(g, -20, -4.500, 40, 9, 2, '#c0844a'); g.fillStyle = '#6f431d'; g.fillRect(-20, 3.500, 40, 1.500); g.restore(); g.strokeStyle = '#7d4d22'; g.lineWidth = 5; g.beginPath(); g.roundRect(x + 2.500, y + 2.500, 35, 35, 3); g.stroke(); g.fillStyle = '#ffd9a0'; g.fillRect(x + 3, y + 1, 34, 1.500); for (const [a, b] of [[4, 4], [36, 4], [4, 36], [36, 36]]) { dot(g, x + a, y + b, 2.200, '#4b4a48'); dot(g, x + a - .6, y + b - .6, .8, '#fff'); } });
        for (const d of dust) { d.t -= dt * 2; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 90 * dt; g.globalAlpha = Math.max(0, d.t) * .75; dot(g, d.x, d.y, 1.500 + d.t * 3.500, d.c); g.globalAlpha = 1; } for (let i = dust.length; i--;) if (dust[i].t <= 0) dust.splice(i, 1);
        if (falls !== null && s.falls > falls) s.p.forEach((p, i) => poof((p.x + .4) * U, (p.y + .4) * U, api.colors[i], 16, 90)); falls = s.falls;
        const feet = s.p.map((p, i) => {
          const k = SPEC[i], x = sm.to('x' + i, p.x, dt, 24, 2) * U, y = sm.to('y' + i, p.y, dt, 24, 2) * U, cx = x + k.w * U / 2, fy = y + k.h * U, go = s.in[i].x && p.on, w = was[i] ||= {on: 1, z: 1, y: p.y};
          if (!!p.on !== !!w.on) { poof(cx, fy - 2, T.dust, p.on ? 9 : 5); w.z = p.on ? .72 : 1.22; } else if (!p.on && p.vy < -8 && w.vy > p.vy + 3) { poof(cx, fy, '#ffffff', 8, 60); w.z = 1.2; }
          w.on = p.on; w.vy = p.vy; w.z += (1 - w.z) * Math.min(1, dt * 10); if (go && !calm && Math.random() < dt * 10) dust.push({x: cx - p.f * 9, y: fy - 2, vx: -p.f * 34, vy: -24, t: .7, c: T.dust});
          const stretch = w.z * (p.on ? 1 : 1 + Math.min(.14, Math.abs(p.vy) * .011));
          glow(g, cx, fy - 16, 46, api.colors[i], .28);
          buddy(g, i, cx, fy, k.h * U / 35, p.f, {t: now, walk: go ? now * 14 : 0, air: !p.on, vy: p.vy, sx: 2 - stretch, sy: stretch, kiss: kiss.pose(i), happy: !!s.done});
          if (i === api.seat) { const b = Math.sin(now * 4) * 2.500; shape(g, '#fff8e8', cx - 8, y - 23 + b, cx + 8, y - 23 + b, cx, y - 13 + b); shape(g, api.colors[i], cx - 5, y - 21.500 + b, cx + 5, y - 21.500 + b, cx, y - 15.500 + b); }
          return [cx, fy];
        });
        g.drawImage(art.front, 0, 0, 960, 520); feet.forEach(([x, y], i) => kiss.draw(g, i, x, y - 20, s.p[i].f, 1));
        if (title > 0) { title -= dt; g.globalAlpha = Math.max(0, Math.min(1, title * 1.6)); g.font = '40px Gloock'; const n = LEVELS[s.level].name, w = g.measureText(n).width; block(g, 480 - w / 2 - 34, 86, w + 68, 92, 18, '#0c1614e6'); g.strokeStyle = '#f2b35b'; g.lineWidth = 2; g.beginPath(); g.roundRect(480 - w / 2 - 28, 92, w + 56, 80, 14); g.stroke(); g.textAlign = 'center'; g.fillStyle = '#f2b35b'; g.font = '700 16px Figtree'; g.fillText(`Level ${s.level + 1}`, 480, 116); g.fillStyle = '#f6ead4'; g.font = '40px Gloock'; g.fillText(n, 480, 157); g.textAlign = 'left'; g.globalAlpha = 1; }
      }
    };
  }
};
// ---------- drawing ----------
// Each group has a shape as well as a colour: circle, triangle, square, diamond.
function sign(g, n, x, y, r, c) { g.fillStyle = c; g.beginPath(); if (n === 0) g.arc(x, y, r, 0, 7); else if (n === 1) { g.moveTo(x, y - r); g.lineTo(x + r, y + r * .8); g.lineTo(x - r, y + r * .8); } else if (n === 2) g.rect(x - r * .85, y - r * .85, r * 1.7, r * 1.7); else { g.moveTo(x, y - r * 1.2); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.2); g.lineTo(x - r, y); } g.fill(); }
const fade = (g, y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
const ridge = (g, base, amp, freq, fill, seed) => { g.fillStyle = fill; g.beginPath(); g.moveTo(0, 520); for (let x = 0; x <= 1040; x += 8) g.lineTo(x, base + Math.sin(x * freq + seed) * amp + Math.sin(x * freq * 2.7 + seed * 2) * amp * .4); g.lineTo(1040, 520); g.fill(); };
const pine = (g, x, y, z, c, snow) => { g.fillStyle = c; g.fillRect(x - 3 * z, y - 24 * z, 6 * z, 30 * z); for (let i = 0; i < 4; i++) { const top = y - (100 - i * 20) * z, wide = (14 + i * 7) * z, foot = y - (64 - i * 17) * z; shape(g, c, x, top, x + wide, foot, x - wide, foot); if (snow) shape(g, snow, x, top, x + wide * .45, top + (foot - top) * .45, x + wide * .1, top + (foot - top) * .36, x - wide * .4, top + (foot - top) * .48); } };
const stars = (g, n, ht, seed) => { for (let i = 0; i < n; i++) { g.globalAlpha = .3 + noise(i, seed + 4) * .7; dot(g, noise(i, seed) * 1040, noise(i, seed + 2) * ht, .5 + noise(i, seed + 3) * 1.2, '#fff'); } g.globalAlpha = 1; };
const moon = (g, x, y, r) => { glow(g, x, y, r * 5, '#fff0c8', .55); dot(g, x, y, r, '#fff6dc'); for (const [a, b, c] of [[-.3, -.2, .2], [.35, .25, .14], [.05, .45, .09]]) dot(g, x + a * r, y + b * r, c * r, '#e9dcbb'); };
const gem = (g, x, y, ht, w, lean, a, b) => { shape(g, a, x - w, y, x - w * .6 + lean, y - ht * .75, x + lean * 1.3, y - ht, x + lean * .6, y); shape(g, b, x + lean * .6, y, x + lean * 1.3, y - ht, x + w * .6 + lean, y - ht * .72, x + w, y); };
function cog(r, teeth, fill, edge) { return sheet(r * 2 + 8, r * 2 + 8, g => { g.translate(r + 4, r + 4); g.fillStyle = fill; g.beginPath(); for (let i = 0; i < teeth * 4; i++) { const a = i / (teeth * 4) * 6.283, d = i % 4 < 2 ? r : r * .86; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); g.strokeStyle = edge; g.lineWidth = 3; g.stroke(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) { const a = i * 1.257; dot(g, Math.cos(a) * r * .46, Math.sin(a) * r * .46, r * .21, '#000'); } g.globalCompositeOperation = 'source-over'; dot(g, 0, 0, r * .17, edge); dot(g, 0, 0, r * .07, '#ffe2a0'); }); }
// Five places, one for each level.
const THEMES = [
  { // moonlit garden ruins
    sky: ['#132d52', '#2f6a73', '#9fc79a'], brick: ['#46624f', '#304638', '#557560', '#283b30'], base: '#2c4235', cap: ['#b4ea7c', '#3f7f42'], tuft: '#9bd96c', hang: 'vine', lamp: '#ffc86a', dust: '#e2d6b4', spike: ['#eef3f1', '#8b9a97'], mote: {n: 34, c: '#ffe28a', core: '#fff6c4', wind: 5},
    far(g) { stars(g, 90, 250, 1); moon(g, 250, 120, 36); ridge(g, 330, 34, .008, '#3f7a70', 1); for (let i = 0; i < 26; i++) pine(g, i * 41 + noise(i) * 20, 362 + noise(i, 1) * 14, .55 + noise(i, 2) * .5, '#2f6660'); ridge(g, 400, 20, .012, '#2f6660', 4); },
    near(g) { for (const [x, w] of [[120, 130], [690, 170]]) { g.fillStyle = '#1f4540'; g.fillRect(x, 260, 26, 260); g.fillRect(x + w, 250, 26, 270); g.strokeStyle = '#1f4540'; g.lineWidth = 24; g.beginPath(); g.arc(x + w / 2 + 13, 266, w / 2, Math.PI, Math.PI * (x > 400 ? 1.7 : 2)); g.stroke(); for (let y = 280; y < 500; y += 34) { g.fillStyle = '#2b5a50'; g.fillRect(x + 3, y, 18, 4); g.fillRect(x + w + 4, y + 12, 18, 4); } } for (let i = 0; i < 9; i++) pine(g, 40 + i * 125 + noise(i, 8) * 40, 492, 1.1 + noise(i, 9) * .6, '#163431'); ridge(g, 468, 14, .02, '#163431', 2); }
  },
  { // crystal cavern
    sky: ['#0e1430', '#17304c', '#1f5a66'], brick: ['#3d4a72', '#272f4e', '#4d5b8a', '#212844'], base: '#242c4a', cap: ['#8ff0e4', '#2c8a98'], tuft: '#b8fff2', hang: 'crystal', lamp: '#7ff0ff', dust: '#a8d8e8', spike: ['#f4c8ff', '#8a5ac0'], mote: {n: 40, c: '#8ff5ff', core: '#eaffff', wind: 2},
    far(g) { for (let i = 0; i < 24; i++) { const x = i * 46 + noise(i) * 30, ht = 40 + noise(i, 1) * 130; shape(g, '#1c3a58', x - 24, 0, x + 24, 0, x + noise(i, 2) * 8, ht); shape(g, '#173049', x - 30, 520, x + 30, 520, x, 520 - 30 - noise(i, 3) * 140); } for (const [x, y, z, a, b] of [[190, 420, 1.2, '#4fd8d0', '#2a8f9a'], [520, 450, .8, '#c98cf0', '#7a4ab0'], [860, 400, 1.4, '#62b8ff', '#2f6cc0']]) { glow(g, x, y - 60, 150 * z, a, .45); for (const [dx, ht, lean] of [[-30, 70, -22], [0, 130, 4], [30, 90, 26], [52, 50, 34]]) gem(g, x + dx * z, y, ht * z, 16 * z, lean * z, a, b); } ridge(g, 450, 24, .016, '#173049', 3); },
    near(g) { for (const x of [60, 370, 700, 960]) { g.fillStyle = '#3a2a2a'; g.fillRect(x, 190, 16, 330); g.fillRect(x + 120, 190, 16, 330); g.fillStyle = '#4a3632'; g.fillRect(x - 12, 180, 160, 18); g.strokeStyle = '#3a2a2a'; g.lineWidth = 8; g.beginPath(); g.moveTo(x + 14, 240); g.lineTo(x + 56, 198); g.moveTo(x + 122, 240); g.lineTo(x + 80, 198); g.stroke(); } ridge(g, 478, 18, .024, '#101d34', 1); for (let i = 0; i < 12; i++) { const x = 30 + i * 90 + noise(i, 6) * 40; for (const [dx, ht, lean] of [[-8, 22, -7], [2, 36, 2], [13, 18, 9]]) gem(g, x + dx, 492, ht, 6, lean, i % 2 ? '#58e0d8' : '#b080e8', i % 2 ? '#2a8f9a' : '#6a3a9a'); } } },
  { // sunset ravine
    sky: ['#3d2a62', '#d8607a', '#ffc37a'], brick: ['#b0643f', '#8a4a30', '#c9784c', '#75392a'], base: '#8f4c32', cap: ['#f4d670', '#b98a34'], tuft: '#ffe08a', hang: 'root', lamp: '#ffd27a', dust: '#f2c99a', spike: ['#fff0dc', '#b08a7a'], mote: {n: 26, c: '#ffd9a0', core: '#fff0d0', wind: 26},
    far(g) { glow(g, 700, 260, 300, '#ffd98a', .75); dot(g, 700, 262, 62, '#ffe9a8'); for (let i = 0; i < 6; i++) { g.fillStyle = '#ffb08a55'; block(g, noise(i, 3) * 900, 70 + i * 30, 120 + noise(i) * 140, 12, 6, '#ffb08a55'); } for (const [x, w, y] of [[40, 190, 250], [330, 120, 290], [600, 90, 320], [830, 200, 240]]) { shape(g, '#a4506a', x - 40, 520, x, y, x + w * .4, y - 6, x + w, y, x + w + 50, 520); for (let k = 0; k < 4; k++) { g.fillStyle = '#c0687455'; g.fillRect(x - 8 - k * 5, y + 22 + k * 30, w + 16 + k * 11, 6); } } ridge(g, 420, 22, .011, '#7d3a55', 2); },
    near(g) { for (const [x, w, y] of [[-30, 150, 300], [420, 110, 370], [900, 180, 290]]) { shape(g, '#5a2a40', x - 30, 520, x, y + 20, x + 20, y, x + w - 10, y + 6, x + w + 30, 520); g.fillStyle = '#7a3a4c'; for (let k = 0; k < 5; k++) g.fillRect(x + 6, y + 30 + k * 34, w * (.4 + noise(k, x) * .5), 5); } for (const x of [180, 640, 770]) { block(g, x, 400, 18, 110, 9, '#2f4a3a'); block(g, x - 26, 424, 14, 40, 7, '#2f4a3a'); block(g, x - 26, 452, 34, 14, 7, '#2f4a3a'); block(g, x + 30, 410, 14, 44, 7, '#2f4a3a'); block(g, x + 10, 442, 34, 14, 7, '#2f4a3a'); } ridge(g, 488, 10, .03, '#43203a', 5); },
    live(g, t, mid) { for (const [x, top] of [[300, 296], [560, 322]]) { const X = x - mid * 14; g.fillStyle = '#ffe6dc66'; g.fillRect(X, top, 26, 520 - top); for (let k = 0; k < 14; k++) { g.fillStyle = '#ffffffaa'; g.fillRect(X + (k * 7) % 22, top + (k * 37 + t * 160) % (500 - top), 3, 22); } glow(g, X + 13, 490, 56, '#ffe9e0', .8); } g.strokeStyle = '#4a1f3a'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const x = (i * 260 + t * 22) % 1040 - 40, y = 130 + i * 26 + Math.sin(t + i) * 9, f = Math.sin(t * 6 + i) * 5; g.beginPath(); g.moveTo(x - 9, y - f); g.quadraticCurveTo(x - 4, y - 5, x, y); g.quadraticCurveTo(x + 4, y - 5, x + 9, y - f); g.stroke(); } }
  },
  { // a snowy village at night
    sky: ['#0b1030', '#27386e', '#7a7ab8'], brick: ['#5f6f98', '#45537a', '#7586ae', '#3b476a'], base: '#414f74', cap: ['#ffffff', '#b8cfee'], tuft: '#ffffff', hang: 'icicle', lamp: '#ffc86a', dust: '#ffffff', spike: ['#eafaff', '#7fb8e0'], mote: {n: 90, c: '#ffffff', core: '#ffffff', wind: 9, fall: 22},
    far(g) { stars(g, 110, 260, 7); for (const [y, c] of [[96, '#6fffc0'], [132, '#8fd0ff']]) { g.strokeStyle = c + '2a'; g.lineWidth = 34; g.beginPath(); g.moveTo(-20, y + 30); g.bezierCurveTo(260, y - 70, 620, y + 90, 1060, y - 20); g.stroke(); } moon(g, 860, 90, 26); for (const [x, y, w] of [[80, 230, 220], [380, 270, 180], [640, 210, 260], [920, 280, 190]]) { shape(g, '#35467c', x - w, 520, x, y, x + w, 520); shape(g, '#dfe8ff', x - w * .2, y + (520 - y) * .2, x, y, x + w * .2, y + (520 - y) * .2, x + w * .07, y + (520 - y) * .15, x - w * .05, y + (520 - y) * .22); } ridge(g, 420, 16, .01, '#8c9ccc', 3); },
    near(g) { for (let i = 0; i < 8; i++) { const x = 30 + i * 135 + noise(i, 4) * 30, w = 66 + noise(i) * 30, y = 420 - noise(i, 2) * 46; block(g, x, y, w, 520 - y, 3, ['#4a3450', '#3a4266', '#5a3a44'][i % 3]); shape(g, '#2a2038', x - 10, y + 2, x + w / 2, y - 38, x + w + 10, y + 2); shape(g, '#eaf1ff', x - 12, y, x + w / 2, y - 42, x + w + 12, y, x + w / 2, y - 30); for (const q of [.18, .6]) { glow(g, x + w * q + 9, y + 28, 30, '#ffb85a', .7); block(g, x + w * q, y + 18, 18, 20, [9, 9, 2, 2], '#ffd98a'); g.fillStyle = '#4a3450'; g.fillRect(x + w * q + 8, y + 18, 2, 20); g.fillRect(x + w * q, y + 28, 18, 2); } } for (const x of [8, 270, 540, 810, 1020]) pine(g, x, 500, .95, '#1d3450', '#eaf1ff'); ridge(g, 484, 8, .03, '#cfdcf6', 1); }
  },
  { // inside the old clock tower
    sky: ['#2a1420', '#5a2c28', '#9a5a32'], brick: ['#8a5a3c', '#664028', '#9d6c48', '#573420'], base: '#6a422c', cap: ['#f2cf7a', '#a9772e'], tuft: '#ffe2a0', hang: 'chain', lamp: '#ffb45a', dust: '#e8c99a', spike: ['#f6e0b0', '#a9772e'], mote: {n: 30, c: '#ffd07a', core: '#ffe8b8', wind: 3},
    far(g) { g.strokeStyle = '#00000026'; g.lineWidth = 2; for (let y = 0; y < 520; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(1040, y); g.stroke(); for (let x = (y / 26 % 2) * 30; x < 1040; x += 60) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 26); g.stroke(); } } for (const x of [130, 520, 910]) { block(g, x - 74, 90, 148, 240, [74, 74, 6, 6], '#3a2018'); block(g, x - 62, 102, 124, 222, [62, 62, 2, 2], fade(g, 102, 324, '#101c48', '#3f4f8e')); g.save(); g.beginPath(); g.roundRect(x - 62, 102, 124, 222, [62, 62, 2, 2]); g.clip(); for (let i = 0; i < 16; i++) dot(g, x - 60 + noise(i, x) * 120, 108 + noise(x, i) * 150, .6 + noise(i), '#fff'); if (x === 520) moon(g, x + 20, 160, 22); g.restore(); g.fillStyle = '#3a2018'; g.fillRect(x - 3, 102, 6, 222); g.fillRect(x - 62, 196, 124, 6); glow(g, x, 210, 130, '#8a9cff', .18); } },
    near(g) { for (const x of [300, 720]) { g.fillStyle = '#35180f'; g.fillRect(x, 0, 30, 520); g.fillStyle = '#5a2e1c'; g.fillRect(x + 5, 0, 5, 520); for (let y = 30; y < 520; y += 90) { g.fillStyle = '#7a4a2a'; g.fillRect(x - 6, y, 42, 12); for (const q of [0, 30]) dot(g, x + q, y + 6, 3, '#e8c374'); } } for (const [y, x, w] of [[420, -10, 320], [350, 730, 330]]) { block(g, x, y, w, 18, 9, '#4a2a1c'); block(g, x, y + 3, w, 4, 2, '#8a5a3c'); for (let k = 20; k < w; k += 70) block(g, x + k, y - 3, 12, 24, 3, '#6a3e26'); } ridge(g, 486, 6, .04, '#2e150f', 0); },
    live(g, t, mid, art) { for (const [x, y, k, dir] of [[180, 410, 0, 1], [300, 350, 1, -1.6], [760, 130, 2, .6], [880, 232, 1, -1]]) { const c = art.cogs[k], r = c.width / 4; g.save(); g.translate(x - mid * 22, y); g.rotate(t * .35 * dir); g.globalAlpha = .85; g.drawImage(c, -r, -r, r * 2, r * 2); g.restore(); } const a = Math.sin(t * 1.6) * .34, x = 520 - mid * 22; g.strokeStyle = '#c8993f'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 40); g.lineTo(x + Math.sin(a) * 250, 40 + Math.cos(a) * 250); g.stroke(); const bx = x + Math.sin(a) * 270, by = 40 + Math.cos(a) * 270; glow(g, bx, by, 70, '#ffc86a', .5); dot(g, bx, by, 30, '#c8993f'); dot(g, bx - 6, by - 7, 18, '#f2cf7a'); }
  }
];
// The scenery of a level is painted once, at twice the size.
function scene(l) {
  const T = THEMES[l % THEMES.length], rnd = (a, b = 0) => noise(a + l * 17.3, b), U = 40, S = (x, y) => at(l, x, y) === '#', open = (x, y) => '.FBcwE'.includes(at(l, x, y));
  const back = sheet(960, 520, g => { g.fillStyle = fade(g, 0, 500, ...T.sky); g.fillRect(0, 0, 960, 520); });
  const solid = sheet(960, 520, g => {
    // shade where the walls meet the air
    LEVELS[l].map.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '#') return; if (!S(x, y + 1) && y < 12) { g.fillStyle = fade(g, (y + 1) * U, (y + 1) * U + 18, '#0007', '#0000'); g.fillRect(x * U, (y + 1) * U, U, 18); } if (!S(x + 1, y) && x < 23) { const q = g.createLinearGradient((x + 1) * U, 0, (x + 1) * U + 14, 0); q.addColorStop(0, '#0006'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect((x + 1) * U, y * U, 14, U); } }));
    LEVELS[l].map.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== '#') return; const X = x * U, Y = y * U, u = S(x, y - 1) || !y, d = S(x, y + 1) || y === 12, a = S(x - 1, y) || !x, b = S(x + 1, y) || x === 23, r = 9;
      block(g, X - (a ? .5 : 0), Y - (u ? .5 : 0), U + (a ? .5 : 0) + (b ? .5 : 0), U + (u ? .5 : 0) + (d ? .5 : 0), [u || a ? 0 : r, u || b ? 0 : r, d || b ? 0 : r, d || a ? 0 : r], T.base);
      for (let row2 = 0; row2 < 2; row2++) { const cut = 10 + rnd(x * 3 + row2, y) * 20, shift = (y * 2 + row2) % 2; for (const [px, w] of shift ? [[2, cut], [cut + 4, U - cut - 6]] : [[2, U - cut - 6], [U - cut - 2, cut]]) { const py = Y + 2 + row2 * 19, k = Math.floor(rnd(x + px, y * 9 + row2) * 4); block(g, X + px, py, w, 16, 4, T.brick[k]); g.fillStyle = '#ffffff24'; g.fillRect(X + px + 2, py + 1, w - 4, 2); g.fillStyle = '#0003'; g.fillRect(X + px + 2, py + 13, w - 4, 2.500); if (rnd(x + px, y + row2 + 30) > .8) dot(g, X + px + 3 + rnd(x, px) * (w - 6), py + 8, 1.500, '#0004'); } }
      if (!a) { g.fillStyle = '#ffffff35'; g.fillRect(X, Y + 6, 3, U - 10); } if (!b) { g.fillStyle = '#0006'; g.fillRect(X + U - 4, Y + 6, 4, U - 10); } if (!d) { g.fillStyle = '#0007'; g.fillRect(X + 3, Y + U - 5, U - 6, 5); }
    }));
  });
  const front = sheet(960, 520, g => LEVELS[l].map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return; const X = x * U, Y = y * U;
    if (y && !S(x, y - 1)) {
      const lw = S(x - 1, y) ? .5 : 3, rw = S(x + 1, y) ? .5 : 3; block(g, X - lw, Y - 3, U + lw + rw, 10, 5, fade(g, Y - 3, Y + 10, ...T.cap)); g.fillStyle = '#ffffff70'; g.fillRect(X, Y - 2, U, 2);
      if (T.hang === 'chain') { for (let i = 0; i < 3; i++) { dot(g, X + 7 + i * 13, Y + 2, 2.200, '#6a4a1c'); dot(g, X + 6.500 + i * 13, Y + 1.500, .9, '#fff2c0'); } return; }
      for (let i = 0; i < 6; i++) { const px = X + i * 6.800, len = 3 + rnd(x * 7 + i, y) * (T.hang === 'icicle' ? 6 : 9); oval(g, px + 3.500, Y + 6, 4, len * .7, T.cap[1]); }
      if (T.hang === 'vine' || T.hang === 'root') { g.strokeStyle = T.tuft; g.lineWidth = 1.600; for (let i = 0; i < 6; i++) { const px = X + rnd(x + i, y + 4) * U, h2 = 4 + rnd(i, x) * 8; g.beginPath(); g.moveTo(px, Y - 1); g.quadraticCurveTo(px + 1, Y - h2 * .7, px + (rnd(x, i) - .5) * 8, Y - h2); g.stroke(); } }
      const pr = rnd(x, y + 50), px = X + 8 + rnd(x, 7) * 24;
      if (at(l, x, y - 1) !== '.') return;
      if (T.hang === 'vine' && pr > .66) { const fc = ['#f6a5c0', '#fff3c4', '#b9a5f2', '#ff9d7a'][Math.floor(rnd(x, 8) * 4)]; g.strokeStyle = '#5c9e57'; g.beginPath(); g.moveTo(px, Y); g.lineTo(px, Y - 11); g.stroke(); for (let k = 0; k < 5; k++) dot(g, px + Math.cos(k * 1.256) * 3.500, Y - 13 + Math.sin(k * 1.256) * 3.500, 2.400, fc); dot(g, px, Y - 13, 1.800, '#f2b35b'); }
      else if (T.hang === 'vine' && pr < .1) { block(g, px - 2, Y - 8, 4, 8, 2, '#f6ead4'); oval(g, px, Y - 8, 7, 5, '#d9533c'); dot(g, px - 2, Y - 10, 1.400, '#fff'); dot(g, px + 3, Y - 8, 1.100, '#fff'); }
      else if (T.hang === 'crystal' && pr > .7) { glow(g, px, Y - 8, 26, '#7ff0ff', .5); gem(g, px - 6, Y + 1, 12, 3.500, -4, '#8ff0e4', '#3a9aa8'); gem(g, px + 1, Y + 1, 19, 4.500, 1, '#d0fffa', '#4ab0c0'); gem(g, px + 8, Y + 1, 10, 3, 5, '#c8a0f4', '#7a4ab0'); }
      else if (T.hang === 'root' && pr > .72) { g.strokeStyle = '#8a6a34'; g.lineWidth = 1.500; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(px, Y); g.quadraticCurveTo(px + k * 2, Y - 9, px + k * 4.500, Y - 14 + Math.abs(k) * 2); g.stroke(); } }
      else if (T.hang === 'icicle') { oval(g, X + 12 + rnd(x, 3) * 16, Y - 2, 11, 4.500, '#fff'); if (pr > .8) { dot(g, px, Y - 7, 7, '#fff'); dot(g, px, Y - 17, 5, '#fff'); dot(g, px - 1.500, Y - 18, .9, '#222'); dot(g, px + 2, Y - 18, .9, '#222'); shape(g, '#f0873a', px, Y - 16.500, px + 7, Y - 15.500, px, Y - 15); block(g, px - 5, Y - 13, 10, 3, 1, '#d9533c'); } }
    }
    if (y < 12 && !S(x, y + 1) && open(x, y + 1) && rnd(x, y + 20) > .4) {
      const n = 1 + Math.floor(rnd(x, 21) * 3), top = Y + U - 2;
      for (let i = 0; i < n; i++) {
        const px = X + 6 + rnd(x + i, 22) * 28, len = 10 + rnd(x, 23 + i) * 38;
        if (T.hang === 'icicle') shape(g, '#dff2ffd0', px - 3.500, top, px + 3.500, top, px, top + len * .6);
        else if (T.hang === 'crystal') gem(g, px, top, -len * .5, 4.500, (rnd(i, x) - .5) * 8, '#7fe0dc', '#3a7ab0');
        else if (T.hang === 'chain') { g.strokeStyle = '#c8993f'; g.lineWidth = 1.500; for (let k = 0; k < len; k += 7) { g.beginPath(); g.ellipse(px, top + k + 3, k % 14 ? 3 : 1.500, 4.500, 0, 0, 7); g.stroke(); } }
        else { g.strokeStyle = T.hang === 'root' ? '#6a3a24' : '#4c8a4a'; g.lineWidth = 1.800; g.beginPath(); g.moveTo(px, top); g.quadraticCurveTo(px + 6, top + len / 2, px, top + len); g.stroke(); if (T.hang === 'vine') for (let k = 6; k < len; k += 8) oval(g, px + 2 + (k % 16 < 8 ? -3 : 4), top + k + 2, 3.800, 2.200, k % 16 < 8 ? '#6fae58' : '#9ad572', k % 16 < 8 ? .6 : -.6); }
      }
    }
  })));
  const lamps = [4, 11, 17].filter(x => open(x, 1) && open(x, 2)).map((x, i) => [x * U + 20, 24 + rnd(x, 61) * 22, i]);
  return {theme: T, back, far: sheet(1040, 520, T.far), near: sheet(1040, 520, T.near), solid, front, lamps, cogs: l === 4 ? [cog(84, 14, '#8a5a2c', '#4a2a14'), cog(52, 10, '#b07c34', '#5a3818'), cog(66, 12, '#6a4428', '#35180f')] : []};
}
