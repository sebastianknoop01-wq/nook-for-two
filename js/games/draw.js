import {h, css, canvas, shuffle, isInt, cleanText, section} from '../kit.js';
import {backdrop, burst, move} from '../art2d.js';
export const WORDS = 'hedgehog,umbrella,pancakes,lighthouse,snowman,volcano,octopus,bathtub,dragon,sandcastle,penguin,guitar,cactus,rocket,spaghetti,pirate,rainbow,scarecrow,campfire,mermaid,skateboard,toothbrush,windmill,dinosaur,butterfly,treasure map,hot air balloon,ice cream,roller coaster,traffic jam,love letter,sleepwalking,bad haircut,first kiss,wet dog,burnt toast,angry goose,moon landing,shy ghost,cat in a box,flat tyre,brain freeze,alarm clock,blanket fort,tug of war,falling asleep,magic carpet,sneezing,sunburn,juggling,jellyfish,chimney,accordion,tornado,unicorn,vampire,beehive,trampoline,submarine,astronaut'.split(',');
const norm = t => t.toLowerCase().replace(/[^a-z]/g, ''), INK = ['#17211e', '#d9533c', '#3f8dab', '#f2b35b', '#4f8f4d', '#8a5a36', '#c65f93', '#fffaf0'], TURNS = 6;
const deal = (s, rand) => { const p = s.pool.splice(0, 3); s.choices = p; s.phase = 'choose'; s.word = ''; s.strokes = []; s.guesses = []; s.left = 60; s.clock = 0; s.hit = false; };
const BACK = (() => {
  let s = '<rect width="1000" height="640" fill="#31506a"/>';
  for (let x = 0; x < 1000; x += 40) s += `<path d="M${x} 0v460" stroke="#385a76" stroke-width="14"/>`;
  s += '<path d="M0 430h1000v210H0Z" fill="#9a6a40"/><path d="M0 430h1000v12H0Z" fill="#c4915c"/><path d="M0 500h1000M0 570h1000M180 442v58M620 500v70M330 570v70M840 570v70" stroke="#7a5030" stroke-width="4"/>';
  for (const [x, y, c, r] of [[90, 600, '#d9533c', 26], [128, 614, '#d9533c', 9], [930, 596, '#3f8dab', 22], [898, 618, '#f2b35b', 13], [520, 624, '#4f8f4d', 10], [70, 462, '#c65f93', 11]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".85"/><circle cx="${x + r}" cy="${y - r * .6}" r="${r * .22}" fill="${c}"/>`;
  s += '<g transform="rotate(-14 210 604)"><rect x="140" y="598" width="150" height="12" fill="#f2b33b"/><path d="m290 598 26 6-26 6Z" fill="#f3cfa0"/><path d="m308 602 8 2-8 2Z" fill="#333"/><rect x="128" y="598" width="14" height="12" fill="#ef7a5f"/></g>';
  return s + '<ellipse cx="380" cy="180" rx="520" ry="360" fill="#ffe3a8" opacity=".1"/>';
})();
// A wandering brush mark, drawn at the width it will paint.
const mark = w => `<svg viewBox="0 0 60 34" aria-hidden="true"><path d="M13 22q9-16 17-6t17-4" fill="none" stroke="currentColor" stroke-width="${Math.min(17, w * .75)}" stroke-linecap="round"/></svg>`;
const NAMES = ['Black', 'Red', 'Blue', 'Yellow', 'Green', 'Brown', 'Pink', 'Eraser'];
const CSS = `.draw{position:relative;width:100cqw;height:100cqh;overflow:hidden;color:#f6ead4}
.draw-in{position:relative;z-index:1;height:100%;display:flex;align-items:center;justify-content:center;gap:clamp(10px,2cqw,24px);padding:8px}
.draw-easel{position:relative;flex:none;padding:14px;border-radius:12px;background:linear-gradient(#b98251,#8a5a32);box-shadow:0 20px 34px #000a,inset 0 2px 0 #fff4}
.draw-easel::after{content:"";position:absolute;left:-12px;right:-12px;bottom:-12px;height:16px;border-radius:5px;background:linear-gradient(#c99460,#7c4f2b);box-shadow:0 10px 16px #0008}
.draw-paper{position:relative;box-shadow:0 1px 0 #d9cdb0,0 3px 0 #fffaf0,0 4px 0 #cbbf9f,0 6px 10px #0007}
.draw canvas.fit{width:min(calc(97cqw - 320px),calc((100cqh - 76px)*1.6));background:#fffaf0;cursor:crosshair;border-radius:3px}
.draw-clip{position:absolute;top:-24px;width:46px;height:42px;border-radius:8px 8px 4px 4px;background:linear-gradient(90deg,#8d969c,#e7ecef 45%,#7d868c);box-shadow:0 5px 8px #0008;z-index:3;pointer-events:none}.draw-clip::after{content:"";position:absolute;left:11px;top:6px;width:24px;height:11px;border-radius:12px;border:3px solid #6a7278}
.draw-side{width:250px;flex:none;align-self:stretch;display:flex;flex-direction:column;justify-content:center;gap:1.5cqh;min-height:0;background:linear-gradient(#f6ead4,#e8d5ac);color:#1a2a22;border-radius:18px;padding:12px 14px;box-shadow:0 18px 30px #000a;border:5px solid #8a5a32}
.draw-clock{display:flex;align-items:flex-end;justify-content:center;gap:16px}
.draw-candle{position:relative;width:30px;height:clamp(56px,12cqh,86px);flex:none}
.draw-wax{position:absolute;left:4px;right:4px;bottom:6px;height:calc(8px + (100% - 32px) * var(--left));border-radius:5px 5px 2px 2px;background:linear-gradient(90deg,#e8604a,#f7907c 40%,#c4453a);transition:height .9s linear}
.draw-wax::before{content:"";position:absolute;left:10px;top:-6px;width:2px;height:7px;background:#3a2418}
.draw-flame{position:absolute;left:3px;top:-27px;width:16px;height:22px;margin-left:0;border-radius:50% 50% 50% 50%/65% 65% 35% 35%;background:radial-gradient(ellipse at 50% 70%,#fff7c0 0 28%,#ffc23c 55%,#f0762c);box-shadow:0 0 18px 6px #ffc23c88;animation:draw-flicker .5s ease-in-out infinite alternate}
.draw-dish{position:absolute;left:-4px;right:-4px;bottom:0;height:8px;border-radius:3px 3px 12px 12px;background:#b98a2e}
.draw-clock.out .draw-flame{display:none}.draw .t{font:clamp(44px,9cqh,62px)/.9 var(--disp);font-variant-numeric:tabular-nums;min-width:2ch;color:#1a2a22}.draw-clock.low .t{color:#c4342b}
.draw .blank{font:400 24px/1.35 var(--disp);letter-spacing:.14em;text-align:center;overflow-wrap:anywhere;min-height:32px}
.draw-small{font-size:16px;font-weight:600;text-align:center}
.draw .inks{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.draw-pot{position:relative;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 36% 30%,#fff9 0 8%,transparent 16%),radial-gradient(circle,var(--c) 0 58%,#0005 60%,transparent 63%),linear-gradient(135deg,#fff,#aab4ba);box-shadow:0 5px 0 #8c979d,0 8px 10px #0006;transition:translate .15s}
.draw-pot:hover{translate:0 -3px}.draw-pot.on{outline:4px solid #e0862c;outline-offset:2px;translate:0 -3px}
.draw-pot.rubber{background:linear-gradient(135deg,#fff 0 40%,#f59ab5 40%);border-radius:12px;box-shadow:0 5px 0 #c96f8c,0 8px 10px #0006}
.draw .brushes,.draw .acts{display:grid;gap:8px;grid-template-columns:repeat(3,1fr)}.draw .acts{grid-template-columns:1fr 1fr}
.draw-brush{background:#fffaf0;border:2px solid #cbb48a;border-radius:12px;padding:2px 4px 3px;font-weight:700;font-size:16px;color:#1a2a22;line-height:1.1}.draw-brush>*{display:block;pointer-events:none}.draw-brush svg{width:100%;height:clamp(20px,4.5cqh,30px)}
.draw-brush.on{background:#ffd98a;border-color:#8a5a32;box-shadow:0 0 0 2px #8a5a32}
.draw-side .btn{color:#f6ead4}
.draw-side input.text{width:100%;background:#fffaf0;color:#1a2a22;border:3px solid #8a5a32;font-size:18px}.draw-side input.text::placeholder{color:#7a6a55}
.draw .wrong{display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;min-height:clamp(60px,18cqh,120px)}
.draw .wrong span{background:#ffe77a;padding:3px 10px;font-size:16px;font-weight:600;box-shadow:0 3px 6px #0004;rotate:-2deg;overflow-wrap:anywhere}.draw .wrong span:nth-child(even){rotate:2deg;background:#bfe8f5}
.draw-pts{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}.draw-pts b{border-radius:99px;padding:1px 12px;font-size:16px;color:#14231d}
.draw .choose{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5cqh;background:#fffaf0ee;color:#1a2a22;border-radius:3px;text-align:center;padding:10px;z-index:2}
.draw .choose h3{font-size:clamp(24px,5.5cqh,40px)}.draw .choose p{font-size:18px;font-weight:600}
.draw .choose .row{display:flex;justify-content:center;flex-wrap:wrap;gap:16px}
.draw-word{font:400 clamp(20px,3.6cqh,26px) var(--disp);color:#fff8ea;text-shadow:0 2px 3px #0007;background:var(--c);padding:3cqh 24px;border-radius:46% 54% 48% 52%/58% 46% 54% 42%;box-shadow:0 8px 14px #0005,inset 0 4px 8px #fff4;transition:translate .15s,rotate .15s;min-width:150px}.draw-word:hover{translate:0 -5px;rotate:-3deg}
@keyframes draw-flicker{from{scale:1 1;rotate:-4deg}to{scale:.9 1.12;rotate:4deg}}
@container (max-width:600px){.draw-in{flex-direction:column;justify-content:flex-start;gap:20px;padding:30px 6px 6px;overflow:auto}.draw-easel{padding:8px}.draw canvas.fit{width:calc(100cqw - 40px)}.draw-side{width:calc(100cqw - 16px);align-self:center;justify-content:flex-start;gap:8px;padding:10px}.draw .inks{grid-template-columns:repeat(8,1fr);gap:6px}.draw-candle{height:46px}.draw .t{font-size:40px}.draw .wrong{min-height:40px}.draw .choose{gap:8px}.draw .choose .row{gap:6px}.draw-word{min-width:0;padding:8px 14px;font-size:18px}.draw .choose h3{font-size:21px}}
@media (prefers-reduced-motion:reduce){.draw *{animation:none!important;transition:none!important}}`;
// Paper grain, laid over the paint so it looks soaked into the sheet.
function grain() {
  const el = document.createElement('canvas'); el.width = 800; el.height = 500;
  const g = el.getContext('2d'); let n = 11; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { g.fillStyle = i % 3 ? 'rgba(120,96,60,.09)' : 'rgba(255,255,255,.5)'; g.fillRect(rnd() * 800, rnd() * 500, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
  g.strokeStyle = 'rgba(130,105,70,.1)'; g.lineWidth = .7;
  for (let i = 0; i < 700; i++) { const x = rnd() * 800, y = rnd() * 500; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd() * 12 - 6, y + rnd() * 12 - 6, x + rnd() * 20 - 10, y + rnd() * 8 - 4); g.stroke(); }
  return el;
}
export default {
  create({rand, first}) { const s = {pool: shuffle(WORDS, rand).slice(0, TURNS * 3), turn: 0, artist: first, pts: [0, 0]}; deal(s); return s; },
  act(s, a, seat) {
    const art = seat === s.artist;
    if (a.k === 'word' && art && s.phase === 'choose' && isInt(a.i, 0, 2)) { s.word = s.choices[a.i]; s.phase = 'draw'; }
    else if (s.phase === 'draw' && art) {
      if (a.k === 'stroke' && isInt(a.c, 0, INK.length - 1) && [4, 10, 24].includes(a.w) && Array.isArray(a.p) && a.p.length >= 2 && a.p.length <= 1200 && a.p.length % 2 === 0 && a.p.every(v => isInt(v, -50, 900)) && s.strokes.length < 250) s.strokes.push({c: a.c, w: a.w, p: a.p});
      else if (a.k === 'undo') s.strokes.pop(); else if (a.k === 'clear') s.strokes = [];
    } else if (a.k === 'guess' && s.phase === 'draw' && !art) {
      const t = cleanText(a.t, 40); if (!t) return;
      if (norm(t) === norm(s.word)) { s.hit = true; s.pts[seat] += 40 + s.left; s.pts[s.artist] += 20 + Math.round(s.left / 2); s.phase = 'show'; } else s.guesses = [...s.guesses, t].slice(-7);
    } else if (a.k === 'next' && s.phase === 'show') {
      if (++s.turn >= TURNS) { const [x, y] = s.pts; s.over = {winner: x === y ? 'draw' : x > y ? 0 : 1, text: `${x} to ${y}. Frame the best one.`}; } else { s.artist = 1 - s.artist; deal(s); }
    }
  },
  tick(s, dt) { if (s.phase !== 'draw') return; s.clock += dt; if (s.clock >= 1) { s.clock -= 1; if (--s.left <= 0) s.phase = 'show'; } },
  status: (s, seat, n) => s.phase === 'choose' ? (s.artist === seat ? 'Choose a word' : `${n[s.artist]} is choosing a word`) : s.phase === 'draw' ? (s.artist === seat ? `Draw: ${s.word}` : `${n[s.artist]} is drawing`) : '',
  mount(el, api) {
    css('draw', CSS);
    const paper = h('div', {class: 'draw-paper'}), side = h('div', {class: 'draw-side'}), over = h('div');
    const root = h('div', {class: 'draw'}, backdrop(BACK), h('div', {class: 'draw-in'}, h('div', {class: 'draw-easel'}, h('i', {class: 'draw-clip', style: {left: '18%'}}), h('i', {class: 'draw-clip', style: {right: '18%'}}), paper), side));
    el.append(root);
    const cv = canvas(paper, 800, 500), tooth = grain(); paper.append(over);
    const dSide = section(side), dOver = section(over); let S = null, ink = 0, wide = 10, live = null, ghost = null, sent = 0, lastLeft = 60, heard = 0;
    // Curves through the middle of each pair of points, so quick lines stay round.
    const line = (g, k) => {
      const p = k.p, n = p.length; g.strokeStyle = INK[k.c]; g.lineWidth = k.w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]);
      if (n === 2) g.lineTo(p[0] + .1, p[1]);
      for (let i = 2; i < n - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
      if (n > 2) g.lineTo(p[n - 2], p[n - 1]);
      g.stroke();
    };
    const canDraw = () => S && S.phase === 'draw' && S.artist === api.seat;
    const pt = e => { const p = cv.pos(e); return [Math.round(Math.max(-40, Math.min(840, p.x))), Math.round(Math.max(-40, Math.min(540, p.y)))]; };
    const finish = () => { if (!live) return; api.send({k: 'stroke', ...live}); pending.push(live); live = null; api.signal(null); }; let pending = [], count = 0;
    cv.el.addEventListener('pointerdown', e => { if (!canDraw()) return; try { cv.el.setPointerCapture(e.pointerId); } catch {} live = {c: ink, w: wide, p: pt(e)}; });
    cv.el.addEventListener('pointermove', e => { if (!live) return; live.p.push(...pt(e)); if (live.p.length > 1100) { const p = live.p.slice(-2); finish(); live = {c: ink, w: wide, p}; } if (performance.now() - sent > 45) { sent = performance.now(); api.signal(live); } });
    cv.el.addEventListener('pointerup', finish); cv.el.addEventListener('pointercancel', finish);
    api.onSignal(d => { ghost = d && Array.isArray(d.p) && INK[d.c] ? d : null; });
    const tools = () => { side.querySelectorAll('.draw-pot').forEach((b, i) => b.classList.toggle('on', i === ink)); side.querySelectorAll('.draw-brush').forEach((b, i) => b.classList.toggle('on', [4, 10, 24][i] === wide)); side.style.setProperty('--ink', INK[ink]); };
    const candle = () => h('div', {class: 'draw-clock'}, h('div', {class: 'draw-candle'}, h('div', {class: 'draw-wax'}, h('i', {class: 'draw-flame'})), h('i', {class: 'draw-dish'})), h('div', {class: 't'}));
    return {
      update(s) {
        if (s.strokes.length !== count || s.phase !== 'draw') { pending = []; if (s.strokes.length > count) ghost = null; count = s.strokes.length; }
        S = s; const me = s.artist === api.seat; if (s.left <= 10 && s.left !== lastLeft && s.phase === 'draw') api.sfx('tick'); lastLeft = s.left;
        dOver([s.phase, s.turn], () => {
          over.className = s.phase === 'draw' ? '' : 'choose';
          if (s.phase === 'choose') {
            api.sfx('pop');
            return me ? [h('h3', {}, 'What will you draw?'), h('div', {class: 'row', 'data-secret': true}, s.choices.map((w, i) => h('button', {class: 'draw-word', 'data-cur': 'w' + i, style: {'--c': ['#c4533f', '#31799a', '#4f8445'][i]}, onclick: () => api.send({k: 'word', i})}, w)))] : [h('h3', {}, `${api.names[s.artist]} is choosing…`), h('p', {}, 'Get ready to guess.')];
          }
          if (s.phase === 'show') { api.sfx(s.hit ? 'good' : 'bad'); if (s.hit) setTimeout(() => root.isConnected && burst(root, 40, 45, INK.slice(1, 7), 60), 100); return [h('p', {}, s.hit ? 'Got it!' : 'Time is up. It was'), h('h3', {style: {fontSize: '44px'}}, s.word), h('button', {class: 'btn primary big', 'data-cur': 'next', onclick: () => api.send({k: 'next'})}, s.turn === TURNS - 1 ? 'See the result' : 'Next drawing')]; }
          return null;
        });
        dSide([s.phase === 'draw', s.turn, me], () => [candle(), h('div', {class: 'blank'}), h('div', {class: 'draw-small'}, `Drawing ${s.turn + 1} of ${TURNS}`), me ? [
          h('div', {class: 'inks'}, INK.map((c, i) => h('button', {class: 'draw-pot' + (i === 7 ? ' rubber' : ''), style: {'--c': c}, title: NAMES[i], 'aria-label': i === 7 ? 'Eraser' : 'Colour ' + (i + 1), onclick: () => { ink = i; tools(); }}))),
          h('div', {class: 'brushes'}, [[4, 'Fine'], [10, 'Mid'], [24, 'Fat']].map(([w, n]) => h('button', {class: 'draw-brush', onclick: () => { wide = w; tools(); }}, h('span', {html: mark(w)}), n))),
          h('div', {class: 'acts'}, h('button', {class: 'btn', onclick: () => api.send({k: 'undo'})}, 'Undo'), h('button', {class: 'btn', onclick: () => api.send({k: 'clear'})}, 'Clear'))]
          : [h('form', {onsubmit: e => { e.preventDefault(); const i = e.target.elements[0]; api.send({k: 'guess', t: i.value}); i.value = ''; }}, h('input', {class: 'text', placeholder: 'Your guess', maxlength: 40, 'aria-label': 'Your guess', autocomplete: 'off'})), h('div', {class: 'wrong'})], h('div', {class: 'draw-pts'}, [0, 1].map(p => h('b', {style: {background: api.colors[p]}})))]);
        if (me) tools();
        const clock = side.querySelector('.draw-clock'), left = s.phase === 'choose' ? 60 : s.left;
        clock.style.setProperty('--left', Math.max(0, left) / 60); clock.classList.toggle('low', s.phase === 'draw' && left <= 10); clock.classList.toggle('out', left <= 0);
        side.querySelector('.t').textContent = left;
        const wrong = side.querySelector('.wrong'), key = s.guesses.join('\n');
        if (wrong && wrong.dataset.key !== key) { wrong.dataset.key = key; wrong.replaceChildren(...s.guesses.map(t => h('span', {}, t))); if (s.guesses.length && heard === s.turn) move(wrong.lastChild, [{transform: 'translateY(-30px) scale(1.4)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 300}); }
        heard = s.turn;
        side.querySelectorAll('.draw-pts b').forEach((b, p) => { b.textContent = `${api.names[p]} ${s.pts[p]}`; });
        side.querySelector('.blank').textContent = s.phase === 'draw' ? (me ? s.word : [...s.word].map((c, i) => c === ' ' ? '\u00a0\u00a0' : s.left < 20 && i === 0 ? c : '_').join('')) : '';
      },
      frame(s) { const g = cv.begin(); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 800, 500); s.strokes.forEach(k => line(g, k)); if (s.phase === 'draw') { pending.forEach(k => line(g, k)); if (live) line(g, live); if (ghost) line(g, ghost); } g.drawImage(tooth, 0, 0); }
    };
  }
};
