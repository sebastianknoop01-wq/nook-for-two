import {h, grid, css, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {chess} from '../table/chess.js';

const N = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]], R = [[1,0],[-1,0],[0,1],[0,-1]], B = [[1,1],[1,-1],[-1,1],[-1,-1]], K = [...R, ...B];
const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const other = t => t === 'w' ? 'b' : 'w';

// A position is {board: 64 strings ('' or 'wP'), turn, castle: 'KQkq' subset, ep: square or -1}. Row 0 is rank 8.
export function fromFen(fen) {
  const [rows, turn, castle = '-', ep = '-', half = '0'] = fen.split(' ');
  const board = [];
  for (const ch of rows.replace(/\//g, '')) {
    if (+ch) board.push(...Array(+ch).fill(''));
    else board.push((ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase());
  }
  return {board, turn, castle: castle === '-' ? '' : castle, ep: ep === '-' ? -1 : (8 - +ep[1]) * 8 + 'abcdefgh'.indexOf(ep[0]), half: +half};
}
function attacked(b, sq, by) {
  const r = sq >> 3, c = sq & 7;
  const is = (rr, cc, p) => on(rr, cc) && b[rr * 8 + cc] === by + p;
  const pr = by === 'w' ? r + 1 : r - 1;
  if (is(pr, c - 1, 'P') || is(pr, c + 1, 'P')) return true;
  if (N.some(([y, x]) => is(r + y, c + x, 'N')) || K.some(([y, x]) => is(r + y, c + x, 'K'))) return true;
  return [[R, 'R'], [B, 'B']].some(([dirs, p]) => dirs.some(([y, x]) => {
    for (let rr = r + y, cc = c + x; on(rr, cc); rr += y, cc += x) {
      const q = b[rr * 8 + cc];
      if (q) return q === by + p || q === by + 'Q';
    }
    return false;
  }));
}
export const inCheck = (p, t = p.turn) => attacked(p.board, p.board.indexOf(t + 'K'), other(t));

function pseudo(p) {
  const out = [], b = p.board, me = p.turn, them = other(me);
  for (let from = 0; from < 64; from++) {
    if (b[from][0] !== me) continue;
    const r = from >> 3, c = from & 7, type = b[from][1];
    const add = (to, extra) => out.push({from, to, ...extra});
    if (type === 'P') {
      const d = me === 'w' ? -1 : 1, last = me === 'w' ? 0 : 7;
      const push = (to, extra) => (to >> 3) === last ? ['Q', 'R', 'B', 'N'].forEach(promo => add(to, {promo})) : add(to, extra);
      if (on(r + d, c) && !b[from + d * 8]) {
        push(from + d * 8);
        if (r === (me === 'w' ? 6 : 1) && !b[from + d * 16]) add(from + d * 16, {double: true});
      }
      for (const x of [-1, 1]) if (on(r + d, c + x)) {
        const to = from + d * 8 + x;
        if (b[to][0] === them) push(to); else if (to === p.ep) add(to, {enpassant: true});
      }
    } else if (type === 'N' || type === 'K') {
      for (const [y, x] of type === 'N' ? N : K) if (on(r + y, c + x) && b[(r + y) * 8 + c + x][0] !== me) add((r + y) * 8 + c + x);
      const home = me === 'w' ? 60 : 4;
      if (type === 'K' && from === home && !attacked(b, home, them)) {
        const [ks, qs] = me === 'w' ? ['K', 'Q'] : ['k', 'q'];
        if (p.castle.includes(ks) && b[home + 3] === me + 'R' && !b[home + 1] && !b[home + 2] && !attacked(b, home + 1, them)) add(home + 2, {castle: true});
        if (p.castle.includes(qs) && b[home - 4] === me + 'R' && !b[home - 1] && !b[home - 2] && !b[home - 3] && !attacked(b, home - 1, them)) add(home - 2, {castle: true});
      }
    } else {
      for (const [y, x] of type === 'R' ? R : type === 'B' ? B : K) for (let rr = r + y, cc = c + x; on(rr, cc); rr += y, cc += x) {
        const q = b[rr * 8 + cc];
        if (q[0] === me) break;
        add(rr * 8 + cc);
        if (q) break;
      }
    }
  }
  return out;
}
// Returns the position after a move; the input is not changed.
export function play(p, m) {
  const board = [...p.board], piece = board[m.from], me = p.turn, capture = !!board[m.to] || !!m.enpassant;
  board[m.to] = m.promo ? me + m.promo : piece; board[m.from] = '';
  if (m.enpassant) board[m.to + (me === 'w' ? 8 : -8)] = '';
  if (m.castle) {
    const [a, z] = m.to > m.from ? [m.from + 3, m.from + 1] : [m.from - 4, m.from - 1];
    board[z] = board[a]; board[a] = '';
  }
  let castle = p.castle;
  for (const [sq, flags] of [[60, 'KQ'], [4, 'kq'], [63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']])
    if (m.from === sq || m.to === sq) for (const f of flags) castle = castle.replace(f, '');
  return {board, turn: other(me), castle, ep: m.double ? (m.from + m.to) / 2 : -1, half: capture || piece[1] === 'P' ? 0 : p.half + 1};
}
export const legal = p => pseudo(p).filter(m => !inCheck(play(p, m), p.turn));

function insufficient(b) {
  const rest = b.map((q, i) => [q, ((i >> 3) + i) & 1]).filter(([q]) => q && q[1] !== 'K');
  if (!rest.length) return true;
  if (rest.length === 1 && rest[0][0][1] === 'N') return true;
  return rest.every(([q, shade]) => q[1] === 'B' && shade === rest[0][1]);
}
const posKey = p => [p.board.join(), p.turn, p.castle, p.ep >= 0 && legal(p).some(m => m.enpassant) ? p.ep : -1].join('|');
export const seatOf = (s, t) => t === 'w' ? s.white : 1 - s.white;

function judge(s) {
  const key = posKey(s);
  s.seen[key] = (s.seen[key] || 0) + 1;
  if (!legal(s).length) s.over = inCheck(s) ? {winner: seatOf(s, other(s.turn)), text: 'Checkmate'} : {winner: 'draw', text: 'Stalemate'};
  else if (insufficient(s.board)) s.over = {winner: 'draw', text: 'Not enough pieces to mate'};
  else if (s.half >= 100) s.over = {winner: 'draw', text: 'Fifty-move rule'};
  else if (s.seen[key] >= 3) s.over = {winner: 'draw', text: 'Threefold repetition'};
}

const GLYPH = {K: '\u265A', Q: '\u265B', R: '\u265C', B: '\u265D', N: '\u265E', P: '\u265F'};
export const NAME = {K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn'};
const STYLE = `
.chess{width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:2cqw;color:#f6ead4}
.chess-frame{padding:10px;border-radius:12px;background:linear-gradient(135deg,#6b4428,#3f2716);box-shadow:0 18px 40px #0008}
.chess-board.grid{width:min(70cqw,86cqh);container-type:inline-size}
.chess-board .cell{position:relative;background:#e6c999;display:flex;align-items:center;justify-content:center;font:9.5cqw/1 "Segoe UI Symbol","Apple Symbols",serif;padding:0;cursor:pointer}
.chess-board .cell.dark{background:#9c6b43}
.chess-board .cell.last{box-shadow:inset 0 0 0 100px #f2b35b55}
.chess-board .cell.sel{box-shadow:inset 0 0 0 4px #f2b35b}
.chess-board .cell.check{background:radial-gradient(#ff3b30,#ff3b3000 75%),#9c6b43}
.chess-board .cell.target::after{content:'';position:absolute;width:28%;height:28%;border-radius:50%;background:#12261f88}
.chess-board .cell.target.full::after{width:86%;height:86%;background:none;border:4px solid #12261f88}
.chess-piece{text-shadow:0 0 2px #1a0f08,0 0 2px #1a0f08,0 3px 4px #0007;animation:chess-in .2s ease-out}
@keyframes chess-in{from{transform:scale(.6);opacity:.3}}
.chess-side{display:flex;flex-direction:column;gap:12px;width:150px;align-items:stretch;text-align:center}
.chess-side button{background:#f6ead4;color:#12261f;border:0;border-radius:8px;padding:8px;cursor:pointer;font:inherit}
.chess-promo{display:none;gap:6px;justify-content:center;flex-wrap:wrap}
.chess-promo button{font-size:30px;width:60px}
@media (prefers-reduced-motion:reduce){.chess *{animation:none!important;transition:none!important}}`;

export default {
  create(ctx) {
    const s = {...fromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'), white: ctx.first, seen: {}, last: null, ply: 0};
    s.seen[posKey(s)] = 1;
    return s;
  },
  act(s, a, seat) {
    if (s.over || !a) return;
    if (a.t === 'resign') { if (seat === 0 || seat === 1) s.over = {winner: 1 - seat, text: 'Resignation'}; return; }
    if (a.t !== 'move' || seat !== seatOf(s, s.turn) || !isInt(a.from, 0, 63) || !isInt(a.to, 0, 63)) return;
    const m = legal(s).find(m => m.from === a.from && m.to === a.to && (!m.promo || m.promo === a.promo));
    if (!m) return;
    Object.assign(s, play(s, m));
    s.last = {from: m.from, to: m.to}; s.ply++;
    judge(s);
  },
  status(s, seat, names) {
    if (s.over) return '';
    const t = seatOf(s, s.turn), check = inCheck(s) ? ' (check)' : '';
    return (t === seat ? 'Your turn' : `${names[t]} is thinking`) + check;
  },
  mount: on3d(chess, flat)
};
function flat(el, api) {
    css('chess', STYLE);
    let state, sel = -1, ply = null, pending = null, armed = false;
    const mine = () => state && !state.over && seatOf(state, state.turn) === api.seat;
    const board = grid(8, 8, {cls: 'chess-board', onclick: click, label: (r, c) => 'abcdefgh'[c] + (8 - r)});
    const promo = h('div', {class: 'chess-promo'}, ['Q', 'R', 'B', 'N'].map(p => h('button', {'data-cur': 'promo-' + p, 'aria-label': 'Promote to ' + NAME[p], onclick: () => { if (pending) api.send({t: 'move', ...pending, promo: p}); pending = null; sel = -1; draw(); }}, GLYPH[p] + '\uFE0E')));
    const resign = h('button', {'data-cur': 'resign', onclick: () => { if (armed) api.send({t: 'resign'}); armed = !armed; draw(); }}, 'Resign');
    const who = h('div');
    const root = h('div', {class: 'chess'}, h('div', {class: 'chess-frame'}, board.el), h('div', {class: 'chess-side'}, who, promo, resign));
    el.append(root);
    let flipped = null;
    function click(r, c) {
      if (!mine()) return;
      const sq = r * 8 + c;
      const m = sel >= 0 && legal(state).find(m => m.from === sel && m.to === sq);
      pending = null;
      if (m && m.promo) pending = {from: sel, to: sq};
      else if (m) { api.send({t: 'move', from: sel, to: sq}); sel = -1; }
      else sel = state.board[sq][0] === state.turn && sel !== sq ? sq : -1;
      armed = false; draw();
    }
    function draw() {
      const s = state;
      const black = seatOf(s, 'b') === api.seat;
      if (black !== flipped) {
        flipped = black;
        const cells = board.cells.flat();
        board.el.append(...(black ? [...cells].reverse() : cells));
      }
      const targets = sel >= 0 ? new Set(legal(s).filter(m => m.from === sel).map(m => m.to)) : new Set();
      const king = inCheck(s) ? s.board.indexOf(s.turn + 'K') : -1;
      board.cells.flat().forEach((b, i) => {
        const q = s.board[i];
        b.className = 'cell' + (((i >> 3) + i) & 1 ? ' dark' : '') + (s.last && (s.last.from === i || s.last.to === i) ? ' last' : '') + (sel === i ? ' sel' : '') + (targets.has(i) ? ' target' : '') + (q ? ' full' : '') + (king === i ? ' check' : '');
        if (b.dataset.q !== q) {
          b.dataset.q = q;
          b.replaceChildren(...(q ? [h('span', {class: 'chess-piece', style: {color: api.colors[seatOf(s, q[0])]}}, GLYPH[q[1]] + '\uFE0E')] : []));
          b.setAttribute('aria-label', 'abcdefgh'[i & 7] + (8 - (i >> 3)) + (q ? ` ${q[0] === 'w' ? 'white' : 'black'} ${NAME[q[1]]}` : ''));
        }
      });
      who.textContent = `You play ${black ? 'black' : 'white'}`;
      promo.style.display = pending ? 'flex' : 'none';
      resign.textContent = armed ? 'Really resign?' : 'Resign';
      resign.disabled = !!s.over;
    }
    return {
      update(s) {
        state = s;
        if (s.ply !== ply) { if (ply !== null) api.sfx('tap'); ply = s.ply; sel = -1; pending = null; armed = false; }
        draw();
      },
      frame() {},
      destroy() { root.remove(); }
    };
}
