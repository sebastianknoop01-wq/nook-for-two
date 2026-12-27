import {h, css, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {dice} from '../table/play.js';
export const BOXES = [['1', 'Ones'], ['2', 'Twos'], ['3', 'Threes'], ['4', 'Fours'], ['5', 'Fives'], ['6', 'Sixes'],
  ['k3', 'Three of a kind'], ['k4', 'Four of a kind'], ['fh', 'Full house'], ['ss', 'Small straight'], ['ls', 'Large straight'], ['five', 'Five of a kind'], ['any', 'Chance']];
export function score(k, d) {
  const n = [0, 0, 0, 0, 0, 0, 0]; d.forEach(v => n[v]++);
  const sum = d.reduce((a, b) => a + b, 0), most = Math.max(...n), run = n.slice(1).map(c => c ? 'x' : ' ').join('');
  if (+k) return n[+k] * +k;
  if (k === 'k3') return most >= 3 ? sum : 0;
  if (k === 'k4') return most >= 4 ? sum : 0;
  if (k === 'fh') return n.includes(3) && n.includes(2) ? 25 : 0;
  if (k === 'ss') return run.includes('xxxx') ? 30 : 0;
  if (k === 'ls') return run.includes('xxxxx') ? 40 : 0;
  if (k === 'five') return most === 5 ? 50 : 0;
  return sum;
}
export const upper = sh => [1, 2, 3, 4, 5, 6].reduce((a, k) => a + (sh[k] || 0), 0);
export const total = sh => Object.values(sh).reduce((a, b) => a + b, 0) + (upper(sh) >= 63 ? 35 : 0);
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const CSS = `.dice{width:100%;height:100%;display:flex;gap:3cqw;align-items:center;justify-content:center;color:#f6ead4}
.dice-sheet{border-collapse:collapse;font-size:min(2.5cqh,1.8cqw);background:#f6ead4;color:#2a2118;border-radius:10px;overflow:hidden;box-shadow:0 8px 24px #0008}
.dice-sheet td,.dice-sheet th{padding:0 .6em;height:5.6cqh;border-bottom:1px solid #0002;text-align:center;min-width:3.5em}
.dice-sheet td:first-child{text-align:left;white-space:nowrap}
.dice-sheet button{width:100%;border:0;border-radius:5px;background:#f2b35b55;color:#7a5a2a;font:inherit;cursor:pointer}
.dice-sheet button:hover{background:#f2b35b}
.dice-side{display:flex;flex-direction:column;align-items:center;gap:4cqh}
.dice-row{display:flex;gap:1.2cqw}
.dice-die{width:min(8cqw,15cqh);height:min(8cqw,15cqh);flex:none;border:0;border-radius:18%;background:linear-gradient(145deg,#fffaf0,#e6d5b4);box-shadow:0 5px 0 #a8916a,0 8px 14px #0007;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:min(1cqw,1.8cqh);cursor:pointer;transition:transform .2s}
.dice-die i{width:70%;height:70%;border-radius:50%;margin:auto}.dice-die i.on{background:#2a2118}
.dice-die.held{transform:translateY(-14px);outline:4px solid #f2b35b}
.dice-die.roll{animation:dice-roll .4s}@keyframes dice-roll{50%{transform:rotate(180deg) scale(.8)}}
@media (prefers-reduced-motion:reduce){.dice *{animation:none!important;transition:none!important}}`;
export default {
  create(ctx) { return {dice: [1, 2, 3, 4, 5], held: [false, false, false, false, false], rolls: 0, turn: ctx.first, sheets: [{}, {}]}; },
  act(s, a, seat, ctx) {
    if (s.over || seat !== s.turn || !a) return;
    if (a.t === 'roll' && s.rolls < 3) { s.dice = s.dice.map((v, i) => s.held[i] ? v : 1 + Math.floor(ctx.rand() * 6)); s.rolls++; }
    else if (a.t === 'hold' && isInt(a.i, 0, 4) && s.rolls > 0 && s.rolls < 3) s.held[a.i] = !s.held[a.i];
    else if (a.t === 'score' && s.rolls > 0 && BOXES.some(b => b[0] === a.k) && !(a.k in s.sheets[seat])) {
      s.sheets[seat][a.k] = score(a.k, s.dice);
      s.held = s.held.map(() => false); s.rolls = 0; s.turn = 1 - seat;
      if (s.sheets.every(sh => Object.keys(sh).length === BOXES.length)) {
        const [x, y] = s.sheets.map(total), w = x > y ? 0 : y > x ? 1 : 'draw';
        s.over = {winner: w, text: w === 'draw' ? `${x} points each` : `${ctx.names[w]} wins, ${Math.max(x, y)} to ${Math.min(x, y)}`};
      }
    }
  },
  status(s, seat, names) { return s.turn === seat ? (s.rolls ? `Your turn: ${3 - s.rolls} roll${s.rolls === 2 ? '' : 's'} left` : 'Your turn: roll') : `${names[s.turn]} is rolling`; },
  mount: on3d(dice, flat)
};
function flat(el, api) {
    css('dice', CSS);
    let last = null, rolls = 0;
    const dice = [0, 1, 2, 3, 4].map(i => h('button', {class: 'dice-die', 'data-cur': 'die' + i, 'aria-label': 'die ' + (i + 1), onclick: () => { api.send({t: 'hold', i}); api.sfx('tap'); }}, Array.from({length: 9}, () => h('i'))));
    const roll = h('button', {class: 'btn primary', 'data-cur': 'roll', onclick: () => { api.send({t: 'roll'}); api.sfx('tick'); }}, 'Roll');
    const cell = () => h('td');
    const rows = BOXES.map(([k, label]) => ({k, tds: [cell(), cell()], label}));
    const bonus = [cell(), cell()], tot = [h('th'), h('th')];
    const table = h('table', {class: 'dice-sheet'},
      h('tr', {}, h('th'), api.names.map((n, i) => h('th', {style: {color: api.colors[i]}}, n))),
      rows.slice(0, 6).map(r => h('tr', {}, h('td', {}, r.label), r.tds)),
      h('tr', {}, h('td', {}, 'Bonus (35 at 63)'), bonus),
      rows.slice(6).map(r => h('tr', {}, h('td', {}, r.label), r.tds)),
      h('tr', {}, h('td', {}, 'Total'), tot));
    el.append(h('div', {class: 'dice'}, table, h('div', {class: 'dice-side'}, h('div', {class: 'dice-row'}, dice), roll)));
    return {
      update(s) {
        const mine = s.turn === api.seat && !s.over, rolled = s.rolls > rolls;
        rolls = s.rolls;
        dice.forEach((d, i) => {
          [...d.children].forEach((p, j) => p.classList.toggle('on', PIPS[s.dice[i]].includes(j)));
          d.classList.toggle('held', s.held[i]);
          d.classList.remove('roll');
          if (rolled && !s.held[i]) { void d.offsetWidth; d.classList.add('roll'); }
        });
        roll.disabled = !mine || s.rolls >= 3;
        const sig = JSON.stringify([s.sheets, s.dice, s.rolls, mine]);
        if (sig === last) return;
        last = sig;
        for (const {k, tds, label} of rows) tds.forEach((td, p) => {
          const v = s.sheets[p][k];
          if (v != null) td.replaceChildren(String(v));
          else if (p === api.seat && mine && s.rolls) td.replaceChildren(h('button', {'data-cur': 'box-' + k, 'aria-label': 'score ' + label, onclick: () => { api.send({t: 'score', k}); api.sfx('pop'); }}, score(k, s.dice)));
          else td.replaceChildren('');
        });
        s.sheets.forEach((sh, p) => { bonus[p].textContent = upper(sh) >= 63 ? '35' : `${upper(sh)}/63`; tot[p].textContent = total(sh); });
      },
      frame() {}, destroy() {}
    };
}
