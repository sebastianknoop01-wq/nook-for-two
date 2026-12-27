import test from 'node:test'; import assert from 'node:assert/strict';
import game, {start, legal, moves, apply, pips, count, steps, BAR, OFF} from '../js/games/backgammon.js'; import {ctx, seeded} from './helpers.mjs';
// Builds a board from {distance-from-home: checkers} for each seat.
const board = (mine, theirs = {}, {bar = [0, 0]} = {}) => {
  const points = Array(24).fill(0), off = [0, 0];
  for (const [d, n] of Object.entries(mine)) points[d - 1] += n;
  for (const [d, n] of Object.entries(theirs)) points[24 - d] -= n;
  off[0] = 15 - bar[0] - Object.values(mine).reduce((a, b) => a + b, 0); off[1] = 15 - bar[1] - Object.values(theirs).reduce((a, b) => a + b, 0);
  return {points, bar, off};
};
const playing = (b, dice, turn = 0) => ({...b, turn, phase: 'move', dice, left: dice[0] === dice[1] ? Array(4).fill(dice[0]) : [...dice], hist: [], last: [], rolls: 1, msg: ''});
const total = (s, p) => s.bar[p] + s.off[p] + s.points.reduce((n, v) => n + Math.max(0, p ? -v : v), 0);
test('the opening position is standard', () => {
  const b = start();
  assert.equal(pips(b, 0), 167); assert.equal(pips(b, 1), 167); assert.equal(total(b, 0), 15); assert.equal(total(b, 1), 15);
  assert.equal(b.points[23], 2); assert.equal(b.points[0], -2); assert.equal(b.points[5], 5); assert.equal(b.points[18], -5);
});
test('a checker on the bar comes in first, and two checkers block a point', () => {
  const b = board({13: 2}, {2: 2, 3: 1}, {bar: [1, 0]});
  // Entering with a die lands on distance 25 - die; their checkers at their distance d sit at our 25 - d.
  assert.deepEqual(legal(b, 0, [2]), []);
  const in3 = legal(b, 0, [3]); assert.equal(in3.length, 1); assert.equal(in3[0].from, BAR);
  const after = apply(b, 0, in3[0]); assert.equal(after.bar[1], 1, 'a lone checker is hit'); assert.equal(after.bar[0], 0);
  assert.ok(legal(b, 0, [3, 5]).every(m => m.from === BAR));
});
test('bearing off needs everyone home, and a higher die takes the farthest checker', () => {
  assert.ok(!legal(board({7: 1, 3: 2}), 0, [3]).some(m => m.to === OFF));
  const m = legal(board({4: 1, 2: 2}), 0, [6]);
  assert.deepEqual(m, [{from: 3, to: OFF, die: 6}]);
  assert.ok(legal(board({5: 1, 3: 1}), 0, [3]).some(x => x.from === 2 && x.to === OFF));
  assert.ok(!steps(board({5: 1, 2: 1}), 0, 3).some(x => x.to === OFF), 'a 3 cannot take the 2 while a 5 is out');
  assert.ok(legal({...board({}, {4: 1, 2: 2})}, 1, [6]).some(x => x.to === OFF && x.from === 20));
});
test('both dice must be used when possible', () => {
  // The only checker can go 2 then 5, but 5 first is blocked, so 5-first must not be offered.
  const b = board({10: 1}, {20: 2});   // their distance 20 is our distance 5
  const m = legal(b, 0, [5, 2]);
  assert.deepEqual(m.map(x => x.die), [2]);
});
test('when only one die can be played it is the larger', () => {
  // From 20: 6 gives 14 and 5 gives 15, both open; but 9 (either second step) is blocked.
  const b = board({20: 1}, {16: 2});   // our distance 9
  const m = legal(b, 0, [6, 5]);
  assert.deepEqual(m.map(x => x.die), [6]);
});
test('doubles give four moves', () => {
  const c = ctx(), s = playing(start(), [1, 1]);
  for (let i = 0; i < 4; i++) { const m = moves(s)[0]; assert.ok(m); game.act(s, {k: 'move', from: m.from, to: m.to}, 0, c); }
  assert.equal(s.left.length, 0); assert.deepEqual(moves(s), []);
});
test('undo works until confirm, and only for the player whose turn it is', () => {
  const c = ctx(), s = playing(start(), [3, 1]), before = JSON.stringify([s.points, s.left]);
  const m = moves(s)[0];
  game.act(s, {k: 'move', from: m.from, to: m.to}, 1, c); assert.equal(JSON.stringify([s.points, s.left]), before);
  game.act(s, {k: 'move', from: m.from, to: m.to}, 0, c); game.act(s, {k: 'confirm'}, 0, c); assert.equal(s.turn, 0, 'a die is still to play');
  game.act(s, {k: 'undo'}, 0, c); assert.equal(JSON.stringify([s.points, s.left]), before);
  while (moves(s).length) { const x = moves(s)[0]; game.act(s, {k: 'move', from: x.from, to: x.to}, 0, c); }
  game.act(s, {k: 'confirm'}, 0, c); assert.equal(s.turn, 1); assert.equal(s.phase, 'roll');
  game.act(s, {k: 'undo'}, 0, c); assert.equal(s.hist.length, 0);
});
test('a turn with no move passes by itself and says so', () => {
  const c = ctx(), s = {...playing(board({13: 2}, {1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2}, {bar: [1, 0]}), [1, 2]), phase: 'roll'};
  game.act(s, {k: 'roll'}, 1, c); assert.equal(s.rolls, 1, 'not their roll');
  game.act(s, {k: 'roll'}, 0, c);
  assert.equal(s.turn, 1); assert.equal(s.phase, 'roll'); assert.match(s.msg, /passes/);
});
test('the opening throw picks who starts with two different numbers', () => {
  for (let seed = 1; seed < 60; seed++) {
    const c = ctx({rand: seeded(seed)}), s = game.create(c);
    game.act(s, {k: 'roll'}, seed % 2, c);
    assert.notEqual(s.dice[0], s.dice[1]); assert.equal(s.turn, s.dice[0] > s.dice[1] ? 0 : 1); assert.equal(s.phase, 'move');
  }
});
test('gammon is worth two points', () => {
  const c = ctx(), s = playing({...board({1: 1}, {13: 15})}, [2, 1]);
  game.act(s, {k: 'move', from: 0, to: OFF}, 0, c);
  assert.equal(s.over.winner, 0); assert.match(s.over.text, /2 points/);
  const t = playing(board({1: 1}, {13: 14}), [2, 1]);
  game.act(t, {k: 'move', from: 0, to: OFF}, 0, c);
  assert.match(t.over.text, /1 point\./);
});
test('random games: fifteen checkers each, both dice used, every game ends', () => {
  let made = 0, games = 0, hits = 0;
  for (let seed = 1; seed <= 150; seed++) {
    const c = ctx({rand: seeded(seed)}), s = game.create(c); let turns = 0;
    while (!s.over) {
      assert.ok(++turns < 3000, 'game did not end');
      if (s.phase !== 'move') { game.act(s, {k: 'roll'}, s.turn, c); continue; }
      const m = moves(s);
      if (!m.length) { game.act(s, {k: 'confirm'}, s.turn, c); continue; }
      const x = m[Math.floor(c.rand() * m.length)], bar = s.bar[1 - s.turn];
      if (c.rand() < .05 && s.hist.length) { game.act(s, {k: 'undo'}, s.turn, c); continue; }
      game.act(s, {k: 'move', from: x.from, to: x.to}, s.turn, c); made++; if (s.bar[1 - s.turn] > bar) hits++;
      for (const p of [0, 1]) assert.equal(total(s, p), 15);
      assert.ok(s.bar.every(n => n >= 0) && count(s, 0, OFF) <= 15);
    }
    games++; assert.ok(s.over.winner === 0 || s.over.winner === 1);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
  assert.equal(games, 150); assert.ok(made > 5000); assert.ok(hits > 50);
});
