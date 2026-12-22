// Movement, moving parts and the host's rules for Small Hours. No DOM, so Node can play it.
import {LEVELS} from './levels.js';
export const RAD = .36, TALL = 1.15, G = 24, RUN = 6, FOREVER = 1e9, ARENA = 11;
const TAU = Math.PI * 2, smooth = k => k * k * (3 - 2 * k);
export const on = (s, q, t) => !q || (Array.isArray(q) ? q.every(i => t < (s.o[i] || 0)) : t < (s.o[q] || 0));
export const phase = (s, id, t) => { const h = s.h[id]; return h ? t < h[1] ? h[0] : h[0] + t - h[1] : t; };
// Where a solid is at time t, or null while it isn't there.
export function pose(s, e, t) {
  if (e.on && !on(s, e.on, t)) return null; let {x, y, z} = e;
  if (e.mv) { const k = .5 - .5 * Math.cos(phase(s, e.id, t) / e.mv.per * TAU), m = e.mv.to; x += m[0] * k; y += m[1] * k; z += m[2] * k; }
  if (e.orb) { const a = phase(s, e.id, t) / e.orb.per * TAU; x += Math.sin(a) * e.orb.r; z += -Math.cos(a) * e.orb.r; }
  if (e.lift) { const k = smooth2(e, s.l[e.id] || 0), m = e.lift.to, f = e.lift.from || 0; x += m[0] * k; y += m[1] * k + f; z += m[2] * k; }
  return {x, y, z};
}
const clampV = v => Math.max(-6.5, Math.min(6.5, v));
const smooth2 = (e, k) => e.boat ? k : smooth(k);
// Only the parts of the chapter around the pair are solid.
export const near = s => LEVELS[s.ch].slice(Math.max(0, s.sec - 1), s.sec + 2);
export function solids(s, t) { const out = []; for (const c of near(s)) for (const e of c.solids) { const p = pose(s, e, t); if (p) out.push({e, x: p.x, y: p.y, z: p.z}); } return out; }
// How far a point is outside a solid's footprint, and which way is out.
function gap(q, x, z) {
  const e = q.e, dx = x - q.x, dz = z - q.z; if (e.r) { const d = Math.hypot(dx, dz) || 1e-6; return [d - e.r, dx / d, dz / d]; }
  const ax = Math.abs(dx) - e.w / 2, az = Math.abs(dz) - e.d / 2, sx = Math.sign(dx) || 1, sz = Math.sign(dz) || 1; if (ax > 0 && az > 0) { const d = Math.hypot(ax, az); return [d, sx * ax / d, sz * az / d]; } return ax > az ? [ax, sx, 0] : [az, 0, sz];
}
export const newChar = (x, y, z, yaw = 0) => ({x, y, z, vx: 0, vy: 0, vz: 0, ex: 0, ez: 0, yaw, on: '', from: null, jumps: 0, coyote: 0, buf: 0, dash: 0, dashed: false, flop: 0, inv: 1.5});
export function spawnAt(s, seat, t) {
  const c = LEVELS[s.ch][s.sec], q = s.at[seat] ? c.end : c.at, side = seat ? -1 : 1; if (c.boss) return [side * 1.2 + c.at[0], c.at[1] + .1, c.at[2]];
  if (c.boat && !s.at[seat] && on(s, goId(c), t)) { const e = c.solids.find(k => k.id === c.boat), p = pose(s, e, t); return [p.x + side * .8, p.y + .6, p.z]; } return [q[0] + side * 1.1, q[1] + .1, q[2]];
}
export const goId = c => c.boat.replace('boat', 'go');
// One step of one toy. inp: {x, z, jump, hold, dash, flop}. Returns what happened, for sounds and dust: 'jump','land','dash','flop','die'.
export function step(s, t, c, inp, dt, list = solids(s, t)) {
  const ev = []; c.inv = Math.max(0, c.inv - dt);
  if (c.on) { const q = list.find(k => k.e.id === c.on); if (q && c.from) { const u = 1 / Math.max(dt, .004); c.cx = clampV((q.x - c.from[0]) * u); c.cz = clampV((q.z - c.from[2]) * u); c.x += q.x - c.from[0]; c.y += q.y - c.from[1]; c.z += q.z - c.from[2]; } if (!q) c.on = ''; }
  const L = Math.hypot(inp.x, inp.z), m = L > 1 ? 1 / L : 1, k = Math.min(1, dt * (c.on ? 14 : 7)), flying = c.thrown; if (c.flop <= 0) { c.vx += (inp.x * m * RUN * (flying ? .45 : 1) - c.vx) * k; c.vz += (inp.z * m * RUN * (flying ? .45 : 1) - c.vz) * k; } else { c.vx = c.vz = 0; }
  if (L > .1 && c.flop <= 0) { const a = Math.atan2(inp.x, inp.z); let d = a - c.yaw; d -= Math.round(d / TAU) * TAU; c.yaw += d * Math.min(1, dt * 14); }
  if (inp.jump) c.buf = .13; else c.buf -= dt; c.coyote = c.on ? .1 : c.coyote - dt;
  if (c.buf > 0 && c.flop <= 0) { if (c.coyote > 0) { if (c.on) { c.ex = c.cx || 0; c.ez = c.cz || 0; } c.vy = 8.6; c.jumps = 1; c.on = ''; c.coyote = 0; c.buf = 0; ev.push('jump'); } else if (c.jumps < 2) { c.vy = 7.8; c.jumps = 2; c.buf = 0; ev.push('jump2'); } }
  if (!inp.hold && c.vy > 4.5 && !c.thrown) c.vy = Math.max(4.5, c.vy - 60 * dt);
  if (inp.dash && !c.dash && !c.dashed && c.flop <= 0) { c.dash = .2; c.dashed = !c.on; c.vy = Math.max(c.vy, 1); c.cool = .5; ev.push('dash'); } c.cool = Math.max(0, (c.cool || 0) - dt); let dx = c.vx + c.ex, dz = c.vz + c.ez; if (c.dash) { c.dash = Math.max(0, c.dash - dt); dx = c.ex + Math.sin(c.yaw) * 12; dz = c.ez + Math.cos(c.yaw) * 12; if (!c.dash && c.on) c.dashed = false; }
  if (inp.flop && c.flop <= 0) { c.flop = .28; c.vy = c.on ? 6 : 3; c.on = ''; c.ex = c.ez = 0; ev.push('hop'); }
  if (c.flop > 0) { c.flop -= dt; if (c.flop <= .1) { c.flop = .1; c.vy = -20; } } else if (!c.on) c.vy = Math.max(c.vy - G * dt, -22);
  c.x += dx * dt; c.z += dz * dt; for (let n = 0; n < 2; n++) for (const q of list) { const h = q.e.h; if (c.y > q.y - (c.on ? .34 : .16) || c.y + TALL < q.y - h) continue; const [d, nx, nz] = gap(q, c.x, c.z); if (d < RAD) { c.x += nx * (RAD - d); c.z += nz * (RAD - d); if (c.ex * nx + c.ez * nz < 0) c.ex = c.ez = 0; } }
  const y0 = c.y; c.y += c.vy * dt; if (c.on) c.y = y0; let floor = null; const foot = RAD * .72;
  for (const q of list) { const [d] = gap(q, c.x, c.z); if (d < foot && c.vy <= .01 && y0 >= q.y - (c.on ? .36 : .17) && c.y <= q.y + (c.on ? .3 : 0) && (!floor || q.y > floor.y)) floor = q; else if (d < RAD * .8 && c.vy > 0 && y0 + TALL <= q.y - q.e.h + .1 && c.y + TALL > q.y - q.e.h) { c.vy = 0; c.y = q.y - q.e.h - TALL; } }
  if (floor) { if (!c.on) { ev.push(c.flop > 0 ? 'flop' : 'land'); c.fell = c.vy; } c.flop = 0; c.y = floor.y; c.vy = 0; c.on = floor.e.id; c.from = [floor.x, floor.y, floor.z]; c.jumps = 0; if (!c.dash) c.dashed = false; c.ex = c.ez = 0; c.thrown = false; } else if (c.on) { c.on = ''; c.ex = c.cx || 0; c.ez = c.cz || 0; c.vy = Math.min(0, c.vy); if (!c.jumps) c.jumps = 1, c.coyote = .1; }
  if (c.y < low(s) || !c.inv && hurt(s, t, c)) ev.push('die'); return ev;
}
export const low = s => { const c = LEVELS[s.ch][s.sec]; return Math.min(c.at[1], c.end[1]) - (c.boat ? 2.4 : 7); };
export const launch = (c, v) => { c.vy = v[1]; c.ex = v[0]; c.ez = v[2]; c.vx = c.vz = 0; c.on = ''; c.jumps = 1; c.thrown = true; c.flop = 0; };
export const bob = (s, h, t) => { const a = h.amp * Math.sin((phase(s, h.id, t) + h.off) / h.per * TAU); return [h.x + Math.sin(a) * h.len, h.y - Math.cos(a) * h.len, h.z, a]; };
export const needleUp = (h, t) => { const p = ((t + h.off) / h.per % 1 + 1) % 1; return p < .5 ? Math.sin(p * TAU) : 0; };
export const harmless = (s, h, t) => !!(h.not && on(s, h.not, t) || h.alt && on(s, h.alt, t));
export function hurt(s, t, c) {
  for (const q of near(s)) for (const h of q.hazards) {
    if (harmless(s, h, t)) continue;
    if (h.kind === 'pendulum') { const [x, y, z] = bob(s, h, t); if (Math.hypot(c.x - x, c.y + .55 - y, c.z - z) < h.r + .3) return true; continue; }
    if (h.kind === 'needle' && needleUp(h, t) > .5) continue; if (Math.abs(c.x - h.x) < h.w / 2 + .2 && Math.abs(c.z - h.z) < h.d / 2 + .2 && c.y < h.y + h.h && c.y + TALL > h.y) return true;
  }
  const b = s.b; if (b && b.ph !== 'end') { const C = LEVELS[s.ch][s.sec], d = Math.hypot(c.x - C.end[0], c.z - C.end[2]), y = c.y - C.end[1]; for (const r of b.rings) { const R = (t - r) * 5.4; if (R > 0 && R < ARENA + 1 && Math.abs(d - R) < .4 && y < .5) return true; } for (const [x, z, at] of b.drops) if (t > at && t < at + .35 && Math.hypot(c.x - x, c.z - z) < 1.7 && y < 2.4) return true; }
  return false;
}
// Things that travel, moved the same way on both computers.
export function moveLifts(s, t, l, dt) { for (const c of near(s)) for (const e of c.solids) if (e.lift) { const v = l[e.id] || 0, go = on(s, e.lift.on, t) ? 1 : 0; if (v !== go) l[e.id] = go > v ? Math.min(1, v + e.lift.sp * dt) : Math.max(0, v - e.lift.sp * dt); } }
// The target a player means: nearest to where they look, within reach.
export function aim(s, t, seat, c, dir) {
  let best = null, bs = .72; for (const q of [LEVELS[s.ch][s.sec]]) for (const g of q.targets) { if (!can(s, t, seat, c, g)) continue; const dx = g.x - c.x, dy = g.y - c.y - 1, dz = g.z - c.z, d = Math.hypot(dx, dy, dz) || 1e-6, under = Math.hypot(dx, dz) < 2.4, a = under || g.heart || g.key && d < 6.5 ? .8 : (dx * dir[0] + dz * dir[2]) / (Math.hypot(dx, dz) || 1e-6) * .85 + (dx * dir[0] + dy * dir[1] + dz * dir[2]) / d * .15, left = (s.o[g.id] || 0) - t, v = a - d * .004 - (left > 1.5 ? .16 : 0); if (a > .72 && v > bs - .3 && (!best || v > best.v)) best = {g, v}; } return best?.g || null;
}
export function can(s, t, seat, c, g) {
  if (g.seat !== seat || Math.hypot(g.x - c.x, g.y - c.y, g.z - c.z) > g.range || g.min != null && c.y < LEVELS[s.ch][+g.id[1]].at[1] + g.min) return false;
  if (g.dur === 0 && (s.o[g.id] || 0) > t) return false; if (g.heart) return s.b?.ph === 'open'; if (g.bell != null) return s.b?.ph === 'held' && s.b.bell === g.bell; return true;
}
