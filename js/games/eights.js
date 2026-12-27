import {h, css, shuffle} from '../kit.js';
import {backdrop, burst, move} from '../art2d.js';
const SUITS = 'SHDC', RANKS = 'A23456789TJQK', NAMES = {S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs'};
const top = s => s.pile[s.pile.length - 1];
export const canPlay = (s, c) => c[0] === '8' || c[1] === s.suit || c[0] === top(s)[0];
const canDraw = s => s.stock.length > 0 || s.pile.length > 1;
const PATH = {S: 'M10 1C6 6 1 8 1 12a4.5 4.5 0 0 0 8 2.6L7.5 19h5L11 14.6A4.5 4.5 0 0 0 19 12C19 8 14 6 10 1Z', H: 'M10 18C4 13 1 10 1 6.5A4.5 4.5 0 0 1 10 5a4.5 4.5 0 0 1 9 1.5C19 10 16 13 10 18Z', D: 'M10 1l7 9-7 9-7-9z', C: 'M10 1a4 4 0 0 1 3.2 6.4A4 4 0 1 1 11 14l1.500 5h-5L9 14a4 4 0 1 1-2.2-6.6A4 4 0 0 1 10 1Z'};
const INK = {S: '#1d2430', H: '#c4342b', D: '#c4342b', C: '#1d2430'};
const pip = s => `<svg viewBox="0 0 20 20" fill="${INK[s]}" aria-hidden="true"><path d="${PATH[s]}"/></svg>`;
// Cards are drawn on a 100 x 140 sheet.
const at = (s, x, y, size, turn = false) => `<path d="${PATH[s]}" fill="${INK[s]}" transform="translate(${x} ${y})${turn ? ' rotate(180)' : ''} scale(${size / 20}) translate(-10 -10)"/>`;
const L = 30, M = 50, R = 70, FOUR = [[L, 32], [R, 32], [L, 108], [R, 108]], SIX = [...FOUR, [L, 70], [R, 70]], EIGHT = [...FOUR, [L, 57], [R, 57], [L, 83], [R, 83]];
const PIPS = {2: [[M, 32], [M, 108]], 3: [[M, 32], [M, 70], [M, 108]], 4: FOUR, 5: [...FOUR, [M, 70]], 6: SIX, 7: [...SIX, [M, 51]], 8: [...SIX, [M, 51], [M, 89]], 9: [...EIGHT, [M, 70]], T: [...EIGHT, [M, 45], [M, 95]]};
// Jack, queen and king: one half is drawn, then turned round to make the other.
function court(rank, suit) {
  const ink = INK[suit], red = ink === '#c4342b', robe = red ? '#c4342b' : '#2c4a6b', trim = '#e8b13f', cloth = red ? '#2c4a6b' : '#c4342b', skin = '#f3c9a0', O = 'stroke="#2a1c14" stroke-width="1.1" stroke-linejoin="round"';
  const hair = rank === 'Q' ? `<path d="M36 34q-4 22-7 30h13l4-22ZM64 34q4 22 7 30H58l-4-22Z" fill="#8a4a24" ${O}/>` : `<path d="M37 32q-6 12 0 20l6-8ZM63 32q6 12 0 20l-6-8Z" fill="${rank === 'K' ? '#8c8880' : '#c98a3a'}" ${O}/>`;
  const hat = rank === 'K' ? `<path d="M36 33 34 17l8 8 8-11 8 11 8-8-2 16Z" fill="${trim}" ${O}/><g fill="${cloth}"><circle cx="34" cy="17" r="2.2"/><circle cx="50" cy="14" r="2.4"/><circle cx="66" cy="17" r="2.2"/><rect x="47" y="25" width="6" height="5"/></g>`
    : rank === 'Q' ? `<path d="M38 33q0-11 4-13l4 7 4-10 4 10 4-7q4 2 4 13Z" fill="${trim}" ${O}/><circle cx="50" cy="28" r="2.6" fill="${cloth}"/><circle cx="50" cy="16" r="2" fill="${cloth}"/>`
    : `<path d="M35 33q0-16 19-15 13 1 12 11l-2 5Z" fill="${cloth}" ${O}/><path d="M36 31h29" stroke="${trim}" stroke-width="3.4"/><path d="M60 22q8-10 16-6-8 2-12 12Z" fill="${trim}" ${O}/>`;
  const beard = rank === 'K' ? `<path d="M39 43q1 17 11 19 10-2 11-19-5 7-11 5-6 2-11-5Z" fill="#b9b4aa" ${O}/>` : '';
  const held = rank === 'K' ? `<path d="M72 70V22" stroke="${trim}" stroke-width="3.4"/><circle cx="72" cy="20" r="4.5" fill="${trim}" ${O}/>` : rank === 'Q' ? `<path d="M29 66V46" stroke="#3f7d46" stroke-width="2.4"/><g fill="${cloth}" ${O}><circle cx="29" cy="42" r="5"/></g><circle cx="29" cy="42" r="2" fill="${trim}"/>` : `<path d="M71 70V22" stroke="#8a8f96" stroke-width="3"/><path d="m71 14 4 10h-8Z" fill="#b9c2c9" ${O}/>`;
  return `${hair}<path d="M25 70q1-18 17-21h16q16 3 17 21Z" fill="${robe}" ${O}/><path d="m42 49 8 21 8-21Z" fill="${trim}" ${O}/><path d="m30 70 8-18M70 70l-8-18" stroke="${trim}" stroke-width="3"/><g fill="${cloth}"><circle cx="50" cy="56" r="2.4"/><circle cx="50" cy="64" r="2.4"/></g>${held}<ellipse cx="50" cy="39" rx="11.500" ry="12.500" fill="${skin}" ${O}/>${beard}<g fill="#2a1c14"><circle cx="45.5" cy="37.5" r="1.5"/><circle cx="54.5" cy="37.5" r="1.5"/></g><path d="M50 39v5h-2.500M46 48q4 2.500 8 0" fill="none" stroke="#8a4a32" stroke-width="1.3" stroke-linecap="round"/>${hat}`;
}
export function faceSVG(c) {
  const [r, s] = c, label = r === 'T' ? '10' : r;
  const corner = `<text x="11.500" y="21" text-anchor="middle" font-family="Gloock,Georgia,serif" font-size="${r === 'T' ? 17 : 20}" letter-spacing="${r === 'T' ? -1.5 : 0}" fill="${INK[s]}">${label}</text>${at(s, 11.5, 31, 12)}`;
  let body;
  if (r === 'A') body = `<circle cx="50" cy="70" r="29" fill="none" stroke="#c9a352" stroke-width="1.5"/><circle cx="50" cy="70" r="33" fill="none" stroke="#c9a352" stroke-width=".8" stroke-dasharray="2 3"/>${at(s, 50, 70, 40)}`;
  else if (PIPS[r]) body = PIPS[r].map(([x, y]) => at(s, x, y, 17, y > 70)).join('');
  else body = `<rect x="23" y="11" width="54" height="118" rx="4" fill="#fbe7b6"/>` + [0, 180].map(a => `<g transform="rotate(${a} 50 70)">${court(r, s)}</g>`).join('') + `<path d="M23 70h54" stroke="#c9a352" stroke-width="2"/><rect x="23" y="11" width="54" height="118" rx="4" fill="none" stroke="${INK[s]}" stroke-width="1.5"/>${at(s, 30, 19, 10)}${at(s, 70, 121, 10, true)}`;
  return `<svg viewBox="0 0 100 140" aria-hidden="true"><rect width="100" height="140" rx="9" fill="#fffaf0"/><rect x="1" y="1" width="98" height="138" rx="8" fill="none" stroke="#b9a988" stroke-width="1.4"/>${corner}<g transform="rotate(180 50 70)">${corner}</g>${body}</svg>`;
}
const BACK = (() => {
  let lat = '';
  for (let k = -130; k <= 130; k += 13) lat += `M${k + 10} 10l120 120M${k + 90} 10l-120 120`;
  return `<svg viewBox="0 0 100 140" aria-hidden="true"><rect width="100" height="140" rx="9" fill="#fffaf0"/><svg x="6" y="6" width="88" height="128" viewBox="6 6 88 128"><rect x="6" y="6" width="88" height="128" fill="#8f2f35"/><path d="${lat}" stroke="#e8b13f" stroke-width=".9" opacity=".6"/></svg><rect x="6" y="6" width="88" height="128" rx="5" fill="none" stroke="#e8b13f" stroke-width="2"/><circle cx="50" cy="70" r="24" fill="#1d3f55" stroke="#e8b13f" stroke-width="3"/><path d="M57 52a19 19 0 1 0 9 28 16 16 0 0 1-9-28Z" fill="#ffe7a3"/><path d="m36 80 12-12 12 12v9H36Z" fill="#f6ead4"/><rect x="45" y="80" width="6" height="9" fill="#8f2f35"/></svg>`;
})();
const TABLE = (() => {
  let s = '<rect width="1000" height="640" fill="#5a3620"/>';
  for (let y = 0; y < 640; y += 46) s += `<path d="M0 ${y}q250 ${y % 92 ? 14 : -12} 500 0t500 0" fill="none" stroke="#4a2b18" stroke-width="3"/>`;
  s += '<rect x="16" y="14" width="968" height="612" rx="150" fill="#3a2112"/><rect x="24" y="18" width="952" height="604" rx="144" fill="#a86d3c"/><rect x="42" y="36" width="916" height="568" rx="128" fill="#1d6247"/><rect x="66" y="60" width="868" height="520" rx="110" fill="none" stroke="#e8c374" stroke-width="2" opacity=".45"/>';
  for (let i = 0; i < 700; i++) s += `<rect x="${60 + (i * 137.5) % 880}" y="${52 + (i * 89.3) % 532}" width="3" height="1.5" fill="${i % 2 ? '#fff' : '#000'}" opacity=".08"/>`;
  for (const [r, o] of [[420, .05], [330, .06], [240, .07], [150, .07]]) s += `<ellipse cx="500" cy="270" rx="${r}" ry="${r * .66}" fill="#ffe3a0" opacity="${o}"/>`;
  return s;
})();
const CSS = `.eights{--cw:min(11cqw,17.5cqh);position:relative;width:100cqw;height:100cqh;overflow:hidden;color:#f6ead4}
.eights-in{position:relative;z-index:1;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:1.2cqh 0 1cqh}
.eights-card{width:var(--cw);aspect-ratio:5/7;border:0;padding:0;border-radius:calc(var(--cw)*.09);background:none;box-shadow:0 5px 10px #0008;flex:none;display:block}
.eights-card>svg{width:100%;height:100%;display:block;pointer-events:none}
.eights-theirs{display:flex;flex-direction:column;align-items:center;gap:4px}
.eights-back-row{display:flex;justify-content:center;height:calc(var(--cw)*.84);min-width:var(--cw)}.eights-back-row .eights-card{--n:1;width:calc(var(--cw)*.6);margin-left:calc(var(--cw)*-.36);transform-origin:50% -40%}.eights-back-row .eights-card:first-child{margin-left:0}
.eights-plate{background:#0d1c17d9;border-radius:99px;padding:2px 16px;font-size:16px;font-weight:700;border:2px solid var(--c)}
.eights-mid{display:flex;align-items:center;justify-content:center;gap:clamp(12px,4cqw,48px);position:relative}
.eights-slot{position:relative;width:calc(var(--cw)*1.08);aspect-ratio:5/7}.eights-slot>.eights-card{position:absolute;inset:0;width:100%}
.eights-stock{cursor:pointer;transition:translate .15s,box-shadow .2s;box-shadow:2px 3px 0 #e9dcc0,3px 5px 0 #8f2f35,5px 7px 0 #e9dcc0,6px 9px 0 #8f2f35,10px 16px 18px #0009}
.eights-stock:hover:enabled{translate:0 -6px}.eights-stock:enabled{outline:3px solid #ffd97a;outline-offset:3px}.eights-stock:disabled{cursor:default}
.eights-count{position:absolute;left:50%;bottom:-12px;translate:-50% 0;background:#f6ead4;color:#1a2a22;border-radius:99px;font-weight:800;font-size:16px;padding:0 12px;white-space:nowrap;box-shadow:0 3px 8px #0008;pointer-events:none}
.eights-side{width:calc(var(--cw)*1.2);display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.eights-badge{width:calc(var(--cw)*.8);height:calc(var(--cw)*.8);border-radius:50%;background:#fffaf0;border:4px solid #e8b13f;padding:calc(var(--cw)*.15);box-shadow:0 6px 14px #0008}.eights-badge svg{width:100%;height:100%;display:block}
.eights-side b{font-size:17px;text-shadow:0 2px 3px #000a}
.eights-note{font-size:17px;font-weight:700;background:#0d1c17d9;border-radius:99px;padding:3px 18px;text-align:center;max-width:94cqw}
.eights-hand{--w:min(88cqw,900px);position:relative;width:var(--w);height:calc(var(--cw)*1.4 + 54px);flex:none}
.eights-hand .eights-card{position:absolute;top:calc(30px + var(--d) * var(--d) / var(--span) * var(--cw) * .045);left:calc(50% - var(--cw) / 2 + var(--d) * min(var(--cw) * .76, (var(--w) - var(--cw) - 16px) / var(--span)));rotate:calc(var(--d) * min(4deg, 34deg / var(--span)));transform-origin:50% 120%;cursor:pointer;transition:translate .18s,left .25s,top .25s,rotate .25s,box-shadow .2s,filter .2s}
.eights-hand .eights-card:hover,.eights-hand .eights-card:focus-visible{translate:0 -14px}
.eights-hand .eights-card.ok{translate:0 -20px;box-shadow:0 0 0 3px #ffd97a,0 0 24px #ffd97acc,0 14px 16px #0008}.eights-hand .eights-card.ok:hover{translate:0 -30px}
.eights-hand.live .eights-card:not(.ok){filter:brightness(.8)}
.eights-pick{position:absolute;left:50%;top:46%;translate:-50% -50%;z-index:40;display:flex;flex-direction:column;align-items:center;gap:10px;background:#f6ead4;color:#1a2a22;border-radius:22px;padding:14px 20px 18px;box-shadow:0 20px 50px #000c;border:4px solid #e8b13f;font:400 24px var(--disp);white-space:nowrap}
.eights-suits{display:flex;gap:12px}.eights-suit{width:clamp(56px,13cqh,86px);aspect-ratio:1;border-radius:50%;background:#fffaf0;border:3px solid #cbb995;padding:13px;cursor:pointer;box-shadow:0 5px 0 #a8916a;transition:translate .15s}.eights-suit:hover{translate:0 -5px}.eights-suit svg{width:100%;height:100%;display:block;pointer-events:none}
@container (max-width:600px){.eights-in{--cw:min(21cqw,13.5cqh)}.eights-mid{gap:14px}.eights-pick{padding:10px 12px 14px}.eights-hand{--w:84cqw}.eights-side{width:calc(var(--cw)*.9)}.eights-suits{gap:8px}.eights-suit{width:62px;padding:11px}}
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
    let last = '', wild = null, cur = null, prev = null;
    const me = api.seat, them = 1 - me;
    const send = (a, snd) => { wild = null; api.send(a); api.sfx(snd); };
    const cardEl = c => h('div', {class: 'eights-card', html: faceSVG(c)});
    const theirs = h('div', {class: 'eights-back-row'}), plate = h('div', {class: 'eights-plate', style: {'--c': api.colors[them]}});
    const mine = h('div', {class: 'eights-hand', 'data-secret': true}), note = h('div', {class: 'eights-note'}), count = h('span', {class: 'eights-count'});
    const stock = h('button', {class: 'eights-card eights-stock', 'data-cur': 'stock', 'aria-label': 'draw a card', html: BACK, onclick: () => send({t: 'draw'}, 'tap')});
    const pile = h('div', {class: 'eights-slot'}), badge = h('div', {class: 'eights-badge'}), suitName = h('b');
    const pass = h('button', {class: 'btn primary', 'data-cur': 'pass', onclick: () => send({t: 'pass'}, 'tap')}, 'Pass');
    const picker = h('div', {class: 'eights-pick', 'data-secret': true}, 'Name a suit', h('div', {class: 'eights-suits'}, [...SUITS].map(x => h('button', {class: 'eights-suit', 'data-cur': 'suit' + x, 'aria-label': NAMES[x], html: pip(x), onclick: () => wild && send({t: 'play', card: wild, suit: x}, 'pop')}))));
    const root = h('div', {class: 'eights'}, backdrop(TABLE), h('div', {class: 'eights-in'}, h('div', {class: 'eights-theirs'}, theirs, plate),
      h('div', {class: 'eights-mid'}, h('div', {class: 'eights-side'}, badge, suitName), h('div', {class: 'eights-slot'}, stock, count), pile, h('div', {class: 'eights-side'}, pass)), note, mine), picker);
    el.append(root);
    const cards = new Map();
    const fly = (node, from, delay = 0) => {
      const to = node.getBoundingClientRect(); if (!from || !to.width) return;
      move(node, [{transform: `translate(${from.x + from.width / 2 - to.x - to.width / 2}px,${from.y + from.height / 2 - to.y - to.height / 2}px) scale(${Math.min(1.6, from.height / to.height)})`, zIndex: 50}, {transform: 'none', zIndex: 50}], {duration: 420, delay});
    };
    function mark() {
      const s = cur, turn = s.turn === me && !s.over;
      picker.style.display = wild && turn ? '' : 'none';
      mine.classList.toggle('live', turn);
      for (const [c, b] of cards) b.classList.toggle('ok', turn && (wild ? c === wild : canPlay(s, c)));
      note.textContent = s.over ? 'Game over' : !turn ? `${api.names[them]} is thinking` : wild ? 'Name a suit' : s.drawn ? `Drawn ${s.drawn} of 3` : [...cards.keys()].some(c => canPlay(s, c)) ? 'Your turn. Play a lit card.' : 'Nothing fits. Draw from the pack.';
    }
    function hand(s) {
      const list = [...s.hands[me]].sort((a, b) => SUITS.indexOf(a[1]) - SUITS.indexOf(b[1]) || RANKS.indexOf(a[0]) - RANKS.indexOf(b[0]));
      for (const [c, b] of cards) if (!list.includes(c)) { b.remove(); cards.delete(c); }
      const added = [];
      list.forEach((c, i) => {
        let b = cards.get(c);
        if (!b) {
          b = h('button', {class: 'eights-card', 'data-cur': 'h-' + c, 'aria-label': c[0] + ' of ' + NAMES[c[1]], html: faceSVG(c),
            onclick: () => { if (!(cur.turn === me && canPlay(cur, c))) return api.sfx('bad'); if (c[0] === '8') { wild = c; mark(); } else send({t: 'play', card: c}, 'pop'); }});
          cards.set(c, b); mine.append(b); added.push(b);
        }
        b.style.setProperty('--d', i - (list.length - 1) / 2); b.style.setProperty('--span', Math.max(1, list.length - 1)); b.style.zIndex = i + 1;
      });
      return added;
    }
    return {
      update(s) {
        cur = s;
        const turn = s.turn === me && !s.over;
        stock.disabled = !turn || s.drawn >= 3 || !canDraw(s);
        pass.disabled = !turn || !(s.drawn >= 3 || !canDraw(s));
        pass.style.visibility = pass.disabled ? 'hidden' : '';
        const sig = JSON.stringify([s.hands, s.pile.length, top(s), s.suit, s.turn, s.drawn, !!s.over]);
        if (sig === last) return;
        last = sig; if (!turn) wild = null;
        const played = prev && prev.top !== top(s) ? top(s) : null;
        const from = played && (cards.get(played)?.getBoundingClientRect() ?? theirs.getBoundingClientRect());
        if (!prev || prev.top !== top(s) || prev.pile !== s.pile.length) {
          pile.replaceChildren(...s.pile.slice(-4).map((c, i, a) => { const d = cardEl(c), n = s.pile.length - a.length + i; d.style.rotate = ((n * 47) % 19 - 9) * (n ? 1 : 0) + 'deg'; return d; }));
          if (played) { fly(pile.lastChild, from); if (played[0] === '8') setTimeout(() => root.isConnected && burst(root, 56, 45), 400); }
        }
        const added = hand(s), back = stock.getBoundingClientRect();
        added.forEach((b, i) => fly(b, back, prev ? i * 90 : 120 + i * 90));
        const n = s.hands[them].length, had = theirs.children.length;
        while (theirs.children.length > n) theirs.lastChild.remove();
        while (theirs.children.length < n) theirs.append(h('div', {class: 'eights-card', html: BACK}));
        [...theirs.children].forEach((b, i) => { const d = i - (n - 1) / 2; b.style.rotate = d * Math.min(6, 40 / n) + 'deg'; b.style.marginLeft = i ? `calc(var(--cw) * ${-Math.max(.36, .6 - 4.2 / n)})` : '0'; if (i >= had) fly(b, back, prev ? 0 : 160 + i * 90); });
        plate.textContent = `${api.names[them]}: ${n} ${n === 1 ? 'card' : 'cards'}`;
        count.textContent = `${s.stock.length} left`;
        badge.innerHTML = pip(s.suit); suitName.textContent = NAMES[s.suit][0].toUpperCase() + NAMES[s.suit].slice(1);
        if (prev && s.suit !== prev.suit) move(badge, [{scale: '.3', rotate: '-200deg'}, {scale: '1', rotate: '0deg'}], {duration: 500});
        prev = {top: top(s), pile: s.pile.length, suit: s.suit};
        mark();
      },
      frame() {}, destroy() {}
    };
  }
};
