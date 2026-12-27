import {h, css, isInt} from '../kit.js';
import {pool as view} from '../table/pool.js';
// Eight ball. The table is 200 by 100. Ball 0 is the cue ball, 1 to 7 are plain, 8 is black, 9 to 15 are striped.
export const W = 200, H = 100, R = 2.7, HOLES = [[-1.2, -1.2, 6], [100, -2.4, 5.6], [201.2, -1.2, 6], [-1.2, 101.2, 6], [100, 102.4, 5.6], [201.2, 101.2, 6]], CORNER = 7.4, SIDE = 6.6;
const JAWS = [[0, CORNER], [CORNER, 0], [W, CORNER], [W - CORNER, 0], [0, H - CORNER], [CORNER, H], [W, H - CORNER], [W - CORNER, H], [100 - SIDE, 0], [100 + SIDE, 0], [100 - SIDE, H], [100 + SIDE, H]];
export const kind = i => i === 8 ? 'eight' : i < 8 ? 'plain' : 'stripe', left = (s, seat) => s.grp[seat] ? s.b.filter((b, i) => i && b && kind(i) === s.grp[seat]).length : 7;
const r2 = v => Math.round(v * 100) / 100;
function rack(rand) {
  const plain = [1, 2, 3, 4, 5, 6, 7], stripe = [9, 10, 11, 12, 13, 14, 15], mix = a => a.sort(() => rand() - .5); mix(plain); mix(stripe); const spot = Array(15), at = (r, k) => r * (r + 1) / 2 + k; spot[at(2, 1)] = 8; const flip = rand() < .5; spot[at(4, 0)] = flip ? plain.pop() : stripe.pop(); spot[at(4, 4)] = flip ? stripe.pop() : plain.pop(); const rest = mix([...plain, ...stripe]); for (let i = 0; i < 15; i++) spot[i] ??= rest.pop();
  const b = Array(16).fill(0); b[0] = [50, 50]; for (let r = 0; r < 5; r++) for (let k = 0; k <= r; k++) b[spot[at(r, k)]] = [r2(146 + r * R * 1.742), r2(50 + (k - r / 2) * R * 2.012)]; return b;
}
export const fits = (s, x, y) => x >= R && y >= R && x <= W - R && y <= H - R && s.b.every((b, i) => !i || !b || Math.hypot(b[0] - x, b[1] - y) >= 2 * R + .05);
function free(s, x, y) { for (let r = 0; r < 90; r += 1.5) for (const q of [1, -1]) if (fits(s, x + r * q, y)) return [r2(x + r * q), y]; for (let gy = 5; gy < 96; gy += 5) for (let gx = 5; gx < 196; gx += 5) if (fits(s, gx, gy)) return [gx, gy]; return [x, y]; }
const roll = new WeakMap(); // host only: seconds since the shot
// One small step of everything that is moving.
export function step(s, dt) {
  const {b, v} = s; for (let i = 0; i < 16; i++) { if (!b[i]) continue; const u = v[i], sp = Math.hypot(u[0], u[1]); if (!sp) continue; const k = Math.max(0, sp - (24 + sp * .42) * dt) / sp; u[0] *= k; u[1] *= k; b[i][0] += u[0] * dt; b[i][1] += u[1] * dt; }
  for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) { if (!b[i] || !b[j]) continue; const dx = b[j][0] - b[i][0], dy = b[j][1] - b[i][1]; if (Math.abs(dx) >= 2 * R || Math.abs(dy) >= 2 * R) continue; const d = Math.hypot(dx, dy); if (d >= 2 * R || !d) continue; const nx = dx / d, ny = dy / d, o = (2 * R - d) / 2; b[i][0] -= nx * o; b[i][1] -= ny * o; b[j][0] += nx * o; b[j][1] += ny * o; const rel = (v[i][0] - v[j][0]) * nx + (v[i][1] - v[j][1]) * ny; if (rel <= 0) continue; const p = rel * .975; if (rel > 6) s.hit = (s.hit + 1) % 1e6; v[i][0] -= p * nx; v[i][1] -= p * ny; v[j][0] += p * nx; v[j][1] += p * ny; if (!i && !s.shot.first) { s.shot.first = j; const [ax, ay, sp] = s.shot.spin; v[0][0] += ax * sp; v[0][1] += ay * sp; } }
  for (let i = 0; i < 16; i++) { if (!b[i]) continue; const q = b[i], u = v[i]; if (!u[0] && !u[1] && q[0] > R && q[0] < W - R && q[1] > R && q[1] < H - R) continue; const cy = q[1] < CORNER || q[1] > H - CORNER, cx = q[0] < CORNER || q[0] > W - CORNER || Math.abs(q[0] - 100) < SIDE;
    if (!cy) { if (q[0] < R) { q[0] = R; if (u[0] < 0) u[0] *= -.78; } else if (q[0] > W - R) { q[0] = W - R; if (u[0] > 0) u[0] *= -.78; } } if (!cx) { if (q[1] < R) { q[1] = R; if (u[1] < 0) u[1] *= -.78; } else if (q[1] > H - R) { q[1] = H - R; if (u[1] > 0) u[1] *= -.78; } }
    for (const [x, y] of JAWS) { const dx = q[0] - x, dy = q[1] - y, d = Math.hypot(dx, dy); if (d < R && d) { const nx = dx / d, ny = dy / d; q[0] = x + nx * R; q[1] = y + ny * R; const n = u[0] * nx + u[1] * ny; if (n < 0) { u[0] -= 1.72 * n * nx; u[1] -= 1.72 * n * ny; } } }
    if (HOLES.some(([x, y, r]) => Math.hypot(q[0] - x, q[1] - y) < r) || q[0] < -2 || q[1] < -2 || q[0] > W + 2 || q[1] > H + 2) { b[i] = 0; v[i] = [0, 0]; s.shot.down.push(i); } }
}
function judge(s) {
  const me = s.turn, {first, down, opening} = s.shot, cue = down.includes(0), eight = down.includes(8), open = !s.grp[0], own = i => open ? i && i !== 8 : i !== 8 && kind(i) === s.grp[me], was = s.shot.left, note = k => { s.note = {n: s.note.n + 1, k, by: me}; };
  const foul = cue ? 'cue' : !first ? 'none' : (was === 0 ? first !== 8 : !own(first)) ? 'wrong' : '';
  if (eight) { if (opening) { s.b[8] = free(s, 146, 50); } else { const ok = was === 0 && !foul; s.over = {winner: ok ? me : 1 - me, text: ok ? 'The black went down last, as it should' : 'The black went down too soon'}; return; } }
  const good = down.filter(i => i && i !== 8); if (open && good.length && !foul && !opening) { const k = kind(good[0]); s.grp[me] = k; s.grp[1 - me] = k === 'plain' ? 'stripe' : 'plain'; note('group'); }
  if (foul) { note(foul); s.turn = 1 - me; s.b[0] ||= free(s, 50, 50); s.phase = 'place'; return; } s.phase = 'aim'; if (good.some(i => opening || own(i))) { if (s.note.n === s.shot.n) note('again'); return; } s.turn = 1 - me; if (s.note.n === s.shot.n) note('miss');
}
const num = v => typeof v === 'number' && Number.isFinite(v);
export default {
  create(ctx) { return {turn: ctx.first, b: rack(ctx.rand), v: null, phase: 'aim', grp: [null, null], shot: null, shots: 0, aim: [0, 0], note: {n: 0, k: '', by: 0}, hit: 0}; },
  act(s, a, seat) {
    if (s.over || !a || seat !== s.turn || s.phase === 'roll') return;
    if (a.k === 'aim' && num(a.a) && num(a.p)) s.aim = [Math.round(a.a % 6.2832 * 1e3) / 1e3, r2(Math.max(0, Math.min(1, a.p)))];
    else if (a.k === 'place' && s.phase === 'place' && num(a.x) && num(a.y) && fits(s, a.x, a.y)) { s.b[0] = [r2(a.x), r2(a.y)]; s.phase = 'aim'; }
    else if (a.k === 'shoot' && s.phase === 'aim' && num(a.a) && num(a.p) && a.p > 0) { const p = Math.min(1, a.p), sp = 26 + p ** 1.35 * 400, spin = num(a.s) ? Math.max(-1, Math.min(1, a.s)) : 0; s.v = Array.from({length: 16}, () => [0, 0]); s.v[0] = [Math.cos(a.a) * sp, Math.sin(a.a) * sp]; s.shot = {first: 0, down: [], opening: !s.shots, left: left(s, seat), n: s.note.n, spin: [Math.cos(a.a), Math.sin(a.a), spin * sp * .42]}; s.shots++; s.phase = 'roll'; s.aim = [0, 0]; s.hit++; }
  },
  tick(s, dt) {
    if (s.over || s.phase !== 'roll') return; dt = Math.min(dt, .05); const t = (roll.get(s) || 0) + dt; roll.set(s, t); let top = 0; for (const u of s.v) top = Math.max(top, Math.hypot(u[0], u[1])); const n = Math.max(1, Math.ceil(top * dt / 1.1)); for (let k = 0; k < n; k++) step(s, dt / n);
    s.b = s.b.map(b => b && [r2(b[0]), r2(b[1])]); s.v = s.v.map(u => Math.hypot(u[0], u[1]) < 1.2 ? [0, 0] : [r2(u[0]), r2(u[1])]); if (s.v.some(u => u[0] || u[1]) && t < 30) return; roll.delete(s); s.v = null; judge(s);
  },
  status(s, seat, names) { const who = s.turn === seat ? 'Your' : names[s.turn] + '\u2019s', g = s.grp[seat]; return s.phase === 'roll' ? 'Rolling' : s.phase === 'place' ? (s.turn === seat ? 'Ball in hand. Put the white anywhere' : `${names[s.turn]} places the white`) : `${who} shot` + (g ? `. You are ${left(s, seat) ? (g === 'plain' ? 'solids' : 'stripes') : 'on the black'}` : ''); },
  mount(el, api) { try { return view(el, api); } catch (e) { console.error(e); css('poolflat', '.pool-no{max-width:420px;text-align:center;color:#f6ead4;font-size:18px}'); el.replaceChildren(h('div', {class: 'pool-no'}, 'This game needs 3D graphics (WebGL 2), and this browser has them switched off.')); return {update() {}, frame() {}, destroy() {}}; } }
};
