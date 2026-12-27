import {h, css, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {ultimate} from '../table/boards.js';

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const won = (cells, who) => LINES.some(l => l.every(i => cells[i] === who));
// won[b] is -1 while open, 0 or 1 when taken, 2 when full without a line.
const playable = (s, b) => s.won[b] === -1 && (s.next === -1 || s.next === b);

const STYLE = `
.ultimate{width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#f6ead4}
.ultimate-board{width:min(90cqw,94cqh);height:min(90cqw,94cqh);display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);gap:1.6%;padding:1.6%;box-sizing:border-box;border-radius:16px;background:linear-gradient(135deg,#6b4428,#3f2716);box-shadow:0 18px 40px #0008}
.ultimate-small{position:relative;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);gap:3px;padding:4px;border-radius:8px;background:#2a5446;min-height:0;transition:box-shadow .2s,opacity .2s;opacity:.65}
.ultimate-small.open{opacity:1;box-shadow:0 0 0 3px #f2b35b,0 0 18px #f2b35b88}
.ultimate-small.done{opacity:1}
.ultimate-cell{position:relative;border:0;padding:0;border-radius:5px;background:#e8d5ae;cursor:pointer;min-width:0;min-height:0}
.ultimate-cell.last{background:#f2b35b}
.ultimate-mark{position:absolute;inset:16%;border-radius:50%;box-shadow:inset 0 -3px 5px #0006,inset 0 2px 3px #fff7,0 2px 3px #0006;animation:ultimate-in .2s ease-out}
.ultimate-mark.p0{border-radius:22%}
.ultimate-big{position:absolute;inset:14%;pointer-events:none;opacity:.93}
@keyframes ultimate-in{from{transform:scale(1.6);opacity:0}}
@media (prefers-reduced-motion:reduce){.ultimate *{animation:none!important;transition:none!important}}`;

export default {
  create(ctx) { return {cells: Array.from({length: 9}, () => Array(9).fill(-1)), won: Array(9).fill(-1), next: -1, turn: ctx.first, last: null, ply: 0}; },
  act(s, a, seat) {
    if (s.over || !a || seat !== s.turn || !isInt(a.b, 0, 8) || !isInt(a.i, 0, 8)) return;
    if (!playable(s, a.b) || s.cells[a.b][a.i] !== -1) return;
    s.cells[a.b][a.i] = seat; s.last = {b: a.b, i: a.i}; s.ply++;
    if (won(s.cells[a.b], seat)) s.won[a.b] = seat;
    else if (s.cells[a.b].every(v => v >= 0)) s.won[a.b] = 2;
    s.next = s.won[a.i] === -1 ? a.i : -1;
    if (won(s.won, seat)) s.over = {winner: seat, text: 'Three boards in a row'};
    else if (s.won.every(v => v >= 0)) s.over = {winner: 'draw', text: 'No line of boards'};
    else s.turn = 1 - seat;
  },
  status(s, seat, names) {
    if (s.over) return '';
    if (s.turn !== seat) return `${names[s.turn]}'s turn`;
    return s.next === -1 ? 'Your turn: any open board' : 'Your turn';
  },
  mount: on3d(ultimate, flat)
};
function flat(el, api) {
    css('ultimate', STYLE);
    let ply = null;
    const mark = (p, cls = '') => h('span', {class: `ultimate-mark p${p} ${cls}`, style: {background: api.colors[p]}});
    const small = Array.from({length: 9}, (_, b) => {
      const cells = Array.from({length: 9}, (_, i) => h('button', {class: 'ultimate-cell', 'data-cur': `u${b}-${i}`, 'aria-label': `board ${b + 1} square ${i + 1}`, onclick: () => api.send({b, i})}));
      return {el: h('div', {class: 'ultimate-small'}, cells), cells};
    });
    const root = h('div', {class: 'ultimate'}, h('div', {class: 'ultimate-board'}, small.map(x => x.el)));
    el.append(root);
    return {
      update(s) {
        small.forEach(({el: box, cells}, b) => {
          cells.forEach((c, i) => {
            const p = s.cells[b][i];
            if (c.dataset.p !== String(p)) { c.dataset.p = p; c.replaceChildren(...(p < 0 ? [] : [mark(p)])); }
            c.classList.toggle('last', s.last?.b === b && s.last.i === i);
          });
          box.classList.toggle('open', !s.over && playable(s, b));
          box.classList.toggle('done', s.won[b] >= 0 && s.won[b] < 2);
          const big = box.querySelector('.ultimate-big');
          if ((s.won[b] === 0 || s.won[b] === 1) && !big) box.append(mark(s.won[b], 'ultimate-big'));
          else if (s.won[b] === -1 && big) big.remove();
        });
        if (ply !== null && s.ply > ply) api.sfx('tap');
        ply = s.ply;
      },
      frame() {},
      destroy() { root.remove(); }
    };
}
