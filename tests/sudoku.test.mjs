import test from 'node:test'; import assert from 'node:assert/strict';
import game, {generate, solutions, easy, PEERS, LEVELS} from '../js/games/sudoku.js'; import {ctx, seeded} from './helpers.mjs';
const valid = g => g.every((v, i) => v >= 1 && v <= 9 && PEERS[i].every(j => g[j] !== v));
test('puzzles have exactly one solution, match their level and are quick to make', () => {
  for (let level = 0; level < 3; level++) for (let seed = 1; seed <= 12; seed++) {
    const t = performance.now(), {puzzle, solution} = generate(level, seeded(seed * 31 + level));
    assert.ok(performance.now() - t < 500, `level ${level} seed ${seed} was slow`);
    assert.ok(valid(solution)); assert.equal(solutions(puzzle).count, 1);
    assert.ok(puzzle.every((v, i) => !v || v === solution[i]));
    const givens = puzzle.filter(Boolean).length;
    if (level === 0) { assert.ok(easy(puzzle)); assert.ok(givens >= LEVELS[0][2] && givens < 48); }
    if (level === 1) assert.ok(givens >= 32 && givens <= 38, String(givens));
    if (level === 2) assert.ok(givens <= 30, String(givens));
  }
});
const start = (level = 0) => { const c = ctx(), s = game.create(c); game.act(s, {k: 'level', v: level}, 0, c); return {c, s}; };
test('level is chosen once', () => {
  const c = ctx(), s = game.create(c);
  for (const v of [3, -1, '0', null]) game.act(s, {k: 'level', v}, 0, c);
  assert.equal(s.phase, 'level');
  game.act(s, {k: 'level', v: 1}, 1, c); const p = [...s.puzzle];
  game.act(s, {k: 'level', v: 2}, 0, c); assert.deepEqual(s.puzzle, p); assert.equal(s.level, 1);
});
test('right digits are coloured, wrong digits cost a heart, notes are shared and tidied', () => {
  const {c, s} = start(), i = s.fill.indexOf(0), v = s.solution[i], wrong = v % 9 + 1;
  const peer = PEERS[i].find(j => !s.fill[j]);
  game.act(s, {k: 'sel', i}, 1, c); assert.equal(s.sel[1], i);
  game.act(s, {k: 'note', i: peer, v}, 0, c); game.act(s, {k: 'note', i: peer, v: wrong}, 1, c);
  game.act(s, {k: 'put', i, v: wrong}, 1, c);
  assert.equal(s.hearts, 4); assert.equal(s.fill[i], 0); assert.deepEqual(s.miss, {n: 1, i, v: wrong, seat: 1});
  game.act(s, {k: 'put', i, v}, 1, c);
  assert.equal(s.fill[i], v); assert.equal(s.by[i], 1); assert.equal(s.notes[peer], 1 << wrong);
  game.act(s, {k: 'put', i, v: wrong}, 0, c); assert.equal(s.hearts, 4, 'a filled square cannot be changed');
  game.act(s, {k: 'erase', i: peer}, 0, c); assert.equal(s.notes[peer], 0);
});
test('a robot pair solves every level', () => {
  for (let level = 0; level < 3; level++) {
    const {c, s} = start(level);
    s.fill.forEach((v, i) => { if (!v) game.act(s, {k: 'put', i, v: s.solution[i]}, i % 2, c); });
    assert.equal(s.over.winner, 'team'); assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
});
test('five mistakes lose and nothing moves afterwards', () => {
  const {c, s} = start(), i = s.fill.indexOf(0), wrong = s.solution[i] % 9 + 1;
  for (let k = 0; k < 5; k++) game.act(s, {k: 'put', i, v: wrong}, 0, c);
  assert.equal(s.over.winner, 'lost');
  game.act(s, {k: 'put', i, v: s.solution[i]}, 0, c); assert.equal(s.fill[i], 0);
});
