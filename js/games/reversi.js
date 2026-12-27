import {h, grid, css, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {reversi} from '../table/boards.js';

const D = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
export function flips(board, r, c, who) {
  if (board[r * 8 + c] !== -1) return [];
  return D.flatMap(([y, x]) => {
    const run = [];
    for (let rr = r + y, cc = c + x; rr >= 0 && rr < 8 && cc >= 0 && cc < 8; rr += y, cc += x) {
      const q = board[rr * 8 + cc];
      if (q === who) return run;
      if (q === -1) break;
      run.push(rr * 8 + cc);
    }
    return [];
  });
}
const canMove = (board, who) => board.some((_, i) => flips(board, i >> 3, i & 7, who).length);
const count = (board, who) => board.filter(q => q === who).length;

const STYLE = `
.reversi{width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:3cqw;color:#f6ead4}
.reversi-frame{padding:10px;border-radius:12px;background:linear-gradient(135deg,#6b4428,#3f2716);box-shadow:0 18px 40px #0008}
.reversi-board.grid{width:min(70cqw,86cqh);background:#2c7a55}
.reversi-board .cell{position:relative;padding:0;box-shadow:inset 0 0 0 1px #0f3d2a;cursor:pointer}
.reversi-board .cell.hint::after{content:'';position:absolute;inset:40%;border-radius:50%;background:#f2b35baa}
.reversi-disc{position:absolute;inset:10%;border-radius:50%;box-shadow:inset 0 -4px 8px #0006,inset 0 3px 5px #fff7,0 3px 5px #0008;animation:reversi-in .2s ease-out}
.reversi-disc.flip{animation:reversi-flip .4s ease}
.reversi-board .last .reversi-disc{outline:3px solid #f2b35b}
.reversi-score{display:flex;flex-direction:column;gap:12px;font-size:22px;min-width:110px}
@keyframes reversi-in{from{transform:scale(1.3);opacity:.3}}
@keyframes reversi-flip{0%{transform:rotateY(180deg);filter:brightness(.6)}}
@media (prefers-reduced-motion:reduce){.reversi *{animation:none!important;transition:none!important}}`;

export default {
  create(ctx) {
    const board = Array(64).fill(-1);
    board[28] = board[35] = ctx.first; board[27] = board[36] = 1 - ctx.first;
    return {board, turn: ctx.first, last: -1, passed: false, ply: 0};
  },
  act(s, a, seat) {
    if (s.over || !a || seat !== s.turn || !isInt(a.r, 0, 7) || !isInt(a.c, 0, 7)) return;
    const f = flips(s.board, a.r, a.c, seat);
    if (!f.length) return;
    s.last = a.r * 8 + a.c;
    for (const i of [s.last, ...f]) s.board[i] = seat;
    s.ply++; s.passed = false;
    if (canMove(s.board, 1 - seat)) s.turn = 1 - seat;
    else if (canMove(s.board, seat)) s.passed = true;
    else {
      const x = count(s.board, 0), y = count(s.board, 1);
      s.over = {winner: x === y ? 'draw' : x > y ? 0 : 1, text: `${x} to ${y}`};
    }
  },
  status(s, seat, names) {
    if (s.over) return '';
    const turn = s.turn === seat ? 'Your turn' : `${names[s.turn]}'s turn`;
    return s.passed ? `${turn} (${names[1 - s.turn]} had to pass)` : turn;
  },
  mount: on3d(reversi, flat)
};
function flat(el, api) {
    css('reversi', STYLE);
    let ply = null;
    const board = grid(8, 8, {cls: 'reversi-board', onclick: (r, c) => api.send({r, c})});
    const scores = [0, 1].map(i => h('div', {style: {color: api.colors[i]}}));
    const root = h('div', {class: 'reversi'}, h('div', {class: 'reversi-frame'}, board.el), h('div', {class: 'reversi-score'}, scores));
    el.append(root);
    return {
      update(s) {
        board.cells.flat().forEach((b, i) => {
          const p = s.board[i], was = b.dataset.p;
          if (was !== String(p)) {
            b.dataset.p = p;
            b.replaceChildren(...(p < 0 ? [] : [h('span', {class: 'reversi-disc' + (was === String(1 - p) ? ' flip' : ''), style: {background: api.colors[p]}})]));
          }
          b.classList.toggle('last', s.last === i);
          b.classList.toggle('hint', !s.over && s.turn === api.seat && flips(s.board, i >> 3, i & 7, api.seat).length > 0);
        });
        scores.forEach((d, i) => d.textContent = `${api.names[i]}: ${count(s.board, i)}`);
        if (ply !== null && s.ply > ply) api.sfx('pop');
        ply = s.ply;
      },
      frame() {},
      destroy() { root.remove(); }
    };
}
