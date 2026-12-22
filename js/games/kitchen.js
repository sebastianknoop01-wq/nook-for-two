import {css, canvas, keys, Smooth, rr, pick} from '../kit.js';
import {critter} from './brains.js';
// L lettuce, T tomato, M meat, U bun, C board, S stove, P plates, V serving hatch, X bin, # counter. The middle counter splits the room, so things must be passed across.
export const MAP = ['#LTC##PP#V#V#', '#....#......#', 'M....#......S', 'C....#......S', 'U....#......S', '#....#......#', '##C###X######'];
const BOX = {L: 'lettuce', T: 'tomato', M: 'meat', U: 'bun'}, HOT = {'meat+': 'meat*', 'tomato+': 'tomato*'}, PLATEABLE = ['lettuce+', 'tomato+', 'meat*', 'tomato*', 'bun'];
export const DISHES = [{n: 'Garden salad', i: ['lettuce+', 'tomato+'], v: 20}, {n: 'Tomato soup', i: ['tomato*'], v: 20}, {n: 'Burger', i: ['bun', 'lettuce+', 'meat*'], v: 35}, {n: 'Deluxe burger', i: ['bun', 'lettuce+', 'meat*', 'tomato+'], v: 45}];
const LEN = 240, GOAL = 260, COOK = 6, BURN = 15, key = (x, y) => x + ',' + y, same = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const tile = (x, y) => MAP[y]?.[x] ?? '#';
export const target = p => { const x = Math.floor(p.x + p.dx * .75), y = Math.floor(p.y + p.dy * .75); return tile(x, y) === '.' ? null : [x, y, tile(x, y)]; };
const add = (plate, it) => PLATEABLE.includes(it) && !plate.p.includes(it) && plate.p.length < 4 && DISHES.some(d => [...plate.p, it].every(i => d.i.includes(i))) ? (plate.p.push(it), true) : false;
export default {
  create: () => ({p: [{x: 2.5, y: 3.5, dx: 0, dy: 1, h: null}, {x: 8.5, y: 3.5, dx: 0, dy: 1, h: null}], in: [{x: 0, y: 0}, {x: 0, y: 0}], c: {}, orders: [{d: 0, t: 60, m: 60, id: 1}], next: 9, id: 1, left: LEN, coins: 0, served: 0, missed: 0, note: null}),
  act(s, a, seat) {
    const p = s.p[seat];
    if (a.k === 'in' && [-1, 0, 1].includes(a.x) && [-1, 0, 1].includes(a.y)) { s.in[seat] = {x: a.x, y: a.y}; return; }
    if (a.k !== 'use') return; const t = target(p); if (!t) return; const [x, y, c] = t, k = key(x, y), on = s.c[k], hand = p.h;
    if (c === 'X') { if (hand) p.h = hand.p ? {p: []} : null; return; }
    if (c === 'V') { if (!hand?.p?.length) return; const i = s.orders.findIndex(o => same(DISHES[o.d].i, hand.p)); if (i < 0) { s.note = {t: 'Nobody ordered that', id: ++s.id}; return; } const o = s.orders.splice(i, 1)[0], tip = Math.round(15 * o.t / o.m); s.coins += DISHES[o.d].v + tip; s.served++; s.note = {t: `+${DISHES[o.d].v + tip}`, id: ++s.id, ok: 1}; p.h = null; return; }
    if (c === 'S') {
      if (!on) { if (hand && HOT[hand.i]) { s.c[k] = {i: hand.i, t: 0}; p.h = null; } return; }
      if (on.t < COOK) return; const out = on.t > BURN ? 'burnt' : HOT[on.i]; if (!hand) p.h = {i: out}; else if (!hand.p || !add(hand, out)) return; delete s.c[k]; return;
    }
    if (c === 'C' && on && !hand && ['lettuce', 'tomato', 'meat'].includes(on.i)) { on.n = (on.n || 0) + 1; if (on.n >= 4) s.c[k] = {i: on.i + '+'}; return; }
    if (!hand) { if (on) { p.h = on; delete s.c[k]; } else if (BOX[c]) p.h = {i: BOX[c]}; else if (c === 'P') p.h = {p: []}; return; }
    if (!on) { if (c === 'P' && hand.p && !hand.p.length) { p.h = null; return; } if (BOX[c] || c === 'P') return; s.c[k] = hand; p.h = null; return; }
    if (on.p && hand.i && add(on, hand.i)) p.h = null; else if (hand.p && on.i && add(hand, on.i)) delete s.c[k]; else if (on.p && hand.p && hand.p.length && !on.p.length) { s.c[k] = hand; p.h = on; }
  },
  tick(s, dt, {rand}) {
    s.left = Math.max(0, s.left - dt); if (!s.left) { const st = s.coins >= GOAL * 1.6 ? 3 : s.coins >= GOAL * 1.25 ? 2 : s.coins >= GOAL ? 1 : 0; s.over = {winner: st ? 'team' : 'lost', text: `${s.served} plates served, ${s.missed} walked out, ${s.coins} coins. ${st ? ['', 'One star. The critic smiled once.', 'Two stars. The critic asked for seconds.', 'Three stars. The critic cried.'][st] : `You needed ${GOAL}.`}`}; return; }
    s.p.forEach((p, i) => { let {x, y} = s.in[i]; if (!x && !y) return; p.dx = x && y ? (Math.abs(p.dx) ? x : 0) : x; p.dy = x && y ? (p.dx ? 0 : y) : y; const v = 4.4 * dt / (x && y ? 1.414 : 1), free = (a, b) => [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]].every(([c, d]) => tile(Math.floor(a + c), Math.floor(b + d)) === '.'); if (free(p.x + x * v, p.y)) p.x += x * v; if (free(p.x, p.y + y * v)) p.y += y * v; });
    for (const k in s.c) { const [x, y] = k.split(',').map(Number); if (tile(x, y) === 'S') s.c[k].t += dt; }
    const gone = s.orders.filter(o => (o.t -= dt) <= 0).length; if (gone) { s.orders = s.orders.filter(o => o.t > 0); s.missed += gone; s.coins = Math.max(0, s.coins - 10 * gone); s.note = {t: 'A customer left', id: ++s.id}; }
    s.next -= dt; if ((s.next <= 0 || !s.orders.length) && s.orders.length < 4 && s.left > 15) { const late = s.left < LEN * .6; const m = late ? 62 : 72; s.orders.push({d: pick(late ? [0, 1, 2, 2, 3] : [0, 1, 1, 2], rand), t: m, m, id: ++s.id}); s.next = late ? 15 : 19; }
  },
  status: (s, seat) => `${Math.floor(s.left / 60)}:${String(Math.floor(s.left % 60)).padStart(2, '0')}, ${s.coins} of ${GOAL} coins. ` + (seat ? 'You cook, plate and serve' : 'You fetch, chop and pass across'),
  mount(el, api) {
    css('kitchen', '.stage canvas.kit{box-shadow:0 20px 50px #0006}'); const U = 72, TOP = 92, cv = canvas(el, 13 * U, 7 * U + TOP); cv.el.classList.add('kit'); const sm = new Smooth(); let l = '0,0', note = 0, pop = null, hist = '';
    const off = keys((k, w, v) => { const x = (k.right ? 1 : 0) - (k.left ? 1 : 0), y = (k.down ? 1 : 0) - (k.up ? 1 : 0); if (`${x},${y}` !== l) { l = `${x},${y}`; api.send({k: 'in', x, y}); } if (w === 'act' && v) api.send({k: 'use'}); });
    const circ = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const food = (g, i, x, y, z = 1) => { g.save(); g.translate(x, y); g.scale(z, z); const b = i[0]; if (i === 'burnt') { circ(g, 0, 0, 13, '#2a2320'); circ(g, -3, -3, 4, '#4d423c'); }
      else if (i === 'tomato*') { circ(g, 0, 0, 16, '#f6ead4'); circ(g, 0, 0, 12, '#d9533c'); circ(g, 3, -3, 3, '#6fa85a'); } else if (b === 'l') { const c = i.endsWith('+'); for (let k = 0; k < (c ? 6 : 5); k++) circ(g, Math.cos(k * 1.2) * (c ? 10 : 7), Math.sin(k * 1.2) * (c ? 8 : 7), c ? 4 : 8, k % 2 ? '#8fce7a' : '#6fa85a'); }
      else if (b === 't') { if (i.endsWith('+')) for (const k of [-9, 0, 9]) { circ(g, k, 0, 7, '#d9533c'); circ(g, k, 0, 4, '#f08a72'); } else { circ(g, 0, 1, 12, '#d9533c'); g.fillStyle = '#4f8f4d'; g.fillRect(-5, -13, 10, 4); } } else if (b === 'm') { g.fillStyle = i.endsWith('*') ? '#7a4a2c' : '#c95b5b'; if (i === 'meat') { rr(g, -14, -9, 28, 18, 8); g.fill(); circ(g, 6, 0, 4, '#f6ead4'); } else { g.beginPath(); g.ellipse(0, 0, 14, 8, 0, 0, 7); g.fill(); g.fillStyle = '#0002'; g.fillRect(-8, -2, 16, 2); } }
      else { g.fillStyle = '#d99a4e'; rr(g, -14, -10, 28, 11, [11, 11, 2, 2]); g.fill(); rr(g, -14, 3, 28, 6, 3); g.fill(); circ(g, -5, -6, 1.3, '#f6ead4'); circ(g, 4, -7, 1.3, '#f6ead4'); } g.restore(); };
    const item = (g, it, x, y) => { if (it.p) { circ(g, x, y + 2, 23, '#0003'); circ(g, x, y, 22, '#fffaf0'); circ(g, x, y, 16, '#ebe1cc'); it.p.forEach((i, k) => food(g, i, x + (it.p.length > 1 ? (k % 2 ? 8 : -8) : 0), y + (it.p.length > 2 ? (k < 2 ? -7 : 7) : 0), it.p.length > 1 ? .62 : .9)); } else food(g, it.i, x, y); };
    return {
      destroy: off, update(s) { if (s.note && s.note.id !== note) { note = s.note.id; pop = {t: s.note.t, ok: s.note.ok, at: performance.now()}; api.sfx(s.note.ok ? 'good' : 'bad'); } const j = JSON.stringify([s.p[api.seat].h, Object.values(s.c).map(c => c.n)]); if (j !== hist) { if (hist) api.sfx('tap'); hist = j; } },
      frame(s, dt) {
        const g = cv.begin(); g.textAlign = 'left'; g.fillStyle = '#2b1f1a'; g.fillRect(0, 0, 13 * U, 7 * U + TOP);
        s.orders.forEach((o, i) => { const x = 10 + i * 230, d = DISHES[o.d], f = o.t / o.m; g.fillStyle = '#f6ead4'; rr(g, x, 8, 220, 74, 10); g.fill(); g.fillStyle = f < .3 ? '#d9533c' : '#6fa85a'; rr(g, x + 10, 70, 200 * f, 6, 3); g.fill(); g.fillStyle = '#1a2a22'; g.font = '700 16px Figtree'; g.fillText(d.n, x + 12, 28); d.i.forEach((q, k) => food(g, q, x + 28 + k * 42, 50, .9)); });
        g.save(); g.translate(0, TOP); MAP.forEach((r, y) => [...r].forEach((c, x) => { const X = x * U, Y = y * U; g.fillStyle = (x + y) % 2 ? '#e9d3ac' : '#dfc598'; g.fillRect(X, Y, U, U); if (c === '.') return; g.fillStyle = '#7a4b2c'; g.fillRect(X, Y, U, U); g.fillStyle = c === 'S' ? '#4b5a60' : c === 'V' ? '#3f8dab' : c === 'X' ? '#3b4742' : '#a9723f'; rr(g, X + 2, Y + 2, U - 4, U - 12, 8); g.fill(); const mx = X + U / 2, my = Y + U / 2 - 5;
          if (BOX[c]) { g.fillStyle = '#5e3719'; rr(g, X + 9, Y + 7, U - 18, U - 24, 6); g.fill(); food(g, BOX[c], mx - 9, my - 6, .85); food(g, BOX[c], mx + 10, my + 6, .85); } if (c === 'C') { g.fillStyle = '#ecd2a0'; rr(g, X + 9, Y + 12, U - 18, U - 32, 7); g.fill(); g.fillStyle = '#cfd7d2'; g.fillRect(X + U - 20, Y + 14, 5, 22); g.fillStyle = D; g.fillRect(X + U - 20, Y + 36, 5, 12); } if (c === 'S') { circ(g, mx, my, 25, '#2b3539'); circ(g, mx, my, 20, '#6f7f86'); } if (c === 'P') for (const k of [6, 2, -2]) { circ(g, mx, my + k, 20, '#cfc4ab'); circ(g, mx, my + k - 1, 19, '#fffaf0'); }
          if (c === 'V') { g.fillStyle = '#f6ead4'; g.font = '700 15px Figtree'; g.textAlign = 'center'; g.fillText('SERVE', mx, my + 5); g.textAlign = 'left'; } if (c === 'X') { circ(g, mx, my, 21, '#17211e'); g.fillStyle = '#b4c4b2'; g.font = '600 13px Figtree'; g.textAlign = 'center'; g.fillText('BIN', mx, my + 5); g.textAlign = 'left'; } }));
        for (const k in s.c) { const [x, y] = k.split(',').map(Number), it = s.c[k], mx = x * U + 36, my = y * U + 31; if (tile(x, y) === 'S') { food(g, it.t > BURN ? 'burnt' : it.t >= COOK ? HOT[it.i] : it.i, mx, my, .9); const done = it.t >= COOK; g.strokeStyle = it.t > BURN ? '#2a2320' : done ? (it.t > BURN - 4 && Math.floor(performance.now() / 180) % 2 ? '#d9533c' : '#8fce7a') : '#f2b35b'; g.lineWidth = 6; g.beginPath(); g.arc(mx, my, 28, -1.57, -1.57 + 6.283 * Math.min(1, it.t / COOK)); g.stroke(); } else item(g, it, mx, my); if (it.n) { g.fillStyle = '#12261f'; g.fillRect(mx - 22, my + 20, 44, 7); g.fillStyle = '#f2b35b'; g.fillRect(mx - 22, my + 20, 11 * it.n, 7); } }
        const t = target(s.p[api.seat]); if (t) { g.strokeStyle = api.colors[api.seat]; g.lineWidth = 4; rr(g, t[0] * U + 3, t[1] * U + 3, U - 6, U - 12, 8); g.stroke(); }
        [0, 1].sort((a, b) => s.p[a].y - s.p[b].y).forEach(i => { const p = s.p[i], x = sm.to('x' + i, p.x, dt, 22, 2) * U, y = sm.to('y' + i, p.y, dt, 22, 2) * U; critter(g, i, x, y + 24, 1.55, p.dx < 0 ? -1 : 1, s.in[i].x || s.in[i].y ? performance.now() / 90 : 0); if (p.h) item(g, p.h, x + p.dx * 26, y + p.dy * 14 + 2); });
        if (pop) { const a = (performance.now() - pop.at) / 1500; if (a > 1) pop = null; else { g.globalAlpha = 1 - a * a; g.fillStyle = '#12261f'; g.font = '32px Gloock'; const w = g.measureText(pop.t).width; rr(g, 468 - w / 2 - 18, 200 - a * 50, w + 36, 52, 12); g.fill(); g.fillStyle = pop.ok ? '#f2b35b' : '#ef7a5f'; g.fillText(pop.t, 468 - w / 2, 237 - a * 50); g.globalAlpha = 1; } } g.restore();
      }
    };
  }
};
const D = '#17211e';
