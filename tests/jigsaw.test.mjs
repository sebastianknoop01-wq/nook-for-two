import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {home} from '../js/games/jigsaw.js';

test('grab locks per seat, snapping, finishing', () => {
  const c = ctx(), s = g.create(c);
  g.act(s, {t: 'grab', i: 0}, 0, c); g.act(s, {t: 'grab', i: 0}, 1, c); g.act(s, {t: 'grab', i: 1}, 1, c);
  assert.deepEqual(s.held, [0, 1]);
  g.act(s, {t: 'grab', i: 2}, 0, c); assert.deepEqual(s.held, [2, 1]);
  g.act(s, {t: 'move', x: NaN, y: 0}, 0, c);
  g.act(s, {t: 'drop', x: home(2)[0] + 40, y: home(2)[1]}, 0, c); assert.equal(s.placed[2], false);
  for (let i = 0; i < 24; i++) {
    if (i === 1) g.act(s, {t: 'drop', x: 20, y: 20}, 1, c);
    g.act(s, {t: 'grab', i}, 0, c);
    g.act(s, {t: 'drop', x: home(i)[0] + 8, y: home(i)[1] - 8}, 0, c);
    assert.deepEqual(s['p' + i], home(i));
  }
  assert.equal(s.over.winner, 'team');
  assert.ok(JSON.stringify(s).length < 1500);
});
