import {h, css, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {mancala} from '../table/play.js';

// pits 0-5 and store 6 belong to seat 0; pits 7-12 and store 13 to seat 1. Sowing runs upwards.
const store = seat => seat * 7 + 6;

const STYLE = `
.mancala{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2cqh;color:#f6ead4;font-size:18px}
.mancala-board{width:min(94cqw,150cqh);aspect-ratio:2.6;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:1fr 1fr;gap:1.2%;padding:2%;box-sizing:border-box;border-radius:999px;background:linear-gradient(160deg,#8a5a34,#4b2d18);box-shadow:0 18px 40px #0008,inset 0 3px 4px #fff4}
.mancala-pit{position:relative;border:0;padding:0;border-radius:999px;background:#331d0e;box-shadow:inset 0 6px 12px #000a;color:#f6ead4;min-width:0;min-height:0}
button.mancala-pit.open{cursor:pointer;box-shadow:inset 0 6px 12px #000a,0 0 0 3px #f2b35b}
.mancala-pit.last{background:#5a3718}
.mancala-seeds{position:absolute;inset:14%;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:3%}
.mancala-seed{width:22%;aspect-ratio:1;border-radius:50%;box-shadow:inset 0 -2px 3px #0007,0 1px 2px #000a;animation:mancala-in .25s ease-out}
.mancala-num{position:absolute;bottom:4px;left:0;right:0;text-align:center;font-weight:700;text-shadow:0 1px 3px #000}
@keyframes mancala-in{from{transform:translateY(-60%);opacity:0}}
@media (prefers-reduced-motion:reduce){.mancala *{animation:none!important;transition:none!important}}`;

export default {
  create(ctx) { return {pits: [4,4,4,4,4,4,0,4,4,4,4,4,4,0], turn: ctx.first, last: -1, again: false, ply: 0}; },
  act(s, a, seat) {
    if (s.over || !a || seat !== s.turn || !isInt(a.pit, 0, 5)) return;
    const P = s.pits, from = seat * 7 + a.pit;
    let n = P[from], i = from;
    if (!n) return;
    P[from] = 0;
    while (n) { i = (i + 1) % 14; if (i !== store(1 - seat)) { P[i]++; n--; } }
    s.last = i; s.ply++;
    const own = i >= seat * 7 && i < store(seat);
    if (own && P[i] === 1 && P[12 - i]) { P[store(seat)] += P[12 - i] + 1; P[i] = P[12 - i] = 0; }
    s.again = i === store(seat);
    const empty = [0, 1].map(p => P.slice(p * 7, store(p)).every(v => !v));
    if (empty[0] || empty[1]) {
      for (const p of [0, 1]) for (let k = p * 7; k < store(p); k++) { P[store(p)] += P[k]; P[k] = 0; }
      const x = P[6], y = P[13];
      s.again = false;
      s.over = {winner: x === y ? 'draw' : x > y ? 0 : 1, text: `${x} to ${y}`};
    } else if (!s.again) s.turn = 1 - seat;
  },
  status(s, seat, names) {
    if (s.over) return '';
    if (s.turn !== seat) return `${names[s.turn]}'s turn`;
    return s.again ? 'Go again' : 'Your turn';
  },
  mount: on3d(mancala, flat)
};
function flat(el, api) {
    css('mancala', STYLE);
    const me = api.seat, you = 1 - me;
    let ply = null;
    const pits = [];
    const add = (i, row, col, tall) => {
      const mine = i >= me * 7 && i < store(me);
      const seeds = h('span', {class: 'mancala-seeds'}), num = h('span', {class: 'mancala-num'});
      const e = h(mine ? 'button' : 'div', {class: 'mancala-pit', 'data-cur': 'pit' + i, style: {gridRow: tall ? '1 / 3' : String(row), gridColumn: String(col)}, onclick: mine ? () => api.send({pit: i - me * 7}) : null}, seeds, num);
      pits[i] = {e, seeds, num};
      return e;
    };
    // Each player sees their own pits along the bottom, sowing left to right.
    const board = h('div', {class: 'mancala-board'},
      add(store(you), 1, 1, true), add(store(me), 1, 8, true),
      Array.from({length: 6}, (_, k) => [add(me * 7 + k, 2, k + 2), add(you * 7 + k, 1, 7 - k)]));
    const label = i => h('div', {style: {color: api.colors[i]}});
    const top = label(you), bottom = label(me);
    const root = h('div', {class: 'mancala'}, top, board, bottom);
    el.append(root);
    return {
      update(s) {
        pits.forEach((p, i) => {
          const n = s.pits[i];
          p.num.textContent = n;
          p.e.setAttribute('aria-label', `${n} seeds`);
          const want = Math.min(n, 16);
          while (p.seeds.childElementCount > want) p.seeds.lastChild.remove();
          while (p.seeds.childElementCount < want) p.seeds.append(h('i', {class: 'mancala-seed', style: {background: ['#f2b35b', '#f6ead4', '#9fd1b0'][(i + p.seeds.childElementCount) % 3]}}));
          p.e.classList.toggle('last', s.last === i);
          p.e.classList.toggle('open', !s.over && s.turn === me && i >= me * 7 && i < store(me) && n > 0);
        });
        top.textContent = `${api.names[you]}'s side`;
        bottom.textContent = 'Your side';
        if (ply !== null && s.ply > ply) api.sfx(s.again ? 'good' : 'tap');
        ply = s.ply;
      },
      frame() {},
      destroy() { root.remove(); }
    };
}
