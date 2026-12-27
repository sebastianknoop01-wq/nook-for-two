import {h, css} from '../kit.js';
import {backdrop, move, still} from '../art2d.js';
const OPT = {r: 'Rock', p: 'Paper', s: 'Scissors'}, BEATS = {r: 's', p: 'r', s: 'p'};
// Hands seen from the side, pointing right. Each part is a fat rounded line: [x1, y1, x2, y2, width].
const SKIN = '#f0b78e', LINE = '#4a2a22';
const POSE = {
  r: {back: [[204, 68, 234, 70, 25], [208, 91, 243, 92, 25], [207, 115, 239, 115, 25], [202, 136, 225, 135, 21]], front: [[162, 126, 214, 108, 27]]},
  p: {back: [[168, 70, 216, 32, 25], [200, 68, 292, 55, 23], [205, 91, 308, 86, 24], [205, 114, 300, 119, 23], [200, 135, 276, 146, 20]], front: []},
  s: {back: [[202, 74, 304, 36, 25], [208, 94, 312, 112, 25], [200, 118, 226, 120, 23], [194, 136, 214, 138, 21]], front: [[160, 124, 208, 112, 26]]}
};
const bar = ([x1, y1, x2, y2, w], c, extra = 0) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w + extra}" stroke-linecap="round" fill="none"/>`;
function hand(k, sleeve, arm = true) {
  const {back, front} = POSE[k], palm = (c, sw) => `<rect x="126" y="56" width="92" height="88" rx="34" fill="${SKIN}" stroke="${c}" stroke-width="${sw}"/>`;
  return `<svg viewBox="${arm ? '0 0 330 180' : '96 8 236 164'}" preserveAspectRatio="${arm ? 'xMinYMid' : 'xMidYMid'} meet" style="overflow:visible" aria-hidden="true">`
    + palm(LINE, 7) + back.map(b => bar(b, LINE, 7)).join('') + palm('none', 0) + back.map(b => bar(b, SKIN)).join('')
    + front.map(b => bar(b, LINE, 7) + bar(b, SKIN)).join('')
    + `<path d="M150 82q14 16 6 38" stroke="#c98a68" stroke-width="4" fill="none" stroke-linecap="round"/>`
    + `<rect x="${arm ? -700 : 92}" y="54" width="${arm ? 810 : 30}" height="92" fill="${sleeve}" stroke="${LINE}" stroke-width="4"/>`
    + (arm ? `<path d="M-700 122H104v22H-700Z" fill="#0003"/><path d="M-700 66H104" stroke="#fff4" stroke-width="7"/>` : '')
    + `<rect x="104" y="46" width="34" height="108" rx="12" fill="${sleeve}" stroke="${LINE}" stroke-width="4"/><path d="M116 52v96M126 52v96" stroke="#0004" stroke-width="3"/><circle cx="110" cy="132" r="5" fill="#fff8ea"/></svg>`;
}
const BACK = (() => {
  let s = '<rect width="1000" height="640" fill="#274a45"/>';
  for (let y = 0; y < 440; y += 56) for (let x = (y / 56 % 2) * -48; x < 1000; x += 96) s += `<rect x="${x + 2}" y="${y + 2}" width="92" height="52" rx="5" fill="${(x * 7 + y * 3) % 5 ? '#2d554e' : '#325e56'}"/><rect x="${x + 8}" y="${y + 6}" width="60" height="4" rx="2" fill="#fff" opacity=".07"/>`;
  s += '<g transform="translate(604 34) scale(.82)"><rect width="204" height="150" rx="96" fill="#0e1b38" stroke="#caa06a" stroke-width="12"/><path d="M102 6v144M6 82h192" stroke="#caa06a" stroke-width="7"/><circle cx="148" cy="46" r="18" fill="#ffe7a3"/><circle cx="157" cy="41" r="16" fill="#0e1b38"/><g fill="#fff8e0"><circle cx="46" cy="44" r="3"/><circle cx="68" cy="66" r="2"/><circle cx="42" cy="118" r="2.5"/><circle cx="160" cy="112" r="2"/><circle cx="130" cy="128" r="3"/></g></g>';
  s += '<path d="M0 430h1000v210H0Z" fill="#8a5a36"/><path d="M0 430h1000v12H0Z" fill="#b9814f"/><path d="M0 500h1000M0 575h1000M260 442v58M700 500v75M420 575v65" stroke="#6b4327" stroke-width="4"/><ellipse cx="500" cy="470" rx="380" ry="120" fill="#ffd97a" opacity=".12"/>';
  // the washing-up nobody wants to do
  s += '<g transform="translate(36 560)"><ellipse cx="60" cy="44" rx="86" ry="14" fill="#0004"/>' + [30, 16, 2, -12].map((y, i) => `<ellipse cx="${60 + (i % 2) * 8}" cy="${y}" rx="${66 - i * 3}" ry="13" fill="#f6ead4" stroke="#8fa6b0" stroke-width="3"/>`).join('') + '<path d="M82-20 140-62" stroke="#cfd6da" stroke-width="9" stroke-linecap="round"/><circle cx="34" cy="-22" r="12" fill="#dff3ff" opacity=".8"/><circle cx="56" cy="-32" r="8" fill="#dff3ff" opacity=".7"/></g>';
  return s;
})();
const CSS = `.rps{position:relative;width:100cqw;height:100cqh;overflow:hidden;color:#f6ead4}
.rps-in{position:relative;z-index:1;height:100%;display:flex;flex-direction:column;padding:1.6cqh 14px 2cqh;gap:1cqh}
.rps-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.rps-board{background:linear-gradient(#a8713f,#865331);border:3px solid #d8a268;border-radius:14px;padding:8px 14px 10px;box-shadow:0 10px 18px #0008;min-width:0;text-align:center}
.rps-board b{display:block;font-size:18px;color:#fff8ea;text-shadow:0 2px 3px #0008;max-width:30cqw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rps-pegs{display:flex;gap:8px;margin-top:6px;justify-content:center}.rps-pegs i{flex:none;width:22px;height:22px;border-radius:50%;background:#3b2314;box-shadow:inset 0 3px 5px #000b}
.rps-pegs i.on{background:radial-gradient(circle at 35% 30%,#fff9 0 3px,transparent 4px),var(--c);box-shadow:0 4px 5px #0009,inset 0 -3px 4px #0005}
.rps-note{align-self:center;background:#f6ead4;color:#1a2a22;border-radius:99px;padding:8px 22px;font:400 clamp(19px,4cqh,28px)/1.2 var(--disp);text-align:center;box-shadow:0 8px 16px #0007}
.rps-arena{flex:1;min-height:0;position:relative}
.rps-side{position:absolute;top:0;bottom:0;width:46%;max-width:520px;display:flex;flex-direction:column;justify-content:center}.rps-side.l{left:-14px}.rps-side.r{right:-14px}
.rps-hand{height:min(78%,26cqw);filter:drop-shadow(0 16px 12px #0007)}.rps-hand svg{width:100%;height:100%}.rps-side.r .rps-hand{transform:scaleX(-1)}
.rps-label{align-self:flex-end;margin-right:4%;background:var(--c);color:#14231d;font-weight:800;font-size:19px;border-radius:99px;padding:3px 20px;box-shadow:0 6px 12px #0007}.rps-side.r .rps-label{align-self:flex-start;margin:0 0 0 4%}
.rps-vs{position:absolute;left:50%;top:42%;translate:-50% -50%;font:400 clamp(26px,7cqh,52px)/1 var(--disp);color:#ffd97a;text-shadow:0 4px 10px #000a}
.rps-picks{display:flex;justify-content:center;gap:clamp(10px,3cqw,30px)}
.rps-pick{width:clamp(100px,min(19cqw,26cqh),190px);border-radius:28px;background:linear-gradient(#fff8ea,#ecd6a8);color:#2a1a10;border:4px solid #fff;box-shadow:0 9px 0 #5a3820,0 16px 22px #0009;padding:8px 8px 6px;font-weight:800;font-size:18px;transition:transform .15s,filter .2s,box-shadow .2s}
.rps-pick>*{pointer-events:none}.rps-pick span{display:block;height:clamp(62px,15cqh,110px)}.rps-pick svg{width:100%;height:100%;display:block}
.rps-pick:hover:enabled{transform:translateY(-7px) rotate(-2deg)}.rps-pick:active:enabled{transform:translateY(5px);box-shadow:0 3px 0 #5a3820}
.rps-pick:disabled:not(.on){filter:brightness(.6) saturate(.6)}.rps-pick.on{background:linear-gradient(#ffe09a,#f2b35b);box-shadow:0 4px 0 #5a3820,0 0 34px #f2b35bcc;transform:translateY(5px)}
@container (max-width:600px){.rps-side{width:74%;top:auto;bottom:auto;height:46%}.rps-side.l{top:2%}.rps-side.r{bottom:2%}.rps-hand{height:min(80%,48cqw)}.rps-vs{top:52%;left:18%}.rps-pegs{gap:3px}.rps-pegs i{width:18px;height:18px}.rps-board{padding:6px 10px}}
@media (prefers-reduced-motion:reduce){.rps *{transition:none!important}}`;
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
  hush(s) { return !s.over && s.phase === 'choose'; },
  status(s, seat) { return s.phase === 'reveal' ? 'Reveal' : s.pick[seat] ? 'Waiting for your partner' : 'Choose in secret'; },
  mount(el, api) {
    css('rps', CSS);
    let last = '', was = null, timers = [], shown = ['r', 'r'];
    const me = api.seat, order = [me, 1 - me];
    const sides = order.map((i, k) => {
      const art = h('div', {class: 'rps-hand'}), inner = h('div', {style: {width: '100%', height: '100%'}}), label = h('div', {class: 'rps-label'});
      art.append(inner);
      let pose = '';
      return {i, art, label, el: h('div', {class: 'rps-side ' + (k ? 'r' : 'l'), style: {'--c': api.colors[i]}}, art, label), set(v) { if (pose !== v) inner.innerHTML = hand(pose = v, api.colors[i]); }, inner};
    });
    const boards = order.map(i => { const pegs = Array.from({length: 5}, () => h('i')); return {i, pegs, el: h('div', {class: 'rps-board', style: {'--c': api.colors[i]}}, h('b', {}, api.names[i]), h('div', {class: 'rps-pegs'}, pegs))}; });
    const note = h('div', {class: 'rps-note'});
    const btns = Object.entries(OPT).map(([v, name]) => [v, h('button', {class: 'rps-pick', 'data-secret': true, 'data-cur': 'rps-' + v, onclick: () => { api.send({t: 'pick', v}); api.sfx('tap'); }}, h('span', {html: hand(v, api.colors[me], false)}), name)]);
    const root = h('div', {class: 'rps'}, backdrop(BACK), h('div', {class: 'rps-in'}, h('div', {class: 'rps-top'}, boards[0].el, note, boards[1].el), h('div', {class: 'rps-arena'}, sides[0].el, h('div', {class: 'rps-vs'}, 'vs'), sides[1].el), h('div', {class: 'rps-picks', 'data-secret': true}, btns.map(b => b[1]))));
    el.append(root);
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const pegs = score => boards.forEach(b => b.pegs.forEach((p, n) => { const on = n < score[b.i]; if (on && !p.classList.contains('on') && last) move(p, [{transform: 'translateY(-60px) scale(2)'}, {transform: 'none'}], {duration: 350}); p.classList.toggle('on', on); }));
    function result(x, y, score) {
      const win = x === y ? -1 : BEATS[x] === y ? 0 : 1;
      sides.forEach((q, k) => {
        q.set(shown[q.i]); q.label.textContent = OPT[shown[q.i]]; q.label.style.display = '';
        const away = k ? 1 : -1;
        if (win >= 0 && q.i !== win) move(q.art, [{translate: '0 0', rotate: '0deg'}, {translate: `${away * 46}px 0`, rotate: `${away * 13}deg`, offset: .25}, {translate: `${away * 22}px 0`, rotate: `${away * 6}deg`, offset: .7}, {translate: '0 0', rotate: '0deg'}], {duration: 800});
        else if (win >= 0) move(q.art, [{scale: '1'}, {scale: '1.14', translate: `${-away * 26}px 0`, offset: .3}, {scale: '1'}], {duration: 600});
      });
      note.textContent = win < 0 ? 'A tie' : `${api.names[win]} takes it`;
      pegs(score);
      api.sfx(win < 0 ? 'pop' : win === me ? 'good' : 'bad');
    }
    return {
      update(s) {
        const sig = JSON.stringify([s.pick, s.phase, s.score]);
        for (const [v, b] of btns) { b.disabled = !!s.pick[me] || !!s.over || s.phase !== 'choose'; b.classList.toggle('on', s.pick[me] === v); }
        if (sig === last) return;
        const first = !last; last = sig;
        const show = s.phase === 'reveal';
        timers.forEach(clearTimeout); timers = [];
        if (show) {
          shown = [...s.pick];
          const [x, y] = s.pick, score = [...s.score];
          if (first || still()) result(x, y, score);
          else {
            note.textContent = 'Here goes'; api.sfx('tick');
            sides.forEach((q, k) => { q.set('r'); q.label.style.display = 'none'; move(q.art, [...Array(7)].map((_, n) => ({translate: n % 2 ? '0 -34px' : '0 6px', rotate: n % 2 ? `${k ? 9 : -9}deg` : '0deg'})), {duration: 600, easing: 'ease-in-out'}); });
            later(() => api.sfx('tick'), 200); later(() => api.sfx('tick'), 400);
            later(() => result(x, y, score), 600);
          }
        } else {
          // After a round the hands stay as they landed until somebody chooses again.
          const fresh = !s.pick[0] && !s.pick[1];
          if (!fresh || was !== 'reveal') {
            sides.forEach(q => {
              const v = s.pick[q.i], mine = q.i === me;
              q.set(v && mine ? v : 'r'); q.label.style.display = '';
              q.label.textContent = v ? (mine ? OPT[v] : 'Ready') : 'Thinking';
              if (v && !first) move(q.art, [{translate: '0 0'}, {translate: '0 -22px'}, {translate: '0 0'}], {duration: 300});
            });
            note.textContent = 'First to five';
          }
          pegs(s.score);
        }
        was = s.phase === 'reveal' || (!s.pick[0] && !s.pick[1] && was === 'reveal') ? 'reveal' : 'choose';
      },
      frame() {}, destroy() { timers.forEach(clearTimeout); }
    };
  }
};
