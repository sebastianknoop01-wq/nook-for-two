import {css, canvas, keys, Smooth, rr, pick} from '../kit.js';
import {sheet, oval, dot, block, shape, noise, glow, heart, kisser, buddy, still} from '../art2d.js';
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
    css('kitchen', '.stage canvas.kit{box-shadow:0 26px 60px #000b;border-radius:16px}.stage:has(canvas.kit){background:radial-gradient(ellipse at 50% 40%,#6a3b26,#24140f)}');
    const U = 72, TOP = 152, WW = 13 * U, HH = 7 * U + TOP, cv = canvas(el, WW, HH); cv.el.classList.add('kit');
    const sm = new Smooth(), puffs = [], sparks = [], kiss = kisser(), chopAt = [-9, -9], cuts = {}; let l = '0,0', note = 0, pop = null, hist = '', wash = 0;
    const off = keys((k, w, v) => { const x = (k.right ? 1 : 0) - (k.left ? 1 : 0), y = (k.down ? 1 : 0) - (k.up ? 1 : 0); if (`${x},${y}` !== l) { l = `${x},${y}`; api.send({k: 'in', x, y}); } if (w === 'act' && v) api.send({k: 'use'}); });
    const layers = paint(U, TOP, WW, HH), wait4 = {}, cloud = {w: puffSheet('#ffffff'), d: puffSheet('#2a2220')};
    const item = (g, it, x, y) => {
      if (!it.p) { oval(g, x, y + 13, 17, 5, '#0004'); return food(g, it.i, x, y, 1.15); }
      dish(g, x, y); const has = i => it.p.includes(i);
      if (has('bun') && it.p.length > 1) burger(g, x, y, has);
      else it.p.forEach((i, k) => food(g, i, x + (it.p.length > 1 ? (k % 2 ? 9 : -9) : 0), y - 2 + (it.p.length > 2 ? (k < 2 ? -6 : 6) : 0), it.p.length > 1 ? .75 : 1.05));
    };
    const puff = (x, y, dark, r = 9) => puffs.length < 90 && puffs.push({x: x + Math.random() * 18 - 9, y, r, dark, t: 1, v: 26 + Math.random() * 20, w: Math.random() * 6});
    const spark = (x, y, c, n = 1, up = 90) => { for (let i = 0; i < n && sparks.length < 80; i++) sparks.push({x, y, c, t: 1, vx: Math.random() * 90 - 45, vy: -up * (.4 + Math.random())}); };
    return {
      destroy: off, kiss: seat => kiss.kiss(seat),
      update(s) {
        if (s.note && s.note.id !== note) { note = s.note.id; pop = {t: s.note.t, ok: s.note.ok, at: performance.now()}; if (s.note.ok) wash = 1; api.sfx(s.note.ok ? 'good' : 'bad'); }
        const j = JSON.stringify([s.p[api.seat].h, Object.values(s.c).map(c => c.n)]); if (j !== hist) { if (hist) api.sfx('tap'); hist = j; }
        // a knife comes down whenever a chop lands
        for (const k in s.c) { const n = s.c[k].n || 0; if (n > (cuts[k] || 0)) { const i = s.p.findIndex(q => { const t = target(q); return t && key(t[0], t[1]) === k; }); if (i >= 0) chopAt[i] = performance.now() / 1000; const [x, y] = k.split(',').map(Number); spark(x * U + 36, TOP + y * U + 14, s.c[k].i === 'tomato' ? '#ff6a4a' : s.c[k].i === 'meat' ? '#ef9a90' : '#9fdc6c', 9, 110); } cuts[k] = n; }
        for (const k in cuts) if (!s.c[k]) delete cuts[k];
      },
      frame(s, dt) {
        const g = cv.begin(), now = performance.now() / 1000, calm = still(); g.textAlign = 'left'; g.drawImage(layers.base, 0, 0, WW, HH);
        // customers peeking through the two hatches
        s.orders.forEach((o, i) => { const w = i % 2, X = (w ? 11.5 : 9.5) * U + (i > 1 ? 17 : s.orders.length > 2 + w ? -17 : 0), age = wait4[o.id] = Math.min(1, (wait4[o.id] || 0) + dt * 2.5); g.save(); g.beginPath(); g.rect((w ? 11 : 9) * U - 2, TOP - 58, U + 4, 50); g.clip(); guest(g, sm.to('g' + o.id, X, dt, 7), TOP - 22 + (1 - age) * 50 + Math.sin(now * (o.t / o.m < .25 ? 9 : 2) + o.id) * 1.5, o.id, o.t / o.m, now); g.restore(); });
        g.drawImage(layers.sill, 0, 0, WW, HH);
        if (!calm) for (let i = 0; i < 3; i++) { const a = (now * .35 + i / 3) % 1; g.globalAlpha = .28 * (1 - a); g.drawImage(cloud.w, 560 + Math.sin(a * 5 + i) * 6, 108 - a * 40, 16 + a * 18, 16 + a * 18); g.globalAlpha = 1; }
        // the clock on the wall runs with the shift
        const hand = (1 - s.left / LEN) * 6.283 - 1.571; g.strokeStyle = '#3a2418'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(622, 114); g.lineTo(622 + Math.cos(hand) * 14, 114 + Math.sin(hand) * 14); g.stroke(); dot(g, 622, 114, 2.5, '#c2452f');
        // order tickets on the brass rail
        s.orders.forEach((o, i) => { const f = o.t / o.m, d = DISHES[o.d], x = sm.to('o' + o.id, 14 + i * 230, dt, 8), y = 12 + (1 - (wait4[o.id] || 0)) * -90; g.save(); g.translate(x + 109, y); g.rotate(Math.sin(now * 1.6 + o.id) * .008 + (f < .25 ? Math.sin(now * 28) * .012 : 0)); g.translate(-109, 0); g.fillStyle = '#0006'; g.fillRect(5, 7, 218, 74); g.fillStyle = f < .25 ? '#ffe0d2' : '#fff8e8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(218, 0); g.lineTo(218, 70); for (let k = 0; k < 14; k++) g.lineTo(218 - (k + .5) * 15.57, k % 2 ? 70 : 76); g.lineTo(0, 70); g.fill(); block(g, 96, -9, 26, 16, 4, '#d9b36a'); dot(g, 109, -2, 3, '#7a5a24'); g.fillStyle = '#26352d'; g.font = '700 17px Figtree'; g.fillText(d.n, 12, 24); g.textAlign = 'right'; g.fillStyle = '#9a5f1c'; g.fillText(d.v, 206, 24); g.textAlign = 'left'; d.i.forEach((q, k) => food(g, q, 28 + k * 40, 43, .85)); block(g, 12, 60, 194, 7, 3, '#0000001c'); block(g, 12, 60, Math.max(4, 194 * f), 7, 3, f < .25 ? '#d9533c' : f < .5 ? '#e79a35' : '#4f9a52'); g.restore(); });
        g.save(); g.translate(0, TOP); const mine = target(s.p[api.seat]), pos = s.p.map((p, i) => [sm.to('x' + i, p.x, dt, 22, 2) * U, sm.to('y' + i, p.y, dt, 22, 2) * U]);
        for (let y = 0; y < 7; y++) {
          g.drawImage(layers.rows[y], 0, y * U - 34, WW, U + 40);
          for (const k in s.c) {
            const [cx, cy] = k.split(',').map(Number), it = s.c[k]; if (cy !== y) continue; const mx = cx * U + 36, my = cy * U + 16;
            if (tile(cx, cy) === 'S') {
              const burnt = it.t > BURN, done = it.t >= COOK;
              glow(g, mx, my + 6, 62, burnt ? '#ff4a20' : '#ff9a2e', .75 + Math.sin(now * 13 + cy) * .12);
              for (let n = 0; n < 11; n++) { const a = n / 11 * 6.283, fl = (burnt ? 13 : 9) + Math.sin(now * 17 + n * 2.3) * 3.5, fx = mx + Math.cos(a) * 24, fy = my + 8 + Math.sin(a) * 15; flame(g, fx, fy, fl, n % 2 ? '#ff8a2a' : '#ffc23c', burnt ? '#ff4a20' : '#4fa8ff'); }
              pan(g, mx, my); const sizzle = calm ? 0 : Math.sin(now * 26) * .8; food(g, burnt ? 'burnt' : done ? HOT[it.i] : it.i, mx, my - 2 + sizzle, .98);
              if (burnt) for (const q of [-12, 2, 13]) flame(g, mx + q, my + 2, 17 + Math.sin(now * 19 + q) * 5, '#ff7a20', '#ffd24c');
              if (!calm) { if (Math.random() < dt * (burnt ? 20 : 8)) puff(mx, my - 10, burnt, burnt ? 13 : 10); if (Math.random() < dt * (burnt ? 9 : 5)) spark(mx + Math.random() * 30 - 15, my, burnt ? '#ff7a3c' : '#ffd97a', 1, 70); }
              g.lineWidth = 7; g.strokeStyle = '#120c0acc'; g.beginPath(); g.arc(mx, my, 33, 0, 7); g.stroke(); g.lineWidth = 4.5; g.strokeStyle = burnt ? '#ff5a3c' : done ? (it.t > BURN - 4 && Math.floor(now * 5.5) % 2 ? '#ff5a3c' : '#8fe07a') : '#ffc45c'; g.beginPath(); g.arc(mx, my, 33, -1.57, -1.57 + 6.283 * Math.min(1, it.t / COOK)); g.stroke();
              if (done && !burnt) { block(g, mx - 25, my - 49 + Math.sin(now * 6) * 2, 50, 19, 6, '#2f7d44'); g.fillStyle = '#fff'; g.font = '700 14px Figtree'; g.textAlign = 'center'; g.fillText(it.t > BURN - 4 ? 'Quick!' : 'Ready', mx, my - 35 + Math.sin(now * 6) * 2); g.textAlign = 'left'; }
            } else item(g, it, mx, my);
            if (it.n) { block(g, mx - 26, my + 23, 52, 11, 5, '#14100d'); block(g, mx - 23, my + 26, 11.500 * it.n, 5, 2, '#ffc766'); }
          }
          if (mine && mine[1] === y) { g.strokeStyle = api.colors[api.seat]; g.lineWidth = 5; g.globalAlpha = .75 + Math.sin(now * 5) * .25; g.beginPath(); g.roundRect(mine[0] * U + 3, y * U - 18, U - 6, 68, 11); g.stroke(); g.globalAlpha = 1; }
          [0, 1].filter(i => Math.floor(s.p[i].y) === y).sort((a, b) => s.p[a].y - s.p[b].y).forEach(i => {
            const p = s.p[i], [x, yy] = pos[i], go = s.in[i].x || s.in[i].y, since = now - chopAt[i], face = p.dx < 0 ? -1 : 1;
            buddy(g, i, x, yy + 26, 1.65, face, {t: now, chef: 1, walk: go ? now * 12 : 0, carry: !!p.h, chop: since < .32 ? since / .32 + .01 : 0, kiss: kiss.pose(i)});
            if (go && !calm && Math.random() < dt * 8) puffs.length < 90 && puffs.push({x: x - face * 8, y: yy + 24, r: 4, t: .6, v: 6, w: 0, floor: 1});
            if (p.h) { const bounce = go ? Math.sin(now * 24) * 1.5 : 0; if (p.dy < 0) item(g, p.h, x, yy - 76 + bounce); else item(g, p.h, x + p.dx * 30, yy + (p.dy > 0 ? 16 : 2) + bounce); }
          });
        }
        for (const p of puffs) { p.t -= dt * .8; p.y -= p.v * dt; const r = p.r + (1 - p.t) * 16; g.globalAlpha = Math.max(0, p.t) * (p.dark ? .75 : .5); g.drawImage(p.dark ? cloud.d : cloud.w, p.x + Math.sin(now * 2 + p.w) * 5 - r, p.y - r, r * 2, r * 2); g.globalAlpha = 1; } for (let i = puffs.length; i--;) if (puffs[i].t <= 0) puffs.splice(i, 1);
        for (const p of sparks) { p.t -= dt * 1.9; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; g.globalAlpha = Math.max(0, p.t); dot(g, p.x, p.y, 1.6 + p.t * 1.6, p.c); g.globalAlpha = 1; } for (let i = sparks.length; i--;) if (sparks[i].t <= 0) sparks.splice(i, 1);
        [0, 1].forEach(i => kiss.draw(g, i, pos[i][0], pos[i][1] - 12, s.p[i].dx < 0 ? -1 : 1, 1.3));
        g.restore(); g.drawImage(layers.light, 0, 0, WW, HH); if (wash > 0) { wash -= dt * 1.6; g.fillStyle = `rgba(255,214,120,${Math.max(0, wash) * .16})`; g.fillRect(0, 0, WW, HH); }
        if (pop) { const a = (performance.now() - pop.at) / 1500; if (a > 1) pop = null; else { g.globalAlpha = 1 - a * a; g.font = '34px Gloock'; const w = g.measureText(pop.t).width; block(g, 468 - w / 2 - 20, TOP + 180 - a * 60, w + 40, 56, 14, '#12261f'); g.fillStyle = pop.ok ? '#ffc766' : '#ff8f74'; g.fillText(pop.t, 468 - w / 2, TOP + 219 - a * 60); if (pop.ok) for (const q of [-1, 1]) heart(g, 468 + q * (w / 2 + 34), TOP + 208 - a * 90, 9, '#f2b35b'); g.globalAlpha = 1; } }
      }
    };
  }
};
// ---------- drawing ----------
const orb = (g, x, y, r, a, b) => { const q = g.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); oval(g, x, y, r, r, q); };
const puffSheet = c => sheet(48, 48, g => { for (const [x, y, r, a] of [[24, 24, 22, 'cc'], [17, 28, 13, 'aa'], [31, 19, 14, 'aa']]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c + a); q.addColorStop(1, c + '00'); dot(g, x, y, r, q); } });
const flame = (g, x, y, ht, outer, inner) => { for (const [k, c] of [[1, outer], [.55, inner]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 4.500 * k, y); g.quadraticCurveTo(x - 4 * k, y - ht * k * .6, x, y - ht * k); g.quadraticCurveTo(x + 4 * k, y - ht * k * .6, x + 4.500 * k, y); g.quadraticCurveTo(x, y + 4 * k, x - 4.500 * k, y); g.fill(); } };
function dish(g, x, y) { oval(g, x + 2, y + 9, 28, 17, '#0004'); oval(g, x, y + 3, 27, 19, '#b9ad92'); oval(g, x, y, 27, 19, '#fffdf7'); oval(g, x, y + .5, 20, 13.500, '#e6dcc6'); oval(g, x, y + 1.500, 19, 12, '#f9f3e6'); oval(g, x - 13, y - 9, 8, 3, '#ffffff', -.5); }
function burger(g, x, y, has) {
  let h = y + 8; const bun = (yy, c) => block(g, x - 17, yy, 34, 8, 4, c);
  bun(h - 3, '#c07a32'); bun(h - 5, '#eab56a'); h -= 7;
  if (has('meat*')) { block(g, x - 18, h - 6, 36, 9, 5, '#4a2712'); block(g, x - 17, h - 7, 34, 6, 4, '#8a5028'); h -= 7; }
  if (has('tomato+') || has('tomato*')) { block(g, x - 18, h - 3, 36, 6, 3, '#c73a26'); block(g, x - 15, h - 2.500, 30, 2.500, 1, '#f5806a'); h -= 5; }
  if (has('lettuce+')) { g.fillStyle = '#7fc456'; g.beginPath(); g.moveTo(x - 20, h); for (let k = 0; k <= 8; k++) g.quadraticCurveTo(x - 20 + k * 5 - 2.500, h + (k % 2 ? 7 : -1), x - 20 + k * 5, h + 1); g.lineTo(x + 20, h - 4); g.lineTo(x - 20, h - 4); g.fill(); h -= 4; }
  const q = g.createLinearGradient(0, h - 15, 0, h); q.addColorStop(0, '#f8c47a'); q.addColorStop(1, '#b96f2a'); block(g, x - 18, h - 15, 36, 15, [15, 15, 4, 4], q); for (const [a, b] of [[-8, -9], [-2, -12], [4, -9], [9, -10], [0, -6]]) oval(g, x + a, h + b, 1.800, 1.100, '#fff3d6');
}
function pan(g, x, y) { oval(g, x + 2, y + 9, 27, 17, '#0007'); g.save(); g.translate(x - 22, y + 4); g.rotate(2.75); block(g, 0, -4, 26, 8, 4, '#3a2016'); block(g, 3, -2.500, 18, 3, 1.500, '#7a4a30'); g.restore(); oval(g, x, y + 4, 27, 18, '#7a3a1e'); const q = g.createLinearGradient(x - 26, y - 14, x + 26, y + 14); q.addColorStop(0, '#f6b27a'); q.addColorStop(.5, '#c9713f'); q.addColorStop(1, '#8a4222'); oval(g, x, y, 27, 18, q); oval(g, x, y + 1, 22.500, 14.500, '#2b2320'); oval(g, x - 7, y - 4, 10, 4, '#ffffff1c', -.3); }
function food(g, i, x, y, z = 1) {
  g.save(); g.translate(x, y); g.scale(z, z); const b = i[0], cut = i.endsWith('+'), hot = i.endsWith('*');
  if (i === 'burnt') { orb(g, 0, 0, 13, '#5b4d45', '#171210'); orb(g, -4, -3, 5, '#7a6a60', '#2a2320'); g.fillStyle = '#ff7a3c'; g.fillRect(3, 3, 3, 2); }
  else if (i === 'tomato*') { oval(g, 0, 3, 17, 13, '#c9b48e'); oval(g, 0, 0, 17, 12, '#fdf6e6'); oval(g, 0, 0, 13.5, 9, '#d6452c'); oval(g, -3, -2, 7, 3, '#f0714f'); g.strokeStyle = '#fff3dc'; g.lineWidth = 1.6; g.beginPath(); g.arc(1, 1, 4.5, .3, 4.6); g.stroke(); oval(g, 6, -2, 3, 1.7, '#69a552'); oval(g, 3, -3.5, 2.5, 1.4, '#4f8f41'); }
  else if (b === 'l') { if (cut) for (let k = 0; k < 9; k++) { g.save(); g.rotate(k * 2.4); g.translate(4 + k % 4 * 2.6, 0); oval(g, 0, 0, 5.5, 2.6, ['#5f9f4c', '#8fcf6c', '#b7e48a'][k % 3]); g.restore(); } else { for (let k = 0; k < 7; k++) orb(g, Math.cos(k * .9) * 7.5, Math.sin(k * .9) * 7, 7.5, k % 2 ? '#a5dc7c' : '#86c765', '#4d8b40'); orb(g, 0, -1, 8, '#d6f3a6', '#7dbd5b'); g.strokeStyle = '#e9f8c9'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -5); g.moveTo(0, 2); g.lineTo(4, -2); g.moveTo(0, 2); g.lineTo(-4, -2); g.stroke(); } }
  else if (b === 't') { if (cut) for (const k of [-9, 0, 9]) { oval(g, k, 1.5, 8, 7.5, '#a92f1f'); oval(g, k, 0, 8, 7.5, '#e2533a'); oval(g, k, 0, 5.8, 5.3, '#f58d70'); for (const q of [0, 2.1, 4.2]) oval(g, k + Math.cos(q) * 3, Math.sin(q) * 2.8, 1.4, 1.1, '#ffe0a0'); } else { orb(g, 0, 1, 13, '#ff8b6c', '#b92f1e'); oval(g, -5, -4, 3.2, 2.2, '#ffffff90'); g.fillStyle = '#4c8f43'; for (let k = 0; k < 5; k++) { g.save(); g.translate(0, -10); g.rotate(k * 1.256); rr(g, -1.5, 0, 3, 7, 1.5); g.fill(); g.restore(); } } }
  else if (b === 'm') { if (cut || hot) { const c = hot ? ['#a3673c', '#5d3319', '#3f210f'] : ['#ef9a90', '#c75650', '#9d3b38']; oval(g, 0, 4, 15, 9, c[2]); const q = g.createLinearGradient(0, -9, 0, 9); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); oval(g, 0, 0, 15, 9, q); g.strokeStyle = c[2]; g.lineWidth = 2; if (hot) for (const k of [-6, 0, 6]) { g.beginPath(); g.moveTo(k - 3, 5); g.lineTo(k + 3, -5); g.stroke(); } else for (const [a, d] of [[-6, -2], [2, 2], [6, -3], [-2, 4]]) oval(g, a, d, 1.6, 1, '#ffd2c8'); } else { g.fillStyle = '#8e2f31'; rr(g, -15, -7, 30, 19, 9); g.fill(); g.fillStyle = '#f5ddcf'; rr(g, -15, -10, 30, 19, 9); g.fill(); g.fillStyle = '#d2595a'; rr(g, -12, -7.5, 24, 14, 7); g.fill(); oval(g, 5, -1, 4, 3.4, '#fbf0e6'); oval(g, 5, -1, 2, 1.6, '#d9b8a5'); g.strokeStyle = '#eb9a94'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-9, 2); g.quadraticCurveTo(-5, -4, -1, 0); g.stroke(); } }
  else { g.fillStyle = '#a4652a'; rr(g, -15, 3, 30, 8, 4); g.fill(); g.fillStyle = '#e9b56d'; rr(g, -15, 2, 30, 6, 3); g.fill(); const q = g.createLinearGradient(0, -12, 0, 3); q.addColorStop(0, '#f3bd72'); q.addColorStop(1, '#bd7430'); g.fillStyle = q; rr(g, -15.5, -11, 31, 13, [13, 13, 3, 3]); g.fill(); for (const [a, d] of [[-7, -5], [-2, -8], [3, -5], [8, -6], [0, -3]]) oval(g, a, d, 1.7, 1, '#fff3d6'); }
  g.restore();
}
function guest(g, x, y, id, f, now) {
  const [a, b, ear] = [['#f0c58a', '#c98f4c', 0], ['#d9d4ea', '#a79cc7', 1], ['#f5b6b9', '#d5828a', 2], ['#b9d79a', '#83aa62', 3]][id % 4]; if (ear === 1) for (const q of [-6, 6]) { oval(g, x + q, y - 22, 4, 13, b); oval(g, x + q, y - 21, 2, 9, '#f6c9cf'); } else if (ear === 3) for (const q of [-8, 8]) orb(g, x + q, y - 13, 6, a, b); else for (const q of [-1, 1]) { g.fillStyle = b; g.beginPath(); g.moveTo(x + q * 3, y - 11); g.lineTo(x + q * 13, y - 22); g.lineTo(x + q * 15, y - 5); g.fill(); }
  oval(g, x, y + 22, 19, 14, ['#4f7f8f', '#a8574a', '#5f7d4a', '#8a6296'][id % 4]); orb(g, x, y, 17, a, b); g.fillStyle = '#17211e'; const bl = (now + id) % 3 < .1; for (const q of [-6, 6]) if (bl) g.fillRect(x + q - 2, y - 2, 4, 1.5); else { oval(g, x + q, y - 2, 2, 2.6, '#17211e'); oval(g, x + q + .7, y - 3, .8, .8, '#fff'); } if (ear === 3) for (const q of [-8, 8]) oval(g, x + q, y - 14, 2, 2.5, '#17211e'); oval(g, x, y + 3, 2.2, 1.5, '#5a2f26'); g.strokeStyle = '#17211e'; g.lineWidth = 1.5; g.beginPath(); if (f > .5) g.arc(x, y + 5, 4, .3, 2.84); else if (f > .25) { g.moveTo(x - 4, y + 8.5); g.lineTo(x + 4, y + 8.5); } else g.arc(x, y + 12, 4, 3.5, 5.9); g.stroke(); if (f < .25) { g.lineWidth = 2; g.beginPath(); g.moveTo(x - 10, y - 9); g.lineTo(x - 3, y - 6); g.moveTo(x + 10, y - 9); g.lineTo(x + 3, y - 6); g.stroke(); }
}
// Everything that never moves is painted once, at twice the size, and reused.
function paint(U, TOP, W, HH) {
  const lin = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const base = sheet(W, HH, g => {
    // painted boards above, cream tiles below
    g.fillStyle = lin(g, 0, 92, '#1f3f38', '#2f5e50'); g.fillRect(0, 0, W, 92); for (let x = 0; x < W; x += 52) { g.fillStyle = '#0002'; g.fillRect(x, 0, 2, 92); g.fillStyle = '#ffffff0d'; g.fillRect(x + 2, 0, 2, 92); }
    for (let r = 0; r < 4; r++) for (let x = -1; x < 27; x++) { const X = x * 36 + (r % 2 ? 18 : 0), Y = 90 + r * 16, v = noise(x, r); block(g, X + 1, Y + 1, 34, 14, 3, `hsl(${36 + v * 8} ${48 + v * 14}% ${80 + v * 8}%)`); g.fillStyle = '#ffffff70'; g.fillRect(X + 4, Y + 3, 26, 2); }
    block(g, 0, 87, W, 6, 0, '#7a4a28'); g.fillStyle = '#d9a05e'; g.fillRect(0, 87, W, 2);
    block(g, 6, 7, W - 12, 6, 3, '#b98a3a'); g.fillStyle = '#ffe2a0'; g.fillRect(8, 8, W - 16, 2); for (const x of [10, W - 10]) dot(g, x, 10, 7, '#d9b36a');
    // a shelf of jars
    for (const [x, c, t] of [[30, '#f2b35b', 30], [62, '#c2452f', 24], [92, '#7fae58', 34], [124, '#f6ead4', 22], [154, '#8a5a36', 30], [188, '#e78aa0', 26]]) { block(g, x, 132 - t, 24, t, 5, '#dff3ff66'); block(g, x + 2, 132 - t + 8, 20, t - 10, 4, c); block(g, x + 1, 132 - t - 4, 22, 6, 2, '#8a5a36'); g.fillStyle = '#ffffff88'; g.fillRect(x + 4, 132 - t + 3, 3, t - 8); }
    block(g, 18, 132, 208, 8, 2, '#9a6535'); g.fillStyle = '#0004'; g.fillRect(22, 140, 200, 4);
    // copper pans and a ladle on hooks
    block(g, 244, 96, 136, 4, 2, '#d9b36a');
    for (const [x, k] of [[262, 0], [298, 1], [332, 2], [366, 0]]) { g.strokeStyle = '#d9b36a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 98); g.lineTo(x, 108); g.stroke(); if (k === 0) { block(g, x - 2.500, 106, 5, 20, 2, '#3a2418'); dot(g, x, 136, 12, '#8a4222'); dot(g, x, 135, 10, '#d98550'); oval(g, x - 3, 131, 4, 2.500, '#ffd0a4'); } else if (k === 1) { block(g, x - 2, 108, 4, 28, 2, '#b9c4cc'); dot(g, x, 138, 7, '#8d999f'); } else { block(g, x - 2.500, 106, 5, 16, 2, '#3a2418'); block(g, x - 14, 122, 28, 20, [3, 3, 10, 10], '#c9713f'); g.fillStyle = '#f6b27a'; g.fillRect(x - 11, 124, 5, 14); } }
    // a window onto the night, with herbs on the sill
    block(g, 408, 92, 170, 54, [30, 30, 4, 4], '#7a4a28'); block(g, 414, 97, 158, 46, [26, 26, 2, 2], lin(g, 97, 143, '#0f1b3d', '#3a4a86')); for (let i = 0; i < 22; i++) dot(g, 420 + noise(i) * 146, 101 + noise(i, 2) * 30, .6 + noise(i, 3), '#fff8e0'); dot(g, 448, 114, 10, '#ffe7a3'); dot(g, 453, 111, 9, '#1a2852'); g.fillStyle = '#7a4a28'; g.fillRect(491, 96, 5, 48);
    for (const [x, c] of [[516, '#4f9a4f'], [552, '#6fb258']]) { block(g, x - 10, 130, 20, 16, [2, 2, 8, 8], '#c96f4a'); for (let k = 0; k < 9; k++) oval(g, x + Math.cos(k * 1.9) * 9, 123 + Math.sin(k * 2.7) * 6, 6, 3.500, k % 2 ? c : '#8fce6c', k); }
    block(g, 402, 143, 182, 8, 2, '#9a6535');
    dot(g, 622, 114, 21, '#7a4a28'); dot(g, 622, 114, 17, '#fff8e8'); for (let k = 0; k < 12; k++) dot(g, 622 + Math.cos(k * .524) * 13.500, 114 + Math.sin(k * .524) * 13.500, 1.2, '#3a2418');
    // the two serving hatches
    for (const X of [9 * U, 11 * U]) { block(g, X - 9, TOP - 64, U + 18, 64, 9, '#5a361c'); g.fillStyle = lin(g, TOP - 58, TOP - 8, '#ffc27a', '#d96a50'); g.fillRect(X - 2, TOP - 58, U + 4, 52); glow(g, X + 36, TOP - 48, 34, '#fff0c0'); g.strokeStyle = '#3a2418'; g.lineWidth = 2; g.beginPath(); g.moveTo(X + 58, TOP - 58); g.lineTo(X + 58, TOP - 47); g.stroke(); shape(g, '#3a2418', X + 50, TOP - 40, X + 54, TOP - 48, X + 62, TOP - 48, X + 66, TOP - 40); }
    g.fillStyle = '#0005'; g.fillRect(0, TOP - 5, W, 5);
    // terracotta floor
    for (let y = 0; y < 14; y++) for (let x = 0; x < 26; x++) { const v = noise(x, y), X = x * 36, Y = TOP + y * 36, dark = (x + y) % 2; g.fillStyle = '#7a4a34'; g.fillRect(X, Y, 36, 36); block(g, X + 1.500, Y + 1.500, 33, 33, 4, dark ? `hsl(${18 + v * 7} ${44 + v * 8}% ${54 + v * 5}%)` : `hsl(${28 + v * 6} ${50 + v * 8}% ${65 + v * 5}%)`); g.fillStyle = '#ffffff2e'; g.fillRect(X + 4, Y + 3, 28, 2); g.fillStyle = '#0000001c'; g.fillRect(X + 4, Y + 30, 28, 3); if (v > .83) dot(g, X + 8 + noise(y, x) * 20, Y + 10 + v * 18, 1.500, '#0003'); }
    for (const [x, y, c] of [[3, 3.4, '#b9402f'], [9, 3.4, '#2c6f8c']]) { const X = x * U - 96, Y = TOP + y * U - 56; block(g, X + 3, Y + 6, 192, 112, 56, '#0003'); block(g, X, Y, 192, 112, 56, c); g.strokeStyle = '#f6ead4'; g.lineWidth = 3; g.setLineDash([10, 7]); g.beginPath(); g.roundRect(X + 10, Y + 10, 172, 92, 46); g.stroke(); g.setLineDash([]); heart(g, x * U, TOP + y * U, 17, '#f6ead433'); }
    // shadows thrown by the counters
    MAP.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; if (MAP[y + 1]?.[x] === '.') { g.fillStyle = lin(g, TOP + (y + 1) * U, TOP + (y + 1) * U + 26, '#1a0a0499', '#1a0a0400'); g.fillRect(x * U, TOP + (y + 1) * U, U, 26); } if (r[x + 1] === '.') { const q = g.createLinearGradient((x + 1) * U, 0, (x + 1) * U + 18, 0); q.addColorStop(0, '#1a0a0488'); q.addColorStop(1, '#1a0a0400'); g.fillStyle = q; g.fillRect((x + 1) * U, TOP + y * U, 18, U); } }));
  });
  const sill = sheet(W, HH, g => { for (const X of [9 * U, 11 * U]) { for (let k = 0; k < 6; k++) block(g, X - 12 + k * 16, TOP - 70, 16, 19, [0, 0, 8, 8], k % 2 ? '#fff8e8' : '#d2523f'); g.fillStyle = '#0003'; g.fillRect(X - 9, TOP - 51, U + 18, 3); block(g, X - 12, TOP - 13, U + 24, 9, 4, '#b98150'); g.fillStyle = '#ffffff55'; g.fillRect(X - 10, TOP - 12, U + 20, 2); } });
  // One strip of counters per row, so the chefs can stand in front of and behind them.
  const rows = MAP.map((r, y) => sheet(W, U + 40, g => {
    g.translate(0, 34 - y * U);
    [...r].forEach((c, x) => {
      if (c === '.') return; const X = x * U, Y = y * U, open = MAP[y + 1]?.[x] === '.' || y === 6, lift = y ? 20 : 8, top = Y - lift, deep = (open ? 46 : U - 20) + lift, mx = X + 36, my = Y + 16, stove = c === 'S';
      if (open) {
        g.fillStyle = lin(g, top + deep, Y + U, stove ? '#8e2f28' : '#8a5630', stove ? '#4a1612' : '#4a2a14'); g.fillRect(X, top + deep - 2, U, U - deep + 22);
        if (!stove) { block(g, X + 7, top + deep + 5, U - 14, 18, 3, '#0002'); g.strokeStyle = '#b07a48'; g.lineWidth = 1.500; g.strokeRect(X + 7.500, top + deep + 5.500, U - 15, 17); block(g, mx - 9, top + deep + 11, 18, 4, 2, '#e8c374'); }
        g.fillStyle = '#1a0a0488'; g.fillRect(X, Y + U - 2, U, 4);
      }
      const marble = x === 5 && y > 0 && y < 6, T = stove ? ['#59636a', '#353d42'] : c === 'X' ? ['#8d9aa0', '#5d6a70'] : c === 'V' ? ['#8fd0e6', '#4f98b4'] : marble ? ['#f4ece0', '#d8cbb8'] : ['#e0a766', '#b97a3e'];
      g.fillStyle = lin(g, top, top + deep, T[0], T[1]); g.fillRect(X, top, U, deep);
      if (marble) { g.strokeStyle = '#a8998655'; g.lineWidth = 1.200; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X + noise(k, y) * U, top + noise(y, k) * 30); g.bezierCurveTo(X + 10, top + 30 + k * 8, X + 50, top + 10 + k * 14, X + noise(k + 3, y) * U, top + deep); g.stroke(); } }
      else if (!'SXV'.includes(c)) for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#7a421a22' : '#ffd8a018'; g.fillRect(X + k * 18, top, 18, deep); g.fillStyle = '#5a2e1055'; g.fillRect(X + k * 18, top, 1, deep); }
      g.fillStyle = '#ffffff55'; g.fillRect(X, top, U, 3); if (open) { block(g, X, top + deep - 7, U, 7, 0, stove ? '#aab4ba' : marble ? '#fffaf0' : '#f0bd80'); g.fillStyle = '#0004'; g.fillRect(X, top + deep, U, 3); }
      if (MAP[y]?.[x - 1] === '.') { g.fillStyle = '#ffffff44'; g.fillRect(X, top, 3, deep); } if (r[x + 1] === '.') { g.fillStyle = '#0004'; g.fillRect(X + U - 4, top, 4, deep); }
      if (stove && open) for (const q of [16, 36, 56]) { dot(g, X + q, top + deep + 10, 6, '#3a2a14'); dot(g, X + q, top + deep + 9, 5, '#e8c374'); g.fillStyle = '#5a4520'; g.fillRect(X + q - 1, top + deep + 4, 2, 6); }
      if (BOX[c]) {
        block(g, X + 7, Y - 8, 60, 48, 7, '#0005'); block(g, X + 5, Y - 14, 62, 50, 7, '#8a5426'); block(g, X + 10, Y - 9, 52, 36, 5, '#3f240f');
        for (const [a, b] of [[-15, -9], [2, -11], [16, -7], [-9, 2], [9, 3], [-17, 9], [17, 9], [0, 11]]) food(g, BOX[c], mx + a, my + b - 6, .72);
        for (const q of [20, 29]) { block(g, X + 5, Y + q, 62, 7, 2, '#c08a50'); g.fillStyle = '#ffe0b055'; g.fillRect(X + 7, Y + q + 1, 58, 1.500); } for (const q of [8, 63]) block(g, X + q - 2, Y - 13, 5, 49, 2, '#a96f38');
      }
      if (c === 'C') { block(g, X + 9, Y - 6, 58, 48, 8, '#0004'); block(g, X + 6, Y - 9, 60, 45, 8, '#c99758'); block(g, X + 6, Y - 13, 60, 45, 8, '#f6dcaa'); g.strokeStyle = '#d9b06c'; g.lineWidth = 1.200; for (const k of [-4, 7, 18]) { g.beginPath(); g.moveTo(X + 12, Y + k); g.lineTo(X + 50, Y + k + 2); g.stroke(); } dot(g, X + 13, Y - 6, 2.500, '#8a5426'); shape(g, '#eef3f5', X + 54, Y - 9, X + 62, Y - 4, X + 62, Y + 14, X + 54, Y + 14); block(g, X + 54.500, Y + 14, 7, 15, 3, '#3a2418'); }
      if (stove) { oval(g, mx, my + 6, 31, 21, '#20272b'); oval(g, mx, my + 4, 27, 17, '#111619'); g.strokeStyle = '#99a5ac'; g.lineWidth = 4; for (const k of [0, 1.047, 2.094]) { g.beginPath(); g.moveTo(mx + Math.cos(k) * 28, my + 4 + Math.sin(k) * 17); g.lineTo(mx - Math.cos(k) * 28, my + 4 - Math.sin(k) * 17); g.stroke(); } oval(g, mx, my + 4, 8, 5, '#6b777e'); oval(g, mx, my + 4, 3, 2, '#ff9a2e'); }
      if (c === 'P') for (const k of [10, 5, 0, -5]) dish(g, mx, my + k);
      if (c === 'V') { block(g, X + 7, Y - 11, 58, 46, 10, '#fff8e8'); oval(g, mx, Y + 25, 22, 6, '#a9782c'); g.fillStyle = lin(g, Y + 3, Y + 24, '#ffe49a', '#d99a30'); g.beginPath(); g.arc(mx, Y + 23, 19, Math.PI, 0); g.fill(); dot(g, mx, Y + 2, 4, '#a9782c'); oval(g, mx - 8, Y + 12, 3, 6, '#fff6c8', .5); }
      if (c === 'X') { oval(g, mx + 2, my + 8, 29, 20, '#0005'); oval(g, mx, my + 4, 28, 19, '#6b787e'); oval(g, mx, my, 28, 19, '#c6d0d4'); oval(g, mx, my + 2, 22, 14, '#141a18'); oval(g, mx - 7, my + 6, 8, 4, '#6b8a4a', .4); oval(g, mx + 6, my + 8, 6, 3.500, '#b4552f', -.5); oval(g, mx + 3, my + 1, 5, 2.500, '#e9dfca', .8); }
    });
  }));
  // warm lamplight over the two halves, and a soft dusk at the edges
  const light = sheet(W, HH, g => { for (const [x, y] of [[3, 3], [9, 3]]) glow(g, x * U, TOP + y * U, 300, '#ffc466', .26); for (const X of [9.5 * U, 11.5 * U]) glow(g, X, TOP, 110, '#ffb060', .3); for (const y of [2.3, 3.3, 4.3]) glow(g, 12.5 * U, TOP + y * U, 54, '#ff7a20', .3); const v = g.createRadialGradient(W / 2, HH * .55, 270, W / 2, HH * .55, 640); v.addColorStop(0, 'rgba(30,8,4,0)'); v.addColorStop(1, 'rgba(30,8,4,.55)'); g.fillStyle = v; g.fillRect(0, 88, W, HH); });
  return {base, sill, rows, light};
}
