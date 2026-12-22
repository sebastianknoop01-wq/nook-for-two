import {test} from 'node:test';
import assert from 'node:assert';
import {ctx} from './helpers.mjs';
import g from '../js/games/eights.js';

const rig = o => ({hands: [['2H', '8S'], ['KD']], stock: ['3C', '4C', '5C', '6C'], pile: ['9H'], suit: 'H', turn: 0, drawn: 0, passes: 0, ...o});
test('deal', () => {
  const s = g.create(ctx());
  assert.deepEqual(s.hands.map(q => q.length), [7, 7]);
  assert.equal(new Set([...s.hands.flat(), ...s.stock, ...s.pile]).size, 52);
  assert.notEqual(s.pile[0][0], '8');
});
test('match, eight names suit, win', () => {
  const c = ctx(), s = rig();
  g.act(s, {t: 'play', card: 'KD'}, 1, c); g.act(s, {t: 'play', card: '8S'}, 0, c); g.act(s, {t: 'pass'}, 0, c);
  assert.equal(s.turn, 0);
  g.act(s, {t: 'play', card: '8S', suit: 'D'}, 0, c);
  assert.equal(s.suit, 'D');
  g.act(s, {t: 'play', card: 'KD'}, 1, c);
  assert.equal(s.over.winner, 1);
});
test('draw three then pass, reshuffle', () => {
  const c = ctx(), s = rig({stock: [], pile: ['2C', '3C', '4C', '9H']});
  for (let i = 0; i < 5; i++) g.act(s, {t: 'draw'}, 0, c);
  assert.equal(s.hands[0].length, 5); assert.deepEqual(s.pile, ['9H']);
  g.act(s, {t: 'pass'}, 0, c);
  assert.equal(s.turn, 1);
});
