import {h, css} from '../kit.js';
import {candle} from '../table/play.js';
const MAX = 7, ROUNDS = 4;
export const tidy = v => {
  if (typeof v !== 'string' || v.length > 60) return null;
  const p = v.replace(/\s+/g, ' ').trim().toUpperCase();
  return /^[A-Z ]{2,30}$/.test(p) ? p : null;
};
const solved = s => [...s.phrase].every(c => c === ' ' || s.guessed.includes(c));
const CSS = `.hangman{width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:4cqw;color:#f6ead4;text-align:center}
.hangman-candle{width:22cqw;height:70cqh}
.hangman-candle rect,.hangman-candle .hangman-fl{transition:all .5s}
.hangman-side{width:64cqw;display:flex;flex-direction:column;align-items:center;gap:3cqh;font-size:2.8cqh}
.hangman-word{display:flex;flex-wrap:wrap;justify-content:center;gap:2cqh 2.5cqw;min-height:14cqh;align-content:center}
.hangman-word span{display:flex;gap:.3cqw}
.hangman-word b{width:3cqw;height:6cqh;border-bottom:3px solid #f2b35b;font-size:4.5cqh}
.hangman-keys{display:grid;grid-template-columns:repeat(9,6cqw);gap:1cqh}
.hangman-keys button{height:7cqh;border:0;border-radius:8px;background:#f6ead4;color:#222;font-weight:700;font-size:3cqh;box-shadow:0 3px 0 #a8916a;cursor:pointer}
.hangman-keys button.hit{background:#f2b35b}.hangman-keys button.miss{opacity:.25}
.hangman-set{display:flex;gap:1cqw}.hangman-set input{width:34cqw}

.hangman.lit{position:absolute;inset:0;z-index:2}.hangman.lit>div:first-child{display:none}.hangman.lit .hangman-side{position:absolute;right:3cqw;top:50%;transform:translateY(-50%);width:54cqw;padding:3.4cqh 2cqw;border-radius:22px;background:#0b1418c4;border:1px solid #f6ead41f;box-shadow:0 20px 60px #0008;gap:2.6cqh}
.hangman.lit .hangman-word{min-height:12cqh}.hangman.lit .hangman-word b{width:3.3cqw;height:6.6cqh;display:grid;place-items:center;border:0;border-radius:7px;background:linear-gradient(#e9c791,#c99a5c);color:#2f1a0c!important;box-shadow:0 4px 0 #7a5128,0 8px 12px #0007;font:700 4.3cqh Georgia,serif}.hangman.lit .hangman-word b:empty,.hangman.lit .hangman-word b[data-e]{background:#1d2c33;box-shadow:inset 0 3px 8px #000a,0 0 0 1px #f6ead422}
.hangman.lit .hangman-keys{grid-template-columns:repeat(9,5.2cqw)}.hangman.lit .hangman-keys button{background:linear-gradient(#fbf1dd,#e4d2ad)}.hangman.lit .hangman-keys button.hit{background:#f2b35b}
@container (max-width:700px){.hangman.lit .hangman-side{top:auto;bottom:8px;transform:none;left:8px;right:8px;width:auto;padding:12px;gap:10px;font-size:15px}.hangman.lit .hangman-word b{width:22px;height:30px;font-size:19px}.hangman.lit .hangman-word{gap:8px 14px;min-height:40px}.hangman.lit .hangman-word span{gap:3px}.hangman.lit .hangman-keys{grid-template-columns:repeat(7,1fr);width:100%;gap:6px}.hangman.lit .hangman-keys button{height:40px;font-size:18px}.hangman.lit .hangman-set{gap:8px}.hangman.lit .hangman-set input{width:52cqw}}
@media (prefers-reduced-motion:reduce){.hangman *{transition:none!important}}`;
export default {
  create(ctx) { return {round: 0, setter: ctx.first, phase: 'set', phrase: '', guessed: [], wrong: 0, pts: [0, 0]}; },
  act(s, a, seat, ctx) {
    if (s.over || !a) return;
    if (a.t === 'set' && s.phase === 'set' && seat === s.setter) {
      const p = tidy(a.phrase);
      if (p) { s.phrase = p; s.phase = 'guess'; }
    } else if (a.t === 'guess' && s.phase === 'guess' && seat === 1 - s.setter && typeof a.l === 'string' && /^[A-Z]$/.test(a.l) && !s.guessed.includes(a.l)) {
      s.guessed.push(a.l);
      if (!s.phrase.includes(a.l)) s.wrong++;
      const won = solved(s);
      if (!won && s.wrong < MAX) return;
      s.pts[won ? seat : s.setter]++; s.phase = 'end';
      if (s.round === ROUNDS - 1) {
        const [x, y] = s.pts, w = x > y ? 0 : y > x ? 1 : 'draw';
        s.over = {winner: w, text: `The last one was "${s.phrase}". ` + (w === 'draw' ? `${x} points each` : `${ctx.names[w]} wins ${Math.max(x, y)} to ${Math.min(x, y)}`)};
      }
    } else if (a.t === 'next' && s.phase === 'end') {
      Object.assign(s, {round: s.round + 1, setter: 1 - s.setter, phase: 'set', phrase: '', guessed: [], wrong: 0});
    }
  },
  status(s, seat, names) {
    if (s.phase === 'end') return 'Round over';
    const who = s.phase === 'set' ? s.setter : 1 - s.setter;
    return who === seat ? (s.phase === 'set' ? 'Set a secret phrase' : 'Guess a letter') : `${names[who]} is ${s.phase === 'set' ? 'thinking of a phrase' : 'guessing'}`;
  },
  mount(el, api) {
    css('hangman', CSS);
    let last = '', cur = null;
    const art = h('div', {html: `<svg class="hangman-candle" viewBox="0 0 100 200"><ellipse cx="50" cy="185" rx="45" ry="10" fill="#8a6a35"/><rect class="hangman-wax" x="30" width="40" rx="8" fill="#f6ead4"/><g class="hangman-fl"><circle r="24" fill="#f2b35b" opacity=".2"/><path d="M0-22C12-6 12 10 0 10S-12-6 0-22Z" fill="#f2b35b"/><path d="M0-6C5 2 5 8 0 8S-5 2 0-6Z" fill="#fff6c8"/></g></svg>`});
    const wax = art.querySelector('rect'), flame = art.querySelector('g');
    const info = h('div'), word = h('div', {class: 'hangman-word'});
    const input = h('input', {class: 'text', 'data-secret': true, 'data-cur': 'phrase', maxlength: 30, placeholder: 'Letters and spaces', autocomplete: 'off', 'aria-label': 'secret phrase'});
    const form = h('form', {class: 'hangman-set', onsubmit: e => {
      e.preventDefault();
      if (!tidy(input.value)) { api.sfx('bad'); input.focus(); return; }
      api.send({t: 'set', phrase: input.value}); api.sfx('pop'); input.value = '';
    }}, input, h('button', {class: 'btn primary', 'data-cur': 'lock'}, 'Lock it in'));
    const guess = l => { if (cur?.phase === 'guess' && cur.setter !== api.seat && !cur.guessed.includes(l)) { api.send({t: 'guess', l}); api.sfx('tap'); } };
    const btns = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => h('button', {'data-cur': 'k' + l, onclick: () => guess(l)}, l));
    const pad = h('div', {class: 'hangman-keys'}, btns);
    const next = h('button', {class: 'btn primary', 'data-cur': 'next', onclick: () => api.send({t: 'next'})}, 'Next round');
    const onKey = e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName) && !e.metaKey && !e.ctrlKey && /^[a-z]$/i.test(e.key)) guess(e.key.toUpperCase()); };
    addEventListener('keydown', onKey);
    let T = null; try { T = candle(el, (W, H) => W < 700 ? {right: 0, bottom: 0, under: H * .56, top: 10} : {right: W * .56, left: 10, top: 30, bottom: 14}); art.style.visibility = 'hidden'; } catch (e) { el.replaceChildren(); }
    const root = h('div', {class: 'hangman' + (T ? ' lit' : '')}, art, h('div', {class: 'hangman-side'}, info, word, form, pad, next)); el.append(root);
    return {
      update(s) {
        cur = s;
        const sig = JSON.stringify([s.round, s.phase, s.guessed, s.pts, !!s.over]);
        if (sig === last) return;
        last = sig;
        const setter = s.setter === api.seat, top = 60 + s.wrong * 17;
        wax.setAttribute('y', top); wax.setAttribute('height', 185 - top); T?.set(s.wrong, MAX);
        flame.style.transform = `translate(50px,${top - 14}px) scale(${s.wrong >= MAX ? 0 : 1 - s.wrong * .07})`;
        info.textContent = `Round ${s.round + 1} of ${ROUNDS}. ${api.names[0]} ${s.pts[0]} : ${s.pts[1]} ${api.names[1]}. ${MAX - s.wrong} misses left.` +
          (s.phase === 'set' && !setter ? ` ${api.names[s.setter]} is choosing.` : '');
        const reveal = setter || s.phase === 'end';
        word.replaceChildren(...s.phrase.split(' ').filter(Boolean).map(w => h('span', {}, [...w].map(c => h('b', {'data-e': !(reveal || s.guessed.includes(c)), style: {color: s.guessed.includes(c) ? '' : '#9fb3a8', opacity: reveal && !s.guessed.includes(c) ? .55 : 1}}, reveal || s.guessed.includes(c) ? c : ' ')))));
        form.style.display = s.phase === 'set' && setter ? '' : 'none';
        pad.style.display = s.phase === 'set' ? 'none' : '';
        next.style.display = s.phase === 'end' && !s.over ? '' : 'none';
        for (const b of btns) {
          const l = b.textContent, used = s.guessed.includes(l);
          b.className = used ? (s.phrase.includes(l) ? 'hit' : 'miss') : '';
          b.disabled = used || setter || s.phase !== 'guess';
        }
      },
      frame(s, dt) { T?.frame(dt); }, kiss() { T?.kiss(); }, destroy() { removeEventListener('keydown', onKey); T?.destroy(); }
    };
  }
};
