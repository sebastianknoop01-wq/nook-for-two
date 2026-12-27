import {h, css, isInt, pick, shuffle} from '../kit.js';

export const LEVELS = [['Gentle', 'Plenty of clues. A calm one.', 42], ['Steady', 'Fewer clues. Bring your pencil.', 32], ['Wicked', 'Barely any clues. Think hard.', 22]];
const unit = i => [Math.floor(i / 9), i % 9, Math.floor(i / 27) * 3 + Math.floor(i % 9 / 3)];
export const PEERS = Array.from({length: 81}, (_, i) => { const u = unit(i); return Array.from({length: 81}, (_, j) => j).filter(j => j !== i && unit(j).some((x, k) => x === u[k])); });
const UNITS = [0, 1, 2].flatMap(k => Array.from({length: 9}, (_, n) => Array.from({length: 81}, (_, i) => i).filter(i => unit(i)[k] === n)));
const ALL = 0x3fe, bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
const free = (g, i) => { let m = ALL; for (const j of PEERS[i]) m &= ~(1 << g[j]); return m; };
// Counts solutions up to `max`, always filling the cell with the fewest choices first.
export function solutions(grid, max = 2, rand) {
  const g = [...grid]; let found = 0, first = null;
  const go = () => {
    let best = -1, mask = 0, n = 10;
    for (let i = 0; i < 81; i++) if (!g[i]) { const m = free(g, i), c = bits(m); if (c < n) { best = i; mask = m; n = c; if (c < 2) break; } }
    if (best < 0) { found++; first ??= [...g]; return found >= max; }
    let vs = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(v => mask >> v & 1); if (rand) vs = shuffle(vs, rand);
    for (const v of vs) { g[best] = v; if (go()) { g[best] = 0; return true; } g[best] = 0; }
    return false;
  };
  go(); return {count: found, first};
}
// Can it be finished with nothing harder than "only one digit fits here" or "only one place for this digit"?
export function easy(grid) {
  const g = [...grid];
  for (let moved = true; moved;) {
    moved = false;
    for (let i = 0; i < 81; i++) if (!g[i]) { const m = free(g, i); if (bits(m) === 1) { g[i] = Math.log2(m); moved = true; } }
    for (const u of UNITS) for (let v = 1; v <= 9; v++) { if (u.some(i => g[i] === v)) continue; const at = u.filter(i => !g[i] && free(g, i) >> v & 1); if (at.length === 1) { g[at[0]] = v; moved = true; } }
  }
  return !g.includes(0);
}
export function generate(level, rand = Math.random) {
  const target = LEVELS[level][2]; let best;
  for (let tries = 0; tries < (level === 2 ? 6 : 4); tries++) {
    const solution = solutions(Array(81).fill(0), 1, rand).first, puzzle = [...solution]; let givens = 81;
    for (const i of shuffle(Array.from({length: 41}, (_, k) => k), rand)) {
      for (const cells of level === 2 ? [[i], [80 - i]] : [[...new Set([i, 80 - i])]]) {
        const keep = cells.filter(c => puzzle[c]); if (!keep.length || givens - keep.length < target) continue;
        const was = keep.map(c => puzzle[c]); keep.forEach(c => puzzle[c] = 0);
        if (solutions(puzzle).count === 1 && (level !== 0 || easy(puzzle))) givens -= keep.length;
        else keep.forEach((c, k) => puzzle[c] = was[k]);
      }
    }
    const got = {puzzle, solution, givens};
    if (level === 2) { if (!easy(puzzle)) return got; best ??= got; }
    else if (!best || givens < best.givens) { best = got; if (givens <= target + 1) break; }
  }
  return best;
}
const finished = s => s.fill.every(Boolean);

export default {
  create: () => ({phase: 'level', level: 0, puzzle: [], solution: [], fill: [], by: [], notes: [], hearts: 5, sel: [-1, -1], miss: {n: 0, i: -1, v: 0, seat: 0}}),
  act(s, a, seat, ctx) {
    if (s.over || (seat !== 0 && seat !== 1) || !a) return;
    if (a.k === 'level') {
      if (s.phase !== 'level' || !isInt(a.v, 0, 2)) return;
      const g = generate(a.v, ctx.rand);
      Object.assign(s, {phase: 'play', level: a.v, puzzle: g.puzzle, solution: g.solution, fill: [...g.puzzle], by: Array(81).fill(-1), notes: Array(81).fill(0)});
      return;
    }
    if (s.phase !== 'play' || !isInt(a.i, 0, 80)) return;
    const i = a.i;
    if (a.k === 'sel') s.sel[seat] = i;
    else if (a.k === 'note') { if (!s.fill[i] && isInt(a.v, 1, 9)) s.notes[i] ^= 1 << a.v; }
    else if (a.k === 'erase') { if (!s.fill[i]) s.notes[i] = 0; }
    else if (a.k === 'put') {
      if (s.fill[i] || !isInt(a.v, 1, 9)) return;
      if (s.solution[i] !== a.v) {
        s.hearts--; s.miss = {n: s.miss.n + 1, i, v: a.v, seat};
        if (s.hearts <= 0) s.over = {winner: 'lost', text: 'The last lantern went out. A fresh puzzle is waiting.'};
        return;
      }
      s.fill[i] = a.v; s.by[i] = seat; s.notes[i] = 0;
      for (const j of PEERS[i]) s.notes[j] &= ~(1 << a.v);
      if (finished(s)) s.over = {winner: 'team', text: `${LEVELS[s.level][0]} puzzle solved with ${s.hearts} ${s.hearts === 1 ? 'lantern' : 'lanterns'} still lit.`};
    }
  },
  status(s, seat, names) {
    if (s.phase === 'level') return 'Choose how hard to make it';
    const left = s.fill.filter(x => !x).length;
    return `${left} ${left === 1 ? 'square' : 'squares'} to go, together`;
  },
  mount(el, api) {
    css('sudoku', CSS);
    const me = api.seat;
    let at = -1, pencil = false, prev = null, last = null;
    const root = h('div', {class: 'sudoku', style: {'--me': api.colors[me], '--them': api.colors[1 - me]}});
    const select = i => { if (at === i) return; at = i; api.send({k: 'sel', i}); if (last) paint(last); };
    const put = v => {
      if (!last || last.phase !== 'play' || last.over) return;
      if (at < 0) { hint.textContent = 'Pick a square first.'; return; }
      if (last.fill[at]) return;
      api.sfx('tap'); api.send({k: pencil ? 'note' : 'put', i: at, v});
    };
    const erase = () => { if (at >= 0) api.send({k: 'erase', i: at}); };
    const togglePencil = () => { pencil = !pencil; api.sfx('pop'); if (last) paint(last); };
    const cells = Array.from({length: 81}, (_, i) => {
      const digit = h('b'), notes = h('span', {class: 'sudoku-notes'}, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => h('i')));
      const r = Math.floor(i / 9), c = i % 9;
      const b = h('button', {class: 'sudoku-cell' + (c % 3 === 2 && c < 8 ? ' br' : '') + (r % 3 === 2 && r < 8 ? ' bb' : ''), 'data-cur': 'sq' + i, 'aria-label': `row ${r + 1} column ${c + 1}`, onclick: () => select(i)}, notes, digit);
      return {b, digit, notes};
    });
    const board = h('div', {class: 'sudoku-board'}, cells.map(c => c.b));
    const lanterns = [0, 1, 2, 3, 4].map(() => h('span', {class: 'sudoku-lantern', html: LANTERN}));
    const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(v => { const left = h('small'); return {v, left, b: h('button', {class: 'sudoku-num', 'data-cur': 'num' + v, onclick: e => { e.currentTarget.blur(); put(v); }}, h('b', {}, v), left)}; });
    const pen = h('button', {class: 'sudoku-tool', 'data-cur': 'pencil', onclick: e => { e.currentTarget.blur(); togglePencil(); }});
    const rub = h('button', {class: 'sudoku-tool', 'data-cur': 'erase', onclick: e => { e.currentTarget.blur(); erase(); }}, 'Rub out notes');
    const hint = h('p', {class: 'sudoku-hint'});
    const tally = [0, 1].map(p => { const n = h('b'); return {n, el: h('span', {class: 'sudoku-who', style: {'--c': api.colors[p]}}, h('i'), h('span', {}, p === me ? 'You' : api.names[p]), n)}; });
    const side = h('div', {class: 'sudoku-side'},
      h('div', {class: 'sudoku-hearts', 'aria-label': 'lanterns left'}, lanterns),
      h('div', {class: 'sudoku-tally'}, tally.map(t => t.el)),
      h('div', {class: 'sudoku-pad'}, nums.map(n => n.b)),
      h('div', {class: 'sudoku-tools'}, pen, rub), hint);
    const menu = h('div', {class: 'sudoku-menu'}, h('h3', {}, 'Sit down to a puzzle'), h('p', {}, 'One grid between you. Five lanterns for your mistakes.'),
      h('div', {class: 'sudoku-levels'}, LEVELS.map(([name, text], v) => h('button', {class: 'sudoku-level', 'data-cur': 'level' + v, onclick: () => { api.sfx('tap'); api.send({k: 'level', v}); }}, h('span', {html: blossom(v + 1)}), h('b', {}, name), h('small', {}, text)))));
    const petals = h('div', {class: 'sudoku-petals'});
    root.append(h('div', {class: 'sudoku-scene', html: SCENE}), menu, board, side, petals);
    el.append(root);
    const burst = n => {
      for (let k = 0; k < n; k++) {
        const p = h('i', {style: {left: Math.random() * 100 + '%', animationDelay: Math.random() * .6 + 's', '--dx': (Math.random() * 160 - 80) + 'px', background: pick(['#f3b8c2', '#f8d3da', '#ef9aa8'])}});
        petals.append(p); setTimeout(() => p.remove(), 3400);
      }
    };
    function paint(s) {
      const play = s.phase === 'play';
      root.classList.toggle('choosing', !play);
      menu.hidden = play; board.hidden = side.hidden = !play;
      if (!play) return;
      const sel = at >= 0 ? s.fill[at] : 0, near = at >= 0 ? new Set(PEERS[at]) : null, them = s.sel[1 - me];
      cells.forEach(({b, digit, notes}, i) => {
        const v = s.fill[i];
        digit.textContent = v || '';
        b.classList.toggle('given', !!s.puzzle[i]);
        b.classList.toggle('p0', s.by[i] === 0); b.classList.toggle('p1', s.by[i] === 1);
        b.classList.toggle('near', !!near?.has(i));
        b.classList.toggle('same', !!sel && v === sel && i !== at);
        b.classList.toggle('me', i === at); b.classList.toggle('them', i === them);
        [...notes.children].forEach((n, k) => n.textContent = !v && s.notes[i] >> (k + 1) & 1 ? k + 1 : '');
      });
      lanterns.forEach((l, k) => l.classList.toggle('out', k >= s.hearts));
      nums.forEach(n => { const left = 9 - s.fill.filter(x => x === n.v).length; n.left.textContent = left ? left + ' left' : 'done'; n.b.disabled = !left || !!s.over; });
      tally.forEach((t, p) => t.n.textContent = s.by.filter(x => x === p).length);
      pen.textContent = pencil ? 'Pencil is on' : 'Pencil notes';
      pen.classList.toggle('on', pencil); pen.setAttribute('aria-pressed', pencil);
      root.classList.toggle('pencil', pencil);
      hint.textContent = at < 0 ? 'Tap a square, then a number.' : pencil ? 'Small notes, shared by you both.' : 'N for pencil. Arrows to move.';
    }
    const onKey = e => {
      if (!last || last.phase !== 'play' || last.over || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const d = {ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0]}[e.key];
      if (d) { const i = at < 0 ? 40 : (Math.floor(at / 9) + d[0] + 9) % 9 * 9 + (at % 9 + d[1] + 9) % 9; select(i); }
      else if (/^[1-9]$/.test(e.key)) put(+e.key);
      else if (e.key === 'n' || e.key === 'N') togglePencil();
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') erase();
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return {
      update(s) {
        last = s;
        if (s.phase !== 'play') { at = -1; prev = null; paint(s); return; }
        const now = {fill: [...s.fill], miss: s.miss.n};
        paint(s);
        if (prev) {
          const fresh = now.fill.findIndex((v, i) => v && !prev.fill[i]);
          if (fresh >= 0) {
            const c = cells[fresh].b; c.classList.remove('land'); void c.offsetWidth; c.classList.add('land');
            const whole = UNITS.filter(u => u.includes(fresh) && u.every(i => s.fill[i]));
            api.sfx(whole.length ? 'good' : 'pop');
            whole.forEach(u => u.forEach((i, k) => { const x = cells[i].b; x.classList.remove('glow'); void x.offsetWidth; x.style.setProperty('--d', k * 45 + 'ms'); x.classList.add('glow'); }));
            if (whole.length) burst(14 * whole.length);
          }
          if (now.miss > prev.miss) {
            const {i, v, seat} = s.miss, c = cells[i];
            c.b.classList.remove('wrong'); void c.b.offsetWidth; c.b.classList.add('wrong'); c.b.dataset.bad = v; c.b.style.setProperty('--bad', api.colors[seat]);
            board.classList.remove('shake'); void board.offsetWidth; board.classList.add('shake');
            setTimeout(() => c.b.classList.remove('wrong'), 1100);
            api.sfx('bad');
          }
          if (s.over?.winner === 'team') burst(70);
        }
        prev = now;
      },
      frame() {}, destroy() { removeEventListener('keydown', onKey); }
    };
  }
};

const blossom = n => `<svg viewBox="0 0 90 40">${Array.from({length: n}, (_, k) => { const x = 45 + (k - (n - 1) / 2) * 27; return `<g transform="translate(${x} 20)">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-8" rx="6" ry="8" fill="#e98799" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#f2b35b"/></g>`; }).join('')}</svg>`;
const LANTERN = '<svg viewBox="0 0 40 56"><path d="M20 0v8" stroke="#d8b98a" stroke-width="2"/><rect x="11" y="7" width="18" height="5" rx="2" fill="#2c1a12"/><ellipse class="paper" cx="20" cy="29" rx="17" ry="19"/><path d="M5 22h30M3 30h34M6 38h28" stroke="#0003" stroke-width="1.5" fill="none"/><rect x="11" y="46" width="18" height="5" rx="2" fill="#2c1a12"/><path d="M20 51v5" stroke="#d9534a" stroke-width="3"/></svg>';
// A walnut tea table under a moonlit window, with a blossom branch and two cups.
const cup = (x, y, col) => `<g transform="translate(${x} ${y})"><ellipse cy="34" rx="58" ry="17" fill="#1a0f0a" opacity=".45"/><ellipse cy="28" rx="52" ry="15" fill="#e9dcc0"/><path d="M-34-8Q-30 34 0 34T34-8Z" fill="${col}"/><ellipse cy="-8" rx="34" ry="11" fill="#f6ead4"/><ellipse cy="-7" rx="27" ry="8" fill="#9fae5e"/><g class="steam" fill="none" stroke="#f6ead4" stroke-width="4" stroke-linecap="round" opacity=".35"><path d="M-10-24q-10-14 0-28t0-28"/><path d="M12-22q10-12 0-26t2-24"/></g></g>`;
const SCENE = `<svg viewBox="0 0 1030 650" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><radialGradient id="sdg" cx=".4" cy=".45" r=".75"><stop stop-color="#8a5534"/><stop offset=".6" stop-color="#5a321f"/><stop offset="1" stop-color="#2a170f"/></radialGradient></defs>
<rect width="1030" height="650" fill="url(#sdg)"/>
${Array.from({length: 9}, (_, i) => `<path d="M0 ${i * 78 + 20}H1030" stroke="#1d0f09" stroke-width="3" opacity=".55"/><path d="M0 ${i * 78 + 48}q260 ${i % 2 ? -14 : 16} 520 0t510 ${i % 3 - 1}" fill="none" stroke="#b57a4d" stroke-width="2" opacity=".18"/>`).join('')}
<g><path d="M-10 70Q90 80 160 40T300 6M90 66q20 40 70 52M170 36q30 10 62 36" fill="none" stroke="#24130c" stroke-width="9" stroke-linecap="round"/>
${[[40, 74], [96, 64], [150, 44], [164, 120], [232, 74], [220, 22], [290, 8], [118, 92], [60, 46], [190, 56]].map(([x, y], k) => `<g transform="translate(${x} ${y}) rotate(${k * 23}) scale(${.8 + k % 3 * .2})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-10" rx="8" ry="10" fill="${k % 2 ? '#f3b8c2' : '#e98799'}" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#f2b35b"/></g>`).join('')}</g>
${cup(78, 560, '#ef7a5f')}${cup(952, 80, '#74c0dc')}
<g transform="translate(900 590) rotate(-24)"><rect x="-90" y="-6" width="150" height="11" rx="4" fill="#c99a5b"/><path d="M60-6q34 0 48 6-14 7-48 6Z" fill="#14100e"/><rect x="48" y="-7" width="14" height="14" fill="#8d2f2a"/></g>
</svg>`;
const CSS = `.sudoku{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:clamp(16px,3cqw,44px);color:#f6ead4}
.sudoku [hidden]{display:none!important}
.sudoku-scene{position:absolute;inset:0;overflow:hidden}.sudoku-scene svg{width:100%;height:100%}
.sudoku-scene .steam{animation:sudoku-steam 4s ease-in-out infinite}
@keyframes sudoku-steam{50%{transform:translateY(-9px);opacity:.12}}
.sudoku-board{position:relative;--s:min(94cqh,100cqw - 300px);width:var(--s);height:var(--s);container-type:inline-size;display:grid;grid-template-columns:repeat(9,1fr);grid-template-rows:repeat(9,1fr);padding:1.8%;background:#f8efdc radial-gradient(circle at 30% 20%,#fffaf0,#ecdcbc);border-radius:10px;box-shadow:0 0 0 7px #3a2015,0 0 0 10px #c99a5b,0 30px 60px #000a}
.sudoku-board.shake{animation:sudoku-shake .42s}
@keyframes sudoku-shake{20%{transform:translateX(-12px)}40%{transform:translateX(10px)}60%{transform:translateX(-7px)}80%{transform:translateX(4px)}}
.sudoku-cell{position:relative;min-width:0;min-height:0;padding:0;background:transparent;border:0;border-right:1px solid #2a1a1040;border-bottom:1px solid #2a1a1040;border-radius:0;color:#20150f;font:400 6.6cqw/1 var(--disp);cursor:pointer}
.sudoku-cell:nth-child(9n){border-right:0}.sudoku-cell:nth-child(n+73){border-bottom:0}
.sudoku-cell.br{border-right:4px solid #2a1a10}.sudoku-cell.bb{border-bottom:4px solid #2a1a10}
.sudoku-cell b{font-weight:400;position:relative;pointer-events:none}
.sudoku-cell.p0 b{color:#b8402a}.sudoku-cell.p1 b{color:#15708f}
.sudoku-cell.near{background:#c9a46a2b}.sudoku-cell.same{background:#f2b35b66}
.sudoku-cell.them{box-shadow:inset 0 0 0 4px var(--them);background:color-mix(in srgb,var(--them) 28%,transparent)}
.sudoku-cell.me{box-shadow:inset 0 0 0 4px var(--me);background:color-mix(in srgb,var(--me) 34%,#fffaf0)}
.sudoku-cell.me.them{box-shadow:inset 0 0 0 4px var(--me),inset 0 0 0 8px var(--them)}
.sudoku-notes{position:absolute;inset:2px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);place-items:center;font:600 2.7cqw/1 Figtree,sans-serif;color:#5b4636;pointer-events:none}
.sudoku-notes i{font-style:normal}
.sudoku-cell.land b{display:inline-block;animation:sudoku-land .45s cubic-bezier(.2,1.6,.4,1)}
@keyframes sudoku-land{from{transform:scale(2.4) rotate(-12deg);opacity:0}}
.sudoku-cell.glow{animation:sudoku-glow .9s var(--d) ease-out}
@keyframes sudoku-glow{35%{background:#f2b35bcc}}
.sudoku-cell.wrong{background:#d9493a55}.sudoku-cell.wrong::after{content:attr(data-bad);position:absolute;inset:0;display:grid;place-items:center;color:var(--bad);text-shadow:0 0 2px #000;animation:sudoku-drop 1.1s forwards;pointer-events:none}
@keyframes sudoku-drop{60%{opacity:1;transform:none}100%{opacity:0;transform:translateY(60%) rotate(20deg)}}
.sudoku-side{position:relative;width:250px;display:grid;gap:12px;padding:14px;border-radius:18px;background:#1c100ae8;box-shadow:0 0 0 2px #c99a5b88,0 24px 50px #0008}
.sudoku-hearts{display:flex;justify-content:space-between}.sudoku-lantern svg{width:40px;height:56px;display:block;overflow:visible}
.sudoku-lantern .paper{fill:#f26a4b;filter:drop-shadow(0 0 8px #ffb057);transition:fill .5s,filter .5s}.sudoku-lantern.out .paper{fill:#4b3a33;filter:none}
.sudoku-lantern.out{animation:sudoku-out .6s}@keyframes sudoku-out{30%{transform:rotate(18deg)}65%{transform:rotate(-12deg)}}
.sudoku-tally{display:flex;justify-content:space-between;gap:8px;font-size:16px}
.sudoku-who{display:flex;align-items:center;gap:6px;min-width:0}.sudoku-who i{width:14px;height:14px;border-radius:50%;background:var(--c);flex:none}.sudoku-who span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:64px}
.sudoku-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.sudoku-num{display:flex;flex-direction:column;align-items:center;justify-content:center;height:clamp(52px,11cqh,72px);border:0;border-radius:12px;background:#f6ead4;color:#1a2a22;box-shadow:0 5px 0 #9c7a4c;cursor:pointer}
.sudoku-num b{font:400 30px/1 var(--disp);color:var(--me);filter:brightness(.6) saturate(1.4)}.sudoku-num small{font-size:13px;font-weight:600;color:#4c3a2a}
.sudoku-num:hover:enabled{transform:translateY(-2px)}.sudoku-num:active:enabled{transform:translateY(4px);box-shadow:0 1px 0 #9c7a4c}.sudoku-num:disabled{opacity:.35}
.sudoku.pencil .sudoku-num{background:#dfe3e6;box-shadow:0 5px 0 #8a9096}.sudoku.pencil .sudoku-num b{color:#444c55;filter:none;font:600 22px/1 Figtree,sans-serif}
.sudoku-tools{display:grid;gap:8px}.sudoku-tool{padding:10px;border-radius:10px;border:2px solid #c99a5b;background:transparent;color:#f6ead4;font-weight:700;cursor:pointer;font-size:16px}.sudoku-tool.on{background:#f2b35b;color:#2a1a06}
.sudoku-hint{margin:0;font-size:16px;text-align:center;min-height:46px}
.sudoku-menu{position:relative;width:min(700px,94cqw);padding:30px;border-radius:16px;background:#f8efdc;color:#20150f;text-align:center;box-shadow:0 0 0 7px #3a2015,0 0 0 10px #c99a5b,0 30px 60px #000a;animation:rise .4s both}
.sudoku-menu h3{font:400 40px/1.1 var(--disp);margin:0}.sudoku-menu p{font-size:18px;margin:8px 0 22px}
.sudoku-levels{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.sudoku-level{display:flex;flex-direction:column;align-items:center;gap:8px;padding:18px 12px;border:2px solid #2a1a1033;border-radius:12px;background:#fffaf0;color:#20150f;cursor:pointer;transition:transform .2s,box-shadow .2s}
.sudoku-level:hover{transform:translateY(-6px) rotate(-1deg);box-shadow:0 14px 24px #5a321f55}
.sudoku-level span{width:100%}.sudoku-level svg{width:90px;height:40px}.sudoku-level b{font:400 26px var(--disp)}.sudoku-level small{font-size:16px}
.sudoku-petals{position:absolute;inset:0;pointer-events:none;overflow:hidden}.sudoku-petals i{position:absolute;top:-20px;width:14px;height:11px;border-radius:80% 10% 80% 10%;animation:sudoku-fall 2.6s ease-in both}
@keyframes sudoku-fall{to{transform:translate(var(--dx),100cqh) rotate(520deg);opacity:.2}}
@container (max-width:660px){.sudoku{flex-direction:column;gap:14px;justify-content:flex-start;padding-top:12px}
.sudoku-board{--s:min(100cqw - 24px,100cqh - 220px)}.sudoku-side{width:calc(100cqw - 16px);gap:6px;padding:8px;grid-template-columns:1fr 1fr}
.sudoku-pad{grid-column:1/-1;grid-row:1;grid-template-columns:repeat(9,1fr);gap:4px}.sudoku-num{height:52px}.sudoku-num b{font-size:24px}.sudoku-num small{display:none}
.sudoku-hearts{justify-content:flex-start;gap:4px}.sudoku-lantern svg{width:26px;height:36px}.sudoku-tally{flex-direction:column;gap:0}.sudoku-who span{max-width:110px}.sudoku-tools{grid-column:1/-1;grid-template-columns:1fr 1fr}.sudoku-hint{display:none}
.sudoku-levels{grid-template-columns:1fr}.sudoku-menu{padding:16px}.sudoku-menu h3{font-size:30px}.sudoku-level{padding:8px}.sudoku-menu{align-self:center;margin:auto}}`;
