import {h, grid, css, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {connect4} from '../table/boards.js';

const W = 7, H = 6;
function line(board, r, c) {
  const who = board[r * W + c];
  for (const [y, x] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [r * W + c];
    for (const d of [1, -1]) for (let i = 1; ; i++) {
      const rr = r + y * i * d, cc = c + x * i * d;
      if (rr < 0 || rr >= H || cc < 0 || cc >= W || board[rr * W + cc] !== who) break;
      cells.push(rr * W + cc);
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

const STYLE = `
.connect4{width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#f6ead4}
.connect4-frame{padding:12px;border-radius:18px;background:linear-gradient(160deg,#2f6a58,#1c463a);box-shadow:0 18px 40px #0008,inset 0 2px 3px #fff3}
.connect4-board.grid{width:min(90cqw,92cqh)}
.connect4-board .cell{position:relative;padding:0;cursor:pointer}
.connect4-board .cell::before{content:'';position:absolute;inset:8%;border-radius:50%;background:#0b1a15;box-shadow:inset 0 5px 8px #000b}
.connect4-board .cell:hover::before{background:#1a3a2f}
.connect4-disc{position:absolute;inset:10%;border-radius:50%;box-shadow:inset 0 -5px 10px #0006,inset 0 3px 6px #fff8;animation:connect4-drop .35s cubic-bezier(.4,0,.8,1)}
.connect4-disc.win{outline:4px solid #f2b35b;box-shadow:0 0 18px #f2b35b}
@keyframes connect4-drop{from{transform:translateY(calc(var(--fall) * -125%))}}
@media (prefers-reduced-motion:reduce){.connect4 *{animation:none!important;transition:none!important}}`;

export default {
  create(ctx) { return {board: Array(W * H).fill(-1), turn: ctx.first, last: -1, win: [], ply: 0}; },
  act(s, a, seat) {
    if (s.over || !a || seat !== s.turn || !isInt(a.col, 0, W - 1)) return;
    let r = H - 1;
    while (r >= 0 && s.board[r * W + a.col] !== -1) r--;
    if (r < 0) return;
    s.last = r * W + a.col; s.board[s.last] = seat; s.ply++;
    const win = line(s.board, r, a.col);
    if (win) { s.win = win; s.over = {winner: seat, text: 'Four in a row'}; }
    else if (s.ply === W * H) s.over = {winner: 'draw', text: 'The board is full'};
    else s.turn = 1 - seat;
  },
  status(s, seat, names) { return s.over ? '' : s.turn === seat ? 'Your turn' : `${names[s.turn]}'s turn`; },
  mount: on3d(connect4, flat)
};
function flat(el, api) {
    css('connect4', STYLE);
    let ply = null;
    const board = grid(H, W, {cls: 'connect4-board', onclick: (r, col) => api.send({col})});
    const root = h('div', {class: 'connect4'}, h('div', {class: 'connect4-frame'}, board.el));
    el.append(root);
    return {
      update(s) {
        board.cells.flat().forEach((b, i) => {
          const p = s.board[i];
          if (b.dataset.p !== String(p)) {
            b.dataset.p = p;
            b.replaceChildren(...(p < 0 ? [] : [h('span', {class: 'connect4-disc', style: {background: api.colors[p], '--fall': Math.floor(i / W) + 1}})]));
          }
          b.firstChild?.classList.toggle('win', s.win.includes(i));
        });
        if (ply !== null && s.ply > ply) api.sfx('pop');
        ply = s.ply;
      },
      frame() {},
      destroy() { root.remove(); }
    };
}
