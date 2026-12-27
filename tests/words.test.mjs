import test from 'node:test'; import assert from 'node:assert/strict';
import game, {ANSWERS, mark, ROUNDS} from '../js/games/words.js'; import {ctx, seeded} from './helpers.mjs';
test('answer list is big, five lower-case letters and free of repeats', () => {
  assert.ok(ANSWERS.length >= 500);
  for (const w of ANSWERS) assert.match(w, /^[a-z]{5}$/);
  assert.equal(new Set(ANSWERS).size, ANSWERS.length);
});
test('repeated letters are only coloured as often as they appear', () => {
  assert.equal(mark('apple', 'apple'), 'ggggg');
  assert.equal(mark('ppppp', 'apple'), 'xggxx');
  assert.equal(mark('paper', 'apple'), 'yygyx');
  assert.equal(mark('eerie', 'these'), 'yxxxg');
  assert.equal(mark('llama', 'hello'), 'yyxxx');
  assert.equal(mark('speed', 'abide'), 'xxyxy');
});
const answer = s => ANSWERS[s.order[s.round]];
const miss = s => answer(s) === 'zzzzz' ? 'qqqqq' : 'zzzzz';
test('only five letters count, rows are private until both finish, fewer guesses wins', () => {
  const c = ctx(), s = game.create(c);
  for (const w of ['abc', 'abcdef', 'ABCDE', 5, null, 'ab de']) game.act(s, {k: 'guess', w}, 0, c);
  assert.equal(s.rows[0].length, 0); assert.ok(game.hush(s));
  game.act(s, {k: 'guess', w: miss(s)}, 0, c); game.act(s, {k: 'guess', w: answer(s)}, 0, c);
  assert.ok(s.done[0]); assert.equal(s.phase, 'play');
  game.act(s, {k: 'guess', w: miss(s)}, 0, c); assert.equal(s.rows[0].length, 2);
  game.act(s, {k: 'next'}, 0, c); assert.equal(s.round, 0);
  game.act(s, {k: 'guess', w: answer(s)}, 1, c);
  assert.equal(s.phase, 'reveal'); assert.equal(s.took, 1); assert.deepEqual(s.pts, [5, 6]); assert.ok(!game.hush(s));
});
test('a tie goes to whoever finished first, and six misses score nothing', () => {
  const c = ctx(), s = game.create(c);
  game.act(s, {k: 'guess', w: answer(s)}, 1, c); game.act(s, {k: 'guess', w: answer(s)}, 0, c);
  assert.equal(s.took, 1);
  game.act(s, {k: 'next'}, 0, c);
  for (let i = 0; i < 7; i++) { game.act(s, {k: 'guess', w: miss(s)}, 0, c); game.act(s, {k: 'guess', w: miss(s)}, 1, c); }
  assert.equal(s.rows[0].length, 6); assert.equal(s.took, -1); assert.deepEqual(s.wins, [0, 1]);
});
test('robots play whole matches to a winner', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const c = ctx({rand: seeded(seed)}), s = game.create(c); let rounds = 0;
    while (!s.over) {
      while (s.phase === 'play') { const p = s.done[0] ? 1 : s.done[1] ? 0 : c.rand() < .5 ? 0 : 1; game.act(s, {k: 'guess', w: c.rand() < .3 ? answer(s) : miss(s)}, p, c); }
      rounds++; game.act(s, {k: 'next'}, 0, c);
    }
    assert.ok(rounds <= ROUNDS); assert.ok([0, 1, 'draw'].includes(s.over.winner));
    if (rounds < ROUNDS) assert.equal(Math.max(...s.wins), 3);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
});
