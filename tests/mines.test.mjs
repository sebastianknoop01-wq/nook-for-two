import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {around, MINES} from '../js/games/mines.js';

test('first click opens a safe area', () => {
  const c = ctx();
  for (const i of [0, 15, 85, 159]) {
    const s = g.create(c);
    g.act(s, {t: 'open', i}, 0, c);
    assert.equal(s.mines.length, MINES); assert.equal(s.hearts, 3);
    for (const j of [i, ...around(i)]) assert.ok(s.open[j] && !s.mines.includes(j));
  }
});
test('flags, shared hearts, chording', () => {
  const c = ctx(), s = g.create(c);
  g.act(s, {t: 'open', i: 85}, 0, c);
  const hidden = s.mines.find(i => !s.open[i]);
  g.act(s, {t: 'flag', i: hidden}, 1, c); g.act(s, {t: 'open', i: hidden}, 0, c);
  assert.equal(s.hearts, 3);
  for (const m of s.mines) s.flags[m] = 1;
  for (let n = 0; n < 20 && !s.over; n++) for (let i = 0; i < 160 && !s.over; i++) if (s.open[i]) g.act(s, {t: 'open', i}, 1, c);
  assert.equal(s.over.winner, 'team');
});
test('three mines lose', () => {
  const c = ctx(), s = g.create(c);
  g.act(s, {t: 'open', i: 85}, 0, c);
  for (const i of s.mines.slice(0, 3)) g.act(s, {t: 'open', i}, 1, c);
  assert.equal(s.over.winner, 'lost');
});
