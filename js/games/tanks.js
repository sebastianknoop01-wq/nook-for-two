// Tiny Tanks. The host moves everything; players only say which way to drive, where to aim and when to fire.
import {on3d} from '../table/table.js';
import {tanks} from '../table/tanks.js';

export const HW = 10, HD = 6, TR = .5, SR = .13, SPEED = 3.1, SHOT = 8.5, COOL = .4, SHELLS = 3, MINES = 2, BLAST = 1.5, WIN = 5, START = [[-8.6, 0], [8.6, 0]];
// Each arena is drawn for one half and turned round for the other: [kind, x, z, width, depth].
// Books are solid. Blocks and biscuits break.
const half = [
  {name: 'The reading corner', list: [['book', -4, -1.6, 1, 4.2], ['block', -4, 1.6, 1, 1], ['block', 0, -1, 1, 1], ['block', 0, -2, 1, 1], ['biscuit', -1.6, 4, 1, 1]]},
  {name: 'The biscuit tin', list: [['book', -2.6, -3, 3.4, 1], ['biscuit', -1, -.9, 1, 1], ['biscuit', -1, .2, 1, 1], ['block', -5.6, 1.6, 1, 1], ['block', -5.6, 2.7, 1, 1]]},
  {name: 'Block towers', list: [['book', 0, -4.4, 1, 3.2], ['block', -3, -.5, 1, 1], ['block', -3, .5, 1, 1], ['block', -3, 1.5, 1, 1], ['block', -6, -3, 1, 1], ['biscuit', -.55, 0, 1, 1]]},
  {name: 'The zigzag', list: [['book', -5.2, 2.6, 1, 3.6], ['book', -1.9, -1.4, 1, 4], ['block', -3.6, -3, 1, 1], ['biscuit', -1.9, 3.4, 1, 1]]},
  {name: 'Two forts', list: [['book', -6.6, -2.2, 2.6, 1], ['book', -6.6, 2.2, 2.6, 1], ['block', -5.8, -.5, 1, 1], ['block', -5.8, .5, 1, 1], ['biscuit', -1, -3.6, 1, 1], ['biscuit', -1, -2.6, 1, 1], ['book', -1.4, 1.2, 1, 2.4]]}
];
export const ARENAS = half.map(a => ({name: a.name, walls: a.list.flatMap(([k, x, z, w, d]) => x === 0 && z === 0 ? [{k, x, z, w, d}] : [{k, x, z, w, d}, {k, x: -x || 0, z: -z || 0, w, d}])}));

const r3 = v => Math.round(v * 1000) / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turnTo = (a, b, max) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return r3(a + clamp(d, -max, max)); };
export const standing = s => ARENAS[s.arena].walls.map((w, i) => ({...w, i})).filter(w => !s.broken.includes(w.i));
const hits = (x, z, r, w) => { const dx = x - clamp(x, w.x - w.w / 2, w.x + w.w / 2), dz = z - clamp(z, w.z - w.d / 2, w.z + w.d / 2); return dx * dx + dz * dz < r * r; };
export const blocked = (walls, x, z, r) => Math.abs(x) > HW - r || Math.abs(z) > HD - r || walls.some(w => hits(x, z, r, w));
// Pushes a circle out of the walls so tanks slide along them.
function push(walls, t) {
  t.x = clamp(t.x, -HW + TR, HW - TR); t.z = clamp(t.z, -HD + TR, HD - TR);
  for (const w of walls) {
    const cx = clamp(t.x, w.x - w.w / 2, w.x + w.w / 2), cz = clamp(t.z, w.z - w.d / 2, w.z + w.d / 2), dx = t.x - cx, dz = t.z - cz, d = Math.hypot(dx, dz);
    if (d >= TR) continue;
    if (d > 1e-6) { t.x = cx + dx / d * TR; t.z = cz + dz / d * TR; }
    else { const px = w.w / 2 + TR - Math.abs(t.x - w.x), pz = w.d / 2 + TR - Math.abs(t.z - w.z); if (px < pz) t.x += Math.sign(t.x - w.x || 1) * px; else t.z += Math.sign(t.z - w.z || 1) * pz; }
  }
}
// Moves a shell one small step. Returns what it struck: null, 'wall' (after bouncing) or the broken-able wall.
function glide(walls, b, dt) {
  const x = b.x + b.vx * dt, z = b.z + b.vz * dt;
  const wall = walls.find(w => hits(x, z, SR, w)), edgeX = Math.abs(x) > HW - SR, edgeZ = Math.abs(z) > HD - SR;
  if (!wall && !edgeX && !edgeZ) { b.x = x; b.z = z; return null; }
  if (wall && wall.k !== 'book') return wall;
  let fx = edgeX, fz = edgeZ;
  if (wall) { const inX = Math.abs(b.x - wall.x) < wall.w / 2 + SR, inZ = Math.abs(b.z - wall.z) < wall.d / 2 + SR; if (inX && !inZ) fz = true; else if (inZ && !inX) fx = true; else fx = fz = true; }
  if (fx) b.vx = -b.vx; if (fz) b.vz = -b.vz;
  return 'wall';
}
const fresh = i => ({x: START[i][0], z: START[i][1], a: i ? Math.PI : 0, t: i ? Math.PI : 0, alive: true, cool: 0, mines: MINES, kick: 0, roll: 0});
const newRound = () => ({tanks: [fresh(0), fresh(1)], shells: [], mines: [], broken: [], phase: 'ready', wait: 1.6, won: -1, in: [{x: 0, z: 0, a: 0}, {x: 0, z: 0, a: Math.PI}]});
function note(s, k, x, z, p = 0) { s.n++; s.ev = [...s.ev.slice(-11), {id: s.n, k, x: r3(x), z: r3(z), p}]; }
export function fire(s, p) {
  const t = s.tanks[p];
  if (s.phase !== 'play' || !t.alive || t.cool > 0 || s.shells.filter(b => b.o === p).length >= SHELLS) return false;
  const c = Math.cos(t.t), q = Math.sin(t.t);
  s.n++; t.cool = COOL; t.kick++;
  // A barrel poked into a wall fires from the tank itself, so the shell cannot start on the far side.
  const walls = standing(s), far = !blocked(walls, t.x + c * .85, t.z + q * .85, SR), d = far ? .85 : .3;
  s.shells = [...s.shells, {id: s.n, x: r3(t.x + c * d), z: r3(t.z + q * d), vx: r3(c * SHOT), vz: r3(q * SHOT), o: p, b: 1}];
  note(s, 'shot', t.x + c * .95, t.z + q * .95, p);
  return true;
}
export function lay(s, p) {
  const t = s.tanks[p];
  if (s.phase !== 'play' || !t.alive || t.mines <= 0 || s.mines.some(m => Math.hypot(m.x - t.x, m.z - t.z) < .7)) return false;
  s.n++; t.mines--; s.mines = [...s.mines, {id: s.n, x: t.x, z: t.z, o: p, t: 0, away: false}];
  note(s, 'mine', t.x, t.z, p);
  return true;
}
function kill(s, p) { const t = s.tanks[p]; if (!t.alive || s.phase !== 'play') return; t.alive = false; note(s, 'boom', t.x, t.z, p); }
function smash(s, w) { s.broken = [...s.broken, w.i]; note(s, 'break', w.x, w.z, w.k === 'biscuit' ? 1 : 0); }
function explode(s, m) {
  s.mines = s.mines.filter(q => q.id !== m.id);
  note(s, 'blast', m.x, m.z, m.o);
  for (const w of standing(s)) if (w.k !== 'book' && hits(m.x, m.z, BLAST, w)) smash(s, w);
  for (const p of [0, 1]) if (Math.hypot(s.tanks[p].x - m.x, s.tanks[p].z - m.z) < BLAST) kill(s, p);
  for (const q of s.mines.filter(q => Math.hypot(q.x - m.x, q.z - m.z) < BLAST)) explode(s, q);
}
function physics(s, dt) {
  const walls = standing(s);
  for (const [p, t] of s.tanks.entries()) {
    t.cool = Math.max(0, r3(t.cool - dt));
    if (!t.alive) continue;
    const i = s.in[p]; t.t = turnTo(t.t, i.a, 9 * dt);
    const len = Math.hypot(i.x, i.z);
    if (len > .05) {
      const vx = i.x / Math.max(1, len), vz = i.z / Math.max(1, len), want = Math.atan2(vz, vx);
      // The hull turns to face the way it goes, forwards or backwards, whichever is nearer.
      const back = Math.cos(want - t.a) < -.2; t.a = turnTo(t.a, back ? want + Math.PI : want, 7 * dt);
      const was = [t.x, t.z]; t.x += vx * SPEED * dt; t.z += vz * SPEED * dt;
      const o = s.tanks[1 - p], dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz);
      if (d < TR * 2 && d > 1e-6) { t.x = o.x + dx / d * TR * 2; t.z = o.z + dz / d * TR * 2; }
      push(walls, t); t.x = r3(t.x); t.z = r3(t.z);
      t.roll = r3((t.roll + Math.hypot(t.x - was[0], t.z - was[1]) * (back ? -1 : 1)) % 1000);
    }
  }
  const gone = new Set(), steps = Math.max(1, Math.ceil(SHOT * dt / .1));
  for (let k = 0; k < steps; k++) {
    const left = standing(s);
    for (const b of s.shells) {
      if (gone.has(b.id)) continue;
      const hit = glide(left, b, dt / steps);
      if (hit === 'wall') { if (b.b-- <= 0) { gone.add(b.id); note(s, 'fizz', b.x, b.z, b.o); } else note(s, 'bounce', b.x, b.z, b.o); }
      else if (hit) { gone.add(b.id); if (!s.broken.includes(hit.i)) smash(s, hit); }
      if (gone.has(b.id)) continue;
      for (const [p, t] of s.tanks.entries()) if (t.alive && Math.hypot(t.x - b.x, t.z - b.z) < TR + SR && (p !== b.o || b.b < 1)) { gone.add(b.id); kill(s, p); break; }
      const mine = s.mines.find(m => Math.hypot(m.x - b.x, m.z - b.z) < .3 + SR);
      if (mine && !gone.has(b.id)) { gone.add(b.id); explode(s, mine); }
      const other = s.shells.find(o => o.id !== b.id && !gone.has(o.id) && Math.hypot(o.x - b.x, o.z - b.z) < SR * 2.2);
      if (other && !gone.has(b.id)) { gone.add(b.id); gone.add(other.id); note(s, 'fizz', b.x, b.z, b.o); }
    }
  }
  s.shells = s.shells.filter(b => !gone.has(b.id)).map(b => ({...b, x: r3(b.x), z: r3(b.z)}));
  for (const m of [...s.mines]) {
    if (!s.mines.some(q => q.id === m.id)) continue;
    m.t = r3(Math.min(9, m.t + dt));
    const near = p => Math.hypot(s.tanks[p].x - m.x, s.tanks[p].z - m.z) < TR + .45;
    if (!near(m.o)) m.away = true;
    // The one who laid it has to drive off before it can catch them.
    if (m.t > .9 && [0, 1].some(p => s.tanks[p].alive && near(p) && (p !== m.o || m.away))) explode(s, m);
  }
}
// ---------- the robot that keeps a lone player company ----------
const minds = new WeakMap(); // host only: what the robot is thinking
const CELL = .5, NX = HW * 2 / CELL, NZ = HD * 2 / CELL;
const cellOf = (x, z) => [clamp(Math.floor((x + HW) / CELL), 0, NX - 1), clamp(Math.floor((z + HD) / CELL), 0, NZ - 1)];
const centre = k => [(k % NX + .5) * CELL - HW, (Math.floor(k / NX) + .5) * CELL - HD];
// Shortest way between two places on a half-unit grid. Returns the places to drive through.
export function route(walls, mines, from, to) {
  const free = k => { const [x, z] = centre(k); return !blocked(walls, x, z, TR - .02) && !mines.some(m => Math.hypot(m.x - x, m.z - z) < 1.1); };
  const [ax, az] = cellOf(...from), [bx, bz] = cellOf(...to), a = az * NX + ax, b = bz * NX + bx, prev = new Int32Array(NX * NZ).fill(-1), q = [a]; prev[a] = a;
  let best = a, bd = Infinity;
  for (let h = 0; h < q.length; h++) {
    const k = q[h], x = k % NX, z = k / NX | 0, d = Math.hypot(x - bx, z - bz);
    if (d < bd) { bd = d; best = k; }
    if (k === b) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const i = x + dx, j = z + dz, n = j * NX + i;
      if (i < 0 || j < 0 || i >= NX || j >= NZ || prev[n] >= 0 || !free(n)) continue;
      if (dx && dz && (!free(z * NX + i) || !free(j * NX + x))) continue;
      prev[n] = k; q.push(n);
    }
  }
  const path = []; for (let k = best; k !== a; k = prev[k]) path.push(centre(k));
  return path.reverse();
}
// Follows a shot from the tank at angle a: who it would hit, if anyone.
export function trace(s, p, a, walls = standing(s)) {
  const t = s.tanks[p], c = Math.cos(a), q = Math.sin(a), b = {x: t.x + c * .85, z: t.z + q * .85, vx: c, vz: q};
  if (blocked(walls, b.x, b.z, SR)) return -1;
  let bounces = 1;
  for (let d = 0; d < 26; d += .12) {
    const hit = glide(walls, b, .12);
    if (hit === 'wall') { if (!bounces--) return -1; } else if (hit) return -1;
    for (const [i, o] of s.tanks.entries()) if (Math.hypot(o.x - b.x, o.z - b.z) < TR * .85 && (i !== p || !bounces)) return i;
  }
  return -1;
}
export function robot(s, p, dt, ctx) {
  const me = s.tanks[p], you = s.tanks[1 - p];
  if (s.phase !== 'play' || !me.alive) { s.in[p] = {x: 0, z: 0, a: me.t}; return; }
  let m = minds.get(s)?.[p];
  if (!m || m.round !== s.round) { const all = minds.get(s) || []; all[p] = m = {round: s.round, think: 0, aim: me.t, goal: null, path: [], shot: false, still: 0, last: [me.x, me.z], wild: 0, age: 0}; minds.set(s, all); }
  m.think -= dt; m.wild -= dt; m.age += dt; m.since = (m.since || 0) + dt;
  const walls = standing(s), to = Math.atan2(you.z - me.z, you.x - me.x), dist = Math.hypot(you.x - me.x, you.z - me.z);
  if (m.think <= 0) {
    m.think = .2 + ctx.rand() * .15;
    // Look for a shot: straight at them first, then off the walls.
    let found = null;
    if (trace(s, p, to, walls) === 1 - p) found = to;
    else { const start = ctx.rand() * .1; for (let k = 0; k < 64 && found === null; k++) { const a = start + k / 64 * Math.PI * 2; if (trace(s, p, a, walls) === 1 - p) found = a; } }
    m.shot = found !== null;
    m.aim = found !== null ? found + (ctx.rand() - .5) * .2 : to;
    const clear = found === to && dist < 7;
    if (!m.goal || Math.hypot(m.goal[0] - me.x, m.goal[1] - me.z) < .6 || (!clear && ctx.rand() < .5) || m.age > 2.5) {
      m.age = 0;
      // With a clear shot, circle about; otherwise go looking.
      m.goal = clear ? [clamp(me.x + (ctx.rand() - .5) * 5, -HW + 1, HW - 1), clamp(me.z + (ctx.rand() - .5) * 5, -HD + 1, HD - 1)] : [you.x, you.z];
    }
    if (m.wild > 0) m.goal = m.escape;
    m.path = route(walls, s.mines, [me.x, me.z], m.goal);
    // Nowhere to go and nothing to shoot: blast through whatever breaks.
    if (!m.path.length && !found) m.shot = walls.some(w => w.k !== 'book' && hits(me.x + Math.cos(to) * 1.4, me.z + Math.sin(to) * 1.4, .4, w));
  }
  let vx = 0, vz = 0;
  while (m.path.length && Math.hypot(m.path[0][0] - me.x, m.path[0][1] - me.z) < .3) m.path.shift();
  if (m.path.length && (dist > 2.2 || !m.shot)) { const [x, z] = m.path[0], d = Math.hypot(x - me.x, z - me.z) || 1; vx = (x - me.x) / d; vz = (z - me.z) / d; }
  // Step out of the way of shells that are about to arrive.
  for (const b of s.shells) {
    const rx = me.x - b.x, rz = me.z - b.z, v = Math.hypot(b.vx, b.vz) || 1, ux = b.vx / v, uz = b.vz / v, along = rx * ux + rz * uz, side = rx * -uz + rz * ux;
    if (along < 0 || along > 4.5 || Math.abs(side) > 1) continue;
    let k = side >= 0 ? 1 : -1;
    if (blocked(walls, me.x - uz * k * .8, me.z + ux * k * .8, TR)) k = -k;
    vx = -uz * k; vz = ux * k; break;
  }
  // Not getting anywhere: pick somewhere else for a while.
  m.still += dt;
  if (m.still > 1) {
    if (Math.hypot(me.x - m.last[0], me.z - m.last[1]) < .35 && !(m.shot && dist <= 2.2)) { m.wild = 1.2; m.escape = [(ctx.rand() - .5) * (HW * 2 - 2), (ctx.rand() - .5) * (HD * 2 - 2)]; m.goal = m.escape; m.think = 0; }
    m.still = 0; m.last = [me.x, me.z];
  }
  s.in[p] = {x: r3(vx), z: r3(vz), a: r3(m.aim)};
  // Fire when the barrel has come round, unless the shot would come back.
  // A moment's grace at the start of a round, then it shoots at a human pace.
  if (m.since > 1.3 && m.shot && me.cool <= 0 && Math.abs(Math.atan2(Math.sin(m.aim - me.t), Math.cos(m.aim - me.t))) < .09 && trace(s, p, me.t, walls) !== p && ctx.rand() < dt * 1.8) fire(s, p);
  if (dist < 2.6 && me.mines && ctx.rand() < dt * .5) lay(s, p);
}

export default {
  create: ctx => ({round: 0, arena: 0, score: [0, 0], n: 0, ev: [], ...newRound()}),
  act(s, a, seat) {
    if (s.over || (seat !== 0 && seat !== 1) || !a) return;
    if (a.k === 'drive') { if (Number.isFinite(a.x) && Number.isFinite(a.z)) Object.assign(s.in[seat], {x: clamp(a.x, -1, 1), z: clamp(a.z, -1, 1)}); }
    else if (a.k === 'aim') { if (Number.isFinite(a.a)) s.in[seat].a = r3(Math.atan2(Math.sin(a.a), Math.cos(a.a))); }
    else if (a.k === 'fire') { if (Number.isFinite(a.a)) { s.in[seat].a = r3(Math.atan2(Math.sin(a.a), Math.cos(a.a))); s.tanks[seat].t = s.in[seat].a; } fire(s, seat); }
    else if (a.k === 'mine') lay(s, seat);
  },
  tick(s, dt, ctx) {
    if (s.over) return;
    dt = Math.min(dt, .05);
    if (ctx.solo === 0 || ctx.solo === 1) robot(s, 1 - ctx.solo, dt, ctx);
    if (s.phase === 'ready') { s.wait = Math.max(0, r3(s.wait - dt)); if (!s.wait) s.phase = 'play'; return; }
    if (s.phase === 'play') {
      physics(s, dt);
      const [a, b] = s.tanks.map(t => t.alive);
      if (!a || !b) { s.won = a ? 0 : b ? 1 : -1; if (s.won >= 0) s.score = s.score.map((v, i) => v + (i === s.won ? 1 : 0)); s.phase = 'end'; s.wait = 2.4; s.shells = []; }
      return;
    }
    s.wait = Math.max(0, r3(s.wait - dt));
    if (s.wait) return;
    const w = s.score.findIndex(v => v >= WIN);
    if (w >= 0) { s.over = {winner: w, text: `${ctx.names[w]} wins ${s.score[w]} to ${s.score[1 - w]}.`}; return; }
    s.round++; s.arena = s.round % ARENAS.length; Object.assign(s, newRound());
  },
  status(s, seat, names) {
    if (s.phase === 'ready') return `${ARENAS[s.arena].name}. Get ready`;
    if (s.phase === 'end') return s.won < 0 ? 'Both tanks went pop' : s.won === seat ? 'That round is yours' : `${names[s.won]} takes that one`;
    return `First to ${WIN}`;
  },
  mount: on3d(tanks, el => { const p = document.createElement('p'); p.style.cssText = 'max-width:420px;padding:24px;text-align:center;font-size:18px'; p.textContent = 'These tanks need 3D graphics, which this browser has switched off. Try a recent Chrome, Edge, Firefox or Safari.'; el.append(p); return {update() {}}; })
};
