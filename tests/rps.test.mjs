import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g from '../js/games/rps.js';

test('secret choice, reveal, first to five', () => {
  const c = ctx(), s = g.create(c);
  g.act(s, {t: 'pick', v: 'toString'}, 0, c); assert.equal(s.pick[0], null);
  for (let i = 0; i < 5; i++) {
    g.act(s, {t: 'pick', v: 'r'}, 0, c); g.act(s, {t: 'pick', v: 'p'}, 0, c);
    assert.equal(s.pick[0], 'r');
    g.act(s, {t: 'pick', v: 's'}, 1, c);
    assert.equal(s.phase, 'reveal');
    g.tick(s, 1, c); assert.equal(s.phase, 'reveal');
    g.tick(s, .6, c);
  }
  assert.equal(s.over.winner, 0); assert.deepEqual(s.score, [5, 0]);
});
