import {h, css, shuffle} from '../kit.js';
export const QUESTIONS = `Wake up to the smell of fresh coffee|Wake up to the smell of warm bread
A weekend in a mountain cabin|A weekend in a seaside cottage
Cook dinner together|Order in and stay on the sofa
Dance in the kitchen|Sing loudly in the car
Always have warm feet|Always have a cool pillow
A picnic under the stars|Breakfast in bed
Adopt a sleepy old dog|Adopt a bouncy puppy
Travel by night train|Travel by camper van
Live above a bakery|Live above a bookshop
Get a handwritten letter|Get a surprise playlist
A rainy day with board games|A sunny day with ice cream
Be able to speak every language|Be able to play every instrument
Watch the sunrise|Watch the sunset
Have a garden full of vegetables|Have a garden full of flowers
Revisit our first date|Skip ahead to see us at eighty
A long walk in autumn leaves|A long walk in fresh snow
Share one giant dessert|Each get your own and swap bites
Have a cat that fetches|Have a dog that purrs
A cosy film marathon|A night at a tiny live gig
Learn pottery together|Learn to sail together
Always find a parking space|Always catch the green light
Be a little bit early|Arrive with perfect dramatic timing
Holiday in Japan|Holiday in Italy
A house with a secret library|A house with a slide between floors
Talk to animals|Talk to houseplants
Have pancakes every Sunday|Have pizza every Friday
Stargaze from a hot tub|Read by a crackling fire
Plan the whole trip|Wander with no plan at all
A surprise party|A quiet dinner for two
Grow old in the countryside|Grow old by the sea
Build a blanket fort|Build a sandcastle
Never have to do laundry|Never have to wash up
Be brilliant at baking|Be brilliant at fixing things
A hot-air balloon ride|A glass-bottom boat trip
Get the last bite|Give away the last bite and get praised
Relive a favourite day once|Get one extra free day each month
Have a robot chef|Have a robot gardener
Swim in a warm lagoon|Soak in a snowy hot spring
Slow mornings|Late nights
Run a tiny cafe together|Run a tiny flower shop together
Matching pyjamas|Matching raincoats
A treasure hunt made by your partner|A scrapbook made by your partner
See the northern lights|See a sky full of lanterns
Be hugged from behind|Be greeted with a running hug
Tiny home with a huge view|Big home with a small window seat
Karaoke night|Quiz night
Keep every photo ever taken|Keep every message ever sent
Fly like a bird for a day|Breathe underwater for a day
A midnight snack run|A dawn swim
Have the perfect memory for birthdays|Have the perfect memory for where the keys are
Spend a snow day indoors|Spend a heatwave by a river
Be the big spoon|Be the little spoon
Win a small prize every week|Win one big prize someday
A road trip with great music|A ferry ride with great views
Name a star after your partner|Name a rescue animal together
Try a new food every month|Perfect one signature dish
Camp in a forest|Sleep in a lighthouse
A day with no phones|A day with no clocks
Get flowers for no reason|Get your favourite snack for no reason
Teach your partner something|Be taught something by your partner
Share an umbrella|Run through the rain together
Have your own theme song|Have a narrator for your best moments
Visit a castle|Visit a tiny island
Make each other laugh until you cry|Sit in perfect comfortable silence`.split('\n').map(q => q.split('|'));
const ROUNDS = 12;
const CSS = `.rather{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4cqh;color:#f6ead4;font-size:3cqh;text-align:center}
.rather h2{margin:0;font-size:6cqh;color:#f2b35b}
.rather-row{display:flex;gap:4cqw;align-items:stretch}
.rather-card{width:36cqw;min-height:34cqh;border-radius:20px;border:5px solid transparent;background:#f6ead4;color:#2a2118;box-shadow:0 10px 24px #0008;font:inherit;font-size:4.2cqh;padding:3cqh 2cqw;display:flex;flex-direction:column;justify-content:center;gap:2cqh;cursor:pointer;transition:transform .2s}
.rather-card:hover:enabled{transform:translateY(-6px) rotate(-1deg)}.rather-card:disabled{cursor:default;color:#2a2118}
.rather-card small{display:flex;justify-content:center;gap:1cqw;min-height:4cqh;font-size:2.6cqh}
.rather-card small b{padding:0 1em;border-radius:99px;color:#1c140d}
@media (prefers-reduced-motion:reduce){.rather *{transition:none!important}}`;
export default {
  create(ctx) { return {deck: shuffle([...QUESTIONS.keys()], ctx.rand).slice(0, ROUNDS), i: 0, pick: [null, null], phase: 'choose', matches: 0, streak: 0}; },
  act(s, a, seat, ctx) {
    if (s.over || (seat !== 0 && seat !== 1) || !a) return;
    if (a.t === 'pick' && s.phase === 'choose' && (a.v === 0 || a.v === 1) && s.pick[seat] === null) {
      s.pick[seat] = a.v;
      if (s.pick.includes(null)) return;
      const same = s.pick[0] === s.pick[1];
      s.phase = 'reveal'; s.matches += same; s.streak = same ? s.streak + 1 : 0;
    } else if (a.t === 'next' && s.phase === 'reveal' && a.i === s.i) {
      if (s.i === ROUNDS - 1) {
        const m = s.matches;
        const line = m >= 10 ? 'practically one person' : m >= 7 ? 'very much in tune' : m >= 4 ? 'a lovely mix of same and different' : 'proof that opposites attract';
        s.over = {winner: 'team', text: `${m} of ${ROUNDS} matched: you two are ${line}.`};
      } else { s.i++; s.pick = [null, null]; s.phase = 'choose'; }
    }
  },
  status(s, seat) { return `Question ${s.i + 1} of ${ROUNDS}: ` + (s.phase === 'reveal' ? (s.pick[0] === s.pick[1] ? 'a match' : 'different') : s.pick[seat] === null ? 'choose in secret' : 'waiting'); },
  mount(el, api) {
    css('rather', CSS);
    let last = '', cur = null;
    const tally = h('div'), foot = h('div');
    const tags = [0, 1].map(() => h('small')), texts = [0, 1].map(() => h('span'));
    const cards = [0, 1].map(v => h('button', {class: 'rather-card', 'data-secret': true, 'data-cur': 'opt' + v, onclick: () => { api.send({t: 'pick', v}); api.sfx('tap'); }}, texts[v], tags[v]));
    const next = h('button', {class: 'btn primary', 'data-cur': 'next', onclick: () => api.send({t: 'next', i: cur.i})}, 'Next');
    el.append(h('div', {class: 'rather'}, h('h2', {}, 'Would you rather'), tally, h('div', {class: 'rather-row'}, cards), foot, next));
    return {
      update(s) {
        cur = s;
        const sig = JSON.stringify([s.i, s.pick, s.phase, !!s.over]);
        if (sig === last) return;
        last = sig;
        const show = s.phase === 'reveal', mine = s.pick[api.seat];
        tally.textContent = `${s.i + 1} of ${ROUNDS}. Matches: ${s.matches}. Streak: ${s.streak}`;
        cards.forEach((card, v) => {
          texts[v].textContent = QUESTIONS[s.deck[s.i]][v];
          card.disabled = show || mine !== null;
          card.style.borderColor = mine === v ? '#f2b35b' : '';
          tags[v].replaceChildren(...[0, 1].filter(p => s.pick[p] === v && (show || p === api.seat)).map(p => h('b', {style: {background: api.colors[p]}}, api.names[p])));
        });
        foot.textContent = show ? (s.pick[0] === s.pick[1] ? 'Great minds. You matched.' : 'Different this time. Discuss.') : mine !== null ? 'Waiting for your partner' : 'Pick one';
        next.style.visibility = show && !s.over ? 'visible' : 'hidden';
        if (show) api.sfx(s.pick[0] === s.pick[1] ? 'good' : 'pop');
      },
      frame() {}, destroy() {}
    };
  }
};
