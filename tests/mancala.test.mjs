import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g from '../js/games/mancala.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
test('extra turn when ending in the store', () => {
  const s = g.create(ctx());
  g.act(s, {pit: 2}, 0);
  assert.equal(s.turn, 0); assert.equal(s.pits[6], 1);
});
test('capture, skipping the other store', () => {
  const s = g.create(ctx());
  s.pits = [1,0,0,0,0,1,0, 0,0,0,0,5,3,0];
  g.act(s, {pit: 0}, 0);
  assert.equal(s.pits[6], 6); assert.equal(s.pits[11], 0);
  const t = g.create(ctx()); t.pits = [0,0,0,0,0,9,0, 1,1,1,1,1,1,0];
  g.act(t, {pit: 5}, 0);
  assert.equal(t.pits[13], 0); assert.equal(t.pits.reduce((a, b) => a + b), 15);
});
test('empty side sweeps and ends', () => {
  const s = g.create(ctx());
  s.pits = [0,0,0,0,0,1,20, 2,0,0,0,0,0,10];
  g.act(s, {pit: 5}, 0);
  assert.deepEqual(s.pits, [0,0,0,0,0,0,21, 0,0,0,0,0,0,12]);
  assert.equal(s.over.winner, 0);
});
