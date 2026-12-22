import {BLOCKS} from './data.js';
export const H = 64, SEA = 24, LIMIT = 30000;
const mul = Math.imul, hash = (s, x, y, z) => { let h = mul(x, 374761393) ^ mul(y, 668265263) ^ mul(z, 2147483647) ^ mul(s, 1274126177); h = mul(h ^ h >>> 13, 1274126177); h = mul(h ^ h >>> 16, 2246822519); return (h ^ h >>> 15) >>> 0; };
export const rnd = (s, x, y, z) => hash(s, x, y, z) / 4294967296;
const sm = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
function n2(s, x, z) { const X = Math.floor(x), Z = Math.floor(z), u = sm(x - X), v = sm(z - Z); return mix(mix(rnd(s, X, 0, Z), rnd(s, X + 1, 0, Z), u), mix(rnd(s, X, 0, Z + 1), rnd(s, X + 1, 0, Z + 1), u), v); }
function n3(s, x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z), f = (j, k) => mix(rnd(s, X, Y + j, Z + k), rnd(s, X + 1, Y + j, Z + k), u); return mix(mix(f(0, 0), f(1, 0), v), mix(f(0, 1), f(1, 1), v), w); }
const fbm = (s, x, z) => n2(s, x, z) * .55 + n2(s + 1, x * 2.1, z * 2.1) * .28 + n2(s + 2, x * 4.3, z * 4.3) * .17;
export function land(s, x, z) {
  const c = fbm(s + 10, x / 150, z / 150), hl = fbm(s + 20, x / 46, z / 46), m = n2(s + 30, x / 110, z / 110), t = n2(s + 40, x / 190, z / 190) * .8 + n2(s + 41, x / 40, z / 40) * .2, w = n2(s + 50, x / 150, z / 150) * .8 + n2(s + 51, x / 30, z / 30) * .2;
  let h = 27 + (c - .46) * 44 + (hl - .5) * 13 + Math.max(0, m - .6) * 62 * (hl + .3); h = Math.floor(Math.max(5, Math.min(56, h)));
  return {h, b: t > .62 && w < .55 ? 'desert' : t < .36 ? 'snow' : w > .5 ? 'forest' : 'plains'};
}
export const at = (x, y, z) => y << 8 | z << 4 | x;
export function generate(s, cx, cz) {
  const d = new Uint8Array(256 * H), X0 = cx * 16, Z0 = cz * 16, cols = new Map(), col = (x, z) => { const k = (x + 8) * 40 + z + 8; let q = cols.get(k); if (!q) cols.set(k, q = land(s, X0 + x, Z0 + z)); return q; };
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const {h, b} = col(x, z), wx = X0 + x, wz = Z0 + z, beach = h <= SEA + 1;
    for (let y = 0; y <= Math.max(h, SEA); y++) { let id = 0;
      if (y === 0) id = 14; else if (y > h) id = b === 'snow' && y === SEA ? 16 : 6; else if (y > h - 4) { const top = y === h; id = beach ? (h < SEA - 3 && rnd(s + 7, wx >> 2, 0, wz >> 2) < .35 ? 53 : 5) : b === 'desert' ? 5 : h > 46 ? 3 : b === 'snow' ? (top ? 15 : 2) : top ? 1 : 2; } else id = 3;
      if (id && y > 1 && y <= h && y < (h > SEA + 2 ? h + 1 : h - 5)) { const a = n3(s + 60, wx / 15, y / 10, wz / 15), c = n3(s + 61, wx / 15, y / 10, wz / 15); if (Math.abs(a - .5) < .065 && Math.abs(c - .5) < .075) id = 0; }
      d[at(x, y, z)] = id; }
  }
  const vein = (id, n, lo, hi, size, salt) => { for (let i = 0; i < n; i++) { let x = Math.floor(rnd(s + salt, X0, i, Z0) * 16), z = Math.floor(rnd(s + salt + 1, X0, i, Z0) * 16), y = lo + Math.floor(rnd(s + salt + 2, X0, i, Z0) * (hi - lo)); for (let k = 0; k < size; k++) { if (x >= 0 && x < 16 && z >= 0 && z < 16 && y > 0 && y < H && d[at(x, y, z)] === 3) d[at(x, y, z)] = id; const r = hash(s + salt + 3 + k, X0 + x, y + i * 97, Z0 + z) % 6; if (r < 2) x += r ? 1 : -1; else if (r < 4) y += r & 1 ? 1 : -1; else z += r & 1 ? 1 : -1; } } };
  vein(11, 12, 6, 50, 9, 100); vein(12, 9, 3, 34, 6, 200); vein(13, 3, 2, 14, 5, 300); vein(52, 3, 5, 30, 14, 400);
  const put = (x, y, z, id, force) => { if (x < 0 || z < 0 || x > 15 || z > 15 || y < 1 || y >= H) return; const i = at(x, y, z), o = d[i]; if (o === 0 || force && (BLOCKS[o].leaf || BLOCKS[o].plant)) d[i] = id; };
  for (let z = -3; z < 19; z++) for (let x = -3; x < 19; x++) {
    const {h, b} = col(x, z), wx = X0 + x, wz = Z0 + z; if (h <= SEA + 1 || h > 46) continue; const r = rnd(s + 70, wx, 1, wz), in_ = x >= 0 && z >= 0 && x < 16 && z < 16; if (in_ && !d[at(x, h, z)]) continue; if (!in_ && h > SEA + 2 && Math.abs(n3(s + 60, wx / 15, h / 10, wz / 15) - .5) < .065 && Math.abs(n3(s + 61, wx / 15, h / 10, wz / 15) - .5) < .075) continue;
    const dens = b === 'forest' ? .022 : b === 'snow' ? .012 : b === 'plains' ? .0025 : 0;
    if (r < dens && ![[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1]].some(([a, c]) => rnd(s + 70, wx + a, 1, wz + c) < dens && (a + c < 0 || a > 0 && c < 0))) {
      const q = hash(s + 71, wx, 2, wz);
      if (b === 'snow') { const t = 6 + q % 4; for (let y = 2; y <= t + 1; y++) { const R = y > t ? 0 : y === t ? 1 : (t - y) % 2 ? 2 : 1; for (let a = -R; a <= R; a++) for (let c = -R; c <= R; c++) if (Math.abs(a) + Math.abs(c) <= R + (R > 1 ? 1 : 0)) put(x + a, h + y, z + c, 21, true); } for (let y = 1; y < t; y++) put(x, h + y, z, 20, true); }
      else { const birch = q % 4 === 0, t = 4 + (q >> 4) % 3; for (let y = t - 2; y <= t + 1; y++) { const R = y > t - 1 ? 1 : 2; for (let a = -R; a <= R; a++) for (let c = -R; c <= R; c++) { if (Math.abs(a) === R && Math.abs(c) === R && (y === t + 1 || hash(s + 72, wx + a, y, wz + c) % 2)) continue; put(x + a, h + y, z + c, birch ? 19 : 8, true); } } for (let y = 1; y <= t; y++) put(x, h + y, z, birch ? 18 : 7, true); }
    } else if (in_) { const f = rnd(s + 73, wx, 3, wz), patch = n2(s + 74, wx / 14, wz / 14);
      if (b === 'desert') { if (f < .006) for (let y = 1; y <= 2 + hash(s, wx, 5, wz) % 2; y++) put(x, h + y, z, 17); } else if (b !== 'snow') { if (f < .0009) put(x, h + 1, z, 49); else if (patch > .66 && f < .16) put(x, h + 1, z, 45 + hash(s + 75, wx >> 3, 6, wz >> 3) % 3); else if (b === 'forest' && f < .006) put(x, h + 1, z, 54); else if (f < .13) put(x, h + 1, z, 48); } }
  }
  return d;
}
const key = (cx, cz) => (cx + 2048) * 4096 + cz + 2048;
export class World {
  constructor(seed, edits = () => null) { this.seed = seed; this.edits = edits; this.m = new Map(); }
  chunk(cx, cz) { const k = key(cx, cz); let c = this.m.get(k); if (!c) { if (this.m.size > 900) this.m.clear(); c = generate(this.seed, cx, cz); const e = this.edits(cx, cz); if (e) for (const i in e) c[i] = e[i]; this.m.set(k, c); } return c; }
  has(cx, cz) { return this.m.has(key(cx, cz)); }
  drop(cx, cz) { this.m.delete(key(cx, cz)); }
  get(x, y, z) { return y < 0 ? 14 : y >= H ? 0 : this.chunk(x >> 4, z >> 4)[at(x & 15, y, z & 15)]; }
  set(x, y, z, id) { if (y >= 0 && y < H) this.chunk(x >> 4, z >> 4)[at(x & 15, y, z & 15)] = id; }
  top(x, z) { for (let y = H - 1; y > 0; y--) { const b = BLOCKS[this.get(x, y, z)]; if (b && (b.solid && !b.leaf || b.liquid)) return y; } return 0; }
}
const FULL = [0, 0, 0, 16, 16, 16];
export const bounds = id => BLOCKS[id].box || FULL;
// Moves a box (feet centre x,y,z; width w; height h) and stops it at walls. Climbs `step` high edges.
export function move(world, p, dx, dy, dz, w, h, step = 0) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / .45)), out = {ground: false, wall: false, head: false}; dx /= n; dy /= n; dz /= n; const r = w / 2;
  const hits = (x, y, z) => { for (let by = Math.floor(y); by <= Math.floor(y + h - 1e-7); by++) for (let bz = Math.floor(z - r); bz <= Math.floor(z + r - 1e-7); bz++) for (let bx = Math.floor(x - r); bx <= Math.floor(x + r - 1e-7); bx++) { const id = world.get(bx, by, bz); if (!id || !BLOCKS[id].solid) continue; const b = bounds(id); if (x + r > bx + b[0] / 16 + 1e-7 && x - r < bx + b[3] / 16 - 1e-7 && y + h > by + b[1] / 16 + 1e-7 && y < by + b[4] / 16 - 1e-7 && z + r > bz + b[2] / 16 + 1e-7 && z - r < bz + b[5] / 16 - 1e-7) return [bx, by, bz, b]; } return null; };
  for (let i = 0; i < n; i++) {
    let q = hits(p.x, p.y + dy, p.z); if (!q) p.y += dy; else { let g = 0; while (q && g++ < 4) { if (dy <= 0) { p.y = q[1] + q[3][4] / 16; out.ground = true; } else { p.y = q[1] + q[3][1] / 16 - h; out.head = true; } q = hits(p.x, p.y, p.z); if (dy > 0 || !q) break; } dy = 0; }
    for (const a of ['x', 'z']) { const d = a === 'x' ? dx : dz; if (!d) continue; const t = {x: p.x, y: p.y, z: p.z}; t[a] += d; q = hits(t.x, t.y, t.z); if (!q) { p[a] = t[a]; continue; } const up = q[1] + q[3][4] / 16 - p.y; if (step && up > 0 && up <= step && !hits(t.x, p.y + up + .001, t.z)) { p.y += up + .001; p[a] = t[a]; continue; } p[a] = d > 0 ? q[a === 'x' ? 0 : 2] + q[3][a === 'x' ? 0 : 2] / 16 - r : q[a === 'x' ? 0 : 2] + q[3][a === 'x' ? 3 : 5] / 16 + r; out.wall = true; }
  } return out;
}
export const inBox = (id, bx, by, bz, x, y, z, w, h) => { const b = bounds(id), r = w / 2; return x + r > bx + b[0] / 16 && x - r < bx + b[3] / 16 && y + h > by + b[1] / 16 && y < by + b[4] / 16 && z + r > bz + b[2] / 16 && z - r < bz + b[5] / 16; };
export function rayBox(o, d, lo, hi) { let a = 0, b = 1e9, ax = -1, sg = 0; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return null; continue; } let p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i], s = -1; if (p > q) { [p, q] = [q, p]; s = 1; } if (p > a) { a = p; ax = i; sg = s; } b = Math.min(b, q); if (a > b) return null; } return {t: a, ax, sg}; }
export function ray(world, o, d, max) {
  let x = Math.floor(o[0]), y = Math.floor(o[1]), z = Math.floor(o[2]); const st = d.map(v => v > 0 ? 1 : -1), dl = d.map(v => Math.abs(1 / (v || 1e-9))), c = [x, y, z], nx = d.map((v, i) => (v > 0 ? c[i] + 1 - o[i] : o[i] - c[i]) * dl[i]); let t = 0;
  while (t <= max) { const id = world.get(c[0], c[1], c[2]); if (id && !BLOCKS[id].liquid) { const b = BLOCKS[id].plant ? [2, 0, 2, 14, 13, 14] : bounds(id), h = rayBox(o, d, [0, 1, 2].map(i => c[i] + b[i] / 16), [0, 1, 2].map(i => c[i] + b[i + 3] / 16)); if (h && h.t <= max) { const n = [0, 0, 0]; if (h.ax >= 0) n[h.ax] = h.sg; else n[1] = 1; return {x: c[0], y: c[1], z: c[2], id, n, t: h.t}; } } const i = nx[0] < nx[1] ? (nx[0] < nx[2] ? 0 : 2) : nx[1] < nx[2] ? 1 : 2; t = nx[i]; nx[i] += dl[i]; c[i] += st[i]; } return null;
}
export function spawnPoint(seed) { for (let r = 0; r < 60; r++) for (let k = 0; k < 8; k++) { const x = Math.round([1, 1, 0, -1, -1, -1, 0, 1][k] * r * 12), z = Math.round([0, 1, 1, 1, 0, -1, -1, -1][k] * r * 12), q = land(seed, x, z); if (q.h > SEA + 2 && q.h < 42 && q.b !== 'desert' && q.b !== 'snow') return {x, z}; } return {x: 0, z: 0}; }
