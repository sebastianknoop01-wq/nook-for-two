import {h, grid, css, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {checkers} from '../table/boards.js';

// Pieces are '' | 'm0' | 'k0' | 'm1' | 'k1'. The starting player sits at the bottom (row 7) and moves up.
const dirs = (s, p) => {
  const f = +p[1] === s.first ? -1 : 1;
  return (p[0] === 'k' ? [f, -f] : [f]).flatMap(y => [[y, -1], [y, 1]]);
};
function steps(s, from, jump) {
  const p = s.board[from], r = from >> 3, c = from & 7, out = [], d = jump ? 2 : 1;
  for (const [y, x] of dirs(s, p)) {
    const rr = r + y * d, cc = c + x * d;
    if (rr < 0 || rr > 7 || cc < 0 || cc > 7 || s.board[rr * 8 + cc]) continue;
    const over = (r + y) * 8 + c + x;
    if (!jump) out.push({from, to: rr * 8 + cc});
    else if (s.board[over] && s.board[over][1] !== p[1]) out.push({from, to: rr * 8 + cc, over});
  }
  return out;
}
export function moves(s) {
  if (s.must >= 0) return steps(s, s.must, true);
  const own = s.board.flatMap((p, i) => p && +p[1] === s.turn ? [i] : []);
  const jumps = own.flatMap(i => steps(s, i, true));
  return jumps.length ? jumps : own.flatMap(i => steps(s, i, false));
}

const STYLE = `
.checkers{width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#f6ead4}
.checkers-frame{padding:10px;border-radius:12px;background:linear-gradient(135deg,#6b4428,#3f2716);box-shadow:0 18px 40px #0008}
.checkers-board.grid{width:min(90cqw,84cqh)}
.checkers-board .cell{position:relative;background:#e6c999;padding:0;cursor:pointer}
.checkers-board .cell.dark{background:#7a4d2e}
.checkers-board .cell.last{box-shadow:inset 0 0 0 100px #f2b35b44}
.checkers-board .cell.sel{box-shadow:inset 0 0 0 4px #f2b35b}
.checkers-board .cell.target::after{content:'';position:absolute;inset:36%;border-radius:50%;background:#f2b35bcc}
.checkers-disc{position:absolute;inset:11%;border-radius:50%;box-shadow:inset 0 -4px 8px #0006,inset 0 3px 5px #fff7,0 4px 6px #0008;animation:checkers-in .22s ease-out}
.checkers-disc::before{content:'';position:absolute;inset:18%;border-radius:50%;border:2px solid #0003}
.checkers-disc.king::after{content:'\\265A\\FE0E';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff3c4;font-size:min(4cqw,4cqh);text-shadow:0 1px 3px #000a}
@keyframes checkers-in{from{transform:translateY(-12%) scale(1.15);opacity:.4}}
@media (prefers-reduced-motion:reduce){.checkers *{animation:none!important;transition:none!important}}`;

export default {
  create(ctx) {
    const board = Array.from({length: 64}, (_, i) => {
      const r = i >> 3, dark = (r + i) % 2 === 1;
      return !dark || r === 3 || r === 4 ? '' : 'm' + (r > 4 ? ctx.first : 1 - ctx.first);
    });
    return {board, first: ctx.first, turn: ctx.first, must: -1, quiet: 0, last: null, ply: 0};
  },
  act(s, a, seat) {
    if (s.over || !a || seat !== s.turn || !isInt(a.from, 0, 63) || !isInt(a.to, 0, 63)) return;
    const m = moves(s).find(m => m.from === a.from && m.to === a.to);
    if (!m) return;
    let p = s.board[m.from];
    const man = p[0] === 'm', jumped = m.over != null;
    const crowned = man && (m.to >> 3) === (seat === s.first ? 0 : 7);
    if (crowned) p = 'k' + seat;
    s.board[m.from] = ''; s.board[m.to] = p;
    if (jumped) s.board[m.over] = '';
    if (s.must < 0) s.quiet = man || jumped ? 0 : s.quiet + 1;
    s.last = {from: m.from, to: m.to}; s.ply++;
    if (jumped && !crowned && steps(s, m.to, true).length) { s.must = m.to; return; }
    s.must = -1; s.turn = 1 - seat;
    if (!moves(s).length) s.over = {winner: seat, text: s.board.some(q => q && +q[1] === s.turn) ? 'No moves left' : 'All pieces captured'};
    else if (s.quiet >= 80) s.over = {winner: 'draw', text: '80 moves without progress'};
  },
  status(s, seat, names) {
    if (s.over) return '';
    if (s.turn !== seat) return `${names[s.turn]}'s turn`;
    if (s.must >= 0) return 'Keep jumping';
    return moves(s)[0]?.over != null ? 'You must jump' : 'Your turn';
  },
  mount: on3d(checkers, flat)
};
function flat(el, api) {
    css('checkers', STYLE);
    let state, sel = -1, ply = null, flipped = null;
    const board = grid(8, 8, {cls: 'checkers-board', onclick: click});
    const root = h('div', {class: 'checkers'}, h('div', {class: 'checkers-frame'}, board.el));
    el.append(root);
    function click(r, c) {
      const s = state, sq = r * 8 + c;
      if (!s || s.over || s.turn !== api.seat) return;
      if (moves(s).some(m => m.from === sel && m.to === sq)) api.send({from: sel, to: sq});
      else if (moves(s).some(m => m.from === sq)) { sel = sq; draw(); }
    }
    function draw() {
      const s = state, flip = api.seat !== s.first;
      if (flip !== flipped) {
        flipped = flip;
        const cells = board.cells.flat();
        board.el.append(...(flip ? [...cells].reverse() : cells));
      }
      const targets = new Set(s.turn === api.seat ? moves(s).filter(m => m.from === sel).map(m => m.to) : []);
      board.cells.flat().forEach((b, i) => {
        const p = s.board[i];
        b.className = 'cell' + (((i >> 3) + i) % 2 ? ' dark' : '') + (s.last && (s.last.from === i || s.last.to === i) ? ' last' : '') + (sel === i ? ' sel' : '') + (targets.has(i) ? ' target' : '');
        if (b.dataset.p !== p) {
          b.dataset.p = p;
          b.replaceChildren(...(p ? [h('span', {class: 'checkers-disc' + (p[0] === 'k' ? ' king' : ''), style: {background: api.colors[+p[1]]}})] : []));
        }
      });
    }
    return {
      update(s) {
        state = s;
        if (s.ply !== ply) { if (ply !== null) api.sfx('tap'); ply = s.ply; sel = s.turn === api.seat ? s.must : -1; }
        draw();
      },
      frame() {},
      destroy() { root.remove(); }
    };
}
