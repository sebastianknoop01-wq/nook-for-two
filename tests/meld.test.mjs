import test from 'node:test'; import assert from 'node:assert/strict';
import game, {same, tries, PAIRS, ROUNDS, LIMIT} from '../js/games/meld.js'; import {ctx, seeded} from './helpers.mjs';
const say = (s, c, x, y) => { game.act(s, {k: 'word', w: x}, 0, c); game.act(s, {k: 'word', w: y}, 1, c); };
test('words are compared loosely', () => {
  assert.equal(same(' Cats '), same('cat'));
  assert.equal(same('GLASS'), 'glass');
  assert.notEqual(same('cat'), same('cot'));
});
test('words stay sealed until both are in, and cannot be changed or repeated', () => {
  const c = ctx(), s = game.create(c);
  for (const w of ['', '   ', '!!', 4, null, {}]) game.act(s, {k: 'word', w}, 0, c);
  assert.deepEqual(s.words, [null, null]); assert.ok(game.hush(s));
  game.act(s, {k: 'word', w: '  Apple '}, 0, c); game.act(s, {k: 'word', w: 'pear'}, 0, c);
  assert.equal(s.words[0], 'apple'); assert.equal(s.trail.length, 0);
  game.act(s, {k: 'pair'}, 1, c); assert.equal(s.trail.length, 0, 'no pair once somebody has written');
  game.act(s, {k: 'word', w: 'boat'}, 1, c);
  assert.deepEqual(s.trail, [['apple', 'boat']]); assert.deepEqual(s.words, [null, null]);
  game.act(s, {k: 'word', w: 'Apples'}, 1, c);
  assert.equal(s.words[1], null); assert.deepEqual(s.deny, {n: 1, seat: 1, w: 'apples'});
  say(s, c, 'harbour', 'Harbours');
  assert.equal(s.phase, 'met'); assert.deepEqual(s.results, [2]); assert.equal(s.best, 2);
});
test('a starting pair does not count as a try', () => {
  const c = ctx(), s = game.create(c);
  game.act(s, {k: 'pair'}, 0, c); game.act(s, {k: 'pair'}, 1, c);
  assert.equal(s.trail.length, 1); assert.ok(PAIRS.some(p => p.join() === s.trail[0].join())); assert.equal(tries(s), 0);
  say(s, c, 'tea', 'tea'); assert.deepEqual(s.results, [1]);
});
test('three rounds win together and the best is kept', () => {
  const c = ctx(), s = game.create(c);
  for (let r = 0; r < ROUNDS; r++) {
    for (let i = 0; i < 2 - r; i++) say(s, c, `a${r}${i}`, `b${r}${i}`);
    say(s, c, `meet${r}`, `meet${r}`); game.act(s, {k: 'next'}, r % 2, c);
  }
  assert.equal(s.over.winner, 'team'); assert.deepEqual(s.results, [3, 2, 1]); assert.equal(s.best, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});
test('twelve tries apart loses', () => {
  const c = ctx(), s = game.create(c);
  game.act(s, {k: 'pair'}, 0, c);
  for (let i = 0; i < LIMIT; i++) { assert.ok(!s.over); say(s, c, 'x' + i, 'y' + i); }
  assert.equal(s.over.winner, 'lost');
  say(s, c, 'z', 'z'); assert.equal(s.trail.length, LIMIT + 1);
});
test('robots play whole nights', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const c = ctx({rand: seeded(seed)}), s = game.create(c); let n = 0;
    while (!s.over && n < 200) {
      if (s.phase === 'met') { game.act(s, {k: 'next'}, 0, c); continue; }
      if (c.rand() < .2) game.act(s, {k: 'pair'}, 0, c);
      n++; const hit = c.rand() < .25; say(s, c, 'w' + n, hit ? 'w' + n : 'v' + n);
    }
    assert.ok(['team', 'lost'].includes(s.over.winner));
  }
});
