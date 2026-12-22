import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {score, total, BOXES} from '../js/games/dice.js';

test('scoring', () => {
  assert.equal(score('fh', [2, 2, 3, 3, 3]), 25);
  assert.equal(score('ss', [1, 2, 3, 4, 4]), 30);
  assert.equal(score('ls', [2, 3, 4, 5, 6]), 40);
  assert.equal(score('five', [6, 6, 6, 6, 6]), 50);
  assert.equal(score('3', [3, 3, 1, 2, 3]), 9);
  assert.equal(total({4: 16, 5: 25, 6: 24}), 100);
});
test('turns, holds, three rolls, full game', () => {
  const c = ctx(), s = g.create(c);
  g.act(s, {t: 'score', k: '1'}, 0, c); g.act(s, {t: 'roll'}, 1, c); g.act(s, null, 0, c);
  assert.equal(s.rolls, 0);
  g.act(s, {t: 'roll'}, 0, c); g.act(s, {t: 'hold', i: 0}, 0, c);
  const kept = s.dice[0];
  for (let i = 0; i < 5; i++) g.act(s, {t: 'roll'}, 0, c);
  assert.equal(s.rolls, 3); assert.equal(s.dice[0], kept);
  for (const [k] of BOXES) for (const seat of [0, 1]) { if (!s.rolls) g.act(s, {t: 'roll'}, seat, c); g.act(s, {t: 'score', k}, seat, c); }
  assert.ok(s.over);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), s);
});
