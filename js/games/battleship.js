import {h, grid, css, isInt, shuffle} from '../kit.js';

import {sea} from '../table/battleship.js';
import {on3d} from '../table/table.js';
export const SHIPS = [5, 4, 3, 3, 2], NAMES = ['Carrier', 'Battleship', 'Cruiser', 'Submarine', 'Destroyer'];
// Cells of one ship, or null if it leaves the board.
export function cellsOf({r, c, vert}, len) {
  if (!isInt(r, 0, 9) || !isInt(c, 0, 9) || (vert ? r : c) + len > 10) return null;
  return Array.from({length: len}, (_, i) => vert ? (r + i) * 10 + c : r * 10 + c + i);
}
export function randomFleet(rand = Math.random) {
  const used = new Set();
  return SHIPS.map(len => {
    const all = [];
    for (let i = 0; i < 200; i++) {
      const spot = {r: (i >> 1) / 10 | 0, c: (i >> 1) % 10, vert: i % 2 === 1};
      const cells = cellsOf(spot, len);
      if (cells && !cells.some(x => used.has(x))) all.push(spot);
    }
    const spot = shuffle(all, rand)[0];
    cellsOf(spot, len).forEach(x => used.add(x));
    return spot;
  });
}
function toFleet(list) {
  if (!Array.isArray(list) || list.length !== SHIPS.length) return null;
  const fleet = list.map((x, i) => x && typeof x === 'object' ? cellsOf({r: x.r, c: x.c, vert: !!x.vert}, SHIPS[i]) : null);
  return fleet.every(Boolean) && new Set(fleet.flat()).size === 17 ? fleet : null;
}
export const down = (fleet, shots) => fleet ? fleet.map((ship, i) => ship.every(x => shots[x]) ? i : -1).filter(i => i >= 0) : [];
const sunk = (fleet, shots) => fleet.filter(ship => ship.every(x => shots[x]));

const STYLE = `
.battleship{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2cqh;color:#f6ead4}
.battleship-seas{display:flex;gap:3cqw;justify-content:center}
.battleship-sea{display:flex;flex-direction:column;align-items:center;gap:6px}
.battleship-board.grid{width:min(44cqw,70cqh);padding:8px;border-radius:12px;background:linear-gradient(135deg,#6b4428,#3f2716);box-shadow:0 14px 30px #0008}
.battleship-board .cell{position:relative;padding:0;background:#1d5a70;box-shadow:inset 0 0 0 1px #ffffff22;cursor:pointer}
.battleship-board .cell:hover{background:#2a7591}
.battleship-board .cell.ship{background:linear-gradient(#b9b4a8,#77736a)}
.battleship-board .cell.sunk{background:#5a2b22}
.battleship-board .cell.miss::after,.battleship-board .cell.hit::after{content:'';position:absolute;border-radius:50%;animation:battleship-peg .25s ease-out}
.battleship-board .cell.miss::after{inset:36%;background:#f6ead4cc}
.battleship-board .cell.hit::after{inset:22%;background:radial-gradient(circle at 35% 30%,#ffd08a,#e0442c 60%,#7c1d10);box-shadow:0 0 8px #e0442c}
.battleship-board .cell.last{outline:2px solid #f2b35b;outline-offset:-2px}
.battleship-tools{display:flex;gap:10px;min-height:36px;align-items:center}
.battleship-tools button{background:#f6ead4;color:#12261f;border:0;border-radius:8px;padding:8px 14px;cursor:pointer;font:inherit}
.battleship-tools button:disabled{opacity:.4}
@keyframes battleship-peg{from{transform:scale(2.2);opacity:0}}
@media (prefers-reduced-motion:reduce){.battleship *{animation:none!important;transition:none!important}}`;

export default {
  // shots[n] are the shots fired at player n's sea.
  create(ctx) { return {fleets: [null, null], shots: [Array(100).fill(0), Array(100).fill(0)], turn: ctx.first, last: null, sank: null, ply: 0}; },
  act(s, a, seat) {
    if (s.over || !a || (seat !== 0 && seat !== 1)) return;
    if (a.t === 'ready') {
      const fleet = !s.fleets[seat] && toFleet(a.ships);
      if (fleet) s.fleets[seat] = fleet;
      return;
    }
    const foe = 1 - seat;
    if (a.t !== 'fire' || seat !== s.turn || !s.fleets[0] || !s.fleets[1] || !isInt(a.i, 0, 99) || s.shots[foe][a.i]) return;
    s.shots[foe][a.i] = 1; s.ply++;
    const k = s.fleets[foe].findIndex(ship => ship.includes(a.i)), hit = k >= 0;
    s.last = {sea: foe, i: a.i, hit, sank: hit && s.fleets[foe][k].every(x => s.shots[foe][x]) ? k : -1};
    if (s.last.sank >= 0) s.sank = {sea: foe, k, ply: s.ply};
    if (sunk(s.fleets[foe], s.shots[foe]).length === SHIPS.length) s.over = {winner: seat, text: 'Fleet sunk'};
    else if (!hit) s.turn = foe;
  },
  status(s, seat, names) {
    if (s.over) return '';
    if (!s.fleets[seat]) return 'Place your ships';
    if (!s.fleets[1 - seat]) return `Waiting for ${names[1 - seat]}`;
    const l = s.last, boom = l?.sank >= 0 ? NAMES[l.sank] : '';
    if (s.turn !== seat) return boom ? `${names[s.turn]} sank your ${boom}! Still aiming` : l?.hit ? `${names[s.turn]} hit you and fires again` : `${names[s.turn]} is aiming`;
    return boom ? `You sank the ${boom}! Fire again` : l?.hit ? 'Hit! Fire again' : 'Your shot';
  },
  mount: on3d(sea, flat)
};
function flat(el, api) {
    css('battleship', STYLE);
    const me = api.seat, foe = 1 - me;
    let state, placed = [], vert = false, ply = null;
    const sea = (owner, onclick, secret) => {
      const g = grid(10, 10, {cls: 'battleship-board', onclick});
      g.cells.flat().forEach(b => { b.dataset.cur = `sea${owner}-${b.dataset.r}-${b.dataset.c}`; if (secret) b.setAttribute('data-secret', ''); });
      if (secret) g.el.setAttribute('data-secret', '');
      const title = h('div');
      return {...g, title, box: h('div', {class: 'battleship-sea'}, title, g.el)};
    };
    const own = sea(me, place, true), their = sea(foe, (r, c) => api.send({t: 'fire', i: r * 10 + c}), false);
    const btn = (id, text, fn) => h('button', {'data-cur': 'bs-' + id, 'data-secret': true, onclick: () => { fn(); draw(); }}, text);
    const turnBtn = btn('rotate', 'Rotate', () => vert = !vert);
    const randBtn = btn('random', 'Random', () => placed = randomFleet());
    const clearBtn = btn('clear', 'Clear', () => placed = []);
    const readyBtn = btn('ready', 'Ready', () => { if (placed.length === SHIPS.length) api.send({t: 'ready', ships: placed}); });
    const hint = h('span');
    const tools = h('div', {class: 'battleship-tools'}, turnBtn, randBtn, clearBtn, readyBtn, hint);
    const root = h('div', {class: 'battleship'}, h('div', {class: 'battleship-seas'}, own.box, their.box), tools);
    el.append(root);
    function place(r, c) {
      if (!state || state.fleets[me] || placed.length >= SHIPS.length) return;
      const spot = {r, c, vert};
      if (toPartial([...placed, spot])) { placed.push(spot); api.sfx('tap'); draw(); }
    }
    function toPartial(list) {
      const all = list.map((x, i) => cellsOf(x, SHIPS[i]));
      return all.every(Boolean) && new Set(all.flat()).size === all.flat().length;
    }
    function paint(board, fleet, shots, owner, reveal) {
      const down = fleet ? sunk(fleet, shots).flat() : [];
      board.cells.flat().forEach((b, i) => {
        const ship = fleet?.some(x => x.includes(i));
        b.className = 'cell' + (ship && reveal ? ' ship' : '') + (shots[i] ? (ship ? ' hit' : ' miss') : '') + (down.includes(i) ? ' sunk' : '') + (state.last?.sea === owner && state.last.i === i ? ' last' : '');
      });
    }
    function draw() {
      const s = state, waiting = !s.fleets[me];
      const mine = s.fleets[me] || placed.map((x, i) => cellsOf(x, SHIPS[i]));
      paint(own, mine, s.shots[me], me, true);
      paint(their, s.fleets[foe], s.shots[foe], foe, !!s.over);
      own.title.textContent = `Your fleet`;
      their.title.textContent = `${api.names[foe]}'s sea` + (s.fleets[foe] ? `: ${down(s.fleets[foe], s.shots[foe]).map(k => NAMES[k]).join(', ') || 'nothing'} sunk` : ': placing ships');
      for (const b of [turnBtn, randBtn, clearBtn, readyBtn]) b.hidden = !waiting;
      readyBtn.disabled = placed.length < SHIPS.length;
      turnBtn.textContent = vert ? 'Rotate (down)' : 'Rotate (across)';
      hint.textContent = !waiting ? '' : placed.length < SHIPS.length ? `Click your sea to place the ${SHIPS[placed.length]}-long ship` : 'All set';
    }
    return {
      update(s) {
        state = s;
        if (ply !== null && s.ply > ply) api.sfx(s.last.hit ? 'good' : 'pop');
        ply = s.ply;
        draw();
      },
      frame() {},
      destroy() { root.remove(); }
    };
}
