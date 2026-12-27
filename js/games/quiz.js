import {h, css, shuffle, isInt} from '../kit.js';
import {backdrop, burst, move} from '../art2d.js';
// {n} is the person the question is about.
export const DECK = [
  ['What sounds like {n}\'s perfect Saturday?', 'Slow breakfast, no plans', 'Out exploring all day', 'Seeing friends', 'Finishing a project'],
  ['What does {n} notice first about someone new?', 'Their laugh', 'Their eyes', 'How they treat others', 'Their style'],
  ['How does {n} most like to be cheered up?', 'A long hug', 'Food, immediately', 'A good joke', 'Some quiet time'],
  ['Which superpower would {n} choose?', 'Flying', 'Pausing time', 'Reading minds', 'Teleporting'],
  ['What would {n} save up for first?', 'A big trip', 'A lovely home', 'A dream gadget', 'A rainy day'],
  ['Where is {n} at a party?', 'On the dance floor', 'With the snacks', 'Deep in one conversation', 'Already on the way home'],
  ['Which small thing makes {n} happiest?', 'Fresh sheets', 'A message from you', 'The first sip of a drink', 'Cancelled plans'],
  ['What would {n} order without looking at the menu?', 'Pizza or pasta', 'A burger', 'Something spicy', 'Whatever you are having'],
  ['Which kind of holiday suits {n}?', 'Beach and a book', 'City and museums', 'Mountains and boots', 'Road trip, no plan'],
  ['What is {n} most likely to lose?', 'Keys', 'Phone', 'Track of time', 'An argument'],
  ['What would {n} do with an extra hour a day?', 'Sleep', 'A hobby', 'Time together', 'Get ahead on work'],
  ['Which kind of film wins with {n}?', 'Comedy', 'Thriller', 'Romance', 'Fantasy or sci-fi'],
  ['How does {n} say "I love you" without words?', 'Doing something helpful', 'Little gifts', 'Being close', 'Making time'],
  ['What annoys {n} most?', 'Loud chewing', 'Being late', 'Slow walkers', 'Dirty dishes'],
  ['Which season is {n}?', 'Spring', 'Summer', 'Autumn', 'Winter'],
  ['What would {n} do first after winning the lottery?', 'Tell nobody', 'Call family', 'Book a flight', 'Buy something silly'],
  ['Which pet matches {n}\'s energy?', 'A cat', 'A golden retriever', 'A parrot', 'A tortoise'],
  ['How does {n} handle flat-pack furniture?', 'Reads every step', 'Wings it', 'Hands over the tools', 'Turns it into a date'],
  ['When does {n} have the best ideas?', 'In the shower', 'Late at night', 'On a walk', 'In the middle of talking'],
  ['Which first-date plan would {n} pick?', 'Coffee and a walk', 'Dinner somewhere nice', 'Something active', 'Games at home'],
  ['What is {n} secretly proud of?', 'Their cooking', 'Their taste in music', 'Being a good listener', 'Their sense of direction'],
  ['What would {n} never share?', 'Dessert', 'The blanket', 'A password', 'Nothing, takes it all anyway'],
  ['How early does {n} get to the airport?', 'Three hours', 'Two hours', 'Just in time', 'Running to the gate'],
  ['What does {n} do when a song they love comes on?', 'Sings loudly', 'Dances', 'Turns it up quietly', 'Tells you its history'],
  ['Which chore would {n} trade away first?', 'Dishes', 'Laundry', 'Vacuuming', 'Taking out the bins'],
  ['Which decade would {n} visit?', 'The 1920s', 'The 1960s', 'The 1980s', 'The far future'],
  ['What makes {n} feel most at home?', 'A certain smell', 'Music in the kitchen', 'Their own bed', 'The people in it'],
  ['How does {n} text?', 'One long message', 'Ten tiny ones', 'Mostly pictures', 'Voice notes'],
  ['What would {n} bake for a bad day?', 'Cookies', 'A whole cake', 'Bread', 'They would order in'],
  ['Which compliment lands best with {n}?', 'You are funny', 'You are clever', 'You look great', 'You make things easier'],
  ['What is {n} like in the morning?', 'Cheerful, suspiciously', 'Silent until coffee', 'Already late', 'Asks for five more minutes'],
  ['What would {n} rescue from a flood first?', 'Photos', 'A laptop', 'A favourite jumper', 'The snacks']
];
const BACK = (() => {
  let s = '<rect width="1000" height="640" fill="#10222e"/>';
  for (let x = 0; x < 1000; x += 64) s += `<rect x="${x}" width="64" height="520" fill="#173447"/><path d="M${x + 8} 0q14 260-4 520h22q20-270 4-520Z" fill="#1f4459"/><path d="M${x + 46} 0q-10 260 6 520h12V0Z" fill="#0f2534"/>`;
  s += '<path d="M0 0h1000v44q-31 34-62 0t-63 0-62 0-63 0-62 0-63 0-62 0-63 0-62 0-63 0-62 0-63 0-62 0-63 0-62 0-63 0Z" fill="#8f2f35"/><path d="M0 0h1000v22H0Z" fill="#6d2129"/>';
  s += '<path d="M90 0h50l250 560H-30Z" fill="#ef7a5f" opacity=".13"/><path d="M860 0h50l120 560H620Z" fill="#74c0dc" opacity=".13"/><path d="M470 0h60l200 560H270Z" fill="#ffe9a0" opacity=".07"/>';
  for (const x of [115, 885]) s += `<g transform="translate(${x} 34) rotate(${x < 500 ? -24 : 24})"><rect x="-22" y="-18" width="44" height="42" rx="8" fill="#20262b"/><ellipse cy="26" rx="22" ry="8" fill="#ffeeb8"/></g>`;
  s += '<path d="M0 520h1000v120H0Z" fill="#4a2b22"/><path d="M0 520h1000v9H0Z" fill="#f2b35b"/><g stroke="#2e1913" stroke-width="3">';
  for (let x = -600; x <= 1600; x += 110) s += `<path d="M500 250 ${x} 640" opacity=".8" stroke-dasharray="0 ${Math.round(Math.hypot(x - 500, 390) * .7)} 1000"/>`;
  return s + '</g><ellipse cx="500" cy="585" rx="300" ry="42" fill="#ffe9a0" opacity=".12"/>';
})();
const CSS = `.quiz{position:relative;width:100cqw;height:100cqh;overflow:hidden;color:#f6ead4}
.quiz-in{position:relative;z-index:1;height:100%;max-width:1120px;margin:auto;padding:1.4cqh 14px 2cqh;display:grid;grid-template-columns:clamp(116px,15cqw,170px) minmax(0,1fr) clamp(116px,15cqw,170px);grid-template-rows:auto auto minmax(0,1fr) auto;gap:1.4cqh clamp(10px,2cqw,22px);grid-template-areas:"pips pips pips" "a screen b" "a opts b" "a foot b"}
.quiz-pips{grid-area:pips;display:flex;gap:8px;justify-content:center}.quiz-pips i{width:18px;height:18px;border-radius:50%;background:#0c1a23;border:3px solid #6b4a30;transition:background .3s,box-shadow .3s}.quiz-pips .y{background:#ffd97a;box-shadow:0 0 12px 3px #ffd97a99}.quiz-pips .n{background:#8f4a46}.quiz-pips .now{border-color:#f6ead4}
.quiz-screen{grid-area:screen;padding:15px;border-radius:24px;background:radial-gradient(circle,#ffeeb0 0 3.5px,#ffd97a55 5px,transparent 6.5px) 0 0/21px 21px,#8a3b2c;box-shadow:0 14px 28px #000a,inset 0 0 0 3px #f2b35b;animation:quiz-chase 1.4s steps(3) infinite}
.quiz-card{background:linear-gradient(#fff8ea,#f1dfb9);color:#1a2a22;border-radius:14px;padding:1.6cqh 18px 2cqh;text-align:center;min-height:17cqh;display:flex;flex-direction:column;justify-content:center;gap:.8cqh;box-shadow:inset 0 4px 12px #0003}
.quiz-who{font-size:17px;font-weight:700;align-self:center;background:var(--c);border-radius:99px;padding:2px 16px}.quiz h3{font-size:clamp(23px,min(3.6cqw,5.6cqh),40px)}
.quiz-opts{grid-area:opts;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:clamp(10px,1.8cqh,16px);min-height:0}
.quiz-opt{position:relative;display:flex;align-items:center;gap:14px;min-width:0;padding:8px 16px;border-radius:18px;text-align:left;font-weight:700;font-size:clamp(17px,min(2.3cqw,3.4cqh),24px);line-height:1.2;color:#fff8ea;background:linear-gradient(#2a6685,#163f57);border:4px solid #e8c374;box-shadow:0 7px 0 #0a1e2b,0 12px 20px #0008,inset 0 2px 0 #fff3;transition:transform .15s,filter .25s,background .25s,color .25s,box-shadow .25s}
.quiz-opt>*{pointer-events:none}.quiz-opt:hover:not(:disabled){transform:translateY(-4px);filter:brightness(1.2)}.quiz-opt:disabled{color:#fff8ea}
.quiz-key{flex:none;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;background:#e8c374;color:#1a2a22;font:400 22px/1 var(--disp)}
.quiz-opt.sel{background:linear-gradient(#ffd27a,#f0a23e);color:#2a1a06;border-color:#fff1c4;box-shadow:0 3px 0 #0a1e2b,0 0 30px #f2b35baa;transform:translateY(4px)}.quiz-opt.sel .quiz-key{background:#2a1a06;color:#ffd27a}
.quiz-opt.truth{background:linear-gradient(#ffe49a,#ffc14d);color:#2a1a06;border-color:#fff;box-shadow:0 0 0 4px #ffd97a,0 0 44px #ffd97a,0 7px 0 4px #0a1e2b;transform:none}.quiz-opt.truth .quiz-key{background:#2a1a06;color:#ffe49a}
.quiz-opt.miss{background:linear-gradient(#b4524b,#7d2e33);border-color:#ffb3a6;color:#fff8ea;transform:none}.quiz-opt.dim{filter:brightness(.55) saturate(.5)}
.quiz-chips{position:absolute;right:10px;bottom:-13px;display:flex;gap:6px}.quiz-chips b{background:var(--c);color:#14231d;border:2px solid #fff8ea;border-radius:99px;padding:0 12px;font-size:16px;box-shadow:0 3px 8px #0008}
.quiz-foot{grid-area:foot;display:flex;align-items:center;justify-content:center;gap:16px;min-height:52px;flex-wrap:wrap;font-size:19px;font-weight:600}.quiz-foot span{background:#0c1a23e0;border-radius:99px;padding:8px 20px;text-align:center}
.quiz-pod{align-self:end;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;min-width:0}.quiz-pod.a{grid-area:a}.quiz-pod.b{grid-area:b}
.quiz-bulb{width:46px;height:46px;border-radius:50% 50% 45% 45%;background:#31434b;border:4px solid #6b4a30;transition:background .3s,box-shadow .3s}.quiz-pod.lock .quiz-bulb{background:var(--c);box-shadow:0 0 26px 8px var(--c)}
.quiz-state{font-size:16px;font-weight:600;min-height:46px;display:flex;align-items:flex-end;justify-content:center;line-height:1.3}
.quiz-desk{width:100%;border-radius:16px 16px 6px 6px;border-top:10px solid #f6ead4;background:linear-gradient(90deg,#0004,#fff2 45%,#0004),var(--c);color:#14231d;padding:10px 8px 3cqh;box-shadow:0 16px 26px #000a;display:flex;flex-direction:column;gap:8px;align-items:center;min-height:30cqh}
.quiz-name{font-weight:800;font-size:18px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.quiz-score{font:400 clamp(34px,8cqh,56px)/1 var(--disp);color:#ffd97a;background:#14231d;border-radius:12px;min-width:76px;padding:6px 14px 8px;box-shadow:inset 0 3px 10px #000}
.quiz-pod.asked .quiz-desk{box-shadow:0 0 0 3px #ffe9a0,0 0 40px #ffe9a099,0 16px 26px #000a}
@keyframes quiz-chase{to{background-position:21px 0,0 0}}
@container (max-width:600px){.quiz-in{grid-template-columns:1fr 1fr;grid-template-areas:"pips pips" "screen screen" "opts opts" "foot foot" "a b";grid-template-rows:auto auto minmax(0,1fr) auto auto;padding:8px 10px;gap:10px}.quiz-pips{gap:4px}.quiz-pips i{width:15px;height:15px}.quiz-screen{padding:10px}.quiz h3{font-size:22px}.quiz-opts{grid-template-columns:1fr;grid-template-rows:repeat(4,1fr);gap:11px}.quiz-opt{font-size:17px;padding:4px 12px}.quiz-key{width:30px;height:30px;font-size:17px}.quiz-pod{gap:0}.quiz-bulb,.quiz-state{display:none}.quiz-desk{flex-direction:row;justify-content:space-between;min-height:0;padding:6px 10px;border-top-width:5px}.quiz-score{font-size:26px;min-width:44px;padding:2px 8px}.quiz-pod.lock .quiz-desk{outline:3px solid #fff}.quiz-foot{font-size:16px;min-height:44px}}
@media (prefers-reduced-motion:reduce){.quiz-screen{animation:none}.quiz *{transition:none!important}}`;
export default {
  create: ({rand, first}) => ({deck: shuffle(DECK.map((_, i) => i), rand).slice(0, 12), i: 0, about: first, picks: [null, null], show: false, pts: [0, 0], log: []}),
  act(s, a, seat) {
    if (a.k === 'pick' && !s.show && isInt(a.v, 0, 3) && s.picks[seat] === null) {
      s.picks[seat] = a.v;
      if (s.picks[0] !== null && s.picks[1] !== null) { s.show = true; const ok = s.picks[0] === s.picks[1]; if (ok) s.pts[1 - s.about]++; s.log.push(ok ? 1 : 0); }
    } else if (a.k === 'next' && s.show) {
      if (s.i === s.deck.length - 1) { const [x, y] = s.pts, all = x + y; s.over = {winner: x === y ? 'draw' : x > y ? 0 : 1, text: `${all} of ${s.deck.length} right between you. ${all > 8 ? 'You barely need to talk.' : all > 4 ? 'You know each other well, with room for surprises.' : 'Plenty left to find out. Good.'}`}; }
      else { s.i++; s.about = 1 - s.about; s.picks = [null, null]; s.show = false; }
    }
  },
  hush: s => !s.over && !s.show,
  status: (s, seat, n) => s.show ? '' : s.picks[seat] !== null ? `Waiting for ${n[1 - seat]}` : s.about === seat ? 'This one is about you' : `Guess ${n[s.about]}'s answer`,
  mount(el, api) {
    css('quiz', CSS);
    let cur = null, was = null, round = -1, last = '';
    const pips = h('div', {class: 'quiz-pips'}), who = h('div', {class: 'quiz-who'}), ask = h('h3'), screen = h('div', {class: 'quiz-screen'}, h('div', {class: 'quiz-card'}, who, ask));
    const opts = [0, 1, 2, 3].map(i => {
      const text = h('span'), chips = h('span', {class: 'quiz-chips'});
      const b = h('button', {class: 'quiz-opt', 'data-cur': 'q' + i, onclick: () => { api.sfx('tap'); api.send({k: 'pick', v: i}); }}, h('span', {class: 'quiz-key'}, 'ABCD'[i]), text, chips);
      return {b, text, chips};
    });
    const grid = h('div', {class: 'quiz-opts'}, opts.map(o => o.b));
    const note = h('span'), next = h('button', {class: 'btn primary big', 'data-cur': 'next', onclick: () => api.send({k: 'next'})});
    const pods = [0, 1].map(p => {
      const state = h('div', {class: 'quiz-state'}), score = h('div', {class: 'quiz-score'}), name = h('div', {class: 'quiz-name'});
      return {state, score, name, el: h('div', {class: 'quiz-pod ' + 'ab'[p], style: {'--c': api.colors[p]}}, h('div', {class: 'quiz-bulb'}), state, h('div', {class: 'quiz-desk'}, name, score))};
    });
    const root = h('div', {class: 'quiz', 'data-cur': 'quiz'}, backdrop(BACK), h('div', {class: 'quiz-in'}, pips, pods[0].el, screen, grid, h('div', {class: 'quiz-foot'}, note, next), pods[1].el));
    el.append(root);
    return {
      update(s) {
        cur = s;
        const sig = JSON.stringify([s.i, s.show, s.picks, s.pts, !!s.over]);
        if (sig === last) return;
        last = sig;
        const [q, ...o] = DECK[s.deck[s.i]], n = api.names[s.about], mine = s.picks[api.seat], truth = s.picks[s.about], guess = s.picks[1 - s.about];
        const fresh = s.i !== round, reveal = s.show && was === false, right = truth === guess;
        round = s.i; was = s.show;
        if (pips.children.length !== s.deck.length) pips.replaceChildren(...s.deck.map(() => h('i')));
        [...pips.children].forEach((d, i) => { d.className = s.log[i] === 1 ? 'y' : s.log[i] === 0 ? 'n' : i === s.i ? 'now' : ''; });
        who.textContent = s.about === api.seat ? 'Answer honestly. They are guessing.' : `What would ${n} say?`;
        who.style.setProperty('--c', api.colors[s.about]);
        ask.textContent = q.replace('{n}', n);
        if (fresh) move(screen, [{transform: 'translateY(-40px) scale(.95)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 450});
        grid.toggleAttribute('data-secret', !s.show);
        opts.forEach(({b, text, chips}, i) => {
          text.textContent = o[i];
          b.disabled = mine !== null || s.show;
          b.className = 'quiz-opt' + (!s.show ? (mine === i ? ' sel' : mine !== null ? ' dim' : '') : i === truth ? ' truth' : i === guess ? ' miss' : ' dim');
          chips.replaceChildren(...(s.show ? [0, 1].filter(p => s.picks[p] === i).map(p => h('b', {style: {'--c': api.colors[p]}}, api.names[p])) : []));
          if (fresh) move(b, [{transform: 'translateX(' + (i % 2 ? 60 : -60) + 'px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 380, delay: 180 + i * 90});
          if (reveal && i === truth) move(b, [{transform: 'scale(1)', filter: 'brightness(1)'}, {transform: 'scale(1.09)', filter: 'brightness(1.7)', offset: .35}, {transform: 'scale(1)', filter: 'brightness(1)'}], {duration: 700, delay: 250});
          if (reveal && i === guess && !right) move(b, [0, -12, 11, -8, 6, 0].map(x => ({transform: `translateX(${x}px)`})), {duration: 500});
        });
        pods.forEach((pod, p) => {
          pod.name.textContent = api.names[p]; pod.score.textContent = s.pts[p];
          pod.el.classList.toggle('lock', s.picks[p] !== null);
          pod.el.classList.toggle('asked', s.about === p);
          pod.state.textContent = s.picks[p] !== null ? 'Locked in' : s.about === p ? 'Answering' : 'Guessing';
          if (reveal && right && p !== s.about) move(pod.el, [{transform: 'none'}, {transform: 'translateY(-26px)'}, {transform: 'none'}, {transform: 'translateY(-10px)'}, {transform: 'none'}], {duration: 800, delay: 300});
        });
        note.textContent = s.show ? (right ? `${api.names[1 - s.about]} got it.` : 'Not a match. Talk it out.') : mine !== null ? `Waiting for ${api.names[1 - api.seat]}` : 'Pick an answer';
        next.textContent = s.i === s.deck.length - 1 ? 'See the result' : 'Next question';
        next.style.display = s.show && !s.over ? '' : 'none';
        if (reveal) { api.sfx(right ? 'good' : 'bad'); if (right) setTimeout(() => root.isConnected && burst(root, 50, 62, undefined, 60), 300); }
      },
      frame() {}, destroy() {}
    };
  }
};
