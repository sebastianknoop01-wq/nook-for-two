import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {flips} from '../js/games/reversi.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
test('opening move flips one', () => {
  const s = g.create(ctx());
  assert.equal(flips(s.board, 2, 3, 0).length, 1);
  g.act(s, {r: 2, c: 3}, 0);
  assert.equal(s.board.filter(v => v === 0).length, 4); assert.equal(s.turn, 1);
});
test('automatic pass, then game end', () => {
  const s = g.create(ctx());
  s.board.fill(-1);
  s.board[0] = 0; s.board[1] = 1; s.board[16] = 0; s.board[17] = 1;
  g.act(s, {r: 0, c: 2}, 0);
  assert.equal(s.turn, 0); assert.equal(s.passed, true);
  g.act(s, {r: 2, c: 2}, 0);
  assert.equal(s.over.winner, 0);
});
test('a whole random game finishes', () => {
  const c = ctx(), s = g.create(c);
  for (let n = 0; n < 200 && !s.over; n++) {
    const opts = [...Array(64).keys()].filter(i => flips(s.board, i >> 3, i & 7, s.turn).length);
    const i = opts[Math.floor(c.rand() * opts.length)];
    g.act(s, {r: i >> 3, c: i & 7}, s.turn);
  }
  assert.ok(s.over);
});
