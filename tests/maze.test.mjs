import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {LEVELS, HEARTS, build, next, way, passable} from '../js/games/maze.js';

const dir = (m, a, b) => [0, 1, 2, 3].find(d => m.open[a] & 1 << d && next(a, d, m.w, m.h) === b);
const near = (m, i) => [0, 1, 2, 3].filter(d => m.open[i] & 1 << d).map(d => next(i, d, m.w, m.h));
// Walks like a careful couple: one step a second, never into a trap or a wolf.
function walk(s, c, to) {
  const m = s.maze, L = m.beasts.reduce((n, p) => n * p.length, 1), t0 = s.beat, at = (p, t) => p[t % p.length], seen = new Set([s.at * L + t0 % L]), q = [{i: s.at, t: t0, p: null}]; let hit = null;
  for (const n of q) { if (n.i === to) { hit = n; break; } for (const j of [n.i, ...near(m, n.i)]) { if (m.traps.includes(j) || j === m.exit && to !== m.exit || m.beasts.some(p => at(p, n.t) === j || at(p, n.t + 1) === j)) continue; const k = j * L + (n.t + 1) % L; if (!seen.has(k)) { seen.add(k); q.push({i: j, t: n.t + 1, p: n}); } } }
  assert.ok(hit, 'a safe way exists'); const steps = []; for (let n = hit; n.p; n = n.p) steps.unshift(n.i); const level = s.level;
  for (const j of steps) { if (j !== s.at) g.act(s, {t: 'move', d: dir(m, s.at, j)}, 1 - s.guide, c); if (s.level !== level || s.over) return; const b = s.beat; for (let k = 0; k < 200 && m.beasts.length && s.beat === b; k++) g.tick(s, .05, c); if (!m.beasts.length) g.tick(s, .2, c); }
}
test('every maze can be finished: keys and door are reachable past traps and wolves', () => {
  const c = ctx();
  for (let n = 0; n < 90; n++) {
    const k = n % LEVELS.length, l = LEVELS[k], m = build(k, c.rand);
    assert.equal(m.keys.length, l.keys); assert.equal(m.beasts.length, l.beasts); assert.ok(m.traps.length >= l.traps * .8);
    for (const x of [...m.keys, m.exit]) { assert.ok(way(m, m.start, x, m.traps)); assert.ok(passable(m, m.start, x)); assert.ok(!m.beasts.flat().includes(x)); }
    assert.ok(!m.beasts.flat().includes(m.start)); for (const p of m.beasts) { assert.ok(p.length >= 8); p.forEach((i, j) => assert.ok(near(m, i).includes(p[(j + 1) % p.length]))); }
    if (n < 6 * 6 && k > 0) assert.ok(new Set(m.signs.filter(Boolean)).size > 4);
  }
});
test('a careful couple can win the whole game, swapping jobs each time', () => {
  const c = ctx(), s = g.create(c); let n = 0;
  while (!s.over && n++ < 40) { assert.equal(s.guide, s.level % 2); const key = s.maze.keys.find(k => !s.got.includes(k)); walk(s, c, key ?? s.maze.exit); }
  assert.equal(s.over.winner, 'team'); assert.equal(s.hits, 0); assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});
test('traps cost a heart, the door is locked without the key, and three mistakes lose', () => {
  const c = ctx(), s = g.create(c), m = s.maze, trap = m.traps.map(t => way(m, m.start, t, [...m.traps, m.exit])).find(Boolean);
  const run = p => p.slice(1).forEach(j => g.act(s, {t: 'move', d: dir(m, s.at, j)}, 1, c));
  g.act(s, {t: 'move', d: dir(m, s.at, trap[1])}, 0, c); assert.equal(s.at, m.start, 'the guide cannot walk');
  run(way(m, m.start, m.exit, [...m.traps, ...m.keys]) || way(m, m.start, m.exit, m.traps)); if (!s.got.length) { assert.equal(s.ev.k, 'locked'); assert.notEqual(s.at, m.exit); assert.equal(s.level, 0); } s.at = m.start;
  run(trap); assert.equal(s.hearts, HEARTS - 1); assert.equal(s.at, m.start); assert.equal(s.ev.k, 'trap'); run(trap); run(trap); assert.equal(s.over.winner, 'lost');
});
test('the lamp only burns once you move, slower alone, and going dark costs a heart', () => {
  const c = ctx(), s = g.create(c), m = s.maze; for (let i = 0; i < 50; i++) g.tick(s, .1, c); assert.equal(s.lamp, LEVELS[0].time);
  const j = near(m, m.start).find(i => !m.traps.includes(i)); g.act(s, {t: 'move', d: dir(m, m.start, j)}, 1, c); for (let i = 0; i < 100; i++) g.tick(s, .1, c); assert.ok(Math.abs(LEVELS[0].time - s.lamp - 10) < .6);
  const a = g.create({...ctx(), solo: 0}); a.burn = 1; for (let i = 0; i < 100; i++) g.tick(a, .1, {...c, solo: 0}); assert.ok(Math.abs(LEVELS[0].time - a.lamp - 5) < .6);
  for (let i = 0; i < 1000 && s.hearts === HEARTS; i++) g.tick(s, .1, c); assert.equal(s.hearts, HEARTS - 1); assert.equal(s.ev.k, 'lamp'); assert.ok(s.lamp > 20);
});
test('a wolf that reaches you sends you back', () => { const c = ctx(), s = g.create(c); while (!s.over && s.level < 1) walk(s, c, s.maze.keys.find(k => !s.got.includes(k)) ?? s.maze.exit); const p = s.maze.beasts[0]; s.at = p[(s.beat + 1) % p.length]; const n = s.hearts; for (let i = 0; i < 60 && s.hearts === n; i++) g.tick(s, .1, c); assert.equal(s.hearts, n - 1); assert.equal(s.ev.k, 'wolf'); });
test('junk is ignored', () => { const c = ctx(), s = g.create(c), b = JSON.stringify(s); for (const a of [null, {}, {t: 'move'}, {t: 'move', d: 9}, {t: 'move', d: '1'}, {t: 'x', d: 1}]) for (const seat of [0, 1]) g.act(s, a, seat, c); assert.equal(JSON.stringify(s), b); });
