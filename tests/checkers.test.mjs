import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {moves} from '../js/games/checkers.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
const empty = () => ({...g.create(ctx()), board: Array(64).fill('')});
const at = (r, c) => r * 8 + c;
test('opening has seven moves, first player starts', () => {
  const s = g.create(ctx({first: 1}));
  assert.equal(moves(s).length, 7);
  assert.equal(s.turn, 1);
  assert.equal(s.board.filter(Boolean).length, 24);
});
test('forced multi-jump then win', () => {
  const s = empty();
  s.board[at(7, 0)] = 'm0'; s.board[at(7, 6)] = 'm0'; s.board[at(6, 1)] = 'm1'; s.board[at(4, 3)] = 'm1';
  g.act(s, {from: at(7, 6), to: at(6, 7)}, 0); assert.equal(s.ply, 0);
  g.act(s, {from: at(7, 0), to: at(5, 2)}, 0); assert.equal(s.must, at(5, 2)); assert.equal(s.turn, 0);
  g.act(s, {from: at(5, 2), to: at(3, 4)}, 0); assert.equal(s.over.winner, 0);
});
test('crowning ends the turn, kings go back, 80 quiet moves draw', () => {
  const s = empty();
  s.board[at(2, 1)] = 'm0'; s.board[at(1, 2)] = 'm1'; s.board[at(1, 4)] = 'm1';
  g.act(s, {from: at(2, 1), to: at(0, 3)}, 0);
  assert.equal(s.board[at(0, 3)], 'k0'); assert.equal(s.turn, 1);
  const k = empty(); k.board[at(3, 2)] = 'k0'; k.board[at(0, 7)] = 'k1'; k.quiet = 79;
  g.act(k, {from: at(3, 2), to: at(4, 3)}, 0);
  assert.equal(k.over.winner, 'draw');
});
