import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {LADDERS, SNAKES} from '../js/games/ladders.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
const rig = n => ctx({rand: () => (n - 1) / 6 + .01});
test('six rolls again, ladders and snakes move you', () => {
  const s = g.create(ctx());
  g.act(s, {t: 'roll'}, 0, rig(4)); assert.equal(s.pos[0], LADDERS[4]); assert.equal(s.turn, 1);
  s.pos[1] = 11; g.act(s, {t: 'roll'}, 1, rig(6)); assert.equal(s.pos[1], SNAKES[17]); assert.equal(s.turn, 1);
});
test('exact 100 is needed', () => {
  const s = g.create(ctx());
  s.pos[0] = 97; g.act(s, {t: 'roll'}, 0, rig(5)); assert.equal(s.pos[0], 97);
  s.turn = 0; g.act(s, {t: 'roll'}, 0, rig(3)); assert.equal(s.over.winner, 0);
});
test('no snake or ladder chains into another', () => {
  const starts = new Set([...Object.keys(LADDERS), ...Object.keys(SNAKES)].map(Number));
  for (const end of [...Object.values(LADDERS), ...Object.values(SNAKES)]) assert.ok(!starts.has(end));
});
