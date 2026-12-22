import {h, css, shuffle, keys, isInt} from '../kit.js';
export const SIZES = [[7, 5], [9, 6], [11, 7], [13, 8], [15, 9]];
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W, bit 1<<d means that side is open
export const next = (i, d, w, hh) => { const x = i % w + D[d][0], y = Math.floor(i / w) + D[d][1]; return x < 0 || y < 0 || x >= w || y >= hh ? -1 : y * w + x; };
export function build(level, rand) {
  const [w, hh] = SIZES[level], open = Array(w * hh).fill(0), from = Array(w * hh).fill(-1), seen = new Set([0]), stack = [0];
  while (stack.length) {
    const i = stack[stack.length - 1];
    const d = shuffle([0, 1, 2, 3], rand).find(d => { const j = next(i, d, w, hh); return j >= 0 && !seen.has(j); });
    if (d === undefined) { stack.pop(); continue; }
    const j = next(i, d, w, hh);
    open[i] |= 1 << d; open[j] |= 1 << (d + 2) % 4; from[j] = i; seen.add(j); stack.push(j);
  }
  const path = new Set([0]);
  for (let i = w * hh - 1; i > 0; i = from[i]) path.add(i);
  const traps = shuffle([...open.keys()].filter(i => !path.has(i)), rand).slice(0, 2 + level);
  return {w, h: hh, open, traps};
}
const CSS = `.maze{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.5cqh;color:#f6ead4;font-size:2.8cqh;text-align:center}
.maze svg{width:94cqw;height:68cqh;display:block}
.maze-dot{transition:cx .15s,cy .15s}
.maze-pad{display:flex;gap:1cqw}.maze-pad button{width:9cqh;height:7cqh}
@media (prefers-reduced-motion:reduce){.maze-dot{transition:none}}`;
export default {
  create(ctx) { return {level: 0, maze: build(0, ctx.rand), at: 0, guide: ctx.first, hits: 0}; },
  act(s, a, seat, ctx) {
    if (s.over || seat !== 1 - s.guide || a?.t !== 'move' || !isInt(a.d, 0, 3)) return;
    const {w, h: hh, open, traps} = s.maze;
    if (!(open[s.at] & 1 << a.d)) return;
    const j = next(s.at, a.d, w, hh);
    if (traps.includes(j)) { s.at = 0; s.hits++; return; }
    s.at = j;
    if (j !== w * hh - 1) return;
    if (s.level === SIZES.length - 1) s.over = {winner: 'team', text: `All five mazes, ${s.hits} trap${s.hits === 1 ? '' : 's'} sprung`};
    else { s.level++; s.maze = build(s.level, ctx.rand); s.at = 0; s.guide = 1 - s.guide; }
  },
  status(s, seat, names) { return `Maze ${s.level + 1} of ${SIZES.length}: ` + (seat === s.guide ? `guide ${names[1 - seat]}` : 'you are walking'); },
  mount(el, api) {
    css('maze', CSS);
    let last = '', cur = null, level = 0, hits = 0, at = 0;
    const info = h('div'), view = h('div', {'data-cur': 'mazeview'});
    const move = d => { if (cur && !cur.over && cur.guide !== api.seat) api.send({t: 'move', d}); };
    const pad = h('div', {class: 'maze-pad'}, ['left', 'up', 'down', 'right'].map((n, k) => h('button', {class: 'btn', 'data-cur': 'go-' + n, 'aria-label': 'move ' + n, onclick: () => move([3, 0, 2, 1][k]), html: `<svg viewBox="0 0 10 10" style="width:100%;height:100%"><path fill="currentColor" d="M5 2 8 7H2Z" transform="rotate(${[270, 0, 180, 90][k]} 5 5)"/></svg>`})));
    const off = keys((held, k, v) => { const d = {up: 0, right: 1, down: 2, left: 3}[k]; if (v && d !== undefined) move(d); });
    el.append(h('div', {class: 'maze'}, info, view, pad));
    function draw(s) {
      const {w, h: hh, open, traps} = s.maze, guide = s.guide === api.seat;
      const x = i => i % w * 10 + 5, y = i => Math.floor(i / w) * 10 + 5, ax = x(s.at), ay = y(s.at), lit = 15;
      // The walker's picture only ever contains what is inside the circle of light.
      const near = i => guide || Math.hypot(x(i) - ax, y(i) - ay) < lit + 7;
      let lines = '', marks = '';
      open.forEach((o, i) => {
        if (!near(i)) return;
        const l = i % w * 10, t = Math.floor(i / w) * 10;
        if (!(o & 1)) lines += `M${l} ${t}h10`;
        if (!(o & 2)) lines += `M${l + 10} ${t}v10`;
        if (!(o & 4)) lines += `M${l} ${t + 10}h10`;
        if (!(o & 8)) lines += `M${l} ${t}v10`;
        if (i === w * hh - 1) marks += `<rect x="${l + 2}" y="${t + 2}" width="6" height="6" rx="1" fill="#7fd18b"/>`;
        if (guide && traps.includes(i)) marks += `<circle cx="${x(i)}" cy="${y(i)}" r="2.6" fill="#d9534f"/><path d="M${l + 3.5} ${t + 3.5}l3 3m0-3l-3 3" stroke="#fff" stroke-width=".8"/>`;
      });
      const clip = guide ? '' : `<clipPath id="maze-lit"><circle cx="${ax}" cy="${ay}" r="${lit}"/></clipPath>`;
      view.innerHTML = `<svg viewBox="-1 -1 ${w * 10 + 2} ${hh * 10 + 2}"><defs>${clip}<radialGradient id="maze-glow"><stop offset=".4" stop-color="#4a6b55"/><stop offset="1" stop-color="#1b3329"/></radialGradient></defs>
        <rect width="${w * 10}" height="${hh * 10}" fill="${guide ? '#1b3329' : '#050b09'}"/>
        <g ${guide ? '' : 'clip-path="url(#maze-lit)"'}>${guide ? '' : `<circle cx="${ax}" cy="${ay}" r="${lit}" fill="url(#maze-glow)"/>`}${marks}<path d="${lines}" stroke="#f6ead4" stroke-width="1" stroke-linecap="round" fill="none"/></g>
        <circle class="maze-dot" cx="${ax}" cy="${ay}" r="2.8" fill="${api.colors[1 - s.guide]}"/></svg>`;
    }
    return {
      update(s) {
        cur = s;
        const sig = JSON.stringify([s.level, s.at, s.hits, s.maze.open]);
        if (sig === last) return;
        const guide = s.guide === api.seat;
        if (last) api.sfx(s.level > level ? 'good' : s.hits > hits ? 'bad' : s.at !== at ? 'tick' : 'tap');
        last = sig; level = s.level; hits = s.hits; at = s.at;
        info.textContent = (guide ? 'You see the map. Talk them to the green door, around the red traps.' : 'Walk with the arrows. Your partner has the map.') + ` Traps sprung: ${s.hits}`;
        pad.style.visibility = guide ? 'hidden' : 'visible';
        draw(s);
      },
      frame() {}, destroy: off
    };
  }
};
