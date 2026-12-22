import test from 'node:test'; import assert from 'node:assert/strict';
import {GAMES, registry} from '../js/registry.js'; import {cover} from '../js/covers.js'; import {ctx} from './helpers.mjs';
const junk = r => { const v = () => [0, 1, 2, 3, 4, 7, -1, 1e9, .5, null, undefined, 'x', '', NaN, {}, [], [0, 0, 0], true, '__proto__'][Math.floor(r() * 19)], a = {}; for (const k of ['i', 'v', 'x', 'y', 'r', 'c', 'p', 'f', 't', 'n', 'id', 'w', 'g', 'tool', 'from', 'to', 'a', 'b', 'col', 'row', 'pit', 'cell']) if (r() < .7) a[k] = v(); return a; };
for (const G of GAMES) test(`${G.id}: loads, starts, shrugs off bad input, stays plain JSON`, async () => {
  const m = await registry.load(G.id), c = ctx(), s = m.create(c); assert.ok(cover(G.id).length > 200);
  const src = m.act.toString(), ks = [...new Set([...src.matchAll(/(?:===?\s*|case\s+)['"]([a-z-]{1,12})['"]/g)].map(x => x[1]))];
  for (let i = 0; i < 1500; i++) { m.act(s, {k: ks[i % (ks.length || 1)], type: ks[i % (ks.length || 1)], ...junk(c.rand)}, i % 2, c); if (s.over) break; if (i % 3 === 0) m.tick?.(s, 1 / 60, c); m.status?.(s, i % 2, c.names); }
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});
