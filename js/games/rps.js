import {h, css} from '../kit.js';
const OPT = {r: 'Rock', p: 'Paper', s: 'Scissors'}, BEATS = {r: 's', p: 'r', s: 'p'};
const ART = {
  r: '<path d="M15 62 24 34 44 22l26 6 16 24-8 24-30 8-24-6Z" fill="#9aa3a8"/><path d="m24 34 24 12 22-18M48 46l4 36" fill="none" stroke="#6d767b" stroke-width="3"/>',
  p: '<path d="M22 12h40l18 18v58H22Z" fill="#fbf3e2"/><path d="M62 12v18h18" fill="#d9c9a5"/><path d="M32 42h36M32 54h36M32 66h24" stroke="#a8916a" stroke-width="3"/>',
  s: '<path d="m28 12 30 52M72 12 42 64" stroke="#cfd6da" stroke-width="9" stroke-linecap="round"/><g fill="none" stroke="#f2b35b" stroke-width="7"><circle cx="34" cy="76" r="12"/><circle cx="66" cy="76" r="12"/></g>'
};
const svg = k => `<svg viewBox="0 0 100 100">${ART[k]}</svg>`;
const CSS = `.rps{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4cqh;color:#f6ead4;font-size:3.4cqh}
.rps-row{display:flex;gap:4cqw;align-items:center}
.rps-hand{width:28cqh;height:32cqh;border-radius:16px;background:#0003;border:4px solid;display:flex;flex-direction:column;align-items:center;justify-content:center}
.rps-hand svg{width:22cqh;height:22cqh;animation:rps-pop .25s}
.rps-pick{width:22cqh;border:0;border-radius:18px;background:#24493c;color:#f6ead4;box-shadow:0 6px 0 #0006;padding:2cqh;cursor:pointer;font:inherit;transition:transform .15s}
.rps-pick svg{width:15cqh;height:15cqh;display:block;margin:auto;pointer-events:none}
.rps-pick:hover:enabled{transform:translateY(-5px)}.rps-pick.on{outline:4px solid #f2b35b}
@keyframes rps-pop{from{transform:scale(.4)}}
@media (prefers-reduced-motion:reduce){.rps *{animation:none!important;transition:none!important}}`;
export default {
  create() { return {pick: [null, null], phase: 'choose', wait: 0, score: [0, 0]}; },
  act(s, a, seat) {
    if (s.over || s.phase !== 'choose' || (seat !== 0 && seat !== 1) || a?.t !== 'pick' || !Object.hasOwn(OPT, a.v) || s.pick[seat]) return;
    s.pick[seat] = a.v;
    const [x, y] = s.pick;
    if (!x || !y) return;
    s.phase = 'reveal'; s.wait = 1.5;
    if (x !== y) s.score[BEATS[x] === y ? 0 : 1]++;
  },
  tick(s, dt, ctx) {
    if (s.over || s.phase !== 'reveal') return;
    s.wait = Math.max(0, s.wait - dt);
    if (s.wait) return;
    const w = s.score.findIndex(v => v >= 5);
    if (w >= 0) { s.over = {winner: w, text: `${ctx.names[1 - w]} is doing the dishes`}; return; }
    s.pick = [null, null]; s.phase = 'choose';
  },
  status(s, seat) { return s.phase === 'reveal' ? 'Reveal' : s.pick[seat] ? 'Waiting for your partner' : 'Choose in secret'; },
  mount(el, api) {
    css('rps', CSS);
    let last = '';
    const me = api.seat, order = [me, 1 - me];
    const hands = order.map(i => h('div', {class: 'rps-hand', style: {borderColor: api.colors[i]}}));
    const tally = h('div'), note = h('div');
    const btns = Object.entries(OPT).map(([v, name]) => [v, h('button', {class: 'rps-pick', 'data-secret': true, 'data-cur': 'rps-' + v, onclick: () => { api.send({t: 'pick', v}); api.sfx('tap'); }}, h('span', {html: svg(v)}), name)]);
    el.append(h('div', {class: 'rps'}, tally, h('div', {class: 'rps-row'}, hands[0], 'vs', hands[1]), note, h('div', {class: 'rps-row', 'data-secret': true}, btns.map(b => b[1]))));
    return {
      update(s) {
        const sig = JSON.stringify([s.pick, s.phase, s.score]);
        if (sig === last) return;
        last = sig;
        const show = s.phase === 'reveal';
        tally.textContent = `${api.names[me]} ${s.score[me]} : ${s.score[1 - me]} ${api.names[1 - me]}`;
        order.forEach((i, k) => {
          const v = s.pick[i];
          hands[k].innerHTML = v && (show || i === me) ? svg(v) : '';
          hands[k].append(v ? (show || i === me ? OPT[v] : 'Ready') : 'Thinking');
        });
        const [x, y] = s.pick;
        note.textContent = !show ? 'First to five' : x === y ? 'A tie' : `${api.names[BEATS[x] === y ? 0 : 1]} takes it`;
        if (show) api.sfx(x === y ? 'pop' : (BEATS[x] === y ? 0 : 1) === me ? 'good' : 'bad');
        for (const [v, b] of btns) { b.disabled = !!s.pick[me] || !!s.over; b.classList.toggle('on', s.pick[me] === v); }
      },
      frame() {}, destroy() {}
    };
  }
};
