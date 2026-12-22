import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {QUESTIONS} from '../js/games/rather.js';

test('question bank', () => {
  assert.ok(QUESTIONS.length >= 60);
  assert.ok(QUESTIONS.every(q => q.length === 2 && q[0] && q[1]));
  assert.equal(new Set(QUESTIONS.map(String)).size, QUESTIONS.length);
});
test('twelve rounds, one next per reveal', () => {
  const c = ctx(), s = g.create(c);
  for (let i = 0; i < 12; i++) {
    g.act(s, {t: 'next', i}, 0, c);
    g.act(s, {t: 'pick', v: 0}, 0, c); g.act(s, {t: 'pick', v: 1}, 0, c);
    g.act(s, {t: 'pick', v: i % 2}, 1, c);
    g.act(s, {t: 'next', i}, 0, c);
    if (i < 11) g.act(s, {t: 'next', i}, 1, c);
  }
  assert.equal(s.matches, 6); assert.equal(s.i, 11); assert.equal(s.over.winner, 'team');
});
