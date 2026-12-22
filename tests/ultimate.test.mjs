import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g from '../js/games/ultimate.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
test('square sends partner to that board', () => {
  const s = g.create(ctx());
  g.act(s, {b: 4, i: 2}, 0);
  g.act(s, {b: 4, i: 0}, 1); assert.equal(s.ply, 1);
  g.act(s, {b: 2, i: 0}, 1); assert.equal(s.next, 0);
});
test('finished target gives a free choice; three boards win', () => {
  const s = g.create(ctx());
  s.won = [0, 0, -1, -1, -1, -1, -1, -1, -1];
  s.cells[2] = [0, 0, -1, -1, -1, -1, -1, -1, -1];
  g.act(s, {b: 2, i: 2}, 0);
  assert.equal(s.over.winner, 0); assert.equal(s.next, -1);
});
