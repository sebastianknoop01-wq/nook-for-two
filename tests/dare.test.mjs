import test from 'node:test'; import assert from 'node:assert/strict';
import game, {CARDS, MOODS, TURNS, card} from '../js/games/dare.js'; import {ctx, seeded} from './helpers.mjs';
const start = (seed = 3, mood = 0) => { const c = ctx({rand: seeded(seed)}), s = game.create(c); game.act(s, {k: 'mood', v: mood}, 0, c); game.act(s, {k: 'mood', v: mood}, 1, c); return {c, s}; };
const toCard = (s, c, v) => { game.act(s, {k: 'spin'}, 0, c); game.act(s, {k: 'choose', v}, s.who, c); };
test('every mood has fifteen truths and fifteen dares, all different', () => {
  const all = [];
  for (const [id] of MOODS) for (const k of ['t', 'd']) { assert.ok(CARDS[id][k].length >= 15); all.push(...CARDS[id][k].map(x => Array.isArray(x) ? x[0] : x)); }
  assert.equal(new Set(all).size, all.length);
});
test('both must agree on a mood, unless alone', () => {
  const c = ctx(), s = game.create(c);
  game.act(s, {k: 'mood', v: 0}, 0, c); game.act(s, {k: 'mood', v: 2}, 1, c); assert.equal(s.phase, 'mood');
  game.act(s, {k: 'mood', v: 2}, 0, c); assert.equal(s.mood, 2); assert.equal(s.phase, 'spin'); assert.equal(s.turn, s.who);
  const solo = ctx({solo: 1}), t = game.create(solo); game.act(t, {k: 'mood', v: 1}, 1, solo); assert.equal(t.phase, 'spin');
});
test('only the right person can choose, skip once and confirm', () => {
  const {c, s} = start(); const who = s.who, other = 1 - who;
  game.act(s, {k: 'spin'}, other, c);
  game.act(s, {k: 'choose', v: 't'}, other, c); assert.equal(s.phase, 'choose');
  game.act(s, {k: 'choose', v: 'x'}, who, c); assert.equal(s.phase, 'choose');
  game.act(s, {k: 'choose', v: 't'}, who, c); const a = s.card.i;
  game.act(s, {k: 'skip'}, other, c); game.act(s, {k: 'skip'}, who, c); assert.notEqual(s.card.i, a); const b = s.card.i;
  game.act(s, {k: 'skip'}, who, c); assert.equal(s.card.i, b); assert.equal(s.skips[who], 0);
  game.act(s, {k: 'ok', v: true}, who, c); assert.equal(s.turns, 0);
  game.act(s, {k: 'done'}, who, c); assert.equal(s.turn, other);
  game.act(s, {k: 'ok', v: true}, other, c); assert.equal(s.pts[who], 1); assert.equal(s.who, other); assert.equal(s.phase, 'spin');
});
test('timed dares count down to nought', () => {
  const {c, s} = start(); toCard(s, c, 'd');
  s.card.i = CARDS.sweet.d.findIndex(Array.isArray);
  game.act(s, {k: 'timer'}, 1 - s.who, c); assert.equal(s.left, card(s).secs);
  for (let i = 0; i < 60 * 70; i++) game.tick(s, 1 / 60, c);
  assert.equal(s.left, 0);
  game.act(s, {k: 'ok', v: true}, 1 - s.who, c); assert.equal(Math.max(...s.pts), 2);
});
test('robots play ten turns in every mood', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const {c, s} = start(seed, seed % 3), goes = [0, 0];
    while (!s.over) { goes[s.who]++; toCard(s, c, c.rand() < .5 ? 't' : 'd'); if (c.rand() < .3) game.act(s, {k: 'skip'}, s.who, c); game.act(s, {k: 'ok', v: c.rand() < .8}, 1 - s.who, c); }
    assert.equal(s.turns, TURNS); assert.deepEqual(goes, [5, 5]);
    const [x, y] = s.pts; assert.equal(s.over.winner, x === y ? 'draw' : x > y ? 0 : 1);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
});
