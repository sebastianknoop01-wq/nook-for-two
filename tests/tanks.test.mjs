import test from 'node:test'; import assert from 'node:assert/strict';
import game, {ARENAS, START, TR, HW, HD, WIN, SHELLS, standing, blocked, route, robot, trace, fire} from '../js/games/tanks.js'; import {ctx, seeded} from './helpers.mjs';
const DT = 1 / 60;
const playing = (arena = 0) => { const c = ctx({solo: null}), s = game.create(c); s.round = s.arena = arena; while (s.phase !== 'play') game.tick(s, DT, c); return {c, s}; };
test('every arena is fair, starts are clear and there is a way across', () => {
  assert.equal(ARENAS.length, 5);
  for (const a of ARENAS) {
    for (const w of a.walls) { assert.ok(a.walls.some(q => q.k === w.k && Math.abs(q.x + w.x) < 1e-6 && Math.abs(q.z + w.z) < 1e-6 && q.w === w.w && q.d === w.d), a.name + ' is not the same from both sides'); assert.ok(Math.abs(w.x) + w.w / 2 <= HW && Math.abs(w.z) + w.d / 2 <= HD, a.name); }
    for (const [x, z] of START) assert.ok(!blocked(a.walls, x, z, TR + .2), a.name);
    const path = route(a.walls, [], START[0], START[1]), end = path.at(-1);
    assert.ok(end && Math.hypot(end[0] - START[1][0], end[1] - START[1][1]) < .6, a.name + ' has no way across');
  }
});
test('junk is ignored', () => {
  const {c, s} = playing(), before = JSON.stringify(s);
  for (const a of [null, {}, {k: 'drive'}, {k: 'drive', x: NaN, z: 0}, {k: 'aim', a: 'north'}, {k: 'aim', a: Infinity}, {k: 'boom'}]) { game.act(s, a, 0, c); game.act(s, a, 2, c); }
  assert.equal(JSON.stringify(s), before);
  game.act(s, {k: 'drive', x: 99, z: -99}, 1, c); assert.deepEqual([s.in[1].x, s.in[1].z], [1, -1]);
});
test('three shells each at most, and they bounce once', () => {
  const {c, s} = playing();
  s.tanks[0].t = s.in[0].a = -Math.PI / 2; s.tanks[0].x = -8.6; s.tanks[1].x = 8.6;
  for (let i = 0; i < 5; i++) { s.tanks[0].cool = 0; fire(s, 0); }
  assert.equal(s.shells.length, SHELLS);
  let bounced = 0; for (let i = 0; i < 200 && s.shells.length; i++) { game.tick(s, DT, c); if (s.phase !== 'play') break; bounced = Math.max(bounced, s.ev.filter(e => e.k === 'bounce').length); }
  assert.ok(bounced >= 1); assert.equal(s.shells.length, 0);
});
test('a tank stops at walls, blocks break, and a hit wins the round', () => {
  const {c, s} = playing();
  game.act(s, {k: 'drive', x: -1, z: 0}, 0, c); for (let i = 0; i < 300; i++) game.tick(s, DT, c);
  assert.ok(Math.abs(s.tanks[0].x - (-HW + TR)) < .01);
  const block = ARENAS[0].walls.findIndex(w => w.k === 'block' && w.x === 0 && w.z < 0), w = ARENAS[0].walls[block];
  Object.assign(s.tanks[0], {x: -2, z: w.z, cool: 0}); s.in[0] = {x: 0, z: 0, a: 0};
  game.act(s, {k: 'fire', a: 0}, 0, c); for (let i = 0; i < 60; i++) game.tick(s, DT, c);
  assert.ok(s.broken.includes(block));
  Object.assign(s.tanks[0], {x: -2, z: 5, cool: 0}); Object.assign(s.tanks[1], {x: 2, z: 5});
  game.act(s, {k: 'fire', a: 0}, 0, c); for (let i = 0; i < 60 && s.phase === 'play'; i++) game.tick(s, DT, c);
  assert.equal(s.tanks[1].alive, false); assert.deepEqual(s.score, [1, 0]); assert.equal(s.phase, 'end');
  for (let i = 0; i < 200; i++) game.tick(s, DT, c);
  assert.equal(s.arena, 1); assert.ok(s.tanks.every(t => t.alive)); assert.equal(s.broken.length, 0);
});
test('a mine waits for its owner to leave, then catches whoever comes', () => {
  const {c, s} = playing();
  Object.assign(s.tanks[0], {x: -2, z: 5});
  game.act(s, {k: 'mine'}, 0, c); for (let i = 0; i < 90; i++) game.tick(s, DT, c);
  assert.ok(s.tanks[0].alive); assert.equal(s.mines.length, 1); assert.equal(s.tanks[0].mines, 1);
  s.tanks[0].x = -6; Object.assign(s.tanks[1], {x: -2, z: 5}); game.tick(s, DT, c); game.tick(s, DT, c);
  assert.equal(s.tanks[1].alive, false); assert.ok(s.tanks[0].alive);
});
test('robot against robot finishes whole matches', () => {
  let rounds = 0, time = 0; const won = [0, 0];
  for (let seed = 1; seed <= 6; seed++) {
    const c = ctx({rand: seeded(seed), solo: null}), s = game.create(c); let t = 0;
    while (!s.over) {
      robot(s, 0, DT, c); robot(s, 1, DT, c); game.tick(s, DT, c); t += DT;
      assert.ok(t < 900, `seed ${seed} stuck in round ${s.round} at ${s.score}`);
      for (const k of s.tanks) assert.ok(Number.isFinite(k.x + k.z + k.a + k.t) && Math.abs(k.x) <= HW && Math.abs(k.z) <= HD);
      assert.ok([0, 1].every(p => s.shells.filter(b => b.o === p).length <= SHELLS));
    }
    assert.equal(Math.max(...s.score), WIN); won[s.over.winner]++; rounds += s.round + 1; time += t;
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  }
  console.log(`rounds ${rounds}, average ${(time / rounds).toFixed(1)}s, matches ${won}`);
});
test('a lone player gets a robot that moves and shoots in every arena', () => {
  for (let arena = 0; arena < 5; arena++) for (const solo of [0, 1]) {
    const c = ctx({rand: seeded(arena * 2 + solo + 3), solo}), s = game.create(c); s.round = s.arena = arena;
    const bot = 1 - solo; let moved = 0, shots = 0, last = null;
    for (let i = 0; i < 60 * 25; i++) { game.tick(s, DT, c); const t = s.tanks[bot]; if (last) moved += Math.hypot(t.x - last[0], t.z - last[1]); last = [t.x, t.z]; shots += s.ev.filter(e => e.k === 'shot' && e.p === bot && e.id === s.n).length; if (s.phase === 'end') break; }
    assert.ok(moved > 1.5, `${ARENAS[arena].name} robot barely moved (${moved})`);
    assert.ok(shots > 0, `${ARENAS[arena].name} robot never fired`);
  }
});
