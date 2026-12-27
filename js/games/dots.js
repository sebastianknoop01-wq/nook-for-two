import {h, css, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {dots} from '../table/boards.js';

const N = 6;
// across[r][c]: 7 rows of 6 lines. down[r][c]: 6 rows of 7 lines.
const sides = (s, r, c) => [s.across[r][c], s.across[r + 1][c], s.down[r][c], s.down[r][c + 1]];
const svg = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

const STYLE = `
.dots{width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:3cqw;color:#f6ead4}
.dots svg{width:min(72cqw,92cqh);height:min(72cqw,92cqh);border-radius:16px;background:linear-gradient(135deg,#efdcb8,#d9bd8c);box-shadow:0 18px 40px #0008,inset 0 0 0 8px #6b4428}
.dots-line{stroke:#5a3a2222;stroke-width:8;stroke-linecap:round;transition:stroke .2s}
.dots-hit{stroke:transparent;stroke-width:30;cursor:pointer}
.dots-hit:hover+.dots-line{stroke:#f2b35b}
.dots-line.drawn{stroke:#4a2f1c}
.dots-line.last{stroke:#f2a02b}
.dots-box{opacity:0;transform-box:fill-box;transform-origin:center;transform:scale(.3);transition:.25s}
.dots-box.won{opacity:.85;transform:none}
.dots-score{display:flex;flex-direction:column;gap:12px;font-size:22px;min-width:110px}
@media (prefers-reduced-motion:reduce){.dots *{animation:none!important;transition:none!important}}`;

export default {
  create(ctx) {
    const rows = (n, m, v) => Array.from({length: n}, () => Array(m).fill(v));
    return {across: rows(N + 1, N, 0), down: rows(N, N + 1, 0), boxes: rows(N, N, -1), turn: ctx.first, last: null, ply: 0};
  },
  act(s, a, seat) {
    if (s.over || !a || seat !== s.turn || (a.o !== 'h' && a.o !== 'v')) return;
    const flat = a.o === 'h';
    if (!isInt(a.r, 0, flat ? N : N - 1) || !isInt(a.c, 0, flat ? N - 1 : N)) return;
    const lines = flat ? s.across : s.down;
    if (lines[a.r][a.c]) return;
    lines[a.r][a.c] = 1; s.last = {o: a.o, r: a.r, c: a.c}; s.ply++;
    let closed = false;
    s.boxes.forEach((row, r) => row.forEach((owner, c) => { if (owner < 0 && sides(s, r, c).every(Boolean)) { row[c] = seat; closed = true; } }));
    if (!closed) { s.turn = 1 - seat; return; }
    const all = s.boxes.flat();
    if (all.every(x => x >= 0)) {
      const x = all.filter(v => v === 0).length, y = all.length - x;
      s.over = {winner: x === y ? 'draw' : x > y ? 0 : 1, text: `${x} to ${y}`};
    }
  },
  status(s, seat, names) { return s.over ? '' : s.turn === seat ? 'Your turn' : `${names[s.turn]}'s turn`; },
  mount: on3d(dots, flat)
};
function flat(el, api) {
    css('dots', STYLE);
    let ply = null, won = 0;
    const P = i => 40 + i * 80;
    const board = svg('svg', {viewBox: '0 0 560 560'});
    const boxes = [], lines = {};
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const b = svg('rect', {class: 'dots-box', x: P(c) + 8, y: P(r) + 8, width: 64, height: 64, rx: 10});
      boxes.push(b); board.append(b);
    }
    for (const o of ['h', 'v']) for (let r = 0; r < (o === 'h' ? N + 1 : N); r++) for (let c = 0; c < (o === 'h' ? N : N + 1); c++) {
      const xy = {x1: P(c), y1: P(r), x2: P(c + (o === 'h' ? 1 : 0)), y2: P(r + (o === 'v' ? 1 : 0))};
      const hit = svg('line', {...xy, class: 'dots-hit', 'data-cur': `${o}${r}-${c}`, role: 'button', 'aria-label': `${o === 'h' ? 'across' : 'down'} line ${r + 1}, ${c + 1}`});
      hit.addEventListener('click', () => api.send({o, r, c}));
      const line = svg('line', {...xy, class: 'dots-line'});
      line.style.pointerEvents = 'none';
      lines[`${o}${r}-${c}`] = line; board.append(hit, line);
    }
    for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) board.append(svg('circle', {cx: P(c), cy: P(r), r: 9, fill: '#3f2716'}));
    const scores = [0, 1].map(i => h('div', {style: {color: api.colors[i]}}));
    const root = h('div', {class: 'dots'}, board, h('div', {class: 'dots-score'}, scores));
    el.append(root);
    return {
      update(s) {
        for (const [key, line] of Object.entries(lines)) {
          const o = key[0], [r, c] = key.slice(1).split('-').map(Number);
          line.classList.toggle('drawn', !!(o === 'h' ? s.across : s.down)[r][c]);
          line.classList.toggle('last', s.last?.o === o && s.last.r === r && s.last.c === c);
        }
        const all = s.boxes.flat();
        boxes.forEach((b, i) => { b.classList.toggle('won', all[i] >= 0); if (all[i] >= 0) b.style.fill = api.colors[all[i]]; });
        scores.forEach((d, i) => d.textContent = `${api.names[i]}: ${all.filter(v => v === i).length}`);
        const n = all.filter(v => v >= 0).length;
        if (ply !== null && s.ply > ply) api.sfx(n > won ? 'good' : 'tap');
        ply = s.ply; won = n;
      },
      frame() {},
      destroy() { root.remove(); }
    };
}
