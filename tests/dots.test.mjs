import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g from '../js/games/dots.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
test('closing a box scores and moves again', () => {
  const s = g.create(ctx());
  for (const [o, r, c] of [['h', 0, 0], ['h', 1, 0], ['v', 0, 0]]) g.act(s, {o, r, c}, s.turn);
  assert.equal(s.turn, 1);
  g.act(s, {o: 'v', r: 0, c: 1}, 1);
  assert.equal(s.boxes[0][0], 1); assert.equal(s.turn, 1);
});
test('filling the board ends the game', () => {
  const s = g.create(ctx());
  for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) g.act(s, {o: 'h', r, c}, s.turn);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) g.act(s, {o: 'v', r, c}, s.turn);
  assert.equal(s.boxes.flat().filter(v => v >= 0).length, 36);
  assert.ok(s.over);
});
