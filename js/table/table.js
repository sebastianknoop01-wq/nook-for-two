// A lit wooden table for board games. The board is drawn in 3D; the buttons people press lie invisibly on top of it, tilted to match.
import {h, css} from '../kit.js';
import {GL, M4, Shape, rgb, norm, cross} from '../hours/gl.js';
export {M4, Shape, rgb};
export const at = M4.at, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const MOODS = {
  candle: {sun: [-.55, 1, .3], sunC: [1.55, 1.13, .72], ambU: [.33, .3, .32], ambD: [.17, .11, .08], top: [.05, .04, .05], hor: [.2, .12, .07], low: [.05, .03, .02], fog: .006},
  lamp: {sun: [-.4, 1, .45], sunC: [1.75, 1.42, 1.02], ambU: [.36, .36, .38], ambD: [.18, .14, .11], top: [.1, .09, .09], hor: [.3, .22, .15], low: [.07, .05, .04], fog: .005},
  day: {sun: [-.5, 1, .5], sunC: [1.75, 1.6, 1.32], ambU: [.5, .58, .68], ambD: [.27, .25, .2], top: [.36, .58, .82], hor: [.78, .84, .84], low: [.4, .42, .34], fog: .004},
  night: {sun: [.4, 1, -.2], sunC: [.62, .74, 1.15], ambU: [.2, .25, .4], ambD: [.08, .08, .13], top: [.01, .02, .06], hor: [.06, .08, .17], low: [.02, .02, .04], fog: .006}
};
// ---------- shapes the kit does not have ----------
// Turned on a lathe with a smooth profile, bottom to top: [radius, height, 1 = sharp corner].
export function spin(s, m, pts, col, mat = 'lacquer', n = 32) {
  const runs = [[pts[0]]]; for (let i = 1; i < pts.length; i++) { runs.at(-1).push(pts[i]); if (pts[i][2] && i < pts.length - 1) runs.push([pts[i]]); }
  for (const r of runs) { const P = i => r[Math.max(0, Math.min(r.length - 1, i))], N = (r.length - 1) * (r.length > 2 ? 5 : 1), cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), f = v => { const q = v * (r.length - 1), i = Math.min(r.length - 2, Math.floor(q)), t = q - i; return [0, 1].map(k => cr(P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k], t)); };
    s.grid(n, N, (u, v) => { const [x, y] = f(v), a = f(Math.max(0, v - .01)), b = f(Math.min(1, v + .01)), dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1, w = u * Math.PI * 2, c = Math.cos(w), q = Math.sin(w), R = Math.max(0, x); return [c * R, y, q * R, c * dy / l, -dr / l, q * dy / l]; }, m, col, mat); } return s;
}
// A flat rectangle facing up, for painted pictures.
export const sheet = (s, w, d, y = 0, col = '#ffffff', mat = 'matte') => s.grid(1, 1, (u, v) => [(u - .5) * w, y, (v - .5) * d, 0, 1, 0], M4.id(), col, mat);
// A square plate with a round hole, standing up, facing +z.
export const holed = (s, m, size, r, z, col, mat, side = 1) => s.grid(36, 1, (u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), k = size / 2 / Math.max(Math.abs(c), Math.abs(q)), R = v ? k : r; return [c * R, q * R, z, 0, 0, side]; }, m, col, mat);
export function die(s, col = '#fbf4e6', pip = '#2a2118') { s.box(M4.id(), 1, 1, 1, col, 'lacquer', .17); const F = {1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [1, -1], [-1, 1]], 5: [[-1, -1], [1, 1], [1, -1], [-1, 1], [0, 0]], 6: [[-1, -1], [1, 1], [1, -1], [-1, 1], [-1, 0], [1, 0]]}, W = {1: (a, b) => [a, .5, b], 6: (a, b) => [a, -.5, b], 2: (a, b) => [a, b, .5], 5: (a, b) => [a, b, -.5], 3: (a, b) => [.5, a, b], 4: (a, b) => [-.5, a, b]}; for (const v in F) for (const [a, b] of F[v]) { const [x, y, z] = W[v](a * .25, b * .25), ax = [x, y, z].findIndex(q => Math.abs(q) === .5), sc = [.095, .095, .095]; sc[ax] = .02; s.ball(at(x, y, z, {sx: sc[0], sy: sc[1], sz: sc[2]}), pip, 'lacquer', 10); } return s; }
// Turns a die so that a number is on top.
export const DIE = {1: {}, 6: {rx: Math.PI}, 2: {rx: -Math.PI / 2}, 5: {rx: Math.PI / 2}, 3: {rz: Math.PI / 2}, 4: {rz: -Math.PI / 2}};
// ---------- painted surfaces ----------
export function paper(w, hh, f) { const c = document.createElement('canvas'); c.width = w; c.height = hh; f(c.getContext('2d'), w, hh); return c; }
const mixHex = (a, b, k) => { const p = q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join()})`; };
export function grain(g, x, y, w, hh, col, seed = 1, dark = .34) {
  g.save(); g.beginPath(); g.rect(x, y, w, hh); g.clip(); g.fillStyle = mixHex(col, '#000000', rnd(seed) * .16); g.fillRect(x, y, w, hh); const n = Math.max(8, hh / 3.2 | 0);
  for (let i = 0; i < n; i++) { const Y = y + (i + rnd(seed + i)) / n * hh, a = rnd(seed * 3 + i * 7), am = hh * .05 * (a - .3); g.strokeStyle = a > .5 ? `rgba(20,8,0,${dark * (.2 + rnd(i + seed * 5) * .6)})` : `rgba(255,225,180,${dark * .32 * rnd(i * 3 + seed)})`; g.lineWidth = .6 + rnd(i * 9 + seed) * hh * .02; g.beginPath(); for (let k = 0; k <= 12; k++) { const X = x + w * k / 12, q = Y + Math.sin(k * .7 + a * 9 + seed) * am + Math.sin(k * .23 + seed * 3) * hh * .04; k ? g.lineTo(X, q) : g.moveTo(X, q); } g.stroke(); }
  if (rnd(seed * 17) > .72) { const X = x + w * (.2 + rnd(seed * 5) * .6), Y = y + hh * (.3 + rnd(seed * 7) * .4), r = hh * .13; for (let i = 5; i > 0; i--) { g.strokeStyle = `rgba(20,8,0,${dark * .7})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(X, Y, r * i * .34, r * i * .2, 0, 0, 7); g.stroke(); } } g.restore();
}
const planks = col => paper(1024, 1024, (g, w, H) => { const n = 5; for (let i = 0; i < n; i++) { const y = i * H / n, cut = 160 + rnd(i * 3 + 2) * 700; grain(g, 0, y, cut, H / n, col, i * 7 + 3); grain(g, cut, y, w - cut, H / n, col, i * 7 + 5); g.fillStyle = 'rgba(12,5,0,.75)'; g.fillRect(0, y, w, 2.5); g.fillRect(cut, y, 2.5, H / n); g.fillStyle = 'rgba(255,220,170,.12)'; g.fillRect(0, y + 2.5, w, 2); } });
// ---------- things that lie about ----------
const PROPS = {
  candle(s) { spin(s, at(0, 0, 0), [[0, .02], [.62, .02, 1], [.7, .12], [.66, .2, 1], [.44, .13], [.36, .1, 1]], '#c89a4a', 'metal'); spin(s, at(0, 0, 0), [[.3, .1], [.33, .3], [.3, 1.5], [.31, 1.72], [.25, 1.8], [.1, 1.72], [0, 1.7]], '#f7ead0', 'wax'); s.tube(M4.id(), [[.27, 1.7, .1], [.33, 1.4, .13], [.34, 1.1, .12], [.33, .95, .12]], [.05, .06, .06, .075], '#f7ead0', 'wax'); s.tube(M4.id(), [[0, 1.68, 0], [.01, 1.8, 0], [.04, 1.9, 0]], .022, '#2a1c12', 'matte', 5); },
  tealight(s) { spin(s, at(0, 0, 0), [[0, .01], [.36, .01, 1], [.38, .3, 1], [.35, .3, 1], [.34, .2]], '#cfd3d6', 'metal'); spin(s, at(0, 0, 0), [[.34, .22], [.1, .2], [0, .19]], '#f7ead0', 'wax'); },
  mug(s, c = '#e8dcc6') { spin(s, at(0, 0, 0), [[0, .02], [.5, .02, 1], [.58, .1], [.62, .6], [.62, 1.1], [.64, 1.16], [.6, 1.18], [.56, 1.1], [.55, .8]], c, 'lacquer'); s.torus(at(.72, .62, 0, {rx: Math.PI / 2, sx: 1, sz: 1.25}), .24, .07, c, 'lacquer', 24, 10); spin(s, at(0, 0, 0), [[.57, .98], [0, .98]], '#5a2f16', 'lacquer'); s.torus(at(0, .4, 0), .625, .028, '#ef7a5f', 'lacquer', 40, 6); },
  mugblue(s) { PROPS.mug(s, '#4d7f92'); },
  plate(s) { spin(s, at(0, 0, 0), [[0, .03], [.7, .03, 1], [1.15, .16], [1.2, .2], [1.12, .2], [.72, .08], [0, .07]], '#f1e8d6', 'lacquer', 44); [[-.3, .1, .2], [.35, .1, -.15], [0, .1, .5], [.02, .3, .08]].forEach(([x, y, z], i) => { spin(s, at(x, y, z, {ry: i, rx: i === 3 ? .25 : 0}), [[0, 0], [.3, .01], [.36, .08], [.3, .16], [0, .18]], '#c68a4c', 'stone', 20); for (let k = 0; k < 5; k++) s.ball(at(x + (rnd(i * 5 + k) - .5) * .42, y + .17, z + (rnd(i * 7 + k * 3) - .5) * .42, {sx: .055, sy: .035, sz: .055}), '#3a1d10', 'lacquer', 8); }); },
  plant(s) { spin(s, at(0, 0, 0), [[0, .02], [.42, .02, 1], [.55, .7], [.62, .72], [.62, .86, 1], [.52, .86], [.5, .74]], '#c06a45', 'stone'); spin(s, at(0, 0, 0), [[.52, .76], [0, .8]], '#3a2417', 'ground'); for (let i = 0; i < 13; i++) s.petal(at(0, .76, 0, {ry: i * 2.4, rx: -.55 - (i % 4) * .2}), .34, 1.25 - (i % 3) * .2, .25, i % 2 ? '#5f9a4e' : '#477f45'); },
  book(s) { [['#a8473d', .34, 0, 2.3], ['#2f6a72', .3, .13, 2.1]].reduce((y, [c, t, a, w]) => { s.box(at(0, y + t / 2, 0, {ry: a}), w, t, 1.6, c, 'cloth', .05); s.box(at(.04, y + t / 2, .02, {ry: a}), w - .04, t * .7, 1.55, '#efe3c6', 'paper', .02); return y + t; }, 0); },
  match(s) { s.box(at(0, .14, 0), 1, .28, .62, '#c9473a', 'paper', .03); s.box(at(0, .14, 0), .9, .2, .64, '#efe3c6', 'paper', .02); s.box(at(.2, .02, .7, {ry: .5}), .8, .05, .05, '#e6c99a', 'wood', .01); s.ball(at(.55, .03, .51, {s: .055}), '#b8352c', 'matte', 8); },
  acorn(s) { spin(s, at(0, 0, 0), [[0, 0], [.16, .1], [.2, .28], [.16, .36]], '#c08a4c', 'polish', 16); spin(s, at(0, 0, 0), [[.23, .32], [.2, .46], [.06, .52], [.03, .62], [0, .62]], '#7a5230', 'stone', 16); }
};
const WICK = {candle: 2.06, tealight: .42};
// ---------- the table ----------
export class Table {
  // o: {w, d, h: size of what must fit, pitch, fov, left/right/top/bottom: pixels to keep clear, wood, mood, props: [[name, x, z, turn, size]], lights, mat: [w, d, colour, edge], draw(dt) -> true while moving}
  constructor(el, o) {
    css('table3d', `.t3{position:relative;width:100%;height:100%;overflow:hidden}.t3>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.t3-layer{position:absolute;inset:0;overflow:hidden;pointer-events:none}.t3-lay{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:auto}.t3-lay.grid{gap:0}.t3-lay .cell,.t3-lay button{background:none;border:0}.t3-ui{position:absolute;z-index:2}.t3-bar{position:absolute;z-index:3;right:14px;bottom:14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end;color:#f6ead4;font-weight:600}.t3-bar.box{padding:8px;border-radius:14px;background:#0e1f19e6;border:1px solid #f6ead42e}.t3-bar.mid{right:auto;left:50%;transform:translateX(-50%);justify-content:center;max-width:94%}.t3 .cell:focus-visible{outline:.06em solid var(--lamp);outline-offset:-4px}`);
    this.o = {w: 8, d: 8, h: 1, pitch: .92, fov: .46, left: 0, right: 0, top: 14, bottom: 14, wood: '#6a4429', mood: 'candle', props: [], ...o}; this.cv = h('canvas'); this.layer = h('div', {class: 't3-layer'}); this.el = h('div', {class: 't3'}, this.cv, this.layer); el.append(this.el);
    try { this.R = new GL(this.cv); } catch (e) { this.el.remove(); throw e; }
    this.M = {}; this.P = {}; this.lays = []; this.bits = []; this.puffs = []; this.buf = new Float32Array(8 * 900); this.t = Math.random() * 50; this.idle = 1; this.up = .8; this.zoom = calm() ? 1 : 1.28; this.th = {...MOODS[this.o.mood], ...this.o.light}; this.v = {}; this.love = 0;
  }
  // ---------- drawing ----------
  mesh(k, f) { return this.M[k] ||= (() => { const s = new Shape(); f(s); return this.R.mesh(s); })(); }
  picture(k, w, hh, f, again) { if (!this.P[k] || again) this.P[k] = this.R.picture(paper(w, hh, f), this.P[k]); return this.P[k]; }
  add(m, k, o) { this.R.add(m, k, o); }
  // A painted top, w by d in size, lying at height y.
  face(k, w, d, y, tex, o = {}) { this.add(this.mesh('face' + k, s => sheet(s, w, d, 0, '#ffffff', o.mat || 'matte')), at(o.x || 0, y, o.z || 0, {ry: o.ry || 0}), {tex: {t: tex, m: [1 / w, 1 / d, .5, .5]}, ...(o.tint ? {tint: o.tint} : {})}); }
  bit(x, y, z, vx, vy, vz, t, r, col, g = 0) { if (this.bits.length < 850) this.bits.push({x, y, z, vx, vy, vz, t, m: t, r, c: Array.isArray(col) ? col : rgb(col), g}); this.wake(t); }
  burst(x, y, z, n, col, v = 3, t = .8, r = .16, g = 5) { if (calm()) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.random(), k = v * (.35 + Math.random() * .65); this.bit(x, y, z, Math.cos(a) * k * (1 - b * .5), b * k * 1.3, Math.sin(a) * k * (1 - b * .5), t * (.6 + Math.random() * .6), r * (.6 + Math.random() * .8), Array.isArray(col) ? col[i % col.length] : col, g); } }
  puff(x, y, z, r = .2, t = 1.2, c = [.06, .06, .07], v = [.25, .9, .1]) { if (!calm() && this.puffs.length < 60) this.puffs.push({x, y, z, r, t, m: t, c, vx: v[0] * (.6 + Math.random() * .8), vy: v[1] * (.7 + Math.random() * .6), vz: v[2] + (Math.random() - .5) * .2}); }
  wake(t = .3) { this.up = Math.max(this.up, t); }
  // Eases a named number towards a target.
  to(k, v, dt, rate = 12) { const a = this.v[k]; if (a === undefined) return this.v[k] = v; const n = a + (v - a) * Math.min(1, dt * rate); if (Math.abs(n - v) > 1e-3) this.wake(.1); return this.v[k] = Math.abs(n - v) < 1e-3 ? v : n; }
  // ---------- camera ----------
  fit() {
    const {o} = this, W = this.cv.clientWidth, H = this.cv.clientHeight; if (!W || !H) return false; this.W = W; this.H = H; o.resize?.(W, H, W < H * .9); const as = W / H, tf = Math.tan(o.fov / 2), narrow = W < 700, p = narrow ? Math.min(1.35, o.pitch + .22) : o.pitch, F = [0, -Math.sin(p), -Math.cos(p)], U = [0, Math.cos(p), -Math.sin(p)], L = narrow ? 0 : o.left, Rr = narrow ? 0 : o.right, B = narrow ? (o.under ?? o.bottom) : o.bottom, x0 = -1 + 2 * L / W, x1 = 1 - 2 * Rr / W, y0 = -1 + 2 * B / H, y1 = 1 - 2 * o.top / H, pts = []; for (const x of [-o.w / 2, o.w / 2]) for (const z of [-o.d / 2, o.d / 2]) for (const y of [o.y0 || 0, o.h]) pts.push([x, y, z]);
    let d = 20, tx = 0, tu = 0; for (let k = 0; k < 24; k++) { let a = 9, b = -9, c = 9, e = -9; for (const [x, y, z] of pts) { const q = [x - tx, y - tu * U[1], z - tu * U[2]], zz = d + q[1] * F[1] + q[2] * F[2], X = q[0] / (zz * tf * as), Y = (q[1] * U[1] + q[2] * U[2]) / (zz * tf); a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); e = Math.max(e, Y); } const s = Math.max((b - a) / (x1 - x0), (e - c) / (y1 - y0)); d *= 1 + (s - 1) * .8; tx += ((a + b) / 2 - (x0 + x1) / 2) * d * tf * as * .8; tu += ((c + e) / 2 - (y0 + y1) / 2) * d * tf * .8; }
    this.cam = {d, tx, tu, F, U, tf, as}; this.aim(); return true;
  }
  // Changes the size of the board or the mood while a game is running.
  look(o) { Object.assign(this.o, o); this.th = {...MOODS[this.o.mood], ...this.o.light}; this.foc = null; this.fit(); this.wake(1); }
  // Puts the camera over one spot instead of over the whole board.
  follow(x, z, d) { const {F, as} = this.cam, D = this.D = d * this.zoom; this.foc = [x, 0, z]; this.eye = [x - F[0] * D, -F[1] * D, z - F[2] * D]; this.vp = M4.mul(M4.persp(this.o.fov, as, .12, 260), M4.look(this.eye, F)); }
  // A free camera, for games that drive about on the table.
  chase(eye, F, focus) { this.eye = eye; this.F = F; this.foc = focus; this.vp = M4.mul(M4.persp(this.o.fov, this.W / this.H, .12, 260), M4.look(eye, F)); }
  aim() { const {d, tx, tu, F, U, as} = this.cam, D = d * this.zoom, T = [tx, tu * U[1], tu * U[2]]; this.D = D; this.eye = [T[0] - F[0] * D, T[1] - F[1] * D, T[2] - F[2] * D]; this.vp = M4.mul(M4.persp(this.o.fov, as, .12, 260), M4.look(this.eye, F)); for (const l of this.lays) this.lay(l); }
  // Lays an element on the board. a: {w, d: size on the board, x, y, z: centre, px: pixels per unit, wall: stands upright}
  put(el, a) { el.classList.add('t3-lay'); this.layer.append(el); const l = {el, a: {x: 0, y: 0, z: 0, px: 64, ...a}}; if (a.over) { el.addEventListener('pointerover', e => { a.over(e.target.closest('.cell,button')); this.wake(); }); el.addEventListener('pointerleave', () => { a.over(null); this.wake(); }); } Object.assign(el.style, {width: l.a.w * l.a.px + 'px', height: l.a.d * l.a.px + 'px'}); this.lays.push(l); if (this.cam) this.lay(l); return el; }
  lay({el, a}) { const m = this.vp, {W, H} = this, k = 1 / a.px, col = (x, y, z, w) => { const X = m[0] * x + m[4] * y + m[8] * z + m[12] * w, Y = m[1] * x + m[5] * y + m[9] * z + m[13] * w, Q = m[3] * x + m[7] * y + m[11] * z + m[15] * w; return [(X * .5 + Q * .5) * W, (Q * .5 - Y * .5) * H, 0, Q]; }; const u = col(k, 0, 0, 0), v = a.wall ? col(0, -k, 0, 0) : col(0, 0, k, 0), o = a.wall ? col(a.x - a.w / 2, a.y + a.d / 2, a.z, 1) : col(a.x - a.w / 2, a.y, a.z - a.d / 2, 1), s = 1 / o[3]; el.style.transform = `matrix3d(${[...u, ...v, 0, 0, 1, 0, ...o].map(q => +(q * s).toFixed(7)).join()})`; }
  // Where on the board (at height y) the mouse points.
  pick(e, y = 0) { const r = this.cv.getBoundingClientRect(), {tf, as, F, U} = this.cam, X = ((e.clientX - r.left) / r.width * 2 - 1) * tf * as, Y = (1 - (e.clientY - r.top) / r.height * 2) * tf, d = [X, F[1] + U[1] * Y, F[2] + U[2] * Y], k = (y - this.eye[1]) / d[1]; return {x: this.eye[0] + d[0] * k, z: this.eye[2] + d[2] * k}; }
  spot(x, y, z) { const m = this.vp; if (!m) return [0, 0]; const q = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / q * .5 + .5) * this.W, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / q * .5) * this.H]; }
  // ---------- every frame ----------
  frame(dt) {
    const {R, o} = this; if (R.g.isContextLost()) return; this.t += dt; if ((this.cv.clientWidth !== this.W || this.cv.clientHeight !== this.H) && !this.fit() || !this.cam) return; if (this.zoom > 1) { this.zoom = 1 + (this.zoom - 1) * Math.max(0, 1 - dt * 5.5); if (this.zoom < 1.0008) this.zoom = 1; this.aim(); this.wake(.1); }
    this.up -= dt; this.idle += dt; if (this.up <= 0 && this.idle < 1 / (o.rest || 18)) return; const step = Math.min(.05, this.idle), {t} = this; this.idle = 0; const lights = this.lit = []; if (o.draw(step, t)) this.wake(.12);
    this.love = Math.max(0, this.love - step * .4);
    if (!o.bare) { this.add(this.mesh('top', s => sheet(s, 90, 90, 0, '#ffffff', 'polish')), at(0, -.001, 0), {tex: {t: this.P.top ||= R.picture(planks(o.wood)), m: [1 / 17, 1 / 17, .31, .17]}}); if (o.mat) { const [w, d, c, e] = o.mat; this.add(this.mesh('mat', s => { s.box(at(0, .03, 0), w, .06, d, c, 'cloth', .03); s.box(at(0, .028, 0), w + .5, .05, d + .5, e || c, 'cloth', .02); }), M4.id()); } }
    if (o.wall) { const z = -11, c = ['#ffd08a', '#ff9d7a', '#ffe6b0', '#f7b2c0']; this.add(this.mesh('wall', s => { s.grid(1, 1, (u, v) => [(u - .5) * 90, v * 40 - 1, z - 3, 0, 0, 1], M4.id(), o.wallc || '#33574c', 'matte'); }), M4.id(), {ghost: 1}); this.add(this.mesh('fairy', s => { for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 1.9 + r, k = ((x + r * 3) / 9.5) % 1; s.ball(at(x, (o.wall > 1 ? o.wall : 11.4) - r * (o.wall > 1 ? 1.5 : 2.7) - Math.sin(((k + 1) % 1) * Math.PI) * 1.6, z, {s: .15}), c[(i + r) % 4], 'glow', 8); } }), M4.id(), {ghost: 1, tint: [.9, .9, .9]}); }
    for (const [k, x, z, ry = 0, s = 1] of o.props) { this.add(this.mesh('p' + k, PROPS[k]), at(x, 0, z, {ry, s})); if (WICK[k]) this.flame(x, WICK[k] * s, z, s, lights); }
    if (this.puffs.length) { this.wake(.1); this.puffs = this.puffs.filter(p => (p.t -= step) > 0); for (const p of this.puffs) { p.x += p.vx * step; p.y += p.vy * step; p.z += p.vz * step; const k = 1 - p.t / p.m, s = p.r * (.4 + k * 1.3) * (k > .6 ? (1 - k) / .4 : 1); this.add(this.mesh('puff', q => q.ball(M4.id(), '#ffffff', 'matte', 10)), at(p.x, p.y, p.z, {s}), {tint: p.c}); } }
    let n = 0; this.bits = this.bits.filter(b => (b.t -= step) > 0); for (const b of this.bits) { b.vy -= b.g * step; b.x += b.vx * step; b.y += b.vy * step; b.z += b.vz * step; if (b.y < .05 && b.vy < 0 && b.g > 0) { b.vy *= -.4; b.y = .05; } if (n >= 900) break; const k = b.t / b.m; this.buf.set([b.x, b.y, b.z, b.r * (.5 + k * .5), b.c[0] * 2, b.c[1] * 2, b.c[2] * 2, Math.min(1, k * 1.6)], n++ * 8); }
    const {d} = this.cam, c = {eye: this.eye, F: this.F || this.cam.F, fov: o.fov, focus: this.foc || [this.cam.tx, 0, 0], reach: o.reach || Math.max(o.w, o.d) * .72 + 3, th: this.th, lights, t, pts: this.buf, np: n, aor: o.aor || .55, dof: o.dof === 0 ? null : [this.D, (o.d / 2 + o.h) * Math.cos(this.o.pitch) + .8 + (o.near || 0), d * .4]}; R.draw(c);
  }
  flame(x, y, z, s, lights = this.lit) { const t = this.t + x, k = calm() ? 1 : 1 + Math.sin(t * 9.1) * .05 + Math.sin(t * 5.3 + 1) * .07 + Math.sin(t * 17) * .03, w = this.love; this.add(this.mesh('flame', q => { spin(q, M4.id(), [[0, -.14], [.085, 0], [.075, .14], [.03, .32], [0, .44]], '#ffb347', 'glow', 14); }), at(x + Math.sin(t * 3.1) * .015 + .03 * s, y, z, {sx: s * (2 - k), sy: s * k, sz: s * (2 - k), rz: Math.sin(t * 2.3) * .06}), {ghost: 1, tint: w ? [1, 1 - w * .55, 1 + w * 1.6] : [1, 1, 1]}); lights.push([x, y + .5, z, 11 * Math.sqrt(s), [1.9 * k * s, (1.0 - w * .4) * k * s, (.42 + w * .5) * k * s]]); }
  // A kiss makes the flames blush and hearts of light drift over the table.
  kiss() { this.love = 1; this.wake(2.6); if (calm()) return; for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, r = .16, x = 16 * Math.sin(a) ** 3 * r, y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * r; this.bit(x * .3, 1.4, 0, x * .75, .5, -y * .75, 1.9, .34, i % 3 ? '#ff5f7a' : '#ffc0a0', .1); } }
  view(v) { return {...v, frame: (s, dt) => { v.frame?.(s, dt); this.frame(dt); }, kiss: () => { v.kiss ? v.kiss() : this.kiss(); }, destroy: () => { v.destroy?.(); this.R.end(); this.el.remove(); }}; }
}
// Pieces that remember where they stood, so a changed board turns into moves, arrivals and captures.
export class Men {
  constructor(T, pos, o = {}) { this.T = T; this.pos = pos; this.o = {drop: 3.4, hop: .9, time: .42, ...o}; this.L = []; this.was = null; }
  sync(cells, kind = v => v) {
    const now = cells.map(v => kind(v) || ''); const first = !this.was, was = this.was || now.map(() => ''); this.was = now; if (first) { now.forEach((k, i) => { if (k) this.come(k, i, this.o.quick ? 0 : i % 11 * .03 + (i / now.length) * .35); }); return this.T.wake(1.4); }
    const gone = [], come = []; now.forEach((k, i) => { if (k !== was[i]) { if (was[i]) gone.push(i); if (k) come.push(i); } }); if (!gone.length && !come.length) return; this.T.wake(1);
    const man = i => this.L.find(m => m.i === i && !m.out); const free = gone.map(i => ({i, m: man(i), k: was[i]})).filter(g => g.m); for (const g of free) g.m.i = -1;
    for (const i of come) { let g = free.filter(g => !g.used && this.same(g.k, now[i])).sort((a, b) => this.far(a.i, i) - this.far(b.i, i))[0]; const swap = free.find(g => g.i === i && !g.used); if (g && !(swap && this.o.turn)) { g.used = 1; const m = g.m, [x, z] = this.pos(i); Object.assign(m, {i, k: now[i], fx: m.x, fz: m.z, fy: m.y, tx: x, tz: z, t: 0, d: this.o.time * (this.o.far ? .7 + this.far(g.i, i) * .09 : 1), wait: 0, mode: 'move'}); } else if (swap && this.o.turn) { swap.used = 1; Object.assign(swap.m, {i, k: now[i], old: swap.k, mode: 'turn', t: 0, d: .5, wait: this.o.turn(i)}); } else this.come(now[i], i, 0); }
    for (const g of free) if (!g.used) Object.assign(g.m, {mode: 'out', out: 1, t: 0, d: .5, wait: this.o.time * .75, fx: g.m.x, fz: g.m.z});
  }
  same(a, b) { return this.o.same ? this.o.same(a, b) : a === b; }
  far(a, b) { const p = this.pos(a), q = this.pos(b); return Math.hypot(p[0] - q[0], p[1] - q[1]); }
  come(k, i, wait) { const [x, z] = this.pos(i); this.L.push({k, i, x, z, y: this.o.drop, tx: x, tz: z, t: 0, d: .32 + this.o.drop * .03, wait, mode: 'drop', turn: rnd(i + 3) * 6.283}); }
  step(dt, land) {
    let busy = false; this.L = this.L.filter(m => { if (m.wait > 0) { m.wait -= dt; busy = true; if (m.mode === 'drop') m.hide = 1; return true; } m.hide = 0; if (!m.mode) return true; busy = true; m.t = Math.min(1, m.t + dt / (calm() ? .01 : m.d)); const k = m.t;
      if (m.mode === 'move') { const e = ease(k); m.x = lerp(m.fx, m.tx, e); m.z = lerp(m.fz, m.tz, e); m.y = Math.sin(k * Math.PI) * this.o.hop; } else if (m.mode === 'drop') { m.y = k < .72 ? this.o.drop * (1 - (k / .72) ** 2) : Math.sin((k - .72) / .28 * Math.PI) * this.o.drop * .035; if (k >= .72 && !m.hit) { m.hit = 1; land?.(m); } } else if (m.mode === 'out') { m.y = ease(k) * 2.4; m.s = 1 - ease(k); m.spin = k * 3; }
      if (k === 1) { if (m.mode === 'out') return false; if (m.mode === 'move') land?.(m); m.mode = ''; m.y = 0; m.x = m.tx; m.z = m.tz; } return true; }); return busy;
  }
}
// Little signs laid on a board: tile, dot, ring, box or halo, in any colour.
const SIGN = {tile: s => sheet(s, .96, .96, 0, '#ffffff', 'lacquer'), dot: s => s.ball(at(0, 0, 0, {sx: .17, sy: .05, sz: .17}), '#ffffff', 'glow', 16), ring: s => s.torus(at(0, 0, 0, {sy: .6}), .43, .035, '#ffffff', 'glow', 36, 6), box: s => { for (const q of [-1, 1]) { s.box(at(q * .465, 0, 0), .05, .035, .98, '#ffffff', 'glow', .01); s.box(at(0, 0, q * .465), .98, .035, .05, '#ffffff', 'glow', .01); } }};
export const mark = (T, k, x, y, z, c, s = 1) => T.add(T.mesh('sign' + k, SIGN[k]), at(x, y, z, {s}), {ghost: 1, tint: Array.isArray(c) ? c : rgb(c)});
// A bevelled board with a painted top. Returns the height of the top.
export function slab(T, k, w, d, hh, col, top, o = {}) { const W = o.rim ?? .5; T.add(T.mesh('slab' + k, s => { s.box(at(0, hh / 2, 0), w + W * 2, hh, d + W * 2, col, o.mat || 'polish', Math.min(.12, hh / 3)); if (o.trim) for (const q of [-1, 1]) { s.box(at(q * (w / 2 + .05), hh + .005, 0), .05, .02, d + .15, o.trim, 'metal', .006); s.box(at(0, hh + .005, q * (d / 2 + .05)), w + .15, .02, .05, o.trim, 'metal', .006); } }), at(o.x || 0, 0, o.z || 0)); if (top) T.face(k, w, d, hh + .012, top, {mat: o.top || 'polish', x: o.x, z: o.z}); return hh; }
// A puffed-up heart lying flat.
export const heart = (s, m, r, t, col, mat = 'lacquer') => s.grid(40, 6, (u, v) => { const a = u * Math.PI * 2, x = 16 * Math.sin(a) ** 3 / 17, z = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17, k = Math.sin(v * Math.PI / 2), e = Math.cos(v * Math.PI / 2); return [x * k * r, e * t, z * k * r, x * k * .8, e + .15, z * k * .8]; }, m, col, mat);
// Uses the 3D view where the browser can, and the flat one where it cannot.
export const on3d = (view, flat) => (el, api) => { try { return view(el, api); } catch (e) { if (!/webgl2/.test(e.message)) console.error(e); el.replaceChildren(); return flat(el, api); } };

// Name plates for the two players: set(seat, words, isTheirTurn).
export function plates(api, words = ['', '']) {
  css('t3plates', `.t3-plates{position:absolute;z-index:2;left:14px;top:14px;display:flex;flex-direction:column;gap:8px;pointer-events:none}.t3-plate{display:flex;align-items:center;gap:10px;padding:8px 14px 8px 10px;border-radius:12px;background:#0e1f19d9;border:1px solid #f6ead422;color:#f6ead4;font-weight:600;box-shadow:0 6px 18px #0005;transition:border-color .25s,box-shadow .25s}.t3-plate i{width:14px;height:14px;border-radius:50%;background:var(--c);box-shadow:inset 0 -3px 4px #0005,inset 0 2px 2px #fff6}.t3-plate b{font-size:20px;font-variant-numeric:tabular-nums;margin-left:auto;padding-left:8px}.t3-plate.on{border-color:var(--c);box-shadow:0 0 0 1px var(--c),0 6px 18px #0006}@media(max-width:700px){.t3-plates{flex-direction:row;left:8px;right:8px;top:8px}.t3-plate{flex:1;padding:6px 10px;font-size:14px;min-width:0}}`);
  const p = [0, 1].map(i => { const b = h('b', {}, words[i]); return {b, e: h('div', {class: 't3-plate', style: {'--c': api.colors[i]}}, h('i'), h('span', {}, i === api.seat ? 'You' : api.names[i]), b)}; });
  return {el: h('div', {class: 't3-plates'}, p[1 - api.seat].e, p[api.seat].e), set(i, text, on) { if (p[i].b.textContent !== String(text)) p[i].b.textContent = text; p[i].e.classList.toggle('on', !!on); }};
}
