import {h, grid, css, shuffle, isInt} from '../kit.js';
import {backdrop, burst, move} from '../art2d.js';
const K = '#3a2418', eye = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K}"/><circle cx="${x + r * .35}" cy="${y - r * .35}" r="${r * .35}" fill="#fff"/>`;
// Twelve pictures on a 100 x 100 sheet: [name, sky colour, drawing].
const ART = [
  ['fox', '#bfe0d2', `<path d="M17 14 40 30h20l23-16v34L68 76 50 88 32 76 17 48Z" fill="#e8742c"/><path d="m22 22 14 12-13 8ZM78 22 64 34l13 8Z" fill="#5a2c18"/><path d="M17 48q20 0 33 24 13-24 33-24L68 76 50 88 32 76Z" fill="#fff6e8"/>${eye(36, 53, 4)}${eye(64, 53, 4)}<ellipse cx="50" cy="79" rx="7" ry="5" fill="${K}"/>`],
  ['strawberry', '#fbe3b0', `<path d="M50 92C26 78 14 58 18 40q6-16 32-10 26-6 32 10 4 18-32 52Z" fill="#dd3b40"/><path d="M27 42q2-8 12-9" stroke="#f7898a" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#ffe08a"><ellipse cx="36" cy="50" rx="2" ry="3"/><ellipse cx="52" cy="45" rx="2" ry="3"/><ellipse cx="67" cy="50" rx="2" ry="3"/><ellipse cx="42" cy="64" rx="2" ry="3"/><ellipse cx="60" cy="63" rx="2" ry="3"/><ellipse cx="50" cy="77" rx="2" ry="3"/></g><path d="M50 32 26 24l18-2-2-14 10 12 12-10-4 15 16 2-22 8Z" fill="#3f8d4a"/>`],
  ['teapot', '#f4c7c3', `<ellipse cx="50" cy="83" rx="36" ry="8" fill="#0002"/><path d="M22 58 6 34l10-4 18 18Z" fill="#3f86a8"/><path d="M72 46q22-4 18 14T70 72" fill="none" stroke="#3f86a8" stroke-width="7"/><ellipse cx="49" cy="58" rx="30" ry="25" fill="#4d9fc4"/><path d="M25 46q24-12 48 0Z" fill="#2f6f8d"/><circle cx="49" cy="33" r="6" fill="#f2b35b"/><g fill="#fff6e8"><circle cx="36" cy="60" r="4"/><circle cx="52" cy="68" r="4"/><circle cx="64" cy="57" r="4"/><circle cx="49" cy="54" r="3"/></g><path d="M11 24q-6-6 0-12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`],
  ['sailboat', '#a9d8ef', `<circle cx="78" cy="22" r="11" fill="#ffd25e"/><path d="M49 10v60" stroke="${K}" stroke-width="3"/><path d="M53 12q34 24 30 52H53Z" fill="#fff6e8"/><path d="M45 22Q20 42 17 64h28Z" fill="#e8604a"/><path d="M14 68h72L72 84H30Z" fill="#8a5332"/><path d="M0 82q12-9 25 0t25 0 25 0 25 0v18H0Z" fill="#2f7fb0"/><path d="M10 91q8-5 16 0M58 92q8-5 16 0" stroke="#cdeeff" stroke-width="3" fill="none"/>`],
  ['cat', '#d9cdea', `<path d="m20 14 20 18h20l20-18-2 36q6 34-28 34T22 50Z" fill="#6d6a72"/><path d="m25 22 11 10-11 8ZM75 22 64 32l11 8Z" fill="#f3b6ad"/><path d="M45 32v12M50 30v14M55 32v12" stroke="#4d4a52" stroke-width="2.500"/><g fill="#d9e86a"><ellipse cx="37" cy="54" rx="8" ry="7"/><ellipse cx="63" cy="54" rx="8" ry="7"/></g><g fill="${K}"><ellipse cx="37" cy="54" rx="2.500" ry="6"/><ellipse cx="63" cy="54" rx="2.500" ry="6"/></g><path d="m45 65h10l-5 5Z" fill="#f3808a"/><path d="M50 70q-4 7-10 3m10-3q4 7 10 3M30 66 10 62m20 9-19 4M70 66l20-4m-20 9 19 4" stroke="#fff6e8" stroke-width="1.800" fill="none"/>`],
  ['owl', '#2d4372', `<circle cx="78" cy="22" r="13" fill="#ffe7a3"/><circle cx="85" cy="18" r="11" fill="#2d4372"/><g fill="#fff"><circle cx="14" cy="18" r="1.800"/><circle cx="28" cy="8" r="1.400"/><circle cx="90" cy="54" r="1.600"/></g><path d="M22 34 26 14l14 12h20l14-12 4 20q8 46-28 48-36-2-28-48Z" fill="#a8704a"/><ellipse cx="50" cy="66" rx="19" ry="17" fill="#f0d7ac"/><path d="M40 62q5 5 10 0t10 0M44 72q6 5 12 0" stroke="#a8704a" stroke-width="2" fill="none"/><g fill="#fff6e8"><circle cx="38" cy="42" r="13"/><circle cx="62" cy="42" r="13"/></g>${eye(39, 43, 6)}${eye(61, 43, 6)}<path d="m45 50 5 10 5-10Z" fill="#f2b33b"/><path d="M8 85h84" stroke="#6b4630" stroke-width="6" stroke-linecap="round"/>`],
  ['cupcake', '#c4e3c0', `<path d="m24 54 8 36h36l8-36Z" fill="#c9574a"/><path d="m38 56 3 32M50 56v32M62 56l-3 32" stroke="#f6d9c0" stroke-width="4"/><path d="M18 56q-4-16 14-18-2-18 18-20 20 2 18 20 18 2 14 18Z" fill="#f59ab5"/><path d="M32 40q18 8 36-2" stroke="#fff6e8" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="50" cy="15" r="9" fill="#d6343c"/><path d="M50 7q2-6 10-6" stroke="#3f8d4a" stroke-width="2.500" fill="none"/><g stroke-width="3" stroke-linecap="round"><path d="m30 48 4-3" stroke="#4aa3df"/><path d="m46 32 4 3" stroke="#ffd25e"/><path d="m62 48 4 2" stroke="#3f8d4a"/><path d="m56 28 3-3" stroke="#fff"/></g>`],
  ['sunflower', '#9fd0ee', `<path d="M50 52v48" stroke="#3f7d3a" stroke-width="6"/><path d="M50 82q-22 2-28-16 22-4 28 16ZM50 90q22 2 28-16-22-4-28 16Z" fill="#4c9a4a"/><g transform="translate(50 42)">${[...Array(14)].map((_, i) => `<ellipse cy="-27" rx="7" ry="15" fill="${i % 2 ? '#f7b21f' : '#ffd23f'}" transform="rotate(${i * 360 / 14})"/>`).join('')}<circle r="19" fill="#6b3f22"/><circle r="19" fill="none" stroke="#8a5a30" stroke-width="3" stroke-dasharray="3 4"/>${eye(-7, -3, 2.500)}${eye(7, -3, 2.500)}<path d="M-7 6q7 6 14 0" stroke="#ffd9a0" stroke-width="2.500" fill="none" stroke-linecap="round"/></g>`],
  ['melon', '#f7e6a8', `<g transform="rotate(-10 50 55)"><path d="M6 36h88a44 44 0 0 1-88 0Z" fill="#2f8a4c"/><path d="M12 36h76a38 38 0 0 1-76 0Z" fill="#d9f0b8"/><path d="M17 36h66a33 33 0 0 1-66 0Z" fill="#e8474f"/><g fill="${K}">${[[32, 45], [50, 43], [68, 45], [41, 56], [59, 56], [50, 62]].map(([x, y]) => `<path d="M${x} ${y - 4}q5 8 0 8t0-8Z"/>`).join('')}</g></g>`],
  ['whale', '#ffd9bd', `<path d="M10 56q4-28 40-28 30 0 32 28 6-4 6-16l-8-12q10 0 12 6 2-6 10-6-2 14-10 16-2 40-42 40-34 0-40-28Z" fill="#3f6f9f"/><path d="M11 60q20 14 68 4-8 20-36 20T11 60Z" fill="#cfe6f2"/><path d="M24 74q6 6 6 9M38 76l2 9M52 76l-2 9" stroke="#9fc3da" stroke-width="2"/>${eye(29, 52, 4)}<path d="M14 62q8 6 18 2" stroke="${K}" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M38 26q0-16-12-16m12 16q0-18 14-18m-14 18V8" stroke="#4aa3df" stroke-width="3.500" fill="none" stroke-linecap="round"/>`],
  ['mushroom', '#c8d9a0', `<ellipse cx="50" cy="88" rx="40" ry="8" fill="#5f8a4a"/><path d="M36 52q2 22-6 34 20 8 40 0-8-12-6-34Z" fill="#f6e7cc"/><path d="M8 54q4-44 42-44t42 44q-42 12-84 0Z" fill="#d6423a"/><g fill="#fff6e8"><circle cx="30" cy="34" r="8"/><circle cx="58" cy="22" r="6"/><circle cx="70" cy="44" r="9"/><circle cx="47" cy="47" r="5"/></g>${eye(43, 68, 3)}${eye(57, 68, 3)}<path d="M45 76q5 4 10 0" stroke="${K}" stroke-width="2" fill="none"/>`],
  ['lantern', '#3a3560', `<circle cx="50" cy="55" r="44" fill="#ffcf6a" opacity=".22"/><circle cx="50" cy="55" r="32" fill="#ffcf6a" opacity=".25"/><path d="M38 20q12-22 24 0" fill="none" stroke="#c9a352" stroke-width="4"/><path d="M30 22h40l-4 10H34Z" fill="#8a5332"/><path d="M34 32h32l6 46H28Z" fill="#ffd97a"/><path d="M50 44q14 16 0 26-14-10 0-26Z" fill="#f08a2c"/><path d="M50 56q7 8 0 14-7-6 0-14Z" fill="#fff2b0"/><path d="M34 32l-6 46M66 32l6 46M50 32v10M50 72v6" stroke="#8a5332" stroke-width="3"/><path d="M24 78h52v10H24Z" fill="#8a5332"/><g fill="#fff"><circle cx="14" cy="20" r="2"/><circle cx="86" cy="32" r="1.600"/><circle cx="16" cy="66" r="1.400"/></g>`]
];
const art = i => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${ART[i][1]}"/>${ART[i][2]}</svg>`;
const BACK = `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#23566a"/><path d="M0 20 20 0M0 50 50 0M0 80 80 0M10 100 100 10M40 100l60-60M70 100l30-30" stroke="#2e6a80" stroke-width="9"/><rect x="7" y="7" width="86" height="86" rx="8" fill="none" stroke="#f6ead4" stroke-width="2" stroke-dasharray="5 4"/><circle cx="50" cy="50" r="23" fill="#f6ead4"/><path d="M50 66C30 52 34 34 44 36q5 1 6 7 1-6 6-7c10-2 14 16-6 30Z" fill="#ef7a5f"/></svg>`;
const BLANKET = (() => {
  let s = '<rect width="1000" height="640" fill="#38603d"/>';
  for (let i = 0; i < 260; i++) { const x = (i * 137.5) % 1000, y = (i * 61.7) % 640; s += `<path d="M${x} ${y}q2-12 6-14M${x} ${y}q-3-9-8-11" stroke="${i % 2 ? '#4f7d4a' : '#2c4e32'}" stroke-width="3" fill="none"/>`; }
  s += '<g transform="rotate(-1.5 500 320)"><rect x="46" y="22" width="908" height="600" rx="20" fill="#0005"/><rect x="40" y="12" width="908" height="600" rx="20" fill="#f1e2c4"/>';
  for (let x = 68; x < 920; x += 88) s += `<rect x="${x}" y="12" width="44" height="600" fill="#c4544a" opacity=".5"/>`;
  for (let y = 40; y < 580; y += 88) s += `<rect x="40" y="${y}" width="908" height="44" fill="#c4544a" opacity=".5"/>`;
  s += '<rect x="52" y="24" width="884" height="576" rx="14" fill="none" stroke="#fff6e8" stroke-width="3" stroke-dasharray="10 8"/></g>';
  for (const [x, y] of [[24, 590], [62, 615], [975, 40], [958, 604], [22, 60]]) s += `<g transform="translate(${x} ${y})" fill="#fff6e8">${[0, 60, 120].map(a => `<ellipse rx="14" ry="5" transform="rotate(${a})"/>`).join('')}<circle r="5" fill="#f2b33b"/></g>`;
  return s;
})();
const CSS = `.memory{position:relative;width:100cqw;height:100cqh;overflow:hidden;color:#f6ead4}
.memory-in{position:relative;z-index:1;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.6cqh;padding:8px 0}
.memory-top{display:flex;align-items:center;justify-content:space-between;gap:10px;width:min(96cqw,max(340px,calc((100cqh - 110px)*1.5)))}
.memory-tag{flex:0 1 270px;min-width:0;background:linear-gradient(#a8713f,#825029);border:3px solid #d8a268;border-radius:14px;padding:6px 12px;box-shadow:0 8px 14px #0007;transition:box-shadow .3s,translate .3s}
.memory-tag.turn{box-shadow:0 0 0 4px var(--c),0 0 24px var(--c);translate:0 -2px}
.memory-tag b{display:flex;justify-content:space-between;gap:8px;font-size:17px;text-shadow:0 2px 3px #000a}.memory-tag b span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.memory-won{display:flex;height:26px;margin-top:3px}.memory-won i{width:24px;height:24px;flex:0 1 24px;min-width:8px;border-radius:5px;border:2px solid var(--c);overflow:visible;margin-right:2px;background:#fff6e8}.memory-won svg{width:20px;height:20px;display:block}
.memory-note{background:#14231df0;border-radius:99px;padding:6px 18px;font-weight:700;font-size:17px;text-align:center}
.grid.memory-grid{width:min(94cqw,calc((100cqh - 110px)*1.5));gap:0}
.memory-grid .cell{padding:3.5%;perspective:700px;cursor:pointer}
.memory-card{display:block;position:relative;width:100%;height:100%;pointer-events:none}
.memory-flip{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.3,.9,.3,1.15)}
.memory-face{position:absolute;inset:0;border-radius:13%;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;border:4px solid #fff6e8;background:#23566a}
.memory-face svg{width:100%;height:100%;display:block}.memory-face.front{transform:rotateY(180deg);background:#fff6e8}
.memory-edge{position:absolute;inset:0;border-radius:13%;background:#d8c49c;box-shadow:0 2px 0 #c9b286,0 4px 0 #b39a6c,0 9px 10px #0008;transform:translateY(2px);transition:box-shadow .2s,transform .2s}
.memory-grid .cell:hover .memory-card:not(.up){translate:0 -5px}.memory-card{transition:translate .15s}
.memory-card.up .memory-flip{transform:rotateY(180deg)}
.memory-card.got .memory-face{border:6px solid var(--c)}.memory-card.got .memory-edge{background:var(--c);box-shadow:0 2px 0 var(--c),0 4px 6px #0007,0 0 14px var(--c)}
@container (max-width:600px){.memory-tag{padding:4px 8px}.memory-note{display:none}.memory-face{border-width:2px}.memory-card.got .memory-face{border-width:4px}.grid.memory-grid{width:97cqw}}
@media (prefers-reduced-motion:reduce){.memory *{transition:none!important}}`;
export default {
  create(ctx) {
    const pairs = [...Array(12).keys()];
    return {cards: shuffle([...pairs, ...pairs], ctx.rand), found: Array(24).fill(null), up: [], wait: 0, turn: ctx.first, score: [0, 0]};
  },
  act(s, a, seat, ctx) {
    if (s.over || seat !== s.turn || s.wait > 0 || a?.t !== 'flip' || !isInt(a.i, 0, 23) || s.found[a.i] !== null || s.up.includes(a.i)) return;
    s.up.push(a.i);
    if (s.up.length < 2) return;
    const [i, j] = s.up;
    if (s.cards[i] !== s.cards[j]) { s.wait = 1; return; }
    s.found[i] = s.found[j] = seat; s.score[seat]++; s.up = [];
    if (s.found.every(v => v !== null)) {
      const [x, y] = s.score, w = x > y ? 0 : y > x ? 1 : 'draw';
      s.over = {winner: w, text: w === 'draw' ? `${x} pairs each` : `${ctx.names[w]} found ${Math.max(x, y)} pairs`};
    }
  },
  tick(s, dt) {
    if (s.over || !(s.wait > 0)) return;
    s.wait = Math.max(0, s.wait - dt);
    if (!s.wait) { s.up = []; s.turn = 1 - s.turn; }
  },
  status(s, seat, names) { return `${s.turn === seat ? 'Your turn' : names[s.turn] + "'s turn"}: ${s.score[0]} to ${s.score[1]}`; },
  mount(el, api) {
    css('memory', CSS);
    let seen = 0, pairs = 0, first = true;
    const board = grid(4, 6, {cls: 'memory-grid', label: (r, c) => `card row ${r + 1} column ${c + 1}`, onclick: (r, c) => api.send({t: 'flip', i: r * 6 + c})});
    const cells = board.cells.flat();
    const cards = cells.map(b => {
      const front = h('span', {class: 'memory-face front'}), card = h('span', {class: 'memory-card'}, h('span', {class: 'memory-edge'}), h('span', {class: 'memory-flip'}, h('span', {class: 'memory-face back', html: BACK}), front));
      b.append(card); return {card, front, face: -1, got: null};
    });
    const tags = [0, 1].map(p => { const score = h('span'), won = h('div', {class: 'memory-won'}); return {score, won, key: '', el: h('div', {class: 'memory-tag', style: {'--c': api.colors[p]}}, h('b', {}, h('span', {}, api.names[p]), score), won)}; });
    const note = h('div', {class: 'memory-note'});
    const root = h('div', {class: 'memory'}, backdrop(BLANKET), h('div', {class: 'memory-in'}, h('div', {class: 'memory-top'}, tags[0].el, note, tags[1].el), board.el));
    el.append(root);
    return {
      update(s) {
        const hops = [];
        cards.forEach((d, i) => {
          const got = s.found[i], show = got !== null || s.up.includes(i);
          if (show && d.face !== s.cards[i]) d.front.innerHTML = art(d.face = s.cards[i]);
          d.card.classList.toggle('up', show); d.card.classList.toggle('got', got !== null);
          if (got !== null) { d.card.style.setProperty('--c', api.colors[got]); if (d.got === null && !first) hops.push(d.card); }
          d.got = got;
        });
        if (first) cards.forEach((d, i) => move(d.card, [{transform: `translate(${(2.5 - i % 6) * 60}%,-260%) rotate(${(i % 5 - 2) * 14}deg) scale(1.25)`, opacity: 0}, {opacity: 1, offset: .25}, {transform: 'none', opacity: 1}], {duration: 480, delay: i * 38}));
        hops.forEach((card, k) => {
          move(card, [{transform: 'none'}, {transform: 'translateY(-26%) scale(1.14)', offset: .35}, {transform: 'none', offset: .65}, {transform: 'translateY(-8%)', offset: .82}, {transform: 'none'}], {duration: 750, delay: 420 + k * 90});
        });
        if (hops.length) setTimeout(() => { if (!root.isConnected) return; const at = root.getBoundingClientRect(); for (const card of hops) { const r = card.getBoundingClientRect(); burst(root, (r.x + r.width / 2 - at.x) / at.width * 100, (r.y + r.height / 2 - at.y) / at.height * 100, [api.colors[s.turn], '#fff6e8', '#f2b35b'], 16); } }, 650);
        tags.forEach((t, p) => {
          t.score.textContent = s.score[p] + (s.score[p] === 1 ? ' pair' : ' pairs');
          t.el.classList.toggle('turn', !s.over && s.turn === p);
          const mine = [...new Set(s.found.map((v, i) => v === p ? s.cards[i] : null).filter(v => v !== null))];
          if (t.key !== mine.join()) { t.key = mine.join(); t.won.replaceChildren(...mine.map(v => h('i', {html: art(v)}))); }
        });
        note.textContent = s.over ? 'All found' : s.turn === api.seat ? 'Your turn' : `${api.names[s.turn]}'s turn`;
        const n = s.score[0] + s.score[1];
        if (n > pairs) api.sfx('good'); else if (s.up.length > seen) api.sfx('tap');
        pairs = n; seen = s.up.length; first = false;
      },
      frame() {}, destroy() {}
    };
  }
};
