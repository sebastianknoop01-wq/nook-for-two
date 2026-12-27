// Backgammon rules. Seat 0 moves from point 23 down to 0, seat 1 the other way.
// points[i] > 0 means seat 0's checkers there, < 0 means seat 1's.
import {on3d} from '../table/table.js';
import {backgammon} from '../table/backgammon.js';

export const BAR = -1, OFF = 24;
// How far a point is from home for a player: 1 to 24. The bar is 25.
export const dist = (p, i) => i === BAR ? 25 : p ? 24 - i : i + 1;
const at = (p, d) => d === 25 ? BAR : p ? 24 - d : d - 1;
export const count = (b, p, i) => i === BAR ? b.bar[p] : i === OFF ? b.off[p] : Math.max(0, p ? -b.points[i] : b.points[i]);
export function start() {
  const points = Array(24).fill(0);
  for (const [d, n] of [[24, 2], [13, 5], [8, 3], [6, 5]]) { points[at(0, d)] += n; points[at(1, d)] -= n; }
  return {points, bar: [0, 0], off: [0, 0]};
}
export function pips(b, p) { let n = b.bar[p] * 25; for (let i = 0; i < 24; i++) n += count(b, p, i) * dist(p, i); return n; }
// Every way to use one die, ignoring what it does to the rest of the turn.
export function steps(b, p, die) {
  const out = [], sign = p ? -1 : 1, open = d => b.points[at(p, d)] * sign >= -1;
  if (b.bar[p]) return open(25 - die) ? [{from: BAR, to: at(p, 25 - die), die}] : out;
  let far = 0; for (let d = 24; d > 0; d--) if (b.points[at(p, d)] * sign > 0) { far = d; break; }
  for (let d = far; d > 0; d--) {
    const i = at(p, d); if (b.points[i] * sign <= 0) continue;
    if (d > die) { if (open(d - die)) out.push({from: i, to: at(p, d - die), die}); }
    else if (far <= 6 && (d === die || d === far)) out.push({from: i, to: OFF, die});
  }
  return out;
}
export function apply(b, p, m) {
  const points = b.points.slice(), bar = b.bar.slice(), off = b.off.slice(), sign = p ? -1 : 1;
  if (m.from === BAR) bar[p]--; else points[m.from] -= sign;
  if (m.to === OFF) off[p]++;
  else if (points[m.to] === -sign) { points[m.to] = sign; bar[1 - p]++; }
  else points[m.to] += sign;
  return {points, bar, off};
}
const without = (dice, v) => { const d = dice.slice(); d.splice(d.indexOf(v), 1); return d; };
// The most dice that can still be used. Bearing off the last checker counts as using them all.
function most(b, p, dice, memo) {
  if (!dice.length) return 0;
  const key = b.points.join() + b.bar.join() + b.off.join() + dice.join('');
  let n = memo.get(key);
  if (n !== undefined) return n;
  n = 0;
  for (const v of new Set(dice)) {
    for (const m of steps(b, p, v)) {
      const next = apply(b, p, m), k = next.off[p] === 15 ? dice.length : 1 + most(next, p, without(dice, v), memo);
      if (k > n) n = k;
      if (n === dice.length) break;
    }
    if (n === dice.length) break;
  }
  memo.set(key, n); return n;
}
// The moves a player may make right now: they must leave as many dice usable as possible.
export function legal(b, p, dice) {
  const memo = new Map(), best = most(b, p, dice, memo);
  if (!best) return [];
  let out = [];
  for (const v of new Set(dice)) for (const m of steps(b, p, v)) {
    const next = apply(b, p, m);
    if ((next.off[p] === 15 ? dice.length : 1 + most(next, p, without(dice, v), memo)) === best) out.push(m);
  }
  // Only one of two different dice can be played: it has to be the larger one.
  if (best === 1 && dice.length === 2 && dice[0] !== dice[1]) { const big = Math.max(...dice), l = out.filter(m => m.die === big); if (l.length) out = l; }
  return out;
}
export const moves = s => s.phase === 'move' && !s.over ? legal(s, s.turn, s.left) : [];
const die = ctx => 1 + Math.floor(ctx.rand() * 6);
const say = (s, text) => { s.msg = text; };
// Starts a turn's moving. If nothing can be played the turn passes by itself.
function begin(s, ctx, a, b) {
  s.dice = [a, b]; s.left = a === b ? [a, a, a, a] : [a, b]; s.hist = []; s.last = []; s.rolls++;
  if (legal(s, s.turn, s.left).length) { s.phase = 'move'; return; }
  say(s, `${ctx.names[s.turn]} rolled ${a} and ${b}. No move to make, so the turn passes.`);
  s.turn = 1 - s.turn; s.phase = 'roll'; s.left = [];
}
export default {
  create: ({first}) => ({...start(), turn: first, phase: 'open', dice: [3, 4], left: [], hist: [], last: [], rolls: 0, msg: ''}),
  act(s, a, seat, ctx) {
    if (s.over || (seat !== 0 && seat !== 1) || !a) return;
    if (a.k === 'roll') {
      if (s.phase === 'open') {
        // Each throws one die; the higher starts and plays both numbers.
        let x = die(ctx), y = die(ctx);
        for (let i = 0; x === y && i < 100; i++) { x = die(ctx); y = die(ctx); }
        if (x === y) y = x % 6 + 1;
        s.turn = x > y ? 0 : 1;
        say(s, `${ctx.names[0]} threw ${x}, ${ctx.names[1]} threw ${y}. ${ctx.names[s.turn]} starts.`);
        begin(s, ctx, x, y);
      } else if (s.phase === 'roll' && seat === s.turn) { say(s, ''); begin(s, ctx, die(ctx), die(ctx)); }
      return;
    }
    if (s.phase !== 'move' || seat !== s.turn) return;
    if (a.k === 'move') {
      const m = legal(s, seat, s.left).filter(m => m.from === a.from && m.to === a.to).sort((x, y) => x.die - y.die)[0];
      if (!m) return;
      s.hist.push({points: s.points, bar: s.bar, off: s.off, left: s.left, last: s.last});
      Object.assign(s, apply(s, seat, m));
      s.left = without(s.left, m.die); s.last = [...s.last, {from: m.from, to: m.to}]; say(s, '');
      if (s.off[seat] === 15) {
        const gammon = !s.off[1 - seat];
        s.over = {winner: seat, text: `${ctx.names[seat]} bears off all fifteen. ${gammon ? 'A gammon, worth 2 points.' : 'Worth 1 point.'}`};
      }
    } else if (a.k === 'undo') {
      if (s.hist.length) Object.assign(s, s.hist.pop());
    } else if (a.k === 'confirm') {
      if (legal(s, seat, s.left).length) return;
      s.turn = 1 - seat; s.phase = 'roll'; s.hist = []; s.left = [];
    }
  },
  status(s, seat, names) {
    if (s.phase === 'open') return 'Roll to see who starts';
    const mine = s.turn === seat;
    if (s.phase === 'roll') return mine ? 'Your turn. Roll the dice' : `${names[s.turn]} is about to roll`;
    if (!mine) return `${names[s.turn]} is moving`;
    return legal(s, seat, s.left).length ? 'Pick a checker, then a point' : 'Happy with that? Press Confirm';
  },
  mount: on3d(backgammon, el => { const p = document.createElement('p'); p.style.cssText = 'max-width:420px;padding:24px;text-align:center;font-size:18px'; p.textContent = 'This board needs 3D graphics, which this browser has switched off. Try a recent Chrome, Edge, Firefox or Safari.'; el.append(p); return {update() {}}; })
};
