import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {tidy} from '../js/games/hangman.js';

test('phrase rules', () => {
  assert.equal(tidy('  hi   there '), 'HI THERE');
  for (const bad of ['a', 'abc1', 'x'.repeat(31), 5, null]) assert.equal(tidy(bad), null);
});
test('four rounds, roles swap, winner', () => {
  const c = ctx(), s = g.create(c);
  g.act(s, {t: 'set', phrase: 'no'}, 1, c); assert.equal(s.phase, 'set');
  for (let r = 0; r < 4; r++) {
    const set = s.setter;
    assert.equal(set, r % 2);
    g.act(s, {t: 'set', phrase: 'ab'}, set, c);
    g.act(s, {t: 'guess', l: 'A'}, set, c); assert.equal(s.guessed.length, 0);
    // seat 1 always solves, seat 0 always fails
    for (const l of set === 0 ? 'AB' : 'CDEFGHI') g.act(s, {t: 'guess', l}, 1 - set, c);
    if (r < 3) { assert.equal(s.phase, 'end'); g.act(s, {t: 'next'}, 0, c); }
  }
  assert.deepEqual(s.pts, [0, 4]); assert.equal(s.over.winner, 1);
});
