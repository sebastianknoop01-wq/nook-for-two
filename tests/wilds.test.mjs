import test from 'node:test'; import assert from 'node:assert/strict'; import G from '../js/games/wilds.js'; import {Bots} from './wilds-bot.mjs'; import {Session} from '../js/session.js';
import {TYPES, MOVES, LIST, KIN, STARTERS, ITEMS, effect, make, stats, need} from '../js/wilds/data.js'; import {waiting, act as cur, odds} from '../js/wilds/battle.js';
import {FOLK, CAMPS, FINDS, ZONES, SKY, GATES, blocked, crests, walk, landAt} from '../js/wilds/map.js'; import {BUILD} from '../js/wilds/models.js';
const near = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
test('forty wildlings, and every move, change and home is real', () => {
  assert.equal(LIST.length, 40); assert.equal(new Set(LIST.map(k => k.name)).size, 40); const wild = new Set(ZONES.flatMap(z => z.who.map(q => q[0]))), made = new Set(LIST.filter(k => k.next).map(k => k.next[1]));
  for (const k of LIST) { assert.ok(TYPES[k.type] && BUILD[k.id], k.id); assert.ok(k.moves.some(([l, m]) => l <= 5 && MOVES[m].pow), `${k.id} can attack from the start`); for (const [, m] of k.moves) assert.ok(MOVES[m], k.id + ' ' + m); if (k.next) assert.ok(KIN[k.next[1]]); assert.ok(wild.has(k.id) || made.has(k.id) || STARTERS.includes(k.id) || k.id === SKY.id, `${k.id} can be found`); }
  for (const t in TYPES) if (t !== 'plain') { const n = Object.keys(TYPES).filter(a => effect(a, t) > 1).length; assert.ok(n >= 1 && n <= 3, `${t} has ${n} weaknesses`); } assert.ok(stats(make('elderoak', 40, 1)).hp > stats(make('dozel', 10, 1)).hp);
});
test('every light opens the way to the next, and nothing is stuck in a wall', () => {
  const reach = n => { const seen = new Set(), st = [[72, 199]]; while (st.length) { const [x, z] = st.pop(), k = x + ',' + z; if (seen.has(k) || blocked(x, z, n)) continue; seen.add(k); st.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]); } return q => [0, 1, -1, 2, -2].some(a => [0, 1, -1, 2, -2].some(b => seen.has(Math.round(q.x + a) + ',' + Math.round(q.z + b)))); };
  for (let n = 0; n <= 4; n++) { const at = reach(n), w = FOLK.find(f => f.crest === n); assert.ok(at(w), `${w.name} can be reached with ${n} lights`); if (n < 4) assert.ok(!at(FOLK.find(f => f.crest === 4)), 'the summit waits'); } const all = reach(4); for (const q of [...FOLK, ...CAMPS, ...FINDS, SKY]) assert.ok(all(q), q.id);
  const p = {x: 72, z: 160}; for (let i = 0; i < 900; i++) walk(p, 0, -.1, 0); assert.ok(p.z > GATES[0].z - 90, 'a shut gate holds'); assert.ok(!blocked(p.x, p.z, 0));
});
for (const [name, solo, sp] of [['alone', 0, ['dozel']], ['side by side', null, ['smoulby', 'paddlit']]]) test(`the whole adventure can be finished ${name}`, () => {
  const b = new Bots(11, solo, sp), r = b.story(3); assert.ok(!r.stuck, r.stuck); assert.ok(r.got, 'the Sky Lantern joins'); assert.equal(crests(b.s), 5); assert.ok(b.log.lost < 16, `lost ${b.log.lost}`); for (const i of b.on) { const u = b.u(i); assert.ok(u.team.length <= 6 && u.team.every(m => m.hp <= stats(m).hp && m.mv.length <= 4 && m.xp < need(m.lv) || m.lv === 50)); assert.ok(Object.values(u.bag).every(n => n >= 0) && u.coins >= 0); } near(b.s, JSON.parse(JSON.stringify(b.s)));
});
const pair = (seed = 3) => { const b = new Bots(seed, null); b.go(72, 166); return b; };
test('trading swaps two friends only when both agree', () => {
  const b = pair(), {s} = b, [m0, m1] = [s.u0.team[0].id, s.u1.team[0].id]; b.act(0, {k: 'ask', v: 'trade'}); b.act(0, {k: 'yes'}); assert.equal(s.trade, null, 'nobody answers their own question'); b.act(1, {k: 'yes'}); assert.ok(s.trade); b.act(0, {k: 'ok', v: 1}); assert.deepEqual(s.trade.ok, [0, 0], 'not before both have picked'); b.act(0, {k: 'offer', i: 0}); b.act(1, {k: 'offer', i: 0}); b.act(0, {k: 'ok', v: 1}); b.act(1, {k: 'offer', i: 0}); assert.deepEqual(s.trade.ok, [0, 0], 'changing the offer asks again'); b.act(0, {k: 'ok', v: 1}); b.act(1, {k: 'ok', v: 1});
  assert.equal(s.trade, null); assert.equal(s.u0.team[0].id, m1); assert.equal(s.u1.team[0].id, m0); assert.equal(s.u0.dex[s.u0.team[0].sp], 2); b.act(1, {k: 'ask', v: 'trade'}); b.act(0, {k: 'no'}); assert.equal(s.ask, null);
});
test('a friendly battle has a winner and leaves both teams as they were', () => { const b = pair(5), {s} = b, was = JSON.stringify([s.u0.team, s.u1.team, s.u0.coins]); b.act(0, {k: 'ask', v: 'duel'}); b.act(1, {k: 'yes'}); assert.equal(s.b0?.kind || s.b1?.kind, 'duel'); assert.match(b.battle(), /win|lose/); assert.equal(JSON.stringify([s.u0.team, s.u1.team, s.u0.coins]), was); assert.deepEqual(s.inb, [-1, -1]); });
test('a partner can walk over and join a battle that has already begun', () => {
  const b = pair(8), {s} = b; b.act(1, {k: 'm', e: s.tp[1], p: [72, 190, 0]}); b.act(0, {k: 'm', e: s.tp[0], p: [67.5, 171, 0]}); b.act(0, {k: 'talk', id: 'pip'}); assert.equal(s.inb[1], -1); b.act(1, {k: 'join'}); assert.equal(s.inb[1], -1, 'too far away'); b.act(1, {k: 'm', e: s.tp[1], p: [69, 171.5, 0]}); b.act(1, {k: 'join'}); assert.equal(s.inb[1], s.inb[0]); const q = s['b' + s.inb[0]]; assert.deepEqual(waiting(s, q).sort(), [0, 1]); b.battle(); assert.deepEqual(s.inb, [-1, -1]);
});
test('lanterns work better on tired wildlings, and never on somebody else\'s', () => {
  const m = make('tuffet', 8, 1), full = odds(m, ITEMS.paper); m.hp = 1; assert.ok(odds(m, ITEMS.paper) > full * 1.5); const b = new Bots(2, 0); b.go(67.5, 171.4); b.act(0, {k: 'talk', id: 'pip'}); const n = b.u(0).bag.paper; b.act(0, {k: 'do', a: {k: 'item', id: 'paper', to: 1}}); assert.equal(b.u(0).bag.paper, n); assert.equal(b.s.b0.sel[0] ?? null, null);
});
test('if someone drops out mid-battle, their wildling carries on until they return', () => {
  const b = pair(12), {s} = b; b.go(67.5, 171.4); b.act(0, {k: 'talk', id: 'pip'}); const q = s['b' + s.inb[0]]; assert.equal(s.inb[1], s.inb[0]); b.ctx.solo = 0; b.on = [0]; assert.match(b.battle(), /win|lose/); b.wait(2); assert.deepEqual(s.inb, [-1, -1]); assert.equal(q.ph, 'end');
});
test('coming back later keeps the team and drops half-finished battles', () => { const b = new Bots(4, 0); b.go(67.5, 171.4); b.act(0, {k: 'talk', id: 'pip'}); const s = JSON.parse(JSON.stringify(b.s)); for (const m of s.u0.team) m.hp = 0; G.resume(s, b.ctx); assert.deepEqual(s.inb, [-1, -1]); assert.ok(s.u0.team[0].hp > 0, 'nobody is left worn out'); assert.equal(landAt(s.p[0].x, s.p[0].z).id, 'home'); });
test('cheating messages change nothing', () => {
  const b = new Bots(6, 0), {s} = b, was = () => JSON.stringify([s.u0, s.p, s.crest, s.beat, s.inb]), w = was(); for (const a of [{k: 'm', e: s.tp[0], p: [2, 2, 0]}, {k: 'm', e: s.tp[0], p: [NaN, 160, 0]}, {k: 'm', e: -5, p: [72, 166, 0]}, {k: 'talk', id: 'rowan'}, {k: 'sky'}, {k: 'camp', id: 'c8'}, {k: 'warp', id: 'c8'}, {k: 'buy', id: 'gold', n: 10}, {k: 'buy', id: '__proto__'}, {k: 'take', id: FINDS[0].id}, {k: 'use', id: 'pie', i: 0}, {k: 'unbox', i: 0}, {k: 'box', i: 0}, {k: 'learn', i: 0, m: 'nothing', at: 0}, {k: 'start', sp: 'aurelk'}, {k: 'start', sp: 'paddlit'}, {k: 'do', a: {k: 'run'}}, {k: 'join'}, {k: 'ask', v: 'duel'}]) b.act(0, a); assert.equal(was(), w);
});
test('nothing starts a wild battle but the button, and a partner presses to join', () => {
  const b = pair(3), {s} = b, w = {i: 777, zn: 0, sp: 'fizzby', lv: 3, g: 0, m: 0, x: 72, zz: 164, tx: 72, tz: 164, t0: 0, t1: 1e9, al: 0}; s.wild = [w]; b.go(72, 164); s.calm = [0, 0]; b.wait(6); assert.deepEqual(s.inb, [-1, -1], 'standing on one does nothing');
  s.wild = [w]; for (const id of [778, 'x', null, -1, 1.5]) b.act(0, {k: 'wild', id}); assert.equal(s.inb[0], -1); b.act(0, {k: 'm', e: s.tp[0], p: [72, 174, 0]}); b.act(0, {k: 'wild', id: 777}); assert.equal(s.inb[0], -1, 'too far away'); b.act(0, {k: 'm', e: s.tp[0], p: [72, 166, 0]}); b.act(0, {k: 'wild', id: 777});
  assert.ok(s.inb[0] >= 0); assert.equal(s.inb[1], -1, 'the partner is not pulled in'); const q = s['b' + s.inb[0]]; assert.equal(q.c.length, 2); b.act(1, {k: 'join'}); assert.equal(s.inb[1], s.inb[0]); assert.deepEqual([q.c.length, q.c.filter(c => c.side === 1).length], [4, 2]); assert.deepEqual(q.c.map(c => c.k), [0, 1, 2, 3]); b.battle(); assert.deepEqual(s.inb, [-1, -1]);
});
