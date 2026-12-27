import {h, grid, css, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {gomoku} from '../table/boards.js';

const N = 15;
function line(board, r, c) {
  const who = board[r * N + c];
  for (const [y, x] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [r * N + c];
    for (const d of [1, -1]) for (let i = 1; ; i++) {
      const rr = r + y * i * d, cc = c + x * i * d;
      if (rr < 0 || rr >= N || cc < 0 || cc >= N || board[rr * N + cc] !== who) break;
      cells.push(rr * N + cc);
    }
    if (cells.length >= 5) return cells;
  }
  return null;
}

const STYLE = `
.gomoku{width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#f6ead4}
.gomoku-frame{padding:10px;border-radius:12px;background:linear-gradient(135deg,#e2bd7e,#c4975a);box-shadow:0 18px 40px #0008,inset 0 2px 3px #fff6}
.gomoku-board.grid{width:min(90cqw,90cqh)}
.gomoku-board .cell{position:relative;padding:0;cursor:pointer;background:linear-gradient(#5a3a22,#5a3a22) center/100% 1px no-repeat,linear-gradient(#5a3a22,#5a3a22) center/1px 100% no-repeat}
.gomoku-board .cell:hover::before{content:'';position:absolute;inset:20%;border-radius:50%;background:#f6ead488}
.gomoku-stone{position:absolute;inset:7%;border-radius:50%;box-shadow:inset 0 -3px 6px #0007,inset 0 2px 4px #fff8,0 3px 4px #0007;animation:gomoku-in .2s ease-out;z-index:1}
.gomoku-stone.last::after{content:'';position:absolute;inset:36%;border-radius:50%;background:#12261f}
.gomoku-stone.win{box-shadow:0 0 12px 3px #fff}
@keyframes gomoku-in{from{transform:scale(1.5);opacity:0}}
@media (prefers-reduced-motion:reduce){.gomoku *{animation:none!important;transition:none!important}}`;

export default {
  create(ctx) { return {board: Array(N * N).fill(-1), turn: ctx.first, last: -1, win: [], ply: 0}; },
  act(s, a, seat) {
    if (s.over || !a || seat !== s.turn || !isInt(a.r, 0, N - 1) || !isInt(a.c, 0, N - 1)) return;
    const i = a.r * N + a.c;
    if (s.board[i] !== -1) return;
    s.board[i] = seat; s.last = i; s.ply++;
    const win = line(s.board, a.r, a.c);
    if (win) { s.win = win; s.over = {winner: seat, text: 'Five in a row'}; }
    else if (s.ply === N * N) s.over = {winner: 'draw', text: 'The board is full'};
    else s.turn = 1 - seat;
  },
  status(s, seat, names) { return s.over ? '' : s.turn === seat ? 'Your turn' : `${names[s.turn]}'s turn`; },
  mount: on3d(gomoku, flat)
};
function flat(el, api) {
    css('gomoku', STYLE);
    let ply = null;
    const board = grid(N, N, {cls: 'gomoku-board', onclick: (r, c) => api.send({r, c})});
    const root = h('div', {class: 'gomoku'}, h('div', {class: 'gomoku-frame'}, board.el));
    el.append(root);
    return {
      update(s) {
        board.cells.flat().forEach((b, i) => {
          const p = s.board[i];
          if (b.dataset.p !== String(p)) {
            b.dataset.p = p;
            b.replaceChildren(...(p < 0 ? [] : [h('span', {class: 'gomoku-stone', style: {background: api.colors[p]}})]));
          }
          b.firstChild?.classList.toggle('last', s.last === i);
          b.firstChild?.classList.toggle('win', s.win.includes(i));
        });
        if (ply !== null && s.ply > ply) api.sfx('tap');
        ply = s.ply;
      },
      frame() {},
      destroy() { root.remove(); }
    };
}
