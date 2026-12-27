import {h, css} from '../kit.js';
import {on3d} from '../table/table.js';
import {ladders} from '../table/play.js';

export const LADDERS = {4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 99};
export const SNAKES = {17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 79};
// Centre of a square in a 1000x1000 board; 1 is bottom left and the rows zigzag. 0 is the waiting spot.
export function spot(n) {
  if (n < 1) return {x: 30, y: 970};
  const row = (n - 1) / 10 | 0, k = (n - 1) % 10, col = row % 2 ? 9 - k : k;
  return {x: col * 100 + 50, y: 950 - row * 100};
}
const svg = (tag, attrs, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...kids); return e; };
const PIPS = {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]};

function drawBoard() {
  const board = svg('svg', {viewBox: '0 0 1000 1000', 'data-cur': 'ladders-board'});
  for (let n = 1; n <= 100; n++) {
    const {x, y} = spot(n), even = ((x - 50) / 100 + (y - 50) / 100) % 2 === 0;
    const t = svg('text', {x: x - 42, y: y - 24, 'font-size': 22, fill: '#5a3a22'});
    t.textContent = n;
    board.append(svg('rect', {x: x - 50, y: y - 50, width: 100, height: 100, fill: n === 100 ? '#f2b35b' : even ? '#f1dfbb' : '#d9bd8c'}), t);
  }
  for (const [a, b] of Object.entries(LADDERS)) {
    const p = spot(+a), q = spot(b), len = Math.hypot(q.x - p.x, q.y - p.y), nx = -(q.y - p.y) / len * 20, ny = (q.x - p.x) / len * 20;
    const line = (x1, y1, x2, y2) => svg('line', {x1, y1, x2, y2, stroke: '#7a4d2e', 'stroke-width': 9, 'stroke-linecap': 'round'});
    board.append(line(p.x + nx, p.y + ny, q.x + nx, q.y + ny), line(p.x - nx, p.y - ny, q.x - nx, q.y - ny));
    for (let d = 30; d < len - 15; d += 40) {
      const x = p.x + (q.x - p.x) * d / len, y = p.y + (q.y - p.y) * d / len;
      board.append(line(x + nx, y + ny, x - nx, y - ny));
    }
  }
  Object.entries(SNAKES).forEach(([a, b], i) => {
    const p = spot(+a), q = spot(b), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, dx = (q.y - p.y) / 5, dy = -(q.x - p.x) / 5;
    const d = `M${p.x} ${p.y}Q${(p.x + mx) / 2 + dx} ${(p.y + my) / 2 + dy} ${mx} ${my}T${q.x} ${q.y}`;
    const body = (stroke, width, extra) => svg('path', {d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', ...extra});
    board.append(body(['#3f7d5a', '#8a3f5c', '#4d6fa0'][i % 3], 22, {opacity: .9}), body('#f6ead4', 5, {'stroke-dasharray': '4 22', opacity: .8}),
      svg('circle', {cx: p.x, cy: p.y, r: 20, fill: ['#3f7d5a', '#8a3f5c', '#4d6fa0'][i % 3]}),
      svg('circle', {cx: p.x - 8, cy: p.y - 5, r: 4, fill: '#fff'}), svg('circle', {cx: p.x + 8, cy: p.y - 5, r: 4, fill: '#fff'}));
  });
  return board;
}

const STYLE = `
.ladders{width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:4cqw;color:#f6ead4}
.ladders svg{width:min(72cqw,92cqh);height:min(72cqw,92cqh);border-radius:10px;box-shadow:0 0 0 8px #6b4428,0 18px 40px #0008}
.ladders-side{display:flex;flex-direction:column;align-items:center;gap:14px;width:150px;text-align:center}
.ladders-die{width:90px;height:90px;border-radius:18px;background:#f6ead4;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:10px;box-sizing:border-box;box-shadow:inset 0 -5px 10px #0004,0 6px 12px #0007}
.ladders-die i{border-radius:50%;margin:3px}
.ladders-die i.on{background:#12261f}
.ladders-die.roll{animation:ladders-roll .4s ease-out}
.ladders button{background:#f2b35b;color:#12261f;border:0;border-radius:10px;padding:10px 26px;font:inherit;font-weight:700;cursor:pointer}
.ladders button:disabled{opacity:.4;cursor:default}
@keyframes ladders-roll{from{transform:rotate(-200deg) scale(.6)}}
@media (prefers-reduced-motion:reduce){.ladders *{animation:none!important;transition:none!important}}`;

export default {
  create(ctx) { return {pos: [0, 0], turn: ctx.first, last: null, ply: 0}; },
  act(s, a, seat, ctx) {
    if (s.over || !a || a.t !== 'roll' || seat !== s.turn) return;
    const die = 1 + Math.floor(ctx.rand() * 6), from = s.pos[seat];
    const via = from + die <= 100 ? from + die : from;
    const to = LADDERS[via] || SNAKES[via] || via;
    s.pos[seat] = to; s.ply++;
    s.last = {seat, die, from, via, to};
    if (to === 100) s.over = {winner: seat, text: 'Reached 100'};
    else if (die !== 6) s.turn = 1 - seat;
  },
  status(s, seat, names) {
    if (s.over) return '';
    const l = s.last, again = l && l.die === 6 && l.seat === s.turn;
    if (s.turn !== seat) return `${names[s.turn]}'s roll${again ? ' again' : ''}`;
    return again ? 'A six! Roll again' : 'Your roll';
  },
  mount: on3d(ladders, flat)
};
function flat(el, api) {
    css('ladders', STYLE);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const board = drawBoard();
    const tokens = [0, 1].map(i => {
      const t = svg('g', {}, svg('ellipse', {cx: 0, cy: 22, rx: 22, ry: 8, fill: '#0005'}), svg('circle', {r: 25, fill: api.colors[i], stroke: '#12261f', 'stroke-width': 5}), svg('circle', {cx: -8, cy: -9, r: 7, fill: '#fff8'}));
      t.style.pointerEvents = 'none';
      board.append(t);
      return {el: t, at: spot(0), path: [], t: 0};
    });
    const die = h('div', {class: 'ladders-die'}, Array.from({length: 9}, () => h('i')));
    const roll = h('button', {'data-cur': 'ladders-roll', onclick: () => api.send({t: 'roll'})}, 'Roll');
    const info = [0, 1].map(i => h('div', {style: {color: api.colors[i]}}));
    const root = h('div', {class: 'ladders'}, board, h('div', {class: 'ladders-side'}, die, roll, info));
    el.append(root);
    let ply = null;
    const place = (tk, i, x, y) => tk.el.setAttribute('transform', `translate(${x + (i ? 14 : -14)} ${y})`);
    return {
      update(s) {
        info.forEach((d, i) => d.textContent = `${api.names[i]}: ${s.pos[i] || 'start'}`);
        roll.disabled = !!s.over || s.turn !== api.seat;
        const l = s.last;
        [...die.children].forEach((pip, k) => pip.classList.toggle('on', !!l && PIPS[l.die].includes(k)));
        if (ply !== null && s.ply === ply + 1) {
          die.classList.remove('roll'); void die.offsetWidth; die.classList.add('roll');
          api.sfx(l.to > l.via ? 'good' : l.to < l.via ? 'bad' : 'tap');
          if (!still) {
            const path = [];
            for (let n = l.from + 1; n <= l.via; n++) path.push({...spot(n), hop: 45, time: .14});
            if (l.to !== l.via) path.push({...spot(l.to), hop: 0, time: .6});
            tokens[l.seat].path = path;
          }
        }
        if (s.ply !== ply) tokens.forEach((tk, i) => { if (!tk.path.length) { tk.at = spot(s.pos[i]); place(tk, i, tk.at.x, tk.at.y); } });
        ply = s.ply;
      },
      frame(s, dt) {
        tokens.forEach((tk, i) => {
          const next = tk.path[0];
          if (!next) return;
          tk.t += dt / next.time;
          const k = Math.min(1, tk.t);
          place(tk, i, tk.at.x + (next.x - tk.at.x) * k, tk.at.y + (next.y - tk.at.y) * k - Math.sin(k * Math.PI) * next.hop);
          if (k === 1) { tk.at = next; tk.path.shift(); tk.t = 0; }
        });
      },
      destroy() { root.remove(); }
    };
}
