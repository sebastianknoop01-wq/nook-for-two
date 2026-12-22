import {h, css, canvas, shuffle, isInt, cleanText, section} from '../kit.js';
export const WORDS = 'hedgehog,umbrella,pancakes,lighthouse,snowman,volcano,octopus,bathtub,dragon,sandcastle,penguin,guitar,cactus,rocket,spaghetti,pirate,rainbow,scarecrow,campfire,mermaid,skateboard,toothbrush,windmill,dinosaur,butterfly,treasure map,hot air balloon,ice cream,roller coaster,traffic jam,love letter,sleepwalking,bad haircut,first kiss,wet dog,burnt toast,angry goose,moon landing,shy ghost,cat in a box,flat tyre,brain freeze,alarm clock,blanket fort,tug of war,falling asleep,magic carpet,sneezing,sunburn,juggling,jellyfish,chimney,accordion,tornado,unicorn,vampire,beehive,trampoline,submarine,astronaut'.split(',');
const norm = t => t.toLowerCase().replace(/[^a-z]/g, ''), INK = ['#17211e', '#d9533c', '#3f8dab', '#f2b35b', '#4f8f4d', '#8a5a36', '#c65f93', '#fffaf0'], TURNS = 6;
const deal = (s, rand) => { const p = s.pool.splice(0, 3); s.choices = p; s.phase = 'choose'; s.word = ''; s.strokes = []; s.guesses = []; s.left = 60; s.clock = 0; s.hit = false; };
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
    css('draw', `.draw{display:grid;grid-template-columns:auto 220px;gap:16px;align-items:start}.draw .paper{position:relative}.draw canvas.fit{width:min(calc(97cqw - 240px),calc(80cqh*1.600));background:#fffaf0;cursor:crosshair}.draw .side{display:grid;gap:10px;align-content:start}.draw .t{font:52px/1 Gloock,serif;color:#f2b35b;font-variant-numeric:tabular-nums}.draw .blank{font-size:20px;letter-spacing:.2em;overflow-wrap:anywhere}
.draw .inks{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.draw .inks button{aspect-ratio:1;border-radius:50%;background:var(--c);border:3px solid #0004}.draw .inks .on{outline:3px solid #f6ead4}.draw .wrong{color:#b4c4b2;min-height:80px}.draw .choose{position:absolute;inset:0;display:grid;place-content:center;gap:12px;background:#12261fe8;border-radius:14px;text-align:center}.draw .row .on{background:#f6ead4;color:#1a2a22}`);
    const paper = h('div', {class: 'paper'}), side = h('div', {class: 'side'}), over = h('div'); el.append(h('div', {class: 'draw'}, paper, side)); const cv = canvas(paper, 800, 500); paper.append(over);
    const dSide = section(side), dOver = section(over); let S = null, ink = 0, wide = 10, live = null, ghost = null, sent = 0, lastLeft = 60;
    const line = (g, k) => { g.strokeStyle = g.fillStyle = INK[k.c]; g.lineWidth = k.w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(k.p[0], k.p[1]); if (k.p.length === 2) g.lineTo(k.p[0] + .1, k.p[1]); for (let i = 2; i < k.p.length; i += 2) g.lineTo(k.p[i], k.p[i + 1]); g.stroke(); };
    const canDraw = () => S && S.phase === 'draw' && S.artist === api.seat;
    const pt = e => { const p = cv.pos(e); return [Math.round(Math.max(-40, Math.min(840, p.x))), Math.round(Math.max(-40, Math.min(540, p.y)))]; };
    const finish = () => { if (!live) return; api.send({k: 'stroke', ...live}); pending.push(live); live = null; api.signal(null); }; let pending = [], count = 0;
    cv.el.addEventListener('pointerdown', e => { if (!canDraw()) return; cv.el.setPointerCapture(e.pointerId); live = {c: ink, w: wide, p: pt(e)}; });
    cv.el.addEventListener('pointermove', e => { if (!live) return; live.p.push(...pt(e)); if (live.p.length > 1100) { const p = live.p.slice(-2); finish(); live = {c: ink, w: wide, p}; } if (performance.now() - sent > 45) { sent = performance.now(); api.signal(live); } });
    cv.el.addEventListener('pointerup', finish); cv.el.addEventListener('pointercancel', finish);
    api.onSignal(d => { ghost = d && Array.isArray(d.p) && INK[d.c] ? d : null; });
    return {
      update(s) {
        if (s.strokes.length !== count || s.phase !== 'draw') { pending = []; if (s.strokes.length > count) ghost = null; count = s.strokes.length; }
        S = s; const me = s.artist === api.seat; if (s.left <= 10 && s.left !== lastLeft && s.phase === 'draw') api.sfx('tick'); lastLeft = s.left;
        dOver([s.phase, s.turn], () => { over.className = s.phase === 'draw' ? '' : 'choose'; if (s.phase === 'choose') { api.sfx('pop'); return me ? [h('h3', {}, 'What will you draw?'), h('div', {class: 'row', 'data-secret': true}, s.choices.map((w, i) => h('button', {class: 'btn primary', onclick: () => api.send({k: 'word', i})}, w)))] : h('h3', {}, `${api.names[s.artist]} is choosing…`); }
          if (s.phase === 'show') { api.sfx(s.hit ? 'good' : 'bad'); return [h('p', {}, s.hit ? 'Got it!' : 'Time is up. It was'), h('h3', {style: {fontSize: '40px'}}, s.word), h('div', {}, h('button', {class: 'btn primary', 'data-cur': 'next', onclick: () => api.send({k: 'next'})}, s.turn === TURNS - 1 ? 'See the result' : 'Next drawing'))]; } return null; });
        dSide([s.phase, s.turn, me, me && ink, me && wide], () => [h('div', {class: 't'}), h('div', {class: 'blank'}), h('div', {class: 'small'}, `Drawing ${s.turn + 1} of ${TURNS}`), me ? [h('div', {class: 'inks'}, INK.map((c, i) => h('button', {class: i === ink ? 'on' : '', style: {'--c': c}, 'aria-label': i === 7 ? 'Eraser' : 'Colour ' + (i + 1), onclick: () => { ink = i; this_(s); }}))), h('div', {class: 'row'}, [[4, 'Fine'], [10, 'Mid'], [24, 'Fat']].map(([w, n]) => h('button', {class: 'btn' + (w === wide ? ' on' : ''), onclick: () => { wide = w; this_(s); }}, n))), h('div', {class: 'row'}, h('button', {class: 'btn', onclick: () => api.send({k: 'undo'})}, 'Undo'), h('button', {class: 'btn', onclick: () => api.send({k: 'clear'})}, 'Clear'))]
          : h('form', {onsubmit: e => { e.preventDefault(); const i = e.target.elements[0]; api.send({k: 'guess', t: i.value}); i.value = ''; }}, h('input', {class: 'text', style: {width: '100%'}, placeholder: 'Your guess', maxlength: 40, 'aria-label': 'Your guess', autocomplete: 'off'})), h('div', {class: 'wrong'}), h('div', {class: 'small'}, h('span', {class: 'pts'}))]);
        side.querySelector('.t').textContent = s.left; side.querySelector('.wrong').textContent = s.guesses.join(', '); side.querySelector('.pts').textContent = `${api.names[0]} ${s.pts[0]}, ${api.names[1]} ${s.pts[1]}`;
        side.querySelector('.blank').textContent = s.phase === 'draw' ? (me ? s.word : [...s.word].map((c, i) => c === ' ' ? '\u00a0\u00a0' : s.left < 20 && i === 0 ? c : '_').join('')) : '';
      },
      frame(s) { const g = cv.begin(); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 800, 500); s.strokes.forEach(k => line(g, k)); if (s.phase === 'draw') { pending.forEach(k => line(g, k)); if (live) line(g, live); if (ghost) line(g, ghost); } }
    };
    function this_(s) { S = s; const me = true; side.querySelectorAll('.inks button').forEach((b, i) => b.classList.toggle('on', i === ink)); side.querySelectorAll('.row')[0].querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', [4, 10, 24][i] === wide)); return me; }
  }
};
