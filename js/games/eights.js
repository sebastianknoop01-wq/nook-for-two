import {h, css, shuffle} from '../kit.js';
const SUITS = 'SHDC', RANKS = 'A23456789TJQK', NAMES = {S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs'};
const top = s => s.pile[s.pile.length - 1];
export const canPlay = (s, c) => c[0] === '8' || c[1] === s.suit || c[0] === top(s)[0];
const canDraw = s => s.stock.length > 0 || s.pile.length > 1;
const PATH = {S: 'M10 1C6 6 1 8 1 12a4.5 4.5 0 0 0 8 2.6L7.5 19h5L11 14.6A4.5 4.5 0 0 0 19 12C19 8 14 6 10 1Z', H: 'M10 18C4 13 1 10 1 6.5A4.5 4.5 0 0 1 10 5a4.5 4.5 0 0 1 9 1.5C19 10 16 13 10 18Z', D: 'M10 1l7 9-7 9-7-9z', C: 'M10 1a4 4 0 0 1 3.2 6.4A4 4 0 1 1 11 14l1.500 5h-5L9 14a4 4 0 1 1-2.2-6.6A4 4 0 0 1 10 1Z'};
const pip = s => `<svg viewBox="0 0 20 20" fill="${s === 'H' || s === 'D' ? '#c0392b' : '#222'}"><path d="${PATH[s]}"/></svg>`;
const face = c => `<b style="color:${'HD'.includes(c[1]) ? '#c0392b' : '#222'}">${c[0] === 'T' ? '10' : c[0]}</b>${pip(c[1])}`;
const CSS = `.eights{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:2cqh 0;box-sizing:border-box;color:#f6ead4}
.eights-row{display:flex;justify-content:center;align-items:center;gap:2cqw;width:96cqw}
.eights-hand{display:flex;justify-content:center;width:90cqw;min-height:22cqh;align-items:flex-end}
.eights-card{width:14cqh;height:20cqh;flex:0 1 14cqh;min-width:0;border-radius:10px;border:1px solid #0004;background:#fbf3e2;box-shadow:0 4px 10px #0007;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:5cqh;padding:0;transition:transform .15s}
.eights-card>*{pointer-events:none;flex:none}.eights-card svg{width:6cqh;height:6cqh}
button.eights-card{cursor:pointer}button.eights-card.ok:hover{transform:translateY(-3cqh)}button.eights-card.ok{outline:3px solid #f2b35b}
.eights-back{background:repeating-linear-gradient(45deg,#7b3b34 0 6px,#8f4a3f 6px 12px);border:3px solid #fbf3e2}
.eights-suit{width:8cqh;height:8cqh;border-radius:50%;background:#fbf3e2;border:0;padding:1.6cqh;cursor:pointer}
.eights-note{min-height:3cqh;font-size:2.6cqh}
@media (prefers-reduced-motion:reduce){.eights *{transition:none!important}}`;
export default {
  create(ctx) {
    const deck = shuffle([...SUITS].flatMap(s => [...RANKS].map(r => r + s)), ctx.rand);
    const hands = [deck.splice(0, 7), deck.splice(0, 7)];
    const [first] = deck.splice(deck.findIndex(c => c[0] !== '8'), 1);
    return {hands, stock: deck, pile: [first], suit: first[1], turn: ctx.first, drawn: 0, passes: 0};
  },
  act(s, a, seat, ctx) {
    if (s.over || seat !== s.turn || !a) return;
    const hand = s.hands[seat];
    if (a.t === 'play' && hand.includes(a.card) && canPlay(s, a.card)) {
      const wild = a.card[0] === '8';
      if (wild && !(typeof a.suit === 'string' && a.suit.length === 1 && SUITS.includes(a.suit))) return;
      hand.splice(hand.indexOf(a.card), 1); s.pile.push(a.card); s.suit = wild ? a.suit : a.card[1];
      s.passes = 0;
      if (!hand.length) s.over = {winner: seat, text: `${ctx.names[seat]} emptied their hand`};
    } else if (a.t === 'draw' && s.drawn < 3 && canDraw(s)) {
      if (!s.stock.length) s.stock = shuffle(s.pile.splice(0, s.pile.length - 1), ctx.rand);
      hand.push(s.stock.pop()); s.drawn++; s.passes = 0;
      return;
    } else if (a.t === 'pass' && (s.drawn >= 3 || !canDraw(s))) {
      s.passes = canDraw(s) ? 0 : s.passes + 1;
      if (s.passes >= 2) { const [x, y] = s.hands.map(q => q.length); s.over = {winner: x < y ? 0 : y < x ? 1 : 'draw', text: 'Nobody can move: fewest cards wins'}; }
    } else return;
    s.turn = 1 - seat; s.drawn = 0;
  },
  status(s, seat, names) { return s.turn === seat ? `Your turn: ${NAMES[s.suit]}` : `${names[s.turn]}'s turn`; },
  mount(el, api) {
    css('eights', CSS);
    let last = '', wild = null, cur = null;
    const me = api.seat, them = 1 - me;
    const send = (a, snd) => { wild = null; api.send(a); api.sfx(snd); };
    const theirs = h('div', {class: 'eights-hand'}), mine = h('div', {class: 'eights-hand', 'data-secret': true});
    const count = h('div', {class: 'eights-note'}), note = h('div', {class: 'eights-note'});
    const stock = h('button', {class: 'eights-card eights-back', 'data-cur': 'stock', 'aria-label': 'draw a card', onclick: () => send({t: 'draw'}, 'tap')});
    const pile = h('div', {class: 'eights-card'});
    const pass = h('button', {class: 'btn', 'data-cur': 'pass', onclick: () => send({t: 'pass'}, 'tap')}, 'Pass');
    const picker = h('div', {class: 'eights-row', 'data-secret': true}, [...SUITS].map(x => h('button', {class: 'eights-suit', 'data-cur': 'suit' + x, 'aria-label': NAMES[x], html: pip(x), onclick: () => wild && send({t: 'play', card: wild, suit: x}, 'pop')})));
    el.append(h('div', {class: 'eights'}, h('div', {}, theirs, count), h('div', {class: 'eights-row'}, stock, pile, pass), picker, note, mine));
    function draw() {
      const s = cur, turn = s.turn === me && !s.over;
      picker.style.visibility = wild && turn ? 'visible' : 'hidden';
      note.textContent = wild ? 'Name a suit' : `Suit: ${NAMES[s.suit]}. Stock: ${s.stock.length}` + (turn && s.drawn ? `. Drawn ${s.drawn} of 3` : '');
      mine.replaceChildren(...[...s.hands[me]].sort((a, b) => SUITS.indexOf(a[1]) - SUITS.indexOf(b[1]) || RANKS.indexOf(a[0]) - RANKS.indexOf(b[0])).map(c => h('button', {
        class: 'eights-card' + (turn && canPlay(s, c) ? ' ok' : ''), 'data-cur': 'h-' + c, 'aria-label': c[0] + ' of ' + NAMES[c[1]], html: face(c),
        onclick: () => { if (!(cur.turn === me && canPlay(cur, c))) return api.sfx('bad'); if (c[0] === '8') { wild = c; draw(); } else send({t: 'play', card: c}, 'pop'); }
      })));
    }
    return {
      update(s) {
        cur = s;
        const turn = s.turn === me && !s.over;
        stock.disabled = !turn || s.drawn >= 3 || !canDraw(s);
        pass.disabled = !turn || !(s.drawn >= 3 || !canDraw(s));
        const sig = JSON.stringify([s.hands, s.pile.length, top(s), s.suit, s.turn, s.drawn, !!s.over]);
        if (sig === last) return;
        last = sig; if (!turn) wild = null;
        pile.innerHTML = face(top(s));
        theirs.replaceChildren(...s.hands[them].map(() => h('div', {class: 'eights-card eights-back'})));
        count.textContent = `${api.names[them]}: ${s.hands[them].length} cards`; count.style.textAlign = 'center';
        draw();
      },
      frame() {}, destroy() {}
    };
  }
};
