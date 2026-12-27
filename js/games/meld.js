import {h, css, cleanText, pick} from '../kit.js';

export const ROUNDS = 3, LIMIT = 12;
export const PAIRS = [['ocean', 'library'], ['volcano', 'pillow'], ['penguin', 'wedding'], ['bicycle', 'moon'], ['cheese', 'castle'], ['umbrella', 'dragon'], ['coffee', 'jungle'], ['piano', 'snow'], ['banana', 'robot'], ['lighthouse', 'birthday'], ['cactus', 'bathtub'], ['pirate', 'garden'], ['rocket', 'grandma'], ['pancake', 'thunder'], ['camel', 'telephone'], ['mermaid', 'office'], ['pumpkin', 'train'], ['wizard', 'sandwich'], ['igloo', 'guitar'], ['honey', 'motorway'], ['octopus', 'picnic'], ['candle', 'football'], ['map', 'kitten'], ['mountain', 'spoon'], ['circus', 'raincoat'], ['diamond', 'potato'], ['forest', 'keyboard'], ['pillow', 'airport'], ['dentist', 'rainbow'], ['anchor', 'cake']];
// "Cats " and "cat" are the same word.
export const same = w => w.toLowerCase().trim().replace(/\s+/g, ' ').replace(/([^s])s$/, '$1');
export const tries = s => s.trail.length - (s.given ? 1 : 0);
const newRound = () => ({phase: 'write', trail: [], given: false, words: [null, null]});

export default {
  create: () => ({round: 0, results: [], best: null, deny: {n: 0, seat: 0, w: ''}, ...newRound()}),
  act(s, a, seat, ctx) {
    if (s.over || (seat !== 0 && seat !== 1) || !a) return;
    if (a.k === 'pair') {
      if (s.phase !== 'write' || s.trail.length || s.words.some(w => w !== null)) return;
      s.trail.push([...pick(PAIRS, ctx.rand)]); s.given = true;
    } else if (a.k === 'word') {
      if (s.phase !== 'write' || s.words[seat] !== null) return;
      const w = cleanText(a.w, 24).toLowerCase();
      if (!/[\p{L}\p{N}]/u.test(w)) return;
      if (s.trail.flat().some(x => same(x) === same(w))) { s.deny = {n: s.deny.n + 1, seat, w}; return; }
      s.words[seat] = w;
      if (s.words[0] === null || s.words[1] === null) return;
      const [x, y] = s.words; s.trail.push(s.words); s.words = [null, null];
      const n = tries(s);
      if (same(x) === same(y)) { s.phase = 'met'; s.results.push(n); s.best = s.best === null ? n : Math.min(s.best, n); }
      else if (n >= LIMIT) s.over = {winner: 'lost', text: `${LIMIT} tries and your minds stayed apart. You got through ${s.results.length} of ${ROUNDS} rounds.`};
    } else if (a.k === 'next') {
      if (s.phase !== 'met') return;
      if (s.round >= ROUNDS - 1) s.over = {winner: 'team', text: `Three minds met in ${s.results.join(', ')} tries. Best of the night: ${s.best}.`};
      else { s.round++; Object.assign(s, newRound()); }
    }
  },
  hush: s => !s.over && s.phase === 'write',
  status(s, seat, names) {
    if (s.phase === 'met') return 'Your minds met';
    return s.words[seat] !== null ? `Sealed. Waiting for ${names[1 - seat]}` : s.words[1 - seat] !== null ? `${names[1 - seat]} is ready. Your turn to think` : 'Think of a word in secret';
  },
  mount(el, api) {
    css('meld', CSS);
    const me = api.seat;
    let last = null, seen = null;
    const roundName = h('h3'), count = h('p'), best = h('p', {class: 'meld-best'});
    const stars = [0, 1, 2].map(() => h('i'));
    const lines = h('div', {class: 'meld-lines'}), rows = h('div', {class: 'meld-rows'}), pending = h('div', {class: 'meld-row pending'}), centre = h('div', {class: 'meld-centre'});
    const trail = h('div', {class: 'meld-trail'}, lines, rows, pending, centre);
    const input = h('input', {class: 'meld-input', maxlength: 24, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'data-secret': true, 'data-cur': 'meld-word', 'aria-label': 'your secret word'});
    const go = h('button', {class: 'btn primary big', 'data-cur': 'meld-send', type: 'submit'}, 'Seal it');
    const give = h('button', {class: 'btn big', 'data-cur': 'meld-pair', type: 'button', onclick: () => { api.sfx('pop'); api.send({k: 'pair'}); }}, 'Give us a starting pair');
    const next = h('button', {class: 'btn primary big', 'data-cur': 'next', type: 'button', onclick: () => api.send({k: 'next'})});
    const say = h('p', {class: 'meld-say', role: 'status'});
    const form = h('form', {class: 'meld-form', onsubmit: e => {
      e.preventDefault();
      if (!input.value.trim()) return;
      const w = input.value; input.value = ''; api.sfx('tap'); api.send({k: 'word', w});
    }}, say, h('div', {class: 'meld-bar'}, input, go, give, next));
    el.append(h('div', {class: 'meld'}, h('div', {class: 'meld-scene', html: SCENE}),
      h('header', {class: 'meld-head'}, h('div', {}, roundName, h('span', {class: 'meld-stars'}, stars)), count, best), trail, form));
    // Where row i of n sits: the two words start far apart and draw together.
    // A narrow screen leaves less room to drift apart.
    let narrow = false;
    const spread = i => Math.max(narrow ? 45 : 50, (300 - i * 24) * (narrow ? .4 : 1));
    const chip = (w, p) => h('span', {class: 'meld-word', style: {'--c': api.colors[p]}}, w);
    const place = (row, i, slots) => { row.style.top = (i + .5) / slots * 100 + '%'; row.style.setProperty('--x', spread(i) / 10 + '%'); };
    let drawn = '';
    function paint(s) {
      const met = s.phase === 'met' || (s.over?.winner === 'team'), n = tries(s), writing = !met && !s.over;
      roundName.textContent = `Round ${s.round + 1} of ${ROUNDS}`;
      stars.forEach((x, i) => x.className = i < s.results.length ? 'lit' : i === s.round ? 'now' : '');
      count.textContent = met ? `Met in ${n} ${n === 1 ? 'try' : 'tries'}` : n ? `${n} of ${LIMIT} tries used` : s.given ? 'What sits between these two?' : 'Say any word at all';
      best.textContent = s.best === null ? 'Best so far: none yet' : `Best so far: ${s.best} ${s.best === 1 ? 'try' : 'tries'}`;
      narrow = trail.clientWidth > 0 && trail.clientWidth < 560;
      const end = met ? s.trail.length - 1 : s.trail.length, slots = Math.max(5, end + 1);
      const key = JSON.stringify([s.round, s.trail, met, narrow]);
      if (key !== drawn) {
        const fresh = drawn && s.trail.length > rows.childElementCount ? s.trail.length - 1 : -1;
        drawn = key;
        rows.replaceChildren(...s.trail.slice(0, end).map((pair, i) => { const row = h('div', {class: 'meld-row' + (i === fresh ? ' fresh' : '') + (i === 0 && s.given ? ' given' : '')}, chip(pair[0], 0), chip(pair[1], 1)); place(row, i, slots); return row; }));
        const pts = side => s.trail.slice(0, end).map((_, i) => [500 + side * spread(i), (i + .5) / slots * 1000]).concat([[met ? 500 : 500 + side * spread(end), (end + .5) / slots * 1000]]);
        lines.innerHTML = `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none">${[-1, 1].map((side, p) => `<polyline points="${pts(side).join(' ')}" fill="none" stroke="${api.colors[p]}" stroke-width="3" vector-effect="non-scaling-stroke" opacity=".7" stroke-dasharray="2 7" stroke-linecap="round"/>`).join('')}</svg>`;
        centre.replaceChildren(...(met ? [h('span', {class: 'meld-burst', html: BURST}), h('b', {}, s.trail.at(-1)[0])] : []));
        centre.style.top = `clamp(62px,${(end + .5) / slots * 100}%,100% - 62px)`;
      }
      centre.hidden = !met; pending.hidden = !writing;
      if (writing) {
        place(pending, end, slots);
        pending.replaceChildren(...[0, 1].map(p => h('span', {class: 'meld-word' + (s.words[p] !== null ? ' sealed' : ''), style: {'--c': api.colors[p]}}, p === me && s.words[p] !== null ? s.words[p] : s.words[p] !== null ? 'sealed' : p === me ? 'you?' : api.names[p] + '?')));
      }
      const mine = s.words[me] !== null;
      input.hidden = go.hidden = !writing; input.disabled = go.disabled = mine;
      give.hidden = !writing || !!s.trail.length || s.words.some(w => w !== null);
      next.hidden = !met || !!s.over; next.textContent = s.round >= ROUNDS - 1 ? 'Finish the night' : 'Next round';
      const last2 = s.trail.at(-1);
      input.placeholder = mine ? 'Sealed' : last2 ? 'The middle word…' : 'Any word…';
      say.textContent = met ? (n === 1 ? 'First go. Are you sure you are two people?' : 'Same word. Lovely.') : s.over ? '' : mine ? `Your word is sealed until ${api.names[1 - me]} sends theirs.` : last2 ? `Between “${last2[0]}” and “${last2[1]}”` : 'You both type a word, then they open together.';
    }
    return {
      update(s) {
        last = s;
        const first = !seen, now = {len: s.trail.length, round: s.round, deny: s.deny.n, met: s.phase === 'met'};
        const focus = !first && (now.len !== seen.len || now.round !== seen.round);
        paint(s);
        if (first || focus) setTimeout(() => { if (!input.hidden && !input.disabled && matchMedia('(pointer:fine)').matches) input.focus({preventScroll: true}); }, 30);
        if (!first) {
          if (now.met && !seen.met) api.sfx('win'); else if (now.len > seen.len) api.sfx('pop');
          if (now.deny > seen.deny && s.deny.seat === me) { say.textContent = `“${s.deny.w}” has been said already. Try another.`; input.classList.remove('no'); void input.offsetWidth; input.classList.add('no'); api.sfx('bad'); input.focus({preventScroll: true}); }
        }
        seen = now;
      },
      frame() {}, destroy() {}
    };
  }
};

const R = (n, f) => Array.from({length: n}, (_, i) => f(i)).join('');
const BURST = `<svg viewBox="-60 -60 120 120">${R(12, i => `<path d="M0-${i % 2 ? 38 : 58}L4-14L-4-14Z" fill="#ffe3a3" transform="rotate(${i * 30})"/>`)}<circle r="22" fill="#fff4d0"/></svg>`;
// A clear night over two hills, one stargazer on each.
const gazer = (x, y, flip, coat) => `<g transform="translate(${x} ${y}) scale(${flip} 1)"><path d="M-24 40Q-22-6 0-6T24 40Z" fill="${coat}"/><circle cy="-20" r="17" fill="${coat}"/><path d="M-15-30l-3-18 16 9M15-30l3-18-16 9" fill="${coat}"/><path d="M30 40L52 6M62 40L52 6M52 40V6" stroke="#8d6b4a" stroke-width="4"/><path d="M28 12L80-22" stroke="#d8b98a" stroke-width="12" stroke-linecap="round"/><path d="M70-16L86-27" stroke="#f2b35b" stroke-width="17"/></g>`;
const SCENE = `<svg viewBox="0 0 1030 650" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="mlg" x2="0" y2="1"><stop stop-color="#06101f"/><stop offset=".65" stop-color="#10294a"/><stop offset="1" stop-color="#2b5566"/></linearGradient>
<radialGradient id="mlm"><stop stop-color="#fdf3d6" stop-opacity=".35"/><stop offset="1" stop-color="#fdf3d6" stop-opacity="0"/></radialGradient></defs>
<rect width="1030" height="650" fill="url(#mlg)"/>
<path d="M-40 420Q380 -30 1070 90" fill="none" stroke="#9fc6e0" stroke-width="90" opacity=".06"/>
${R(150, i => `<circle class="star" style="animation-delay:${-(i * .37) % 5}s" cx="${(i * 197.3) % 1030}" cy="${(i * 89.7) % 520}" r="${i % 17 === 0 ? 2.4 : i % 3 === 0 ? 1.4 : .8}" fill="#fdf6e3"/>`)}
<circle cx="940" cy="90" r="90" fill="url(#mlm)"/><path d="M936 56a35 35 0 1 1-30 52a30 30 0 0 0 30-52Z" fill="#fbeec6"/>
<path d="M0 560Q120 500 280 590T520 650H0Z" fill="#0a1a1d"/><path d="M1030 550Q900 490 750 585T510 650H1030Z" fill="#0a1a1d"/>
${gazer(70, 548, 1, '#ef7a5f')}${gazer(960, 540, -1, '#74c0dc')}
</svg>`;
const CSS = `.meld{position:relative;width:100%;height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto;color:#f6ead4}
.meld [hidden]{display:none!important}
.meld-scene{position:absolute;inset:0;overflow:hidden}.meld-scene svg{width:100%;height:100%}
.meld-scene .star{animation:meld-twinkle 5s ease-in-out infinite}@keyframes meld-twinkle{50%{opacity:.25}}
.meld-head{position:relative;display:flex;justify-content:space-between;align-items:center;gap:12px;width:min(900px,calc(100% - 24px));margin:10px auto 0;font-weight:600}
.meld-head>*{flex:1;margin:0}.meld-head h3{font:400 26px var(--disp);margin:0}.meld-head>p:nth-child(2){text-align:center;font:400 22px var(--disp);color:#ffe3a3}.meld-best{text-align:right}
.meld-stars{display:flex;gap:8px;margin-top:4px}.meld-stars i{width:18px;height:18px;background:#4d6480;clip-path:polygon(50% 0,63% 35%,100% 38%,71% 61%,81% 98%,50% 77%,19% 98%,29% 61%,0 38%,37% 35%)}
.meld-stars .now{background:#c9d8ea}.meld-stars .lit{background:#f2b35b}
.meld-trail{position:relative;width:min(900px,calc(100% - 16px));margin:8px auto}
.meld-lines,.meld-lines svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.meld-row{position:absolute;left:0;right:0;height:0}
.meld-word{position:absolute;top:0;transform:translateY(-50%);max-width:calc(50% - var(--x) + 14px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:4px 16px;border-radius:30px;background:#f6ead4;color:#14231d;font:400 clamp(17px,3.4cqh,22px)/1.3 var(--disp);box-shadow:0 0 0 3px var(--c),0 0 18px color-mix(in srgb,var(--c) 55%,transparent)}
.meld-word:first-child{right:calc(50% + var(--x) - 14px)}.meld-word:last-child{left:calc(50% + var(--x) - 14px)}
.meld-row.fresh .meld-word:first-child{animation:meld-left .7s cubic-bezier(.2,1.3,.4,1) both}.meld-row.fresh .meld-word:last-child{animation:meld-right .7s cubic-bezier(.2,1.3,.4,1) both}
@keyframes meld-left{from{transform:translate(-240px,-50%) scale(.6);opacity:0}}@keyframes meld-right{from{transform:translate(240px,-50%) scale(.6);opacity:0}}
.meld-row.given .meld-word{background:#cfe0ee}
.pending .meld-word{background:#0c1c30;color:#f6ead4;box-shadow:none;border:2px dashed var(--c);animation:meld-wait 2.4s ease-in-out infinite}
.pending .meld-word.sealed{background:var(--c);color:#14231d;border-style:solid;animation:none}
@keyframes meld-wait{50%{opacity:.55}}
.meld-centre{position:absolute;left:50%;transform:translate(-50%,-50%);display:grid;place-items:center;pointer-events:none}
.meld-centre>*{grid-area:1/1}.meld-burst svg{width:150px;height:150px;display:block;animation:meld-burst .9s cubic-bezier(.2,1.5,.4,1) both,meld-spin 24s linear .9s infinite}
@keyframes meld-burst{from{transform:scale(0) rotate(-120deg)}}@keyframes meld-spin{to{transform:rotate(360deg)}}
.meld-centre b{position:relative;white-space:nowrap;padding:8px 26px;border-radius:40px;background:#f2b35b;color:#2a1a06;font:400 34px var(--disp);box-shadow:0 8px 30px #000a;animation:rise .5s .35s both}
.meld-form{position:relative;width:min(900px,calc(100% - 16px));margin:0 auto 12px;text-align:center}
.meld-say{margin:0 0 8px;font-weight:600;font-size:17px;min-height:25px;text-shadow:0 2px 6px #000}
.meld-bar{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;min-height:52px}
.meld-bar .btn:not(.primary){background:#122c40;border-color:#74a0bd}
.meld-input{width:min(330px,100%);padding:11px 20px;border-radius:30px;border:3px solid #f2b35b;background:#f6ead4;color:#14231d;font:400 22px var(--disp);text-align:center}
.meld-input:disabled{opacity:.6;border-color:#8ba;}.meld-input::placeholder{color:#6b5c48}
.meld-input.no{animation:meld-no .4s}@keyframes meld-no{25%{transform:translateX(-12px)}50%{transform:translateX(9px)}75%{transform:translateX(-4px)}}
@container (max-width:600px){.meld-head{flex-wrap:wrap;gap:2px 8px}.meld-head h3{font-size:20px}.meld-head>p:nth-child(2){order:3;flex:1 0 100%;font-size:19px}.meld-word{padding:3px 9px;font-size:16px}.meld-input{width:220px;font-size:19px}.meld-bar .btn{font-size:16px;padding:10px 14px}}`;
