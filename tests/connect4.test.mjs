import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g from '../js/games/connect4.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
const run = (s, cols) => cols.forEach(col => g.act(s, {col}, s.turn, ctx()));
test('four in a row wins and later moves are ignored', () => {
  const s = g.create(ctx({first: 1}));
  run(s, [0, 1, 0, 1, 0, 1, 0]);
  assert.equal(s.over.winner, 1); assert.equal(s.win.length, 4);
  run(s, [3]); assert.equal(s.ply, 7);
});
test('full column and out of turn are ignored', () => {
  const s = g.create(ctx());
  run(s, [0, 0, 0, 0, 0, 0, 0]); assert.equal(s.ply, 6);
  g.act(s, {col: 1}, 1 - s.turn); assert.equal(s.ply, 6);
});
