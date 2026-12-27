import {h, css, isInt, section} from '../kit.js';

export const MOODS = [['sweet', 'Sweet', 'Soft and warm', '#f2a7a0'], ['silly', 'Silly', 'Daft and loud', '#f2c14e'], ['flirty', 'Flirty', 'Romantic and cheeky', '#e2556f']];
export const TURNS = 10;
// A dare written as [text, seconds] comes with a timer.
export const CARDS = {
  sweet: {
    t: ['When did you last miss me so much you had to stop what you were doing?', 'What small thing do I do that you hope I never stop doing?', 'What was going through your head the first time we properly talked?', 'Which moment with me would you live again, just as it was?', 'What did you worry about early on that seems silly now?', 'What is something you are proud of me for but have not said yet?', 'What do you do when you miss me that I do not know about?', 'Which song makes you think of me, and why that one?', 'What is the first thing you want to do when we are in the same room again?', 'When do you feel most looked after by me?', 'What did you think of my home the first time you saw it, on screen or in person?', 'What ordinary day with me do you daydream about?', 'What have you learned from me without meaning to?', 'Which of my habits did you slowly grow to love?', 'What would you like us to still be doing when we are very old?'],
    d: ['Show me something you kept because it reminds you of us.', ['Look into the camera and hold my eye without speaking.', 30], ['Draw my face from memory, then hold it up.', 60], 'Tell me three things you like about how I look today.', 'Show me the view from your nearest window and describe it as if I were beside you.', ['Say as many reasons you like me as you can.', 30], 'Write a tiny note to me on paper, show it, and keep it to give me one day.', 'Hum a song that is ours until I guess it.', ['Describe our perfect day together, start to finish.', 60], 'Make the best heart shape you can using only things within reach.', 'Put on something that reminds you of me, or that you know I like.', 'Read me the last nice message I sent you in your best storyteller voice.', ['Hug a pillow and pretend it is me. Be convincing.', 20], 'Show me the photo of us you like best and tell me why.', ['Plan our next call: where you will sit, what we will eat, what we will do.', 45]]
  },
  silly: {
    t: ['What is the strangest thing you do when you are home alone?', 'What food would you defend in court, even though nobody likes it?', 'What is the most ridiculous thing you believed as a child?', 'Which animal would you be worst at looking after?', 'What word have you been saying wrong for far too long?', 'What is your most pointless talent?', 'What did you last laugh at that really was not that funny?', 'If your bed could talk, what would it complain about?', 'What is the worst haircut you have ever had, and whose idea was it?', 'Which chore do you pretend not to see?', 'What would your villain name be, and what is your petty crime?', 'What is the most dramatic way you have reacted to being hungry?', 'Which song do you only sing when nobody can hear?', 'What have you searched for online that you would struggle to explain?', 'What silly thing are you strangely competitive about?'],
    d: [['Act like a cat that wants attention until the timer ends.', 30], ['Give a weather forecast for your own room.', 30], 'Show me your most impressive wrong dance move.', ['Sell me the nearest object as if it will change my life.', 45], 'Speak like a pirate until your next turn.', ['Balance something soft on your head and tell me about your day.', 30], ['Make as many different animal noises as you can.', 20], 'Sing what you had for your last meal as an opera.', 'Build a hat out of whatever is nearby and wear it for one round.', ['Do your best impression of me getting out of bed.', 30], 'Show me the oddest thing in the drawer closest to you and invent its history.', ['Narrate yourself like a nature programme.', 45], ['Draw a potato with your other hand and give it a name.', 45], 'Pull your finest face and hold it while I take a picture in my head.', ['Name ten fruits while hopping on the spot, or sitting and clapping.', 25]]
  },
  flirty: {
    t: ['What did you first find attractive about me?', 'What do I do that makes you go a bit weak?', 'When did you first want to kiss me?', 'What outfit of mine could you happily look at all day?', 'What is your favourite thing about the way I kiss, or how you imagine it?', 'What have I said that you still replay when you cannot sleep?', 'Which part of my face do you look at most on our calls?', 'What would our first five minutes look like if I knocked on your door right now?', 'Have you ever dressed up for a call hoping I would notice? When?', 'What is the most romantic thing you secretly want me to do?', 'What nickname would you like to hear from me in a low voice?', 'What kind of date would make you completely give in to my charm?', 'When do you catch yourself staring at me?', 'What do you miss most about being close to someone you love?', 'How would you describe me to make someone jealous of you?'],
    d: [['Give me your best slow wink, then another.', 15], 'Blow me a kiss so good that I have to catch it.', ['Look at me the way you did when you first fancied me.', 20], 'Tell me your best chat-up line with a completely straight face.', ['Slow dance for me to a song you choose.', 45], 'Whisper something lovely, close to your microphone.', 'Write my name somewhere on your hand with a little heart and show me.', ['Describe how you would greet me at the airport.', 45], 'Put on your best going-out look: hair, jacket, anything. Then strike a pose.', ['Flirt with me as if we have only just met.', 45], 'Kiss your own palm and press it to the screen. I will do the same.', ['Pay me compliments without repeating yourself.', 30], 'Show me your most charming smile and say why I am lucky.', ['Make up a short love poem with my name in it.', 60], 'Lean in close, say nothing, and let me be the one who blushes.']
  }
};
export const card = s => { const c = CARDS[MOODS[s.mood][0]][s.card.type][s.card.i]; return Array.isArray(c) ? {text: c[0], secs: c[1]} : {text: c, secs: 0}; };
function draw(s, type, ctx) {
  const n = CARDS[MOODS[s.mood][0]][type].length;
  if (s.used[type].length >= n) s.used[type] = [];
  const left = Array.from({length: n}, (_, i) => i).filter(i => !s.used[type].includes(i)), i = left[Math.floor(ctx.rand() * left.length)];
  s.used[type].push(i); s.card = {type, i}; s.left = null;
}

export default {
  create: ({rand, first}) => { const who = rand() < .5 ? first : 1 - first; return {phase: 'mood', picks: [null, null], mood: null, who, turn: null, spins: 0, turns: 0, pts: [0, 0], skips: [1, 1], used: {t: [], d: []}, card: null, left: null, last: null}; },
  act(s, a, seat, ctx) {
    if (s.over || (seat !== 0 && seat !== 1) || !a) return;
    if (a.k === 'mood') {
      if (s.phase !== 'mood' || !isInt(a.v, 0, 2)) return;
      s.picks[seat] = a.v;
      if (s.picks[1 - seat] === a.v || ctx.solo === seat) { s.mood = a.v; s.phase = 'spin'; s.turn = s.who; }
    } else if (a.k === 'spin') {
      if (s.phase === 'spin') { s.phase = 'choose'; s.spins++; }
    } else if (a.k === 'choose') {
      if (s.phase === 'choose' && seat === s.who && (a.v === 't' || a.v === 'd')) { draw(s, a.v, ctx); s.phase = 'card'; }
    } else if (a.k === 'skip') {
      if (s.phase === 'card' && seat === s.who && s.skips[seat] > 0) { s.skips[seat]--; draw(s, s.card.type, ctx); }
    } else if (a.k === 'timer') {
      if (s.phase === 'card' && card(s).secs && !s.left) s.left = card(s).secs;
    } else if (a.k === 'done') {
      if (s.phase === 'card' && seat === s.who) { s.phase = 'confirm'; s.turn = 1 - s.who; s.left = null; }
    } else if (a.k === 'ok') {
      // Only the partner can say it happened.
      if ((s.phase !== 'card' && s.phase !== 'confirm') || seat === s.who || typeof a.v !== 'boolean') return;
      const got = a.v ? (s.card.type === 'd' ? 2 : 1) : 0;
      s.pts[s.who] += got; s.turns++; s.last = {seat: s.who, got}; s.card = null; s.left = null;
      if (s.turns >= TURNS) {
        const [x, y] = s.pts;
        s.over = {winner: x === y ? 'draw' : x > y ? 0 : 1, text: `${ctx.names[0]} ${x}, ${ctx.names[1]} ${y}. To finish, say one thing you loved about tonight and blow each other a goodnight kiss.`};
      } else { s.who = 1 - s.who; s.turn = s.who; s.phase = 'spin'; }
    }
  },
  tick(s, dt) { if (!s.over && s.left > 0) s.left = Math.max(0, Math.round((s.left - dt) * 1000) / 1000); },
  status(s, seat, names) {
    const mine = s.who === seat, n = names[s.who];
    if (s.phase === 'mood') return s.picks[seat] === null ? 'Choose a mood together' : s.picks[1 - seat] === null ? `Waiting for ${names[1 - seat]}` : 'Settle on the same mood';
    if (s.phase === 'spin') return 'Spin the bottle';
    if (s.phase === 'choose') return mine ? 'Truth or dare?' : `${n} is choosing`;
    if (s.phase === 'confirm') return mine ? `Waiting for ${names[1 - seat]} to agree` : `Did ${n} do it?`;
    return mine ? 'Your go' : `${n}’s go`;
  },
  mount(el, api) {
    css('dare', CSS);
    const me = api.seat, order = [me, 1 - me].sort();
    let seen = null, timers = [];
    const seats = order.map(p => {
      const name = h('b'), pts = h('strong'), skip = h('span');
      return {p, name, pts, skip, el: h('div', {class: 'dare-seat p' + p, style: {'--c': api.colors[p]}}, name, pts, skip)};
    });
    const candles = Array.from({length: TURNS}, () => h('i'));
    const bottle = h('div', {class: 'dare-bottle', html: BOTTLE});
    const table = h('button', {class: 'dare-table', 'data-cur': 'bottle', 'aria-label': 'spin the bottle', onclick: e => { e.currentTarget.blur(); api.send({k: 'spin'}); }}, h('span', {class: 'dare-wood'}), bottle);
    const panel = h('div', {class: 'dare-panel'}), show = section(panel);
    const clock = h('div', {class: 'dare-clock'});
    const root = h('div', {class: 'dare'}, h('div', {class: 'dare-scene', html: SCENE}), h('div', {class: 'dare-candles', 'aria-label': 'turns played'}, candles), seats[0].el, table, seats[1].el, panel);
    el.append(root);
    const send = a => () => { api.sfx('tap'); api.send(a); };
    const btn = (id, label, a, primary) => h('button', {class: 'btn big' + (primary ? ' primary' : ''), 'data-cur': id, onclick: send(a)}, label);
    let spinning = false;
    function paint(s) {
      const mine = s.who === me, n = api.names[s.who], mood = s.mood === null ? null : MOODS[s.mood];
      root.dataset.phase = spinning ? 'spinning' : s.phase;
      root.style.setProperty('--mood', mood ? mood[3] : '#f2b35b');
      for (const x of seats) {
        x.name.textContent = x.p === me ? 'You' : api.names[x.p];
        x.pts.textContent = `${s.pts[x.p]}`;
        x.skip.textContent = s.skips[x.p] ? 'One skip left' : 'Skip used';
        x.el.classList.toggle('on', !spinning && !['mood', 'spin'].includes(s.phase) && s.who === x.p);
      }
      candles.forEach((c, i) => c.className = i < s.turns ? 'lit' : '');
      table.disabled = s.phase !== 'spin' || !!s.over;
      // Seat 0 sits on the left. The bottle only ever turns forwards.
      bottle.style.transform = `rotate(${s.spins ? s.spins * 1440 + (s.who === order[0] ? 270 : 90) : 0}deg)`;
      show([s.phase, spinning, s.picks, s.card, s.who, s.turns, s.skips, !!s.left, s.left === 0, !!s.over], () => {
        if (s.over) return h('h3', {class: 'dare-ask'}, 'That was the last turn.');
        if (spinning) return h('h3', {class: 'dare-ask'}, 'Round and round…');
        if (s.phase === 'mood') return [h('h3', {class: 'dare-ask'}, 'What sort of evening is it?'),
          h('div', {class: 'dare-moods'}, MOODS.map(([, name, text, colour], v) => h('button', {class: 'dare-mood' + (s.picks[me] === v ? ' sel' : ''), style: {'--m': colour}, 'data-cur': 'mood' + v, onclick: send({k: 'mood', v})}, h('span', {html: MOODART[v]}), h('b', {}, name), h('small', {}, text), h('em', {}, [0, 1].filter(p => s.picks[p] === v).map(p => h('i', {style: {'--c': api.colors[p]}}, p === me ? 'You' : api.names[p])))))),
          h('p', {class: 'dare-note'}, api.solo ? 'Tap one to start.' : 'You both need to tap the same one.')];
        if (s.phase === 'spin') return [h('h3', {class: 'dare-ask'}, s.turns ? (s.last.got ? `${s.last.seat === me ? 'You' : api.names[s.last.seat]} earned ${s.last.got === 2 ? 'two points' : 'a point'}.` : 'No point that time.') : `${mood[1]} it is.`), btn('spin', 'Spin the bottle', {k: 'spin'}, true)];
        if (s.phase === 'choose') return [h('h3', {class: 'dare-ask'}, mine ? 'It points at you.' : `It points at ${n}.`),
          h('div', {class: 'dare-picks'}, [['t', 'Truth', '1 point'], ['d', 'Dare', '2 points']].map(([v, name, worth]) => h('button', {class: 'dare-pick ' + v, 'data-cur': 'pick-' + v, disabled: !mine, onclick: send({k: 'choose', v})}, h('b', {}, name), h('small', {}, worth))))];
        const c = card(s), dare = s.card.type === 'd';
        return [h('article', {class: 'dare-card ' + s.card.type}, h('header', {}, h('b', {}, dare ? 'Dare' : 'Truth'), h('span', {}, `${mood[1]}, for ${mine ? 'you' : n}`)), h('p', {}, c.text), c.secs ? clock : null),
          h('div', {class: 'dare-acts'}, s.phase === 'card' ? (mine ? [
            c.secs && !s.left ? btn('timer', s.left === 0 ? 'Time again' : `Start ${c.secs} seconds`, {k: 'timer'}) : null,
            s.skips[me] ? btn('skip', 'Skip this one', {k: 'skip'}) : null,
            btn('done', dare ? 'Done it' : 'Answered', {k: 'done'}, true)
          ] : [
            c.secs && !s.left ? btn('timer', s.left === 0 ? 'Time again' : `Start ${c.secs} seconds`, {k: 'timer'}) : null,
            btn('yes', dare ? `${n} did it` : `${n} answered`, {k: 'ok', v: true}, true), btn('no', 'Not this time', {k: 'ok', v: false})
          ]) : (mine ? h('p', {class: 'dare-note'}, `${api.names[1 - me]} decides if that counts.`) : [h('p', {class: 'dare-note'}, `${n} says it is done.`), btn('yes', 'Yes, give the point', {k: 'ok', v: true}, true), btn('no', 'Not quite', {k: 'ok', v: false})]))];
      });
      if (s.card && card(s).secs) {
        const secs = card(s).secs, left = s.left ?? secs;
        clock.style.setProperty('--p', left / secs);
        const text = s.left === 0 ? 'Time!' : `${Math.ceil(left)}s`;
        if (clock.textContent !== text) { clock.textContent = text; if (s.left === 0) api.sfx('good'); else if (s.left && left <= 5) api.sfx('tick'); }
        clock.classList.toggle('up', s.left === 0);
      }
    }
    let last = null;
    return {
      update(s) {
        const first = !seen, now = {spins: s.spins, turns: s.turns, phase: s.phase, card: s.card && s.card.type + s.card.i};
        last = s;
        if (!first && now.spins > seen.spins && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          spinning = true; api.sfx('pop');
          for (let t = 120; t < 1500; t += 90 + t / 8) timers.push(setTimeout(() => api.sfx('tick'), t));
          timers.push(setTimeout(() => { spinning = false; api.sfx('good'); paint(last); }, 1900));
        }
        if (!first && now.card && now.card !== seen.card) api.sfx('pop');
        if (!first && now.turns > seen.turns) api.sfx(s.last.got ? 'good' : 'bad');
        seen = now;
        paint(s);
      },
      frame() {}, destroy() { timers.forEach(clearTimeout); }
    };
  }
};

const R = (n, f) => Array.from({length: n}, (_, i) => f(i)).join('');
const HEART = 'M0 14C-22-2-14-20 0-8C14-20 22-2 0 14Z';
const MOODART = [
  `<svg viewBox="-30 -30 60 60"><path d="${HEART}" fill="#e98799" transform="scale(1.4)"/></svg>`,
  '<svg viewBox="-30 -30 60 60"><circle r="24" fill="#f2c14e"/><circle cx="-8" cy="-6" r="3.5" fill="#2a1a10"/><path d="M5-7h9" stroke="#2a1a10" stroke-width="3.5" stroke-linecap="round"/><path d="M-13 6Q0 20 13 6Z" fill="#2a1a10"/><path d="M0 12q8 10 10-2Z" fill="#e2556f"/></svg>',
  '<svg viewBox="-30 -30 60 60"><path d="M-26 0Q-13-18 0-7Q13-18 26 0Q12 20 0 20T-26 0Z" fill="#e2556f"/><path d="M-24 0Q-8 6 0 2T24 0" fill="none" stroke="#8d1f3a" stroke-width="3"/></svg>'
];
const BOTTLE = `<svg viewBox="0 0 100 300" aria-hidden="true"><ellipse cx="56" cy="160" rx="34" ry="130" fill="#0004"/><path d="M39 8h22v70q0 14 14 30t13 42v118q0 18-38 18t-38-18V150q-1-26 13-42t14-30Z" fill="#2f8a62"/><path d="M39 8h22v70q0 14 14 30t13 42v118q0 18-38 18t-38-18V150q-1-26 13-42t14-30Z" fill="none" stroke="#9fe0b8" stroke-width="3" opacity=".7"/><rect x="36" y="2" width="28" height="22" rx="5" fill="#d8b98a"/><rect x="14" y="166" width="72" height="66" rx="6" fill="#f6ead4"/><path d="${HEART}" fill="#e2556f" transform="translate(50 199) scale(1.3)"/><path d="M26 140v120M44 32v44" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/></svg>`;
// A living room at night: brick fireplace, fairy lights, a round rug and two big cushions.
const SCENE = `<svg viewBox="0 0 1030 650" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
<defs><radialGradient id="dfg" cx=".5" cy=".5" r=".5"><stop stop-color="#ffae4d" stop-opacity=".6"/><stop offset="1" stop-color="#ffae4d" stop-opacity="0"/></radialGradient></defs>
<rect width="1030" height="650" fill="#3a1f2b"/>${R(18, i => `<rect x="${i * 60}" width="28" height="420" fill="#43242f"/>`)}
<rect x="345" y="60" width="340" height="300" fill="#8c4a37"/>${R(12, r => R(8, c => `<rect x="${345 + c * 46 - (r % 2) * 23}" y="${62 + r * 25}" width="42" height="21" rx="3" fill="${(r + c) % 3 ? '#9c5440' : '#7e3f30'}"/>`))}
<path d="M415 360V230q100-90 200 0v130Z" fill="#170b0d"/>
<g class="flame"><path d="M455 356q-14-60 30-92 0 34 24 42 4-50 34-70-6 40 22 60t8 60Z" fill="#ef6c3a"/><path d="M482 356q-6-36 22-56 2 20 16 26 2-24 18-34 16 34-6 64Z" fill="#f7a93b"/><path d="M500 356q0-24 16-34 2 14 14 16 12 8 2 18Z" fill="#ffe28a"/></g>
<path d="M440 352l150 8M448 362l140-10" stroke="#4b2a18" stroke-width="12" stroke-linecap="round"/>
<circle cx="515" cy="320" r="270" fill="url(#dfg)"/>
<rect y="360" width="1030" height="290" fill="#5b3526"/>${R(7, i => `<path d="M0 ${385 + i * 42}H1030" stroke="#3f2318" stroke-width="3"/>`)}
<ellipse cx="515" cy="520" rx="420" ry="170" fill="#7c2f45"/><ellipse cx="515" cy="520" rx="380" ry="148" fill="none" stroke="#f2b35b" stroke-width="5" stroke-dasharray="2 16" stroke-linecap="round"/><ellipse cx="515" cy="520" rx="330" ry="122" fill="#99425a"/>
<path d="M0 10Q130 48 260 14T520 16T780 14T1030 10" fill="none" stroke="#1c0f12" stroke-width="3"/>
${R(26, i => { const x = 18 + i * 40, t = (x % 260) / 260, y = 12 + Math.sin(t * Math.PI) * 18; return `<g class="bulb" style="animation-delay:${-i * .4}s"><circle cx="${x}" cy="${y + 8}" r="13" fill="#ffd58c" opacity=".18"/><ellipse cx="${x}" cy="${y + 8}" rx="5" ry="7" fill="${['#ffd58c', '#ef7a5f', '#74c0dc'][i % 3]}"/></g>`; })}
</svg>`;
const CSS = `.dare{position:relative;width:100%;height:100%;display:grid;grid-template-columns:150px minmax(0,1fr) 150px;grid-template-rows:auto minmax(0,1fr) auto;align-items:center;justify-items:center;gap:6px 10px;padding:70px 14px 14px;box-sizing:border-box;color:#f6ead4}
.dare [hidden]{display:none!important}
.dare-scene{position:absolute;inset:0;overflow:hidden}.dare-scene svg{width:100%;height:100%}
.dare-scene .flame{transform-origin:515px 356px;animation:dare-flame 1.1s ease-in-out infinite alternate}@keyframes dare-flame{from{transform:scale(1,.92) skewX(-2deg)}to{transform:scale(.96,1.08) skewX(3deg)}}
.dare-scene .bulb{animation:dare-bulb 3s ease-in-out infinite}@keyframes dare-bulb{50%{opacity:.45}}
.dare-candles{position:absolute;top:36px;left:50%;translate:-50% 0;width:min(360px,calc(100% - 40px));box-sizing:border-box;padding-top:20px;display:flex;justify-content:center;gap:18px;border-bottom:9px solid #d8b98a;border-radius:4px;filter:drop-shadow(0 5px 4px #0007)}
.dare-candles i{position:relative;width:11px;height:26px;border-radius:3px;background:#e9dcc0;box-shadow:0 3px 0 #0005}
.dare-candles i.lit::after{content:'';position:absolute;left:0;top:-17px;width:11px;height:16px;border-radius:50% 50% 50% 50%/65% 65% 35% 35%;background:radial-gradient(circle at 50% 70%,#fff3b0,#ff9b35 70%);box-shadow:0 0 16px 6px #ffae4d77;animation:dare-bulb 1.4s infinite}
.dare-seat{position:relative;grid-row:2;display:grid;justify-items:center;gap:2px;width:146px;box-sizing:border-box;padding:16px 8px 14px;border-radius:44% 44% 40% 40%/30%;background:var(--c);color:#20120f;box-shadow:inset 0 -12px 22px #0004,0 16px 24px #0008;text-align:center;transition:transform .35s,box-shadow .35s}
.dare-seat.p0{grid-column:1}.dare-seat.p1{grid-column:3}
.dare-seat b{max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:18px}.dare-seat strong{font:400 46px/1 var(--disp)}.dare-seat span{font-size:16px;font-weight:600}
.dare-seat.on{transform:translateY(-12px) scale(1.07);box-shadow:inset 0 -12px 22px #0003,0 0 0 5px #fff1c9,0 0 40px #ffd58c}
.dare-table{grid-column:2;grid-row:2;position:relative;width:min(330px,44cqh,100%);aspect-ratio:1;padding:0;border:0;border-radius:50%;background:none;cursor:pointer}
.dare-table:disabled{cursor:default}
.dare-wood{position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle at 46% 52%,#a9723f 0 13px,#9a6535 13px 16px);box-shadow:inset 0 0 0 10px #6b4022,inset 0 0 40px #0006,0 22px 34px #000a}
.dare-table:enabled .dare-wood{animation:dare-call 1.6s ease-in-out infinite}@keyframes dare-call{50%{box-shadow:inset 0 0 0 10px #6b4022,inset 0 0 40px #0006,0 22px 34px #000a,0 0 0 10px #ffd58c88}}
.dare-bottle{position:absolute;left:36%;top:8%;width:28%;height:84%;transition:transform 1.9s cubic-bezier(.12,.7,.15,1)}.dare-bottle svg{width:100%;height:100%}
.dare-panel{position:relative;grid-column:1/-1;grid-row:3;width:min(720px,100%);min-height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center}
.dare-ask{margin:0;font:400 30px/1.2 var(--disp);text-shadow:0 3px 10px #000}
.dare-note{margin:0;font-weight:600;font-size:17px;padding:4px 14px;border-radius:20px;background:#1d0e12d9}
.dare-moods,.dare-picks{display:flex;gap:16px;justify-content:center;width:100%}
.dare-mood{display:flex;flex-direction:column;align-items:center;gap:4px;width:180px;min-width:0;padding:14px 8px 10px;border-radius:14px;border:4px solid transparent;border-top:8px solid var(--m);background:#f6ead4;color:#1a2a22;cursor:pointer;box-shadow:0 10px 20px #0008;transition:transform .2s}
.dare-mood:hover{transform:translateY(-6px)}.dare-mood.sel{border-color:var(--m)}.dare-mood span{width:54px;height:54px}.dare-mood svg{width:100%;height:100%}.dare-mood b{font:400 25px var(--disp)}.dare-mood small{font-size:16px}
.dare-mood em{display:flex;gap:4px;min-height:24px;font-style:normal}.dare-mood em i{font-style:normal;font-weight:700;font-size:14px;padding:2px 9px;border-radius:12px;background:var(--c);color:#14231d;max-width:74px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dare[data-phase=mood]{grid-template-rows:auto 0 1fr}.dare[data-phase=mood] :is(.dare-table,.dare-seat){display:none}.dare[data-phase=mood] .dare-panel{align-self:center}
.dare-pick{display:flex;flex-direction:column;align-items:center;justify-content:center;width:200px;height:112px;border-radius:14px;border:0;cursor:pointer;box-shadow:0 8px 0 #0006,0 16px 26px #0007;transition:transform .2s;animation:dare-deal .45s cubic-bezier(.2,1.3,.4,1) both}
.dare-pick.t{background:#f6ead4;color:#1a2a22;rotate:-3deg}.dare-pick.d{background:#e2556f;color:#2a0710;rotate:3deg;animation-delay:.1s}
.dare-pick b{font:400 40px var(--disp)}.dare-pick small{font-size:16px;font-weight:700}.dare-pick:hover:enabled{transform:translateY(-7px)}.dare-pick:disabled{cursor:default;filter:saturate(.7) brightness(.85)}
@keyframes dare-deal{from{transform:translateY(120px) rotate(20deg);opacity:0}}
.dare[data-phase=card],.dare[data-phase=confirm]{grid-template-rows:auto auto minmax(0,1fr)}
.dare:is([data-phase=card],[data-phase=confirm]) .dare-table{display:none}
.dare:is([data-phase=card],[data-phase=confirm]) .dare-seat{grid-row:2/4;align-self:center}
.dare:is([data-phase=card],[data-phase=confirm]) .dare-panel{grid-column:2;grid-row:2/4;gap:18px}
.dare-card{width:min(520px,100%);box-sizing:border-box;padding:18px 26px 22px;border-radius:16px;background:#f6ead4;color:#1a2a22;border:3px solid #fff8;box-shadow:0 0 0 9px var(--mood),0 26px 50px #000b;animation:dare-flip .55s cubic-bezier(.2,1.2,.4,1) both}
.dare-card.d{background:#2a1119;color:#f6ead4;border-color:#ffffff22}
@keyframes dare-flip{from{transform:perspective(800px) rotateY(-95deg) scale(.7)}}
.dare-card header{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-weight:700}.dare-card header b{font:400 30px var(--disp)}
.dare-card p{margin:14px 0 4px;font:400 clamp(22px,4.6cqh,31px)/1.3 var(--disp);text-wrap:balance}
.dare-clock{--p:1;margin-top:12px;padding:6px;border-radius:20px;font-weight:700;font-size:20px;background:linear-gradient(90deg,var(--mood) calc(var(--p)*100%),#8a7a6a44 0);text-shadow:0 0 4px #0003}
.dare-clock.up{animation:dare-call2 .5s 3}@keyframes dare-call2{50%{transform:scale(1.08)}}
.dare-acts{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center}.dare-acts .btn:not(.primary){background:#2a1119;border-color:#c9906f}.dare-acts .dare-note{flex:1 0 100%}
@container (max-width:640px){.dare,.dare[data-phase]{grid-template-columns:1fr 1fr;grid-template-rows:auto auto minmax(0,1fr);padding:64px 8px 8px;gap:8px}
.dare-candles{top:0;padding-top:19px;gap:14px}
.dare .dare-seat{grid-row:1!important;width:100%;max-width:170px;padding:6px;border-radius:18px;grid-template-columns:1fr auto;gap:0 8px}.dare-seat.p1{grid-column:2!important}.dare-seat b{max-width:100px}.dare-seat strong{grid-row:span 2;grid-column:2;font-size:32px}.dare-seat span{font-size:14px}.dare-seat.on{transform:scale(1.04)}
.dare-table{grid-column:1/-1;width:min(230px,34cqh)}.dare .dare-panel{grid-column:1/-1!important;grid-row:3!important}
.dare:is([data-phase=card],[data-phase=confirm]) .dare-panel{grid-row:2/4!important}
.dare-ask{font-size:24px}.dare-moods{flex-direction:column;align-items:center;gap:8px}.dare-mood{width:250px;display:grid;grid-template-columns:44px 1fr;padding:6px 10px;text-align:left;justify-items:start;gap:0 10px}.dare-mood span{grid-row:span 3;width:44px;height:44px;align-self:center}.dare-mood b{font-size:21px}.dare-mood em{min-height:0}
.dare[data-phase=mood]{grid-template-rows:auto 0 1fr!important}.dare-picks{gap:10px}.dare-pick{width:140px;height:96px}.dare-card{width:calc(100% - 20px);padding:14px 16px}.dare-card p{font-size:21px}.dare-card header b{font-size:24px}.dare-acts .btn{font-size:16px;padding:10px 14px}}`;
