import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g from '../js/games/memory.js';

test('match keeps turn, mismatch flips back after about a second', () => {
  const c = ctx(), s = g.create(c);
  const pair = v => s.cards.flatMap((x, i) => x === v ? [i] : []);
  for (const i of pair(0)) g.act(s, {t: 'flip', i}, 0, c);
  assert.deepEqual(s.score, [1, 0]); assert.equal(s.turn, 0);
  g.act(s, {t: 'flip', i: pair(1)[0]}, 0, c); g.act(s, {t: 'flip', i: pair(2)[0]}, 0, c);
  g.act(s, {t: 'flip', i: pair(3)[0]}, 0, c);
  assert.equal(s.up.length, 2);
  g.tick(s, .5, c); assert.equal(s.up.length, 2);
  g.tick(s, .6, c); assert.deepEqual(s.up, []); assert.equal(s.turn, 1);
  for (let v = 1; v < 12; v++) for (const i of pair(v)) g.act(s, {t: 'flip', i}, 1, c);
  assert.equal(s.over.winner, 1);
});
