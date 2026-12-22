import test from 'node:test'; import assert from 'node:assert/strict';
import {Session, newShared, Differ, applyDiff} from '../js/session.js';
import {seeded} from './helpers.mjs';
const mods = {
  duel: {create: () => ({n: 0}), act(s, a) { s.n++; if (a.end) s.over = {winner: 1}; }},
  farm: {create: () => ({coins: 5}), act(s) { s.coins++; }}
};
const reg = {get: id => Object.hasOwn(mods, id) ? {id, persistent: id === 'farm'} : null, load: async id => mods[id]};
const make = () => new Session(newShared(), reg, seeded());
test('seats stay with people and a third person replaces the absent partner', () => {
  const s = make();
  assert.equal(s.seat('a', 'A', 'a'), 0); assert.equal(s.seat('b', 'B', 'a'), 1);
  assert.equal(s.seat('b', 'B', 'b'), 1); assert.equal(s.seat('a', 'A', 'b'), 0);
  assert.equal(s.seat('c', 'C', 'b'), 0); assert.deepEqual(Object.keys(s.sh.seats).sort(), ['b', 'c']);
});
test('score counts once, and late moves after the end are ignored', async () => {
  const s = make(); await s.cmd({c: 'start', id: 'duel'}, 0); const n = s.sh.game.n;
  await s.cmd({c: 'act', n, a: {end: 1}}, 0); await s.cmd({c: 'act', n, a: {end: 1}}, 0);
  assert.deepEqual(s.sh.score.w, [0, 1]); assert.equal(s.sh.game.state.n, 1);
  await s.cmd({c: 'again'}, 1); await s.cmd({c: 'act', n, a: {}}, 0); assert.equal(s.sh.game.state.n, 0);
});
test('persistent games come back after the lobby and after other games', async () => {
  const s = make(); await s.cmd({c: 'start', id: 'farm'}, 0);
  await s.cmd({c: 'act', n: s.sh.game.n, a: {}}, 0); await s.cmd({c: 'lobby'}, 0);
  await s.cmd({c: 'start', id: 'duel'}, 0); await s.cmd({c: 'start', id: 'farm'}, 0);
  assert.equal(s.sh.game.state.coins, 6);
  const t = new Session(JSON.parse(JSON.stringify(s.sh)), reg); await t.ready();
  await t.cmd({c: 'act', n: t.sh.game.n, a: {}}, 0); assert.equal(t.sh.game.state.coins, 7);
});
test('bad commands do nothing', async () => {
  const s = make(); for (const c of [null, 1, {}, {c: 'start', id: 'nope'}, {c: 'start', id: '__proto__'}, {c: 'act'}, {c: 'peek', id: 3}]) await s.cmd(c, 0);
  assert.equal(s.sh.game, null);
});
test('diffs rebuild the same world on the other side', async () => {
  const s = make(), d = new Differ(), far = newShared(), sync = () => { const m = d.make(s.sh); if (m) applyDiff(far, JSON.parse(JSON.stringify(m))); };
  s.seat('a', 'A', 'a'); sync(); await s.cmd({c: 'start', id: 'duel'}, 0); sync();
  s.sh.game.state.extra = [1]; sync(); assert.deepEqual(far.game.state.extra, [1]);
  delete s.sh.game.state.extra; await s.cmd({c: 'act', n: s.sh.game.n, a: {end: 1}}, 0); sync();
  assert.deepEqual(far, JSON.parse(JSON.stringify(s.sh))); assert.equal(d.make(s.sh), null);
  await s.cmd({c: 'lobby'}, 0); sync(); assert.equal(far.game, null);
});
