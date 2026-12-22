import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {W, H, PR, MR} from '../js/games/hockey.js';

const c = ctx();
test('paddles stay in their half and bad input is ignored', () => {
  const s = g.create(c);
  g.act(s, {t: 'p', x: 999, y: -50}, 0, c); assert.deepEqual(s.t0, {x: W / 2 - MR, y: MR});
  g.act(s, {t: 'p', x: NaN, y: 1}, 1, c); assert.equal(s.t1.x, W - 150);
});
test('fast puck does not tunnel through walls or a paddle', () => {
  const s = g.create(c);
  s.puck = {x: 500, y: 50, vx: 900, vy: -1400};
  for (let i = 0; i < 30; i++) { g.tick(s, 1 / 30, c); assert.ok(s.puck.y >= PR && s.puck.y <= H - PR); }
  const t = g.create(c);
  t.puck = {x: 400, y: H / 2, vx: -1400, vy: 0};
  for (let i = 0; i < 20; i++) g.tick(t, .05, c);
  assert.ok(t.puck.x > 150); assert.deepEqual(t.score, [0, 0]);
});
test('goals, serve and first to seven', () => {
  const s = g.create(c);
  for (let i = 0; i < 7; i++) {
    s.wait = 0; s.puck = {x: W - 10, y: H / 2 + 130 - 130, vx: 1400, vy: 0}; s.pad1 = s.t1 = {x: W - 150, y: 60};
    for (let k = 0; k < 10 && s.score[0] === i; k++) g.tick(s, 1 / 60, c);
    assert.equal(s.score[0], i + 1);
  }
  assert.equal(s.over.winner, 0);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), s);
});
test('a stuck puck is put back into play', () => {
  const s = g.create(c);
  s.puck = {x: PR, y: PR, vx: 0, vy: 0};
  for (let i = 0; i < 400; i++) g.tick(s, 1 / 60, c);
  assert.ok(Math.hypot(s.puck.x - PR, s.puck.y - PR) > 100);
});
