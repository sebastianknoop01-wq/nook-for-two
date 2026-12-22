import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g from '../js/games/gomoku.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
test('five on a diagonal wins, four does not', () => {
  const s = g.create(ctx({first: 1}));
  for (let i = 0; i < 4; i++) { g.act(s, {r: i, c: i}, 1); g.act(s, {r: 14, c: i}, 0); }
  assert.ok(!s.over);
  g.act(s, {r: 4, c: 4}, 1);
  assert.equal(s.over.winner, 1); assert.equal(s.win.length, 5);
});
