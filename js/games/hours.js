import {LEVELS, CHAPTERS, STARS} from '../hours/levels.js';
import {FOREVER, ARENA, near, solids, pose, phase, on, step, newChar, spawnAt, launch, moveLifts, can, goId} from '../hours/sim.js';
import {mount} from '../hours/view.js';
const num = (v, m = 4000) => Number.isFinite(v) && Math.abs(v) < m, r3 = v => Math.round(v * 1000) / 1000;
// Host-only: the toy nobody is steering when one person plays alone.
const idle = new WeakMap();
const say = (s, e) => { s.ev = [...s.ev.slice(-11), {...e, i: ++s.n}]; };
function put(s, seat, q) { s.p[seat] = {...s.p[seat], x: r3(q[0]), y: r3(q[1]), z: r3(q[2]), o: '', r: null}; idle.delete(s); say(s, {k: 'tp', seat, x: s.p[seat].x, y: s.p[seat].y, z: s.p[seat].z}); s.tp[seat] = s.n; }
export function open(s, ch) { Object.assign(s, {ch, sec: 0, o: {}, l: {}, h: {}, at: [0, 0], b: null, done: 0}); for (const i of [0, 1]) put(s, i, spawnAt(s, i, s.t)); }
const team = s => { const n = Object.keys(s.got).length, a = Object.values(s.got).filter(v => v === 0).length, all = STARS.reduce((x, y) => x + y); return {n, a, b: n - a, all}; };
export default {
  create() { const s = {t: 0, n: 0, ev: [], tp: [0, 0], got: {}, falls: [0, 0], p: [{w: 0, a: ''}, {w: 0, a: ''}]}; open(s, 0); return s; },
  resume(s) { if (s.over) { delete s.over; s.got = {}; s.falls = [0, 0]; open(s, 0); } else { s.b = null; s.at = [0, 0]; for (const i of [0, 1]) put(s, i, spawnAt(s, i, s.t)); } },
  act(s, a, seat, ctx) {
    const p = s.p[seat], long = ctx?.solo != null ? 2 : 1;
    if (a.k === 'm') { // where I am. `e` is the last teleport I know of, so late messages can't undo one.
      if (a.e !== s.tp[seat] || !Array.isArray(a.p) || a.p.length !== 4 || !a.p.every(v => num(v))) return;
      const q = {x: r3(a.p[0]), y: r3(a.p[1]), z: r3(a.p[2]), w: r3(a.p[3]), a: typeof a.a === 'string' ? a.a.slice(0, 8) : '', o: '', r: null}; if (typeof a.o === 'string' && a.o.length < 9 && Array.isArray(a.r) && a.r.length === 3 && a.r.every(v => num(v, 200))) { q.o = a.o; q.r = a.r.map(r3); } s.p[seat] = q;
    } else if (a.k === 'use') {
      if (a.id == null) return say(s, {k: 'use', seat, id: null}); if (typeof a.id !== 'string') return; const g = LEVELS[s.ch][s.sec].targets.find(q => q.id === a.id); if (!g || !can(s, s.t, seat, p, {...g, range: g.range + 2, min: g.min == null ? null : g.min - .5})) return;
      const c = LEVELS[s.ch].find(q => q.targets.includes(g)), D = g.dur ? g.dur * long : FOREVER; if (g.g) for (const q of c.targets) if (q.g === g.g) delete s.o[q.id];
      if (g.tog && s.h[g.pause]?.[1] > s.t) { s.h[g.pause] = [s.h[g.pause][0], s.t]; delete s.o[g.id]; return say(s, {k: 'use', seat, id: g.id, off: 1}); }
      if (g.one) for (const k in s.h) if (s.h[k][1] > s.t) s.h[k] = [s.h[k][0], s.t]; if (g.pause) s.h[g.pause] = [phase(s, g.pause, s.t), s.t + D]; s.o[g.id] = D === FOREVER ? D : s.t + D; say(s, {k: 'use', seat, id: g.id});
      if (g.heart) Object.assign(s.b, {ph: 'held', t0: s.t, till: s.t + D, bell: Math.floor(ctx.rand() * 3) % 3, rings: [], drops: []}); if (g.bell != null) { s.b.hp--; Object.assign(s.b, {ph: s.b.hp ? 'hit' : 'end', t0: s.t}); say(s, {k: 'bell', seat, id: g.id}); if (!s.b.hp) s.done = .001; }
    } else if (a.k === 'stomp') { say(s, {k: 'stomp', seat}); if (seat !== 1 || s.ch) return;
      for (const c of near(s)) for (const q of c.pairs) for (const [m, y, v] of [[q.a, q.b, q.vb], [q.b, q.a, q.va]]) { const o = s.p[0], at = (w, e) => Math.hypot(w.x - e[0], w.z - e[2]) < q.r && Math.abs(w.y - e[1]) < .9; if (at(p, m) && at(o, y)) { say(s, {k: 'up', seat: 0, v}); const i = idle.get(s); if (i) launch(i, v); return; } }
    } else if (a.k === 'die') { s.falls[seat]++; say(s, {k: 'die', seat, x: p.x, y: p.y, z: p.z}); }
    else if (a.k === 'hug') { const q = s.p[1 - seat]; if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 2) say(s, {k: 'hug', seat}); }
    else if (a.k === 'ch' && [0, 1, 2].includes(a.v)) open(s, a.v);
    else if (a.k === 'back') { s.falls[seat]++; put(s, seat, spawnAt(s, seat, s.t)); }
  },
  tick(s, dt, ctx) {
    s.t += dt; const C = LEVELS[s.ch], c = C[s.sec], t = s.t;
    if (s.done) { s.done += dt; if (s.done > (s.ch === 2 ? 9 : 5)) { if (s.ch < 2) open(s, s.ch + 1); else { const q = team(s), n = ctx.names, f = s.falls[0] + s.falls[1]; s.over = {winner: 'team', text: `The tune is back. ${q.n} of ${q.all} stars (${n[0]} ${q.a}, ${n[1]} ${q.b}) and ${f} ${f === 1 ? 'tumble' : 'tumbles'}.`}; } return; } }
    if (ctx.solo === 0 || ctx.solo === 1) { const me = 1 - ctx.solo, p = s.p[me]; let i = idle.get(s); if (!i || i.seat !== me) { i = newChar(p.x, p.y + .02, p.z, p.w); i.seat = me; idle.set(s, i); } i.inv = 1; const L = solids(s, t), e = step(s, t, i, {x: 0, z: 0, hold: 1}, dt, L); if (e.includes('die')) { const q = spawnAt(s, me, t); Object.assign(i, newChar(...q, i.yaw), {seat: me}); }
      const q = L.find(k => k.e.id === i.on); s.p[me] = {x: r3(i.x), y: r3(i.y), z: r3(i.z), w: r3(i.yaw), a: i.on ? '' : 'air', o: i.on, r: q ? [r3(i.x - q.x), r3(i.y - q.y), r3(i.z - q.z)] : null}; } else if (idle.has(s)) idle.delete(s);
    moveLifts(s, t, s.l, dt);
    for (const q of near(s)) { for (const w of q.plates) { const d = s.p.some(p => Math.hypot(p.x - w.x, p.z - w.z) < w.r && Math.abs(p.y - w.y) < .6); if (d !== !!s.o[w.id]) { if (d) s.o[w.id] = FOREVER; else delete s.o[w.id]; } }
      q.stars.forEach((w, i) => { const id = `${s.ch}${q.i}${i}`; if (s.got[id] === undefined) for (const k of [0, 1]) if (s.got[id] === undefined && Math.hypot(s.p[k].x - w[0], s.p[k].y + .5 - w[1], s.p[k].z - w[2]) < 1.15) { s.got[id] = k; say(s, {k: 'star', seat: k, id}); } }); }
    if (c.boat) { const id = goId(c); if (!s.o[id] && s.p.every(p => p.o === c.boat)) { s.o[id] = FOREVER; say(s, {k: 'go'}); } }
    if (c.boss) return boss(s, c, dt, ctx);
    if (!s.done) { for (const i of [0, 1]) if (!s.at[i] && Math.hypot(s.p[i].x - c.end[0], s.p[i].z - c.end[2]) < 2.8 && Math.abs(s.p[i].y - c.end[1]) < .6) { s.at[i] = 1; s.at = [...s.at]; say(s, {k: 'at', seat: i}); if (ctx.solo === i && !s.at[1 - i]) put(s, 1 - i, spawnAt({...s, at: [1, 1]}, 1 - i, t)); }
      if (s.at[0] && s.at[1]) { if (s.sec === C.length - 1) { s.done = .001; say(s, {k: 'end'}); } else { s.sec++; s.at = [0, 0]; say(s, {k: 'sec'}); } } }
  },
  status: (s, seat) => { const c = LEVELS[s.ch]; return s.b && s.b.ph !== 'end' ? ({a: 'Dodge the rings', open: seat ? 'Get ready to wind a bell' : 'Stop its heart now', held: seat ? 'Wind the lit bell now' : 'Hold on, bear is winding', hit: 'It felt that'})[s.b.ph] : s.at[seat] && !s.at[1 - seat] ? 'You made it. Help your partner across' : `${CHAPTERS[s.ch].name}, part ${s.sec + 1} of ${c.length}`; },
  mount
};
function boss(s, c, dt, ctx) {
  const t = s.t, long = ctx.solo != null ? 2 : 1; if (!s.b) { if (!s.p.every((p, i) => ctx.solo === 1 - i || Math.hypot(p.x - c.end[0], p.z - c.end[2]) < ARENA)) return; if (ctx.solo != null) { if (Math.hypot(s.p[ctx.solo].x - c.end[0], s.p[ctx.solo].z - c.end[2]) > ARENA) return; put(s, 1 - ctx.solo, [c.end[0] + 3, c.end[1] + .1, c.end[2] - 8]); } s.b = {hp: 3, ph: 'a', t0: t, rings: [], drops: [], bell: 0, k: 0}; say(s, {k: 'boss'}); }
  const b = s.b, d = t - b.t0; if (b.ph === 'a') { const n = 5 - b.hp; if (b.k < n + 1 && d > 2 + b.k * 2.7) { b.k++; b.rings = [...b.rings.filter(r => t - r < 3), t]; say(s, {k: 'ring'}); } if (b.hp < 3 && d > 3 + (b.q || 0) * (b.hp === 2 ? 2.6 : 1.8) && d < 2 + n * 2.7) { b.q = (b.q || 0) + 1; const p = s.p[ctx.solo ?? b.q % 2]; b.drops = [...b.drops.filter(q => t - q[2] < 1), [p.x, p.z, t + 1.2]]; } if (d > 4.5 + n * 2.7) Object.assign(b, {ph: 'open', t0: t, till: t + 9 * long, rings: [], drops: []}); }
  else if (b.ph === 'open' || b.ph === 'held') { if (t > b.till) Object.assign(b, {ph: 'a', t0: t, k: 0, q: 0, rings: [], drops: []}); } else if (b.ph === 'hit' && d > 2.4) Object.assign(b, {ph: 'a', t0: t, k: 0, q: 0});
}
