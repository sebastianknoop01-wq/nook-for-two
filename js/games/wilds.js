// Little Wilds: befriend wildlings, win the four lights, wake the Sky Lantern. The host owns the valley, the wildlings and every battle.
import {STARTERS, ITEMS, MOVES, make, stats} from '../wilds/data.js';
import {ZONES, FOLK, CAMPS, FINDS, SKY, blocked, kind, wall, night, landAt, whereIs, crests} from '../wilds/map.js';
import {begin, resolve, check, waiting, think, act as cur, usable, useItem, evolve} from '../wilds/battle.js';
import {mount} from '../wilds/view.js';
const r2 = v => Math.round(v * 100) / 100, num = v => Number.isFinite(v) && Math.abs(v) < 999, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), int = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const say = (s, e) => { s.ev = [...s.ev.slice(-13), {...e, i: ++s.n}]; }, U = (s, i) => s['u' + i], B = (s, i) => s.inb[i] < 0 ? null : s['b' + s.inb[i]];
const NEAR = 13, FULL = 6, BOX = 90;
const fit = u => u.team.some(m => m.hp > 0);
const top = u => Math.max(1, ...u.team.map(m => m.lv)), heal = u => { for (const m of u.team) { m.hp = stats(m).hp; m.st = ''; } }, see = (u, sp, v) => { if ((u.dex[sp] || 0) < v) u.dex[sp] = v; };
function put(s, i, x, z, w) { s.p[i] = {x: r2(x), z: r2(z), w: w ?? s.p[i].w ?? Math.PI, a: ''}; say(s, {k: 'tp', seat: i}); s.tp[i] = s.n; s.calm[i] = s.t + 3; }
const home = (s, i) => { const c = CAMPS.find(q => q.id === U(s, i).camp) || CAMPS[0]; put(s, i, c.x - 1.4, c.z + 2.2, Math.PI); };
const near = (s, i, q, r = 4.5) => Math.hypot(s.p[i].x - q.x, s.p[i].z - q.z) < r, both = (s, ctx) => ctx?.solo == null;
const befriend = s => (i, m, log) => { const u = U(s, i), q = {...m, id: ++s.n, o: i, st: ''}; q.hp = Math.max(q.hp, Math.ceil(stats(q).hp * .3)); see(u, m.sp, 2); if (u.team.length < FULL) u.team.push(q); else if (u.box.length < BOX) u.box.push(q); log?.push({k: 'got', seat: i, sp: m.sp, g: m.g || 0, box: u.team.length >= FULL && !u.team.includes(q) ? 1 : 0}); if (m.sp === SKY.id) u.sky = 1; };
// ---------- battles ----------
function fight(s, slot, kind, seats, foes, x = {}) {
  const names = x.names, b = begin(s, {id: ++s.n, kind, wit: x.wit ?? .55, name: x.name || '', who: x.who || '', w: x.w ?? null, x: r2(s.p[seats[0]].x), z: r2(s.p[seats[0]].z), left: [], land: landAt(s.p[seats[0]].x, s.p[seats[0]].z).id}, [...seats.map(i => ({side: x.duel ? i : 0, own: i, name: names[i], team: x.duel ? x.duel[i] : null})), ...foes.map(t => ({side: 1, own: -1, name: x.name || '', team: t}))]);
  s['b' + slot] = b; for (const i of seats) { s.inb[i] = slot; s.p[i] = {...s.p[i], a: 'b'}; for (const t of foes) see(U(s, i), t[0].sp, 1); } if (x.duel) for (const i of [0, 1]) for (const m of x.duel[1 - i]) see(U(s, i), m.sp, 1); say(s, {k: 'fight', seat: seats[0], b: slot}); return b;
}
const friendNear = (s, i, ctx) => both(s, ctx) && s.inb[1 - i] < 0 && fit(U(s, 1 - i)) && dist(s.p[0], s.p[1]) < NEAR;
function wildFight(s, i, w, ctx) {
  s.wild = s.wild.filter(q => q !== w); fight(s, i, 'wild', [i], [[make(w.sp, w.lv, w.i, w.g)]], {names: ctx.names, wit: .4});
}
// When a partner joins a wild battle, a second wildling joins the other side.
function another(s, b, ctx) {
  const w = b.c.find(c => c.side === 1).team[0], far = q => Math.hypot(q.x - b.x, q.zz - b.z), q = s.wild.filter(q => far(q) < 14).sort((a, c) => far(a) - far(c))[0]; let m; if (q) { s.wild = s.wild.filter(k => k !== q); m = make(q.sp, q.lv, q.i, q.g); } else { const here = landAt(b.x, b.z).id, z = ZONES.find(z => z.land === here) || ZONES[0]; m = make(choose(z, ctx.rand, night(s.t)), Math.max(2, w.lv - 1), ++s.n); }
  b.c.push({k: b.c.length, side: 1, own: -1, name: '', team: [m], cur: 0, up: {atk: 0, def: 0, spd: 0}, out: false, met: []}); for (const c of b.c) if (c.own >= 0) see(U(s, c.own), m.sp, 1);
}
function folkFight(s, i, f, ctx) {
  const pair = friendNear(s, i, ctx) && near(s, 1 - i, f, NEAR), seats = pair ? [i, 1 - i] : [i], again = s.beat[f.id], up = again ? Math.max(0, Math.max(...seats.map(k => top(U(s, k)))) - Math.max(...f.fight.map(q => q[1]))) : 0, list = [...f.fight, ...(pair && f.more ? [f.more] : [])].map(([sp, lv]) => make(sp, Math.min(50, lv + up + (pair ? 1 : 0)), ++s.n));
  fight(s, i, 'trainer', seats, pair ? [list.filter((_, k) => k % 2 === 0), list.filter((_, k) => k % 2)] : [list], {names: ctx.names, name: f.name, who: f.id, wit: f.crest == null ? .55 : .8});
}
function turn(s, b, ctx) {
  resolve(s, b, ctx.rand, befriend(s)); for (const c of b.c) if (c.own >= 0) for (const f of b.c) if (f.side !== c.side) see(U(s, c.own), cur(s, b, f).sp, 1); if (b.ph !== 'end') return;
  const seats = b.c.filter(c => c.own >= 0).map(c => c.own); if (b.kind !== 'duel') { for (const i of seats) { const u = U(s, i); if (b.res === 'win') { const lv = Math.max(...b.c.filter(c => c.own < 0).flatMap(c => c.team.map(m => m.lv))), n = b.kind === 'trainer' ? 15 + lv * 5 : 3 + lv; u.coins += n; b.log.push({k: 'coins', seat: i, n}); } u.team.forEach((m, k) => { if (evolve(b.log, i, k, m)) see(u, m.sp, 2); }); for (const m of u.team) if (m.st === 'doze') m.st = ''; } }
  if (b.kind === 'trainer' && b.res === 'win') { const f = FOLK.find(q => q.id === b.who); if (!s.beat[f.id]) { s.beat = {...s.beat, [f.id]: 1}; if (f.crest != null) { s.crest[f.crest] = 1; s.crest = [...s.crest]; b.log.push({k: 'crest', n: f.crest}); for (const i of [0, 1]) for (const k in f.prize) { const g = U(s, i).bag; g[k] = (g[k] || 0) + f.prize[k]; } } } }
}
function leave(s, i) { const n = s.inb[i], b = B(s, i); if (!b) return; s.inb[i] = -1; s.p[i] = {...s.p[i], a: ''}; s.calm[i] = s.t + 4; if (b.res === 'lose' && b.kind !== 'duel') { heal(U(s, i)); home(s, i); } if (!s.inb.includes(n)) delete s['b' + n]; }
// ---------- wildlings roaming the grass ----------
const choose = (z, rand, dark) => { const L = z.who.filter(q => dark || !q[2]), n = L.reduce((a, q) => a + q[1], 0); let r = rand() * n; for (const q of L) if ((r -= q[1]) <= 0) return q[0]; return L[0][0]; };
const spot = (z, rand) => { for (let k = 0; k < 14; k++) { const a = z.at[Math.floor(rand() * z.at.length)], w = rand() * 6.283, r = Math.sqrt(rand()), x = a[0] + Math.sin(w) * r * a[2], y = a[1] + Math.cos(w) * r * a[3]; if (kind(x, y) === 2 && wall(x, y) < -1) return [r2(x), r2(y)]; } return null; };
function roam(s, ctx) {
  const on = [0, 1].filter(i => (ctx.solo == null || ctx.solo === i) && U(s, i).team.length), R = ctx.rand; let ch = false; if (!on.length) return; const away = w => on.every(i => Math.hypot(s.p[i].x - w.x, s.p[i].z - w.zz) > 44); if (s.wild.some(away)) { s.wild = s.wild.filter(w => !away(w)); }
  ZONES.forEach((z, k) => { const n = s.wild.filter(w => w.zn === k).length; if (n >= 7 || R() > .3 || !on.some(i => z.at.some(a => Math.hypot(a[0] - s.p[i].x, a[1] - s.p[i].z) < 34))) return; const q = spot(z, R); if (!q || on.some(i => Math.hypot(q[0] - s.p[i].x, q[1] - s.p[i].z) < 6)) return; s.wild.push({i: ++s.n, zn: k, sp: choose(z, R, night(s.t)), lv: z.lv[0] + Math.floor(R() * (z.lv[1] - z.lv[0] + 1)), g: R() < 1 / 60 ? 1 : 0, m: R() < .3 ? 1 : R() < .25 ? 2 : 0, x: q[0], zz: q[1], tx: q[0], tz: q[1], t0: r2(s.t), t1: r2(s.t)}); ch = true; });
  for (const w of s.wild) { const at = whereIs(w, s.t), who = on.filter(i => s.inb[i] < 0).map(i => [dist(s.p[i], at), i]).sort((a, b) => a[0] - b[0])[0], alert = who && who[0] < 6.5 && w.m && s.calm[who[1]] < s.t; if (s.t < w.t1 && !(alert && s.t > w.t0 + .7)) continue; if (!alert && R() > .22) continue; let a = R() * 6.283, d = 1 + R() * 2.6, v = 1.3; if (alert) { const p = s.p[who[1]]; a = Math.atan2(p.x - at.x, p.z - at.z) + (w.m === 2 ? Math.PI : 0); d = 2.4; v = w.m === 2 ? 3.2 : 3.7; } const x = r2(at.x + Math.sin(a) * d), z = r2(at.z + Math.cos(a) * d); if (wall(x, z) > -.6 || !alert && kind(x, z) !== 2) continue; Object.assign(w, {x: r2(at.x), zz: r2(at.z), tx: x, tz: z, t0: r2(s.t), t1: r2(s.t + d / v), al: alert ? w.m : 0}); ch = true; }
  if (ch) s.wild = [...s.wild];
}
const fresh = () => ({team: [], box: [], bag: {paper: 6, berry: 3}, coins: 40, dex: {}, look: null, got: {}, camp: 'c0', lit: ['c0'], sky: 0});
const swap = (s, t) => { const [a, b] = t.i, u = s.u0, v = s.u1, m = u.team[a], q = v.team[b]; u.team[a] = q; v.team[b] = m; see(u, q.sp, 2); see(v, m.sp, 2); for (const x of [u, v]) if (!x.team.some(k => k.hp > 0)) x.team[0].hp = 1; say(s, {k: 'traded', a: m.sp, b: q.sp}); };
export default {
  create() { const s = {t: 0, n: 0, ev: [], tp: [0, 0], p: [{}, {}], calm: [0, 0], u0: fresh(), u1: fresh(), crest: [0, 0, 0, 0, 0], beat: {}, wild: [], inb: [-1, -1], ask: null, trade: null}; put(s, 0, 70.6, 199.5, Math.PI); put(s, 1, 73.4, 199.5, Math.PI); return s; },
  resume(s) { delete s.b0; delete s.b1; s.inb = [-1, -1]; s.wild = []; s.ask = s.trade = null; for (const i of [0, 1]) { put(s, i, s.p[i].x, s.p[i].z); if (U(s, i).team.length && !fit(U(s, i))) { heal(U(s, i)); home(s, i); } } },
  act(s, a, i, ctx) {
    const u = U(s, i), b = B(s, i), p = s.p[i], j = 1 - i; if (!a || typeof a !== 'object') return;
    if (a.k === 'm') { if (b || a.e !== s.tp[i] || !Array.isArray(a.p) || a.p.length !== 3 || !a.p.every(num) || blocked(a.p[0], a.p[1], crests(s))) return; s.p[i] = {x: r2(a.p[0]), z: r2(a.p[1]), w: r2(a.p[2]), a: ''}; return; }
    if (a.k === 'look') { if (Array.isArray(a.v) && a.v.length === 3 && a.v.every(v => int(v, 8))) u.look = [...a.v]; return; }
    if (a.k === 'start') { if (u.team.length || !STARTERS.includes(a.sp)) return; const m = make(a.sp, 5, ++s.n); m.o = i; u.team.push(m); see(u, a.sp, 2); say(s, {k: 'start', seat: i, sp: a.sp}); s.calm[i] = s.t + 2; return; }
    if (a.k === 'wave') return say(s, {k: 'wave', seat: i});
    if (!u.team.length) return;
    if (b) { // in a battle
      if (a.k === 'do') { if (b.sel[i] || !waiting(s, b).includes(i)) return; const q = check(s, b, b.c.find(c => c.own === i), a.a); if (!q) return; b.sel[i] = q; const w = waiting(s, b); if (!w.length) turn(s, b, ctx); }
      else if (a.k === 'undo') { if (b.sel[i] && b.ph === 'pick') b.sel[i] = null; } else if (a.k === 'leave' && b.ph === 'end') leave(s, i); return;
    }
    if (a.k === 'join') { const q = B(s, j); if (!q || q.kind === 'duel' || q.ph !== 'pick' || q.c.some(c => c.own === i) || !fit(u) || Math.hypot(p.x - q.x, p.z - q.z) > NEAR + 3) return; q.c.push({k: q.c.length, side: 0, own: i, name: ctx.names[i], team: null, cur: u.team.findIndex(m => m.hp > 0), up: {atk: 0, def: 0, spd: 0}, out: false, met: []}); s.inb[i] = s.inb[j]; s.p[i] = {...p, a: 'b'}; for (const c of q.c) if (c.side === 1) see(u, cur(s, q, c).sp, 1); if (q.kind === 'wild' && q.c.filter(c => c.side === 1).length === 1 && q.c.find(c => c.side === 1).team[0].sp !== SKY.id) another(s, q, ctx); return say(s, {k: 'join', seat: i}); }
    // Nothing starts by itself: you walk up to a wildling and press the button.
    if (a.k === 'wild') { const w = Number.isInteger(a.id) && s.wild.find(q => q.i === a.id); if (w && fit(u) && !s.trade && dist(whereIs(w, s.t), p) < 4.6) wildFight(s, i, w, ctx); return; }
    if (a.k === 'talk') { const f = FOLK.find(q => q.id === a.id); if (f?.fight && near(s, i, f) && fit(u) && (!s.beat[f.id] || s.crest[4])) folkFight(s, i, f, ctx); return; }
    if (a.k === 'sky') { if (s.crest[4] && !u.sky && fit(u) && near(s, i, SKY, 6)) wildFight(s, i, {i: ++s.n, sp: SKY.id, lv: SKY.lv, g: 0, x: SKY.x, zz: SKY.z, zn: -1}, ctx); return; }
    if (a.k === 'camp') { const c = CAMPS.find(q => q.id === a.id); if (!c || !near(s, i, c, 5)) return; heal(u); u.camp = c.id; if (!u.lit.includes(c.id)) u.lit.push(c.id); return say(s, {k: 'rest', seat: i, id: c.id}); }
    if (a.k === 'warp') { const c = CAMPS.find(q => q.id === a.id); if (c && u.lit.includes(c.id)) put(s, i, c.x - 1.4, c.z + 2.2, Math.PI); return; }
    if (a.k === 'meet') { const q = s.p[j]; if (both(s, ctx) && s.inb[j] < 0 && U(s, j).team.length) for (const [x, z] of [[1.2, .4], [-1.2, .4], [0, 1.4], [0, -1.4], [0, 0]]) if (!blocked(q.x + x, q.z + z, crests(s))) return put(s, i, q.x + x, q.z + z, q.w); return; }
    if (a.k === 'buy') { const it = Object.hasOwn(ITEMS, a.id) && ITEMS[a.id], n = int(a.n, 11) && a.n ? a.n : 1; if (!it || !CAMPS.some(c => near(s, i, c, 6)) || (it.need || 0) > crests(s) || u.coins < it.cost * n) return; u.coins -= it.cost * n; u.bag[a.id] = (u.bag[a.id] || 0) + n; return say(s, {k: 'buy', seat: i, id: a.id, n}); }
    if (a.k === 'take') { const f = FINDS.find(q => q.id === a.id); if (!f || !near(s, i, f, 3) || u.got[f.id] !== undefined && (!f.bush || s.t < u.got[f.id])) return; u.got[f.id] = Math.round(s.t + 420); u.bag[f.item] = (u.bag[f.item] || 0) + f.n; return say(s, {k: 'took', seat: i, id: f.id}); }
    if (a.k === 'use') { const it = Object.hasOwn(ITEMS, a.id) && ITEMS[a.id], m = int(a.i, u.team.length) && u.team[a.i]; if (!it || !m || it.catch || !(u.bag[a.id] > 0) || !usable(it, m)) return; u.bag[a.id]--; useItem(it, m); return; }
    if (a.k === 'order') { if (int(a.i, u.team.length) && int(a.j, u.team.length)) [u.team[a.i], u.team[a.j]] = [u.team[a.j], u.team[a.i]]; if (s.trade) s.trade = {i: [-1, -1], ok: [0, 0]}; return; }
    if (a.k === 'box') { if (s.trade || !int(a.i, u.team.length) || u.team.length < 2 || u.box.length >= BOX || !u.team.some((m, k) => k !== a.i && m.hp > 0)) return; u.box.push(...u.team.splice(a.i, 1)); return; }
    if (a.k === 'unbox') { if (s.trade || !int(a.i, u.box.length)) return; if (u.team.length < FULL) u.team.push(...u.box.splice(a.i, 1)); else if (int(a.j, FULL)) { const m = u.team[a.j]; if (u.box[a.i].hp <= 0 && !u.team.some((q, k) => k !== a.j && q.hp > 0)) return; u.team[a.j] = u.box[a.i]; u.box[a.i] = m; } return; }
    if (a.k === 'learn') { const m = int(a.i, u.team.length) && u.team[a.i]; if (!m || !m.kn.includes(a.m) || m.mv.includes(a.m) || !int(a.at, 4)) return; const q = [...m.mv]; q[Math.min(a.at, q.length)] = a.m; if (q.some(k => MOVES[k].pow)) m.mv = q; return; }
    if (a.k === 'name') { const m = int(a.i, u.team.length) && u.team[a.i]; if (m && typeof a.v === 'string') { const v = a.v.replace(/\s+/g, ' ').trim().slice(0, 12); if (v) m.nm = v; else delete m.nm; } return; }
    if (!both(s, ctx) || !U(s, j).team.length || s.inb[j] >= 0) return; // the rest needs two of you, both free
    if (a.k === 'ask') { if (['duel', 'trade'].includes(a.v) && !s.trade) { s.ask = {v: a.v, from: i, t: Math.round(s.t)}; say(s, {k: 'ask', seat: i, v: a.v}); } }
    else if (a.k === 'no') { if (s.ask || s.trade) say(s, {k: 'no', seat: i}); s.ask = s.trade = null; }
    else if (a.k === 'yes' && s.ask && s.ask.from === j) { const v = s.ask.v; s.ask = null; if (v === 'trade') s.trade = {i: [-1, -1], ok: [0, 0]}; else fight(s, i, 'duel', [0, 1], [], {names: ctx.names, duel: [0, 1].map(k => U(s, k).team.map(m => { const q = {...m, lv: 30, st: '', mv: [...m.mv], kn: [...m.kn]}; q.hp = stats(q).hp; return q; }))}); }
    else if (a.k === 'offer' && s.trade && int(a.i, u.team.length)) { const q = [...s.trade.i]; q[i] = a.i; s.trade = {i: q, ok: [0, 0]}; }
    else if (a.k === 'ok' && s.trade && s.trade.i.every((v, k) => int(v, U(s, k).team.length))) { const ok = [...s.trade.ok]; ok[i] = a.v ? 1 : 0; s.trade = {...s.trade, ok}; if (ok[0] && ok[1]) { swap(s, s.trade); s.trade = null; } }
  },
  tick(s, dt, ctx) {
    s.t = Math.round((s.t + dt) * 1000) / 1000; if (s.ask && s.t - s.ask.t > 40) s.ask = null; if (ctx.solo != null && (s.ask || s.trade)) s.ask = s.trade = null;
    for (const n of [0, 1]) { const b = s['b' + n]; if (!b) continue; // someone left mid-battle: their wildling carries on for them
      if (ctx.solo != null) { const j = 1 - ctx.solo; if (s.inb[j] === n) { if (b.ph === 'end') leave(s, j); else if (waiting(s, b).includes(j)) { const c = b.c.find(q => q.own === j); b.sel[j] = b.ph === 'next' ? {k: 'swap', i: (c.team || U(s, j).team).findIndex(m => m.hp > 0)} : think(s, b, c, ctx.rand, .7); if (!waiting(s, b).length) turn(s, b, ctx); } } }
      if (b.ph === 'end') { b.t ??= s.t; if (s.t - b.t > 90) for (const i of [0, 1]) if (s.inb[i] === n) leave(s, i); } }
    if (Math.floor(s.t * 5) !== Math.floor((s.t - dt) * 5)) roam(s, ctx);
  },
  status: (s, i, names) => { const u = U(s, i), b = B(s, i); return !u.team.length ? 'Choose your first wildling' : b ? b.ph === 'end' ? 'Battle over' : b.c.length && waiting(s, b).includes(i) ? 'Your move' : waiting(s, b).length ? `${names[1 - i]} is choosing` : 'Battle' : s.crest[4] ? (u.sky ? 'The Sky Lantern is lit' : 'Meet the Sky Lantern at the summit') : `${landAt(s.p[i].x, s.p[i].z).name}, ${crests(s)} of 4 lights`; },
  mount
};
