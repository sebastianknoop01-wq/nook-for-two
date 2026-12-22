import {grid, css, shuffle, isInt} from '../kit.js';
const ART = [
  '<circle cx="20" cy="20" r="8" fill="#f0a020"/><path d="M20 3v6M20 31v6M3 20h6M31 20h6M8 8l4 4M28 28l4 4M32 8l-4 4M12 28l-4 4" stroke="#f0a020" stroke-width="3"/>',
  '<path d="M26 5a16 16 0 1 0 9 25A13 13 0 0 1 26 5Z" fill="#5b6bb5"/>',
  '<path d="M20 35C7 26 4 20 4 14a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 6-3 12-16 21Z" fill="#d9534f"/>',
  '<path d="m20 3 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="#e0b020"/>',
  '<path d="M6 34C6 14 18 5 35 5c0 18-9 30-29 29Z" fill="#4c9a5b"/><path d="M7 34 26 15" stroke="#fbf3e2" stroke-width="2"/>',
  '<path d="M20 3C28 15 33 20 33 26a13 11 0 0 1-26 0C7 20 12 15 20 3Z" fill="#3f9fd0"/>',
  '<path d="M7 16h22v10a11 11 0 0 1-22 0Z" fill="#a0583c"/><path d="M29 19h3a5 5 0 0 1 0 10h-4M13 4q-3 4 0 8M22 4q-3 4 0 8" fill="none" stroke="#a0583c" stroke-width="3"/>',
  '<circle cx="12" cy="20" r="8" fill="none" stroke="#b8860b" stroke-width="5"/><path d="M20 20h17M31 20v8M37 20v6" stroke="#b8860b" stroke-width="4"/>',
  '<g fill="#d46aa0"><circle cx="20" cy="9" r="7"/><circle cx="31" cy="18" r="7"/><circle cx="27" cy="31" r="7"/><circle cx="13" cy="31" r="7"/><circle cx="9" cy="18" r="7"/></g><circle cx="20" cy="21" r="6" fill="#f5d060"/>',
  '<path d="M4 20C10 8 24 8 30 20 24 32 10 32 4 20Zm24 0 9-9v18Z" fill="#ef7a3f"/><circle cx="11" cy="18" r="2" fill="#222"/>',
  '<path d="M4 20 20 5l16 15h-5v15H9V20Z" fill="#8a5a9e"/><path d="M17 35V25h7v10" fill="#fbf3e2"/>',
  '<path d="M20 4 34 34H6Z" fill="#2f7d6a"/><path d="M17 34h6v4h-6Z" fill="#7a5230"/>'
];
const CSS = `.grid.memory-grid{width:min(94cqw,126cqh);color:#f6ead4}
.memory-grid .cell{padding:4%;perspective:600px;cursor:pointer}
.memory-card{display:flex;align-items:center;justify-content:center;width:100%;height:100%;border-radius:12%;background:repeating-linear-gradient(45deg,#2f5a4a 0 7px,#376856 7px 14px);border:3px solid #f6ead4;box-sizing:border-box;box-shadow:0 4px 10px #0007;transition:transform .25s,background-color .25s}
.memory-card svg{width:70%;height:70%}
.memory-card.up{background:#fbf3e2;transform:rotateY(360deg)}
.memory-card.got{border-width:5px;opacity:.85}
@media (prefers-reduced-motion:reduce){.memory-card{transition:none}}`;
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
    let seen = 0, pairs = 0;
    const board = grid(4, 6, {cls: 'memory-grid', label: (r, c) => `card row ${r + 1} column ${c + 1}`, onclick: (r, c) => api.send({t: 'flip', i: r * 6 + c})});
    const cards = board.cells.flat().map(b => { const d = document.createElement('span'); d.className = 'memory-card'; b.append(d); return d; });
    el.append(board.el);
    return {
      update(s) {
        cards.forEach((d, i) => {
          const got = s.found[i], show = got !== null || s.up.includes(i);
          if (d.classList.contains('up') !== show) d.innerHTML = show ? `<svg viewBox="0 0 40 40">${ART[s.cards[i]]}</svg>` : '';
          d.classList.toggle('up', show); d.classList.toggle('got', got !== null);
          d.style.borderColor = got === null ? '' : api.colors[got];
        });
        const n = s.score[0] + s.score[1];
        if (n > pairs) api.sfx('good'); else if (s.up.length > seen) api.sfx('tap');
        pairs = n; seen = s.up.length;
      },
      frame() {}, destroy() {}
    };
  }
};
