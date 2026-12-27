import {h, css, shuffle, isInt} from '../kit.js';
import {maze as view} from '../table/maze.js';
// Six mazes. `see`: the guide can see the walker. `turn`: the map is upside down. `fade`: the ink of the traps comes and goes.
export const LEVELS = [
  {name: 'The Cellar', w: 9, h: 6, traps: 6, loops: 3, keys: 1, beasts: 0, time: 100, see: 1, say: 'Find the gold key, then the door. Three hearts for all six mazes.'},
  {name: 'Something Moves', w: 11, h: 7, traps: 9, loops: 6, keys: 1, beasts: 1, pace: 1, time: 120, see: 1, say: 'A wolf walks its round down here. The map shows it long before the lamp does.'},
  {name: 'Out of Sight', w: 12, h: 8, traps: 12, loops: 7, keys: 1, beasts: 1, pace: .95, time: 160, see: 0, say: 'The map no longer shows where you are. Describe the signs on the floor.'},
  {name: 'Two Keys', w: 13, h: 8, traps: 15, loops: 8, keys: 2, beasts: 1, pace: .85, time: 190, see: 0, say: 'The door has two locks now.'},
  {name: 'Upside Down', w: 14, h: 9, traps: 18, loops: 10, keys: 2, beasts: 2, pace: .85, time: 220, see: 0, turn: 1, say: 'Somebody drew this map the wrong way up. Left is right and up is down.'},
  {name: 'Fading Ink', w: 15, h: 9, traps: 21, loops: 11, keys: 3, beasts: 2, pace: .8, time: 250, see: 0, fade: 1, say: 'Three locks, two wolves, and the traps on the map come and go.'}
];
export const SIZES = LEVELS.map(l => [l.w, l.h]), HEARTS = 3, SIGNS = 12;
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W, bit 1<<d means that side is open
export const next = (i, d, w, hh) => { const x = i % w + D[d][0], y = Math.floor(i / w) + D[d][1]; return x < 0 || y < 0 || x >= w || y >= hh ? -1 : y * w + x; };
const ways = (m, i) => [0, 1, 2, 3].filter(d => m.open[i] & 1 << d).map(d => next(i, d, m.w, m.h));
// Shortest way that keeps off some squares, as a list of squares, or null.
export function way(m, a, b, avoid = []) { const from = new Map([[a, -1]]), q = [a]; for (const i of q) { if (i === b) { const p = []; for (let k = b; k !== -1; k = from.get(k)) p.unshift(k); return p; } for (const j of ways(m, i)) if (!from.has(j) && (j === b || !avoid.includes(j))) { from.set(j, i); q.push(j); } } return null; }
// Can somebody who moves no faster than the wolves still get through, waiting where they must?
export function passable(m, a, b) {
  const L = m.beasts.reduce((n, p) => { let g = n, k = p.length; while (k) [g, k] = [k, g % k]; return n * p.length / g; }, 1), seen = new Set([a * L]), q = [[a, 0]];
  for (const [i, t] of q) { if (i === b) return true; const n = (t + 1) % L; for (const j of [i, ...ways(m, i)]) { if (m.traps.includes(j) || m.beasts.some(p => p[t % p.length] === j || p[n % p.length] === j || p[n % p.length] === i && p[t % p.length] === j)) continue; const k = j * L + n; if (!seen.has(k)) { seen.add(k); q.push([j, n]); } } } return false;
}
function round(m, rand, no) { // a loop for a wolf to walk
  for (let n = 0; n < 30; n++) { const a = Math.floor(rand() * m.open.length); if (no.includes(a)) continue; let left = 1500; const p = [a], on = new Set([a]), go = i => { if (left-- < 0) return false; for (const j of shuffle(ways(m, i), rand)) { if (j === a && p.length >= 8) return true; if (on.has(j) || no.includes(j) || p.length >= 18) continue; p.push(j); on.add(j); if (go(j)) return true; p.pop(); on.delete(j); } return false; }; if (go(a)) return p; } return null;
}
export function build(level, rand) {
  const l = LEVELS[level], {w, h: hh} = l, N = w * hh;
  for (let n = 0; ; n++) {
    const open = Array(N).fill(0), start = Math.floor(rand() * hh) * w, seen = new Set([start]), stack = [start], join = (i, d) => { const j = next(i, d, w, hh); open[i] |= 1 << d; open[j] |= 1 << (d + 2) % 4; return j; }, m = {w, h: hh, open, start, exit: 0, keys: [], traps: [], beasts: [], signs: Array(N).fill(0)};
    while (stack.length) { const i = stack[stack.length - 1], d = shuffle([0, 1, 2, 3], rand).find(d => { const j = next(i, d, w, hh); return j >= 0 && !seen.has(j); }); if (d === undefined) { stack.pop(); continue; } const j = join(i, d); seen.add(j); stack.push(j); }
    for (let k = 0, t = 0; k < l.loops && t < 400; t++) { const i = Math.floor(rand() * N), d = Math.floor(rand() * 4), j = next(i, d, w, hh); if (j < 0 || open[i] & 1 << d || way(m, i, j).length < 6) continue; join(i, d); k++; }
    const far = [...open.keys()].map(i => [way(m, start, i).length, i]).sort((a, b) => b[0] - a[0]); m.exit = far[0][1];
    for (const [d, i] of shuffle(far, rand)) if (m.keys.length < l.keys && d > w * .7 && i !== m.exit && [m.exit, ...m.keys].every(k => way(m, k, i).length > w * .6)) m.keys.push(i);
    if (m.keys.length < l.keys) continue;
    const goals = [...m.keys, m.exit], fine = () => goals.every(g => way(m, start, g, m.traps));
    // Half of the traps lie right on the shortest way, as long as another way remains.
    for (let t = 0; m.traps.length < l.traps && t < 900; t++) { const g = goals[t % goals.length], p = way(m, start, g, m.traps), i = t % 2 && t < 300 ? p[1 + Math.floor(rand() * (p.length - 2))] : Math.floor(rand() * N); if (i === undefined || i === start || goals.includes(i) || m.traps.includes(i) || ways(m, start).includes(i) && ways(m, start).length < 2) continue; m.traps.push(i); if (!fine()) m.traps.pop(); }
    for (let t = 0; m.beasts.length < l.beasts && t < 14; t++) { const p = round(m, rand, [start, ...goals, ...ways(m, start), ...m.beasts.flat()]); if (!p) break; m.beasts.push(p); if (!goals.every(g => passable(m, start, g))) m.beasts.pop(); }
    if (m.traps.length < l.traps * .8 || m.beasts.length < l.beasts && n < 60) continue;
    // Signs on about half of the floor. Each appears a few times, so one sign alone is never enough.
    for (let i = 0; i < N; i++) if (rand() < .5 && i !== start && i !== m.exit && !m.keys.includes(i)) m.signs[i] = 1 + Math.floor(rand() * SIGNS); return m;
  }
}
const load = (s, level, rand) => Object.assign(s, {level, maze: build(level, rand), got: [], lamp: LEVELS[level].time, burn: 0, beat: 0}, {at: 0}), ev = (s, k) => { s.ev = {n: s.ev.n + 1, k}; }, left = new WeakMap();
function hurt(s, k) { s.hits++; s.hearts--; s.at = s.maze.start; ev(s, k); if (s.hearts <= 0) s.over = {winner: 'lost', text: `Lost in ${LEVELS[s.level].name}, maze ${s.level + 1} of ${LEVELS.length}. The dark wins this one`}; }
const bitten = (s, was) => s.maze.beasts.some(p => { const a = p[s.beat % p.length], b = p[(s.beat + p.length - 1) % p.length]; return a === s.at || was !== undefined && a === was && b === s.at; });
export default {
  fits: s => Array.isArray(s.got) && 'hearts' in s,
  create(ctx) { const s = {guide: ctx.first, hits: 0, hearts: HEARTS, ev: {n: 0, k: ''}}; load(s, 0, ctx.rand); s.at = s.maze.start; return s; },
  act(s, a, seat, ctx) {
    if (s.over || seat !== 1 - s.guide || a?.t !== 'move' || !isInt(a.d, 0, 3)) return; const m = s.maze; if (!(m.open[s.at] & 1 << a.d)) return; const j = next(s.at, a.d, m.w, m.h); s.burn = 1;
    if (j === m.exit && s.got.length < m.keys.length) return ev(s, 'locked'); if (m.traps.includes(j)) return hurt(s, 'trap'); s.at = j; if (bitten(s)) return hurt(s, 'wolf');
    if (m.keys.includes(j) && !s.got.includes(j)) { s.got.push(j); ev(s, 'key'); } if (j !== m.exit) return;
    if (s.level === LEVELS.length - 1) s.over = {winner: 'team', text: `All six mazes, with ${s.hearts} heart${s.hearts === 1 ? '' : 's'} left`}; else { load(s, s.level + 1, ctx.rand); s.at = s.maze.start; s.guide = 1 - s.guide; s.hearts = Math.min(HEARTS, s.hearts + 1); ev(s, 'door'); }
  },
  tick(s, dt, ctx) {
    if (s.over) return; const q = left.get(s) || {a: 0, b: 0}, k = ctx.solo != null ? .5 : 1, l = LEVELS[s.level]; left.set(s, q);
    if (l.beasts && (q.b += Math.min(dt, .2) * k / l.pace) >= 1) { q.b -= 1; s.beat++; if (bitten(s)) hurt(s, 'wolf'); }
    if (s.burn && !s.over && (q.a += Math.min(dt, .2) * k) >= .25) { s.lamp = Math.max(0, Math.round((s.lamp - .25) * 100) / 100); q.a -= .25; if (!s.lamp) { s.lamp = Math.round(l.time * .6); s.burn = 0; hurt(s, 'lamp'); } }
  },
  status(s, seat) { return `Maze ${s.level + 1} of ${LEVELS.length}, ${LEVELS[s.level].name}: ` + (seat === s.guide ? 'you have the map' : 'you are walking'); },
  mount(el, api) { try { return view(el, api); } catch (e) { console.error(e); css('mazeflat', '.maze-no{max-width:420px;text-align:center;color:#f6ead4;font-size:18px}'); el.replaceChildren(h('div', {class: 'maze-no'}, 'This game needs 3D graphics (WebGL 2), and this browser has them switched off.')); return {update() {}, frame() {}, destroy() {}}; } }
};
