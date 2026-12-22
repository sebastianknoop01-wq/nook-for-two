import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g, {fromFen, legal, play, inCheck} from '../js/games/chess.js';
const json = s => JSON.parse(JSON.stringify(s));
test('junk actions are ignored and state is plain JSON', () => {
  const c = ctx(), s = g.create(c), before = JSON.stringify(s);
  for (const a of [null, {}, {t: 'x'}, {from: 'a'}, {r: -1, c: 99}, {col: 1.5}, {pit: 9}, {b: 9, i: 0}])
    for (const seat of [0, 1]) g.act(s, a, seat, c);
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(json(s), s);
});
const perft = (p, d) => d ? legal(p).reduce((n, m) => n + perft(play(p, m), d - 1), 0) : 1;
const sq = a => (8 - +a[1]) * 8 + 'abcdefgh'.indexOf(a[0]);
const move = (s, text, promo) => g.act(s, {t: 'move', from: sq(text), to: sq(text.slice(2)), promo}, s.turn === 'w' ? s.white : 1 - s.white);
const setup = fen => ({...g.create(ctx()), ...fromFen(fen), seen: {}});
test('perft start and kiwipete', () => {
  const s = g.create(ctx());
  assert.deepEqual([1, 2, 3].map(d => perft(s, d)), [20, 400, 8902]);
  const k = fromFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -');
  assert.deepEqual([1, 2].map(d => perft(k, d)), [48, 2039]);
});
test('fools mate, first player is white', () => {
  const s = g.create(ctx({first: 1}));
  g.act(s, {t: 'move', from: sq('f2'), to: sq('f3')}, 0);
  assert.equal(s.ply, 0);
  for (const m of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) move(s, m);
  assert.deepEqual(s.over, {winner: 0, text: 'Checkmate'});
});
test('stalemate, fifty moves, material, repetition, resign', () => {
  let s = setup('7k/8/5K2/8/8/8/8/6Q1 w - -'); move(s, 'g1g6'); assert.equal(s.over.text, 'Stalemate');
  s = setup('7k/8/8/8/8/8/8/R6K w - - 99'); move(s, 'a1a2'); assert.equal(s.over.text, 'Fifty-move rule');
  s = setup('7k/8/8/8/8/8/1r6/K7 w - -'); move(s, 'a1b2'); assert.equal(s.over.winner, 'draw');
  s = g.create(ctx());
  for (const m of ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']) move(s, m);
  assert.equal(s.over.text, 'Threefold repetition');
  s = g.create(ctx()); g.act(s, {t: 'resign'}, 0); assert.equal(s.over.winner, 1);
});
test('promotion choice, en passant, castling', () => {
  let s = setup('7k/P7/8/8/8/8/8/K7 w - -');
  move(s, 'a7a8'); assert.equal(s.ply, 0);
  move(s, 'a7a8', 'N'); assert.equal(s.board[sq('a8')], 'wN');
  s = setup('4k3/3p4/8/4P3/8/8/8/4K3 b - -');
  move(s, 'd7d5'); move(s, 'e5d6'); assert.equal(s.board[sq('d5')], '');
  s = setup('4k3/8/8/8/8/8/8/R3K2R w KQ -');
  move(s, 'e1g1'); assert.equal(s.board[sq('f1')], 'wR');
  s = setup('4kr2/8/8/8/8/8/8/4K2R w K -');
  move(s, 'e1g1'); assert.equal(s.ply, 0);
  assert.equal(inCheck(s), false);
});
