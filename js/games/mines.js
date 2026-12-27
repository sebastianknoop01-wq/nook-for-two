import {h, grid, css, shuffle, isInt} from '../kit.js';
import {on3d} from '../table/table.js';
import {mines} from '../table/field.js';
export const C = 16, R = 10, MINES = 24;
export function around(i) {
  const r = Math.floor(i / C), c = i % C, out = [];
  for (let y = Math.max(0, r - 1); y <= Math.min(R - 1, r + 1); y++) for (let x = Math.max(0, c - 1); x <= Math.min(C - 1, c + 1); x++) if (x !== c || y !== r) out.push(y * C + x);
  return out;
}
export const count = (s, i) => around(i).filter(j => s.mines.includes(j)).length;
function reveal(s, i) {
  const todo = [i];
  while (todo.length) {
    const k = todo.pop();
    if (s.open[k] || s.flags[k]) continue;
    s.open[k] = 1;
    if (s.mines.includes(k)) s.hearts = Math.max(0, s.hearts - 1);
    else if (!count(s, k)) todo.push(...around(k));
  }
}
const CSS = `.mines{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2cqh;width:100%;height:100%;color:#f6ead4;font-size:3cqh}
.mines-hud{display:flex;gap:4cqw;align-items:center}.mines-hud svg{width:4cqh;height:4cqh;transition:opacity .3s}
.grid.mines-grid{width:min(96cqw,136cqh)}
.mines-grid .cell{padding:1px;cursor:pointer}
.mines-grid span{display:flex;align-items:center;justify-content:center;width:100%;height:100%;border-radius:18%;background:#4f7a62;box-shadow:inset 0 -3px 0 #0004;font-weight:800;font-size:min(3.6cqw,4.6cqh);transition:background .2s}
.mines-grid .cell:hover span{filter:brightness(1.15)}
.mines-grid .open span{background:#f6ead4;box-shadow:none;color:#2a2118}
.mines-grid .boom span{background:#d9534f}
.mines-grid svg{width:70%;height:70%}
@media (prefers-reduced-motion:reduce){.mines *{transition:none!important}}`;
const FLAG = '<svg viewBox="0 0 20 20"><path d="M6 2v16" stroke="#f6ead4" stroke-width="2"/><path d="m7 2 11 5-11 5Z" fill="#f2b35b"/></svg>';
const BOMB = '<svg viewBox="0 0 20 20"><circle cx="9" cy="12" r="6" fill="#222"/><path d="m13 8 3-3m0 0 2-3" stroke="#222" stroke-width="2"/></svg>';
const HEART = '<svg viewBox="0 0 20 20"><path d="M10 18C4 13 1 10 1 6.5A4.5 4.5 0 0 1 10 5a4.5 4.5 0 0 1 9 1.5C19 10 16 13 10 18Z" fill="#ef7a5f"/></svg>';
const TINT = ['', '#2d6cb5', '#2e7d46', '#c0392b', '#6a3d9a', '#9a5b1f', '#1f7f86', '#222', '#666'];
export default {
  create() { return {mines: null, open: Array(R * C).fill(0), flags: Array(R * C).fill(0), hearts: 3}; },
  act(s, a, seat, ctx) {
    if (s.over || !a || !isInt(a.i, 0, R * C - 1)) return;
    const i = a.i;
    if (a.t === 'flag') { if (!s.open[i]) s.flags[i] = s.flags[i] ? 0 : 1; return; }
    if (a.t !== 'open' || s.flags[i]) return;
    if (!s.mines) {
      const safe = [i, ...around(i)];
      s.mines = shuffle([...s.open.keys()].filter(k => !safe.includes(k)), ctx.rand).slice(0, MINES);
    }
    if (!s.open[i]) reveal(s, i);
    else if (!s.mines.includes(i)) {
      const near = around(i), known = near.filter(j => s.flags[j] || s.open[j] && s.mines.includes(j)).length;
      if (known === count(s, i)) near.forEach(j => reveal(s, j));
    }
    if (!s.hearts) s.over = {winner: 'lost', text: 'Three bangs. The field wins this one'};
    else if (s.open.every((v, k) => v || s.mines.includes(k))) s.over = {winner: 'team', text: `Field cleared with ${s.hearts} heart${s.hearts > 1 ? 's' : ''} left`};
  },
  status(s) { return `${MINES - s.flags.filter(Boolean).length - (s.mines ? s.mines.filter(i => s.open[i]).length : 0)} mines unmarked`; },
  mount: on3d(mines, flat)
};
function flat(el, api) {
    css('mines', CSS);
    let opened = 0, hearts = 3;
    const board = grid(R, C, {cls: 'mines-grid', onclick: (r, c) => api.send({t: 'open', i: r * C + c})});
    board.el.addEventListener('contextmenu', e => {
      e.preventDefault();
      const b = e.target.closest('.cell');
      if (b) { api.send({t: 'flag', i: +b.dataset.r * C + +b.dataset.c}); api.sfx('tap'); }
    });
    const cells = board.cells.flat(), faces = cells.map(b => { const f = h('span'); b.append(f); return f; });
    const lives = [0, 1, 2].map(() => h('i', {html: HEART})), left = h('span');
    el.append(h('div', {class: 'mines'}, h('div', {class: 'mines-hud'}, h('span', {}, lives), left, h('span', {}, 'Right-click to flag')), board.el));
    const shown = [];
    return {
      update(s) {
        cells.forEach((b, i) => {
          const mine = s.mines?.includes(i), end = s.over && mine;
          const k = s.open[i] ? (mine ? 'boom' : 'n' + count(s, i)) : s.flags[i] ? 'flag' : end ? 'end' : '';
          if (shown[i] === k) return;
          shown[i] = k;
          b.classList.toggle('open', !!s.open[i]); b.classList.toggle('boom', k === 'boom');
          const n = k[0] === 'n' ? +k.slice(1) : 0;
          faces[i].innerHTML = k === 'flag' ? FLAG : k === 'boom' || k === 'end' ? BOMB : n || '';
          faces[i].style.color = TINT[n];
        });
        lives.forEach((l, i) => l.firstChild.style.opacity = i < s.hearts ? 1 : .2);
        left.textContent = `Mines: ${MINES - s.flags.filter(Boolean).length}`;
        const n = s.open.filter(Boolean).length;
        if (s.hearts < hearts) api.sfx('bad'); else if (n > opened) api.sfx('pop');
        opened = n; hearts = s.hearts;
      },
      frame() {}, destroy() {}
    };
}
