import {isInt} from '../kit.js';
import {BLOCKS, ITEMS, RECIPES, ANY, info, isItem, dig_} from '../blocks/data.js';
import {World, LIMIT, H, SEA, at, move, inBox, spawnPoint} from '../blocks/world.js';
import {mount} from '../blocks/view.js';
export const DAY = 900, DUSK = 560, SLOTS = 27;
// Creatures: size, health, speed, what they leave behind.
export const MOBS = [{n: 'Sheep', w: .9, h: 1.15, hp: 8, v: 1.1, drop: [[44, 1, 2], [133, 1, 1]]}, {n: 'Pig', w: .9, h: .9, hp: 8, v: 1.2, drop: [[133, 1, 3]]}, {n: 'Hen', w: .45, h: .7, hp: 4, v: 1.2, drop: [[133, 1, 1]]}, {n: 'Goo', w: .8, h: .7, hp: 10, v: 2.6, bad: 2, drop: [[135, 1, 2]]}, {n: 'Grump', w: .6, h: 1.8, hp: 18, v: 2.9, bad: 3, drop: [[135, 0, 2], [129, 0, 2]]}];
// Host-only working memory, rebuilt from the state when needed.
const mem = new WeakMap();
export const host = s => { let m = mem.get(s); if (!m) mem.set(s, m = {w: new World(s.seed, (x, z) => s['e:' + x + ',' + z]?.b), t: 0, acc: 0, spawn: 0, regen: 0, ai: {}}); return m; };
export function edit(s, x, y, z, id) { const k = `e:${x >> 4},${z >> 4}`, e = s[k] ??= {_v: 0, b: {}}; e.b[at(x & 15, y, z & 15)] = id; e._v++; host(s).w.set(x, y, z, id); }
export function give(inv, id, n) { const max = info(id).one ? 1 : 64; for (let i = 0; i < inv.length && n > 0; i++) if (inv[i] && inv[i][0] === id && inv[i][1] < max) { const k = Math.min(n, max - inv[i][1]); inv[i][1] += k; n -= k; } for (let i = 0; i < inv.length && n > 0; i++) if (!inv[i]) { const k = Math.min(n, max); inv[i] = [id, k]; n -= k; } return n; }
const kinds = k => ANY[k] || [+k];
export const count = (inv, k) => { const l = kinds(k); return inv.reduce((n, q) => n + (q && l.includes(q[0]) ? q[1] : 0), 0); };
const take = (inv, k, n) => { const l = kinds(k); for (let i = inv.length - 1; i >= 0 && n > 0; i--) if (inv[i] && l.includes(inv[i][0])) { const c = Math.min(n, inv[i][1]); inv[i][1] -= c; n -= c; if (!inv[i][1]) inv[i] = 0; } };
export const canMake = (inv, r) => Object.entries(r[2]).every(([k, n]) => count(inv, k) >= n);
export function near(world, p, id, R = 4) { const X = Math.floor(p[0]), Y = Math.floor(p[1]), Z = Math.floor(p[2]); for (let y = Y - 2; y <= Y + 3; y++) for (let z = Z - R; z <= Z + R; z++) for (let x = X - R; x <= X + R; x++) if (world.get(x, y, z) === id) return true; return false; }
const say = (s, to, m) => { s.note = {i: (s.note?.i || 0) + 1, to, m}; };
const stow = (s, seat, id, n) => { const left = give(s['inv' + seat], id, n); if (left && give(s.chest, id, left) < left) say(s, seat, 'Your bag is full, so it went into the shared chest'); };
const night = s => s.time > DUSK, reach = (p, x, y, z, r = 7.5) => Math.hypot(x + .5 - p[0], y + .5 - p[1] - 1.5, z + .5 - p[2]) < r;
const cell = a => isInt(a.x, -LIMIT, LIMIT) && isInt(a.z, -LIMIT, LIMIT) && isInt(a.y, 1, H - 1);
function hurt(s, seat, n, from) { if (s.mode === 'creative' || s.hp[seat] <= 0) return; s.hp[seat] = Math.max(0, s.hp[seat] - n); s.bed[seat] = 0; s.ouch = {i: (s.ouch?.i || 0) + 1, seat, x: from ? from.x : null, z: from ? from.z : null}; if (!s.hp[seat]) say(s, 1 - seat, 'Your partner needs a moment. They will wake up at home.'); }
export default {
  create({rand}) {
    const seed = Math.floor(rand() * 2 ** 30), w = new World(seed), start = spawnPoint(seed); let {x, z} = start;
    // Begin in a clearing: grass underfoot, nothing overhead or in your face, roughly level.
    const clear = (X, Z) => { const g = w.top(X, Z); for (let a = -2; a <= 4; a++) for (let b = -2; b <= 2; b++) { const t = w.top(X + a, Z + b); if (Math.abs(t - g) > 1 || ![1, 15].includes(w.get(X + a, t, Z + b))) return false; for (let k = t + 1; k < t + 12; k++) if (BLOCKS[w.get(X + a, k, Z + b)]?.leaf) return false; } return true; };
    find: for (let r = 0; r < 40; r += 2) for (let k = 0; k < 16; k++) { const X = Math.round(start.x + Math.cos(k * .3927) * r), Z = Math.round(start.z + Math.sin(k * .3927) * r); if (clear(X, Z)) { x = X; z = Z; break find; } }
    const y = w.top(x, z) + 1, bag = () => { const b = Array(SLOTS).fill(0); b[0] = [22, 8]; b[1] = [132, 5]; return b; };
    const pos = i => [x + .5 + i * 2, w.top(x + i * 2, z) + 1, z + .5, i ? 1.57 : -1.57, 0];
    return {seed, time: 60, day: 1, mode: 'survival', calm: false, home: [[x + .5, y, z + .5], [x + 2.5, w.top(x + 2, z) + 1, z + .5]], p: [pos(0), pos(1)], act: [[0, 0], [0, 0]], inv0: bag(), inv1: bag(), chest: Array(SLOTS).fill(0), hp: [20, 20], food: [20, 20], bed: [0, 0], mobs: [], id: 0, tp: null, note: null, ouch: null, made: {}};
  },
  resume(s) { s.mobs = []; s.bed = [0, 0]; s.note = s.ouch = s.tp = null; },
  act(s, a, seat, {names = ['', ''], solo = null} = {}) {
    const inv = s['inv' + seat], P = s.p[seat], free = s.mode === 'creative', m = host(s), w = m.w, held = isInt(a.s, 0, 8) && inv[a.s] ? inv[a.s][0] : 0;
    if (a.k === 'mode') { if (['survival', 'creative'].includes(a.v)) s.mode = a.v; return; } if (a.k === 'calm') { s.calm = !s.calm; if (s.calm) s.mobs = s.mobs.filter(q => q.t < 3); return; }
    if (a.k === 'respawn') { if (s.hp[seat] <= 0) { s.hp[seat] = 20; s.food[seat] = Math.max(s.food[seat], 10); const h = s.home[seat]; s.tp = {i: (s.tp?.i || 0) + 1, seat, to: h}; s.p[seat] = [...h, 0, 0]; } return; }
    if (s.hp[seat] <= 0) return;
    switch (a.k) {
      case 'p': { const v = a.v; if (!Array.isArray(v) || v.length !== 5 || !v.every(Number.isFinite) || Math.abs(v[0]) > LIMIT || Math.abs(v[2]) > LIMIT || v[1] < -30 || v[1] > 200) return; if (s.bed[seat] && Math.hypot(v[0] - P[0], v[2] - P[2]) > .3) s.bed[seat] = 0; s.p[seat] = v.map(q => Math.round(q * 1000) / 1000); s.act[seat] = [held, a.w ? 1 : 0]; break; }
      case 'dig': { if (!cell(a) || !reach(P, a.x, a.y, a.z)) return; const id = w.get(a.x, a.y, a.z), b = BLOCKS[id]; if (!id || b.liquid || id === 14) return;
        edit(s, a.x, a.y, a.z, 0); if (!free) { const {ok} = dig_(id, held); if (ok) { if (b.leaf) { const r = (a.x * 7 + a.y * 13 + a.z * 29 + s.time) % 9; if (r === 0 || r === 9) stow(s, seat, 132, 1); } else if (b.drop !== 0) stow(s, seat, b.drop || id, id === 11 ? 2 : 1); } }
        if (b.door) for (const d of [-1, 1]) { const y = a.y + d; if (y > 0 && y < H && BLOCKS[w.get(a.x, y, a.z)]?.door) { edit(s, a.x, y, a.z, 0); break; } }
        if (a.y < H - 1) { const u = w.get(a.x, a.y + 1, a.z), U = BLOCKS[u]; if (U && (U.plant || u === 22)) { edit(s, a.x, a.y + 1, a.z, 0); if (!free && U.drop !== 0) stow(s, seat, u, 1); } } break; }
      case 'put': { if (!cell(a) || !reach(P, a.x, a.y, a.z) || !held || held > 127) return; let id = held; const B = BLOCKS[id], old = w.get(a.x, a.y, a.z), O = BLOCKS[old]; if (old && !O.liquid && !O.replace) return; if (id === 27) { if (Math.abs(Math.sin(P[3])) > .7) id = 28; if (a.y >= H - 1 || w.get(a.x, a.y + 1, a.z)) return; }
        const under = BLOCKS[w.get(a.x, a.y - 1, a.z)]; if (B.plant && !under?.solid) return; if (id === 22 && ![[0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].some(([x, y, z]) => BLOCKS[w.get(a.x + x, a.y + y, a.z + z)]?.solid)) return;
        if (BLOCKS[id].solid) for (const y of id > 26 && id < 29 ? [a.y, a.y + 1] : [a.y]) { if (s.p.some((q, i) => s.hp[i] > 0 && (solo === null || i === solo) && inBox(id, a.x, y, a.z, q[0], q[1] + .02, q[2], .56, 1.7)) || s.mobs.some(q => inBox(id, a.x, y, a.z, q.x, q.y + .02, q.z, MOBS[q.t].w, MOBS[q.t].h))) return; }
        edit(s, a.x, a.y, a.z, id); if (id === 27 || id === 28) edit(s, a.x, a.y + 1, a.z, id); if (!free && !--inv[a.s][1]) inv[a.s] = 0; break; }
      case 'use': { if (!cell(a) || !reach(P, a.x, a.y, a.z)) return; const id = w.get(a.x, a.y, a.z), d = BLOCKS[id]?.door; if (d) { for (const y of [a.y - 1, a.y, a.y + 1]) if (y > 0 && y < H && w.get(a.x, y, a.z) === id) edit(s, a.x, y, a.z, d); } else if (id === 26) { s.home[seat] = [P[0], P[1], P[2]]; if (!night(s)) return say(s, seat, 'This is home now. You can sleep here after dark.'); s.bed[seat] = 1; if (s.bed[1 - seat] || solo !== null) { s.time = 30; s.day++; s.bed = [0, 0]; s.hp = s.hp.map(v => v > 0 ? 20 : 0); s.mobs = s.mobs.filter(q => q.t < 3); say(s, 2, solo === null ? 'Good morning, you two' : 'Good morning'); } else say(s, 1 - seat, `${names[seat]} is in bed. Sleep too and it will be morning.`); } break; }
      case 'make': { const r = RECIPES[a.i]; if (!isInt(a.i, 0, RECIPES.length - 1) || !canMake(inv, r)) return; if (r[3] && !near(w, P, r[3] === 'table' ? 23 : 24)) return; for (const [k, n] of Object.entries(r[2])) take(inv, k, n); stow(s, seat, r[0], r[1]); s.made[r[0]] = 1; break; }
      case 'pick': if (free && isItem(a.id) && isInt(a.s, 0, 8)) inv[a.s] = [a.id, info(a.id).one ? 1 : 64]; break;
      case 'swap': { const A = a.f === 'c' ? s.chest : inv, B = a.g === 'c' ? s.chest : inv; if (!isInt(a.a, 0, SLOTS - 1) || !isInt(a.b, 0, SLOTS - 1) || A === B && a.a === a.b) return; if ((A === s.chest || B === s.chest) && !near(w, P, 25, 6)) return; const x = A[a.a], y = B[a.b]; if (x && y && x[0] === y[0] && !info(x[0]).one) { const k = Math.min(x[1], 64 - y[1]); y[1] += k; x[1] -= k; if (!x[1]) A[a.a] = 0; } else { A[a.a] = y; B[a.b] = x; } break; }
      case 'give': { const o = s.p[1 - seat]; if (!held) return; if (Math.hypot(o[0] - P[0], o[1] - P[1], o[2] - P[2]) > 8) return say(s, seat, 'Stand closer to hand something over'); const n = a.all ? inv[a.s][1] : 1, left = give(s['inv' + (1 - seat)], held, n); inv[a.s][1] -= n - left; if (!inv[a.s][1]) inv[a.s] = 0; if (left < n) say(s, 1 - seat, `${names[seat]} gave you ${n - left} ${info(held).name.toLowerCase()}`); break; }
      case 'eat': { const f = ITEMS[held]?.food; if (!f || s.food[seat] >= 20 && s.hp[seat] >= 20) return; s.food[seat] = Math.min(20, s.food[seat] + f); s.hp[seat] = Math.min(20, s.hp[seat] + Math.ceil(f / 3)); if (!--inv[a.s][1]) inv[a.s] = 0; break; }
      case 'fall': if (isInt(a.n, 1, 40)) hurt(s, seat, a.n); break;
      case 'tp': if (s.hp[1 - seat] > 0) { const o = s.p[1 - seat]; s.tp = {i: (s.tp?.i || 0) + 1, seat, to: [o[0], o[1] + .1, o[2]]}; s.p[seat] = [o[0], o[1], o[2], P[3], 0]; } break;
      case 'hit': { const q = s.mobs.find(o => o.i === a.i); if (!q || Math.hypot(q.x - P[0], q.y - P[1], q.z - P[2]) > 6) return; const M = MOBS[q.t], n = free ? 50 : ITEMS[held]?.dmg || 1, d = Math.hypot(q.x - P[0], q.z - P[2]) || 1; q.hp -= n; q.f = (q.f || 0) + 1; const b = m.ai[q.i] ??= {}; b.kx = (q.x - P[0]) / d * 7; b.kz = (q.z - P[2]) / d * 7; b.vy = 5; b.run = 3; if (q.hp <= 0) { s.mobs = s.mobs.filter(o => o !== q); delete m.ai[q.i]; for (const [id, lo, hi] of M.drop) { const c = lo + (q.i + s.time) % (hi - lo + 1); if (c) stow(s, seat, id, c); } } break; }
    }
  },
  tick(s, dt, {rand, solo = null}) {
    const m = host(s); m.t += dt; m.acc += dt; m.spawn += dt; m.regen += dt;
    if (m.t >= 1) { m.t -= 1; if (++s.time >= DAY) { s.time = 0; s.day++; } if (s.mode !== 'creative') { m.hungry = (m.hungry || 0) + 1; if (m.hungry >= 45) { m.hungry = 0; s.food = s.food.map((f, i) => s.hp[i] > 0 && (solo === null || i === solo) ? Math.max(0, f - 1) : f); } } }
    if (m.regen >= 4) { m.regen = 0; s.hp = s.hp.map((h, i) => h <= 0 ? 0 : s.food[i] > 6 ? Math.min(20, h + 1) : s.food[i] === 0 && h > 6 ? h - 1 : h); }
    if (m.spawn >= 1.5) { m.spawn = 0; const tame = s.mobs.filter(q => q.t < 3).length, bad = s.mobs.length - tame, i = solo ?? Math.floor(rand() * 2), P = s.p[i], an = rand() * 6.283, cave = P[1] < SEA - 2, D = cave ? 9 + rand() * 9 : 18 + rand() * 14, x = Math.floor(P[0] + Math.cos(an) * D), z = Math.floor(P[2] + Math.sin(an) * D), others = s.p.every((q, j) => solo !== null && j !== solo || Math.hypot(q[0] - x, q[2] - z) > 8); let t = -1, y = 0;
      if (s.hp[i] > 0 && others) { const top = m.w.top(x, z), g = m.w.get(x, top, z); if (tame < 9 && !night(s) && [1, 15].includes(g)) { t = Math.floor(rand() * 3); y = top + 1; } else if (!s.calm && s.mode !== 'creative' && bad < 6) { if (cave) { for (let k = Math.floor(P[1]) + 3; k > Math.max(1, P[1] - 5); k--) if (!m.w.get(x, k, z) && !m.w.get(x, k + 1, z) && BLOCKS[m.w.get(x, k - 1, z)]?.solid && !near(m.w, [x, k, z], 22, 5)) { t = 3 + Math.floor(rand() * 2); y = k; break; } } else if (night(s) && BLOCKS[g]?.solid && !near(m.w, [x, top, z], 22, 6) && !near(m.w, [x, top, z], 36, 6)) { t = 3 + Math.floor(rand() * 2); y = top + 1; } } }
      if (t >= 0) s.mobs = [...s.mobs, {i: ++s.id, t, x: x + .5, y, z: z + .5, r: 0, hp: MOBS[t].hp, f: 0}];
      s.mobs = s.mobs.filter(q => { const k = s.p.some(p => Math.hypot(p[0] - q.x, p[2] - q.z) < 64) && q.y > -5; if (!k) delete m.ai[q.i]; return k; });
      if (!night(s)) s.mobs = s.mobs.filter(q => q.t < 3 || q.y < m.w.top(Math.floor(q.x), Math.floor(q.z)) - 2); }
    if (m.acc < .05) return; const h = Math.min(m.acc, .1); m.acc = 0;
    for (const q of s.mobs) { const M = MOBS[q.t], b = m.ai[q.i] ??= {}; b.vy ??= 0; b.wait = (b.wait || 0) - h; b.cool = (b.cool || 0) - h; b.run = Math.max(0, (b.run || 0) - h); let sp = 0, foe = -1, fd = 18;
      if (M.bad) s.p.forEach((p, i) => { const d = Math.hypot(p[0] - q.x, p[1] - q.y, p[2] - q.z); if (s.hp[i] > 0 && (solo === null || i === solo) && !s.bed[i] && d < fd) { fd = d; foe = i; } });
      if (foe >= 0) { const p = s.p[foe]; b.a = Math.atan2(p[0] - q.x, p[2] - q.z); sp = fd > .9 ? M.v : 0; if (fd < 1.5 && b.cool <= 0 && Math.abs(p[1] - q.y) < 1.5) { b.cool = 1.1; hurt(s, foe, M.bad, q); } } else if (b.wait <= 0) { b.wait = 2 + rand() * 5; b.go = rand() < .55; b.a = rand() * 6.283; } else if (b.go) sp = M.v; if (b.run && !M.bad) sp = M.v * 3;
      const F = m.w.get(Math.floor(q.x), Math.floor(q.y + .3), Math.floor(q.z)), wet = BLOCKS[F]?.liquid; if (q.t === 3 && !b.air && sp) { b.vy = 6.5; }
      const kx = b.kx || 0, kz = b.kz || 0; b.kx = kx * .8; b.kz = kz * .8; b.vy = wet ? Math.min(b.vy + 12 * h, 2) : Math.max(b.vy - 24 * h, -20); const o = {x: q.x, y: q.y, z: q.z}; const c = move(m.w, o, (Math.sin(b.a || 0) * sp + kx) * h, b.vy * h, (Math.cos(b.a || 0) * sp + kz) * h, M.w, M.h, .6); if (c.ground) b.vy = 0; b.air = !c.ground; if (c.wall && sp && c.ground) b.vy = 8.2;
      q.x = Math.round(o.x * 100) / 100; q.y = Math.round(o.y * 100) / 100; q.z = Math.round(o.z * 100) / 100; if (sp) q.r = Math.round((b.a || 0) * 100) / 100; }
  },
  status(s, seat, n) { return s.bed[seat] ? `Waiting for ${n[1 - seat]} to go to bed` : `Day ${s.day}, ${s.time < 150 ? 'morning' : s.time < 420 ? 'daytime' : s.time < DUSK ? 'evening' : 'night'}${s.mode === 'creative' ? ', creative' : ''}`; },
  mount
};

