import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {randomFleet, SHIPS} from '../js/games/battleship.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
const cells = (f) => f.flatMap((x, i) => Array.from({length: SHIPS[i]}, (_, k) => x.vert ? (x.r + k) * 10 + x.c : x.r * 10 + x.c + k));
test('random fleets are legal; bad fleets are refused', () => {
  const c = ctx();
  for (let n = 0; n < 50; n++) assert.equal(new Set(cells(randomFleet(c.rand))).size, 17);
  const s = g.create(c);
  g.act(s, {t: 'ready', ships: Array(5).fill({r: 0, c: 0})}, 0);
  g.act(s, {t: 'ready', ships: [null, null, null, null, null]}, 0);
  assert.equal(s.fleets[0], null);
});
test('hit shoots again, miss passes, sinking all wins', () => {
  const c = ctx({first: 1}), s = g.create(c), ships = [0, 1, 2, 3, 4].map(r => ({r, c: 0, vert: false}));
  g.act(s, {t: 'fire', i: 0}, 1); assert.equal(s.ply, 0);
  for (const seat of [0, 1]) g.act(s, {t: 'ready', ships}, seat);
  g.act(s, {t: 'fire', i: 99}, 1); assert.equal(s.turn, 0);
  g.act(s, {t: 'fire', i: 0}, 0); assert.equal(s.turn, 0);
  g.act(s, {t: 'fire', i: 0}, 0); assert.equal(s.ply, 2);
  for (const i of cells(ships)) g.act(s, {t: 'fire', i}, 0);
  assert.equal(s.over.winner, 0);
});
test('both players are told which ship went down', () => {
  const c = ctx({first: 0}), s = g.create(c), ships = [0, 1, 2, 3, 4].map(r => ({r, c: 0, vert: false}));
  for (const seat of [0, 1]) g.act(s, {t: 'ready', ships}, seat);
  g.act(s, {t: 'fire', i: 40}, 0); assert.equal(s.last.sank, -1); assert.equal(s.sank, null);
  g.act(s, {t: 'fire', i: 41}, 0); assert.equal(s.last.sank, 4); assert.deepEqual(s.sank, {sea: 1, k: 4, ply: 2});
  assert.match(g.status(s, 0, ['Ann', 'Bo']), /You sank the Destroyer/); assert.match(g.status(s, 1, ['Ann', 'Bo']), /Ann sank your Destroyer/);
  g.act(s, {t: 'fire', i: 99}, 0); assert.equal(s.last.sank, -1); assert.equal(s.sank.k, 4);
  assert.deepEqual(json(s), s);
});
