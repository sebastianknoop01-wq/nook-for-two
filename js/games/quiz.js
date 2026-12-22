import {h, css, shuffle, isInt, section} from '../kit.js';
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
  status: (s, seat, n) => s.show ? '' : s.picks[seat] !== null ? `Waiting for ${n[1 - seat]}` : s.about === seat ? 'This one is about you' : `Guess ${n[s.about]}'s answer`,
  mount(el, api) {
    css('quiz', `.quiz{width:min(680px,94cqw);display:grid;gap:18px}.quiz h3{font-size:clamp(24px,5.500cqh,36px)}.quiz .who{color:var(--c);font-weight:700}.quiz .opts{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.quiz .opt{position:relative;background:#f6ead4;color:#1a2a22;border-radius:14px;padding:20px 18px;font-weight:600;text-align:left;min-height:86px;transition:transform .15s,opacity .2s}.quiz .opt:hover:not(:disabled){transform:translateY(-3px)}.quiz .opt.dim{opacity:.4}.quiz .opt.sel{box-shadow:0 0 0 4px #f2b35b}
.quiz .chips{position:absolute;right:10px;bottom:-10px;display:flex;gap:5px}.quiz .chip{background:var(--c);color:#14231d;border-radius:20px;padding:1px 10px;font-size:14px;animation:rise .3s both}.quiz .pips{display:flex;gap:6px}.quiz .pips i{width:24px;height:7px;border-radius:4px;background:#2f5547}.quiz .pips .y{background:#f2b35b}.quiz .pips .n{background:#6d7f74}.quiz .foot{min-height:50px;display:flex;align-items:center;gap:16px}`);
    const box = h('div', {class: 'quiz', 'data-cur': 'quiz'}), draw = section(box); el.append(box); let was = false;
    return {update(s) {
      if (s.show && !was) api.sfx(s.log.at(-1) ? 'good' : 'bad'); was = s.show;
      draw([s.i, s.show, s.picks[api.seat], s.show && s.picks, s.pts], () => {
        const [q, ...o] = DECK[s.deck[s.i]], n = api.names[s.about], mine = s.picks[api.seat];
        return [h('div', {class: 'pips'}, s.deck.map((_, i) => h('i', {class: s.log[i] === 1 ? 'y' : s.log[i] === 0 ? 'n' : ''}))),
          h('div', {class: 'who', style: {'--c': api.colors[s.about]}}, s.about === api.seat ? 'Answer honestly. They are guessing.' : `What would ${n} say?`), h('h3', {}, q.replace('{n}', n)),
          h('div', {class: 'opts', 'data-secret': !s.show}, o.map((t, i) => h('button', {class: 'opt' + (mine === i ? ' sel' : '') + (s.show && !s.picks.includes(i) ? ' dim' : ''), disabled: mine !== null, onclick: () => { api.sfx('tap'); api.send({k: 'pick', v: i}); }}, t, s.show ? h('span', {class: 'chips'}, [0, 1].filter(p => s.picks[p] === i).map(p => h('span', {class: 'chip', style: {'--c': api.colors[p]}}, api.names[p]))) : null))),
          h('div', {class: 'foot'}, s.show ? [h('b', {}, s.picks[0] === s.picks[1] ? `${api.names[1 - s.about]} got it.` : 'Not a match. Talk it out.'), h('button', {class: 'btn primary', 'data-cur': 'next', onclick: () => api.send({k: 'next'})}, s.i === s.deck.length - 1 ? 'See the result' : 'Next question')] : null, h('span', {class: 'small'}, `${api.names[0]} ${s.pts[0]}, ${api.names[1]} ${s.pts[1]}`))];
      });
    }};
  }
};
