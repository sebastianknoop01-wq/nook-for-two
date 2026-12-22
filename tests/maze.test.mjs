import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {SIZES, build, next} from '../js/games/maze.js';

function route(m, to, avoid = []) {
  const seen = new Set([0]), q = [[0, []]];
  for (const [i, p] of q) {
    if (i === to) return p;
    for (let d = 0; d < 4; d++) {
      const j = next(i, d, m.w, m.h);
      if (m.open[i] & 1 << d && !seen.has(j) && (j === to || !avoid.includes(j))) { seen.add(j); q.push([j, [...p, d]]); }
    }
  }
}
test('every level is solvable without touching traps', () => {
  const c = ctx();
  for (let n = 0; n < 40; n++) {
    const m = build(n % 5, c.rand);
    assert.ok(route(m, m.w * m.h - 1, m.traps));
    assert.equal(m.traps.length, 2 + n % 5);
  }
});
test('traps send back, only the walker moves, roles swap, team wins', () => {
  const c = ctx(), s = g.create(c);
  for (const d of route(s.maze, s.maze.traps[0])) g.act(s, {t: 'move', d}, 1, c);
  assert.equal(s.at, 0); assert.equal(s.hits, 1);
  for (let l = 0; l < SIZES.length; l++) {
    assert.equal(s.guide, l % 2);
    const path = route(s.maze, s.maze.w * s.maze.h - 1, s.maze.traps);
    g.act(s, {t: 'move', d: path[0]}, s.guide, c); assert.equal(s.at, 0);
    for (const d of path) g.act(s, {t: 'move', d}, 1 - s.guide, c);
  }
  assert.equal(s.over.winner, 'team');
});
