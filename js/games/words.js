import {h, css, isInt, shuffle} from '../kit.js';

export const ANSWERS = `
about above actor adore after again agree ahead alarm album alive allow alone along amber angel apple apron arena arise aroma arrow
award awake aware bacon badge bagel baker balmy banjo basic basil basin batch beach beard beast begin below bench berry birch birth
black blade blank blaze blend bless blink bliss block bloom blown blush board boast bonus boost booth bound brain brake brand brass
brave bread break breed brick bride brief bring brisk broad broke brook broom brown brush buddy build built bunch bunny burst buyer
cabin cable cacao camel candy canoe cargo carol carry carve catch cause cedar chain chair chalk champ chant charm chart chase cheap
check cheek cheer chess chest chick chief child chill chime chips choir chord chunk cider claim clamp clash clasp class clean clear
clerk click cliff climb cloak clock close cloth cloud clove clown coach coast cocoa comet comfy comic coral couch could count court
cover craft crane crate crawl crazy cream creek crept crest crisp croak cross crowd crown crumb crust curly curry curve cycle daily
dairy daisy dance dandy dated debut decor delay delta depth diary diner dizzy dodge doing dough dozen draft drain drama drank drape
drawn dream dress dried drift drill drink drive drone drove duvet dwarf dwell eager eagle early earth easel eaten ebony eight elbow
elder elves ember empty enjoy enter entry equal erase essay event every exact exist extra fable faint fairy faith false fancy feast
fence ferry fetch fever fibre field fiery fifth fifty fight final finch first fixed fizzy flair flake flame flank flare flash flask
fleet flesh flick fling flint float flock flood floor flora floss flour flown fluff fluid fluke flung flute foamy focus foggy force
forge forth forty found foyer frame fresh fried frill frock frond front frost froth frown froze fruit fudge fully funny furry fussy
gable giant giddy given glade glare glass glaze gleam glide glint globe gloom glory gloss glove gnome going goose gorge grace grade
grain grand grant grape graph grasp grass gravy graze great green greet grill grind groan groom group grove growl grown guard guess
guest guide guild gummy gusto habit hairy halve handy happy hardy haste hatch haunt haven hazel heard heart heath heave heavy hedge
hello herbs heron hiker hilly hinge hippo hitch hobby hoist holly honey horse hotel hound house hover human humid hurry husky hutch
icing ideal image index issue ivory jazzy jeans jelly jewel jiffy joint joker jolly joust judge juice juicy jumbo jumpy kayak kebab
khaki kiosk kitty knack knead kneel knelt knife knock knoll known koala label ladle large laser latch later laugh layer leafy leaky
leapt learn lease leash least leave ledge legal lemon lemur level light lilac limbo limit linen liner lived llama loamy local lodge
logic lolly loose lorry lotus lover lower loyal lucid lucky lumpy lunar lunch lyric macaw magic magma maize major maker mango manor
maple march marry marsh match maybe mayor meant medal media melon mercy merge merry messy meter might mimic mince minty minus misty
mixed mixer model moist money month moody moose mossy motel motif motor motto mould mount mouse mouth mover movie muddy munch mushy
music naive nanny nerve never newer newly nicer niche niece night ninja ninth nippy noble noise noisy nomad north notch novel nudge
nurse nutty oasis ocean offer often olive omega onion opera orbit order organ other otter owner ozone paint panda panel panic pansy
pants paper parka party pasta paste pasty patch patio pause peace peach pearl pecan pedal penny perch perky pesto petal phase phone
photo piano picky piece piggy pilot pinch piney pinky piper pitch pivot pixel pixie pizza place plaid plain plait plane plank plant
plate plaza plead pleat pluck plume plump plush poach point poise polar polka poppy porch pouch pound power prank prawn press price
pride prime print prior prism prize proof proud prove prowl prune puffy pulse pupil puppy purse putty quack quail quart queen query
quest queue quick quiet quill quilt quirk quite quota quote racer radar radio rainy raise rally ramen ranch range rapid raven reach
react ready realm rebel recap refer reign relax relay renew repay reply rerun reset resin retro reuse revel rhyme rider ridge right
rinse ripen risen risky rival river rivet roast robin robot rocky rodeo rogue roomy roost rough round rouse route rover rowdy rower
royal rugby ruler rumba rural rusty saint salad salon salsa salty salve samba sandy sassy satin sauce saucy sauna savor scale scalp
scamp scarf scary scene scent scoff scold scone scoop scoot scope score scout scowl scrap screw scrub scuba sedan seize sense serve
setup seven shack shade shady shaft shake shaky shall shame shape share shark sharp shave shawl sheen sheep sheet shelf shell shift
shine shiny shire shirt shoal shock shone shook shoot shore short shout shove shown showy shred shrew shrub shrug shush sieve sight
silly since siren sixth sixty skate skier skiff skill skirt skull skunk slack slant slate sleek sleep sleet slept slice slick slide
slime sling slope sloth slump slurp slush small smart smash smear smell smile smock smoke smoky snack snail snake snaky sneak sniff
snoop snore snort snout snowy snuck soapy sober soggy solar solid solve sonar sonic sooty sorry sound south space spade spare spark
spawn speak spear speck speed spell spend spent spice spicy spike spiky spill spilt spine spiny spire splat split spoil spoke spoof
spook spool spoon spore sport spout spray spree sprig spurt squad stack staff stage stain stair stake stale stalk stall stamp stand
stare start stash state steak steal steam steed steel steep steer stern stick stiff still stilt sting stock stoke stole stomp stone
stony stood stool store stork storm story stout stove strap straw stray strip strut stuck study stuff stump stung stunt style suave
sugar suite sulky sunny super sushi swamp swank swarm sweat sweep sweet swell swept swift swing swipe swirl swish swoon swoop sword
swung syrup tabby table tacky taffy taken taker tally talon tango tangy taper tapir tarot taste tasty tawny teach tease teddy teeth
tempo tenor tense tenth tepid thank their theme there these thick thief thigh thing think third thorn those three threw throw thumb
thump thyme tiara tidal tiger tight timer timid tipsy titan title toast today toddy token tonic tooth topaz topic torch total totem
touch tough towel tower trace track trade trail train trait trash tread treat trend trial tribe trick tried troll troop trout truce
truck truly trump trunk trust truth tubby tulip tummy tunic turbo tutor twang tweak tweed tweet twice twine twirl twist ultra uncle
under unfit unify union unite unity until unzip upper upset urban usage using usual vague valet valid value valve vault vegan venue
verge verse vicar video villa vinyl viola viper viral visit visor vista vital vivid vocal vogue voice voter vowel wacky wafer wagon
waist waltz watch water waver weary weave wedge weigh weird welly whack whale wharf wheat wheel where which whiff while whine whirl
whisk white whole whose widen wider width wield wince winch windy wiser wispy witch witty woken woman women woody woozy wordy world
worry worth would woven wrist write wrong wrote yacht yearn yeast yield yodel young youth yummy zebra zesty zingy`.trim().split(/\s+/);
export const ROUNDS = 5, TRIES = 6;
// g = right place, y = in the word elsewhere, x = not there. A repeated letter is only coloured as often as the answer has it.
export function mark(word, answer) {
  const out = [...'xxxxx'], spare = {};
  for (let i = 0; i < 5; i++) if (word[i] === answer[i]) out[i] = 'g'; else spare[answer[i]] = (spare[answer[i]] || 0) + 1;
  for (let i = 0; i < 5; i++) if (out[i] !== 'g' && spare[word[i]] > 0) { out[i] = 'y'; spare[word[i]]--; }
  return out.join('');
}
const solved = rows => rows.at(-1)?.m === 'ggggg';
const newRound = () => ({phase: 'play', rows: [[], []], done: [false, false], first: -1, took: -1});
function settle(s) {
  const n = s.rows.map(r => solved(r) ? r.length : 0);
  n.forEach((k, p) => s.pts[p] += k ? TRIES + 1 - k : 0);
  s.took = n[0] && n[1] ? (n[0] === n[1] ? s.first : n[0] < n[1] ? 0 : 1) : n[0] ? 0 : n[1] ? 1 : -1;
  if (s.took >= 0) s.wins[s.took]++;
  s.phase = 'reveal';
}

export default {
  create: ({rand}) => ({order: shuffle(ANSWERS.map((_, i) => i), rand).slice(0, ROUNDS), round: 0, wins: [0, 0], pts: [0, 0], ...newRound()}),
  act(s, a, seat, ctx) {
    if (s.over || (seat !== 0 && seat !== 1) || !a) return;
    if (a.k === 'guess') {
      if (s.phase !== 'play' || s.done[seat] || typeof a.w !== 'string' || !/^[a-z]{5}$/.test(a.w)) return;
      s.rows[seat].push({w: a.w, m: mark(a.w, ANSWERS[s.order[s.round]])});
      const got = solved(s.rows[seat]);
      if (got || s.rows[seat].length >= TRIES) { s.done[seat] = true; if (got && s.first < 0) s.first = seat; }
      if (s.done[0] && s.done[1]) settle(s);
    } else if (a.k === 'next') {
      if (s.phase !== 'reveal') return;
      if (s.round >= ROUNDS - 1 || Math.max(...s.wins) >= 3) {
        const [x, y] = s.wins[0] === s.wins[1] ? s.pts : s.wins, w = x === y ? 'draw' : x > y ? 0 : 1;
        s.over = {winner: w, text: `Rounds ${s.wins[0]} to ${s.wins[1]}, points ${s.pts[0]} to ${s.pts[1]}.`};
      } else { s.round++; Object.assign(s, newRound()); }
    }
  },
  hush: s => !s.over && s.phase === 'play',
  status(s, seat, names) {
    if (s.phase === 'reveal') return 'Both boards are open';
    return s.done[seat] ? `Waiting for ${names[1 - seat]}` : `Guess ${s.rows[seat].length + 1} of ${TRIES}`;
  },
  mount(el, api) {
    css('words', CSS);
    const me = api.seat, them = 1 - me;
    let typed = '', last = null, seen = [0, 0], wasShown = false;
    const boards = [me, them].map(p => {
      const tiles = Array.from({length: TRIES}, () => Array.from({length: 5}, () => h('span', {class: 'words-tile'})));
      const rows = tiles.map(t => h('div', {class: 'words-row'}, t));
      const note = h('p', {class: 'words-note'});
      const el = h('section', {class: 'words-tray' + (p === me ? ' mine' : ' theirs'), style: {'--c': api.colors[p]}, 'data-secret': p === me}, h('h3', {}, p === me ? 'Your tray' : api.names[p] + '’s tray'), rows, note);
      return {p, el, tiles, rows, note};
    });
    const roundName = h('h3'), pips = [0, 1, 2, 3, 4].map(() => h('i')), say = h('p', {class: 'words-say', role: 'status'});
    const scores = [0, 1].map(p => { const w = h('b'), pts = h('small'); return {w, pts, el: h('div', {class: 'words-score', style: {'--c': api.colors[p]}}, h('span', {}, p === me ? 'You' : api.names[p]), w, pts)}; });
    const sign = h('div', {class: 'words-sign'}, roundName, h('div', {class: 'words-pips'}, pips), scores.map(x => x.el), say);
    const press = k => {
      const s = last;
      if (!s || s.phase !== 'play' || s.over || s.done[me]) return;
      if (k === 'back') typed = typed.slice(0, -1);
      else if (k === 'enter') {
        if (typed.length < 5) { const r = boards[0].rows[s.rows[me].length]; r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); say.textContent = 'Five letters, please.'; api.sfx('bad'); return; }
        const w = typed; typed = ''; api.sfx('tap'); api.send({k: 'guess', w}); return;
      } else if (typed.length < 5) { typed += k; api.sfx('tick'); }
      say.textContent = ''; paint(s);
    };
    const keyEls = {};
    const key = (k, label) => keyEls[k] = h('button', {class: 'words-key' + (k.length > 1 ? ' wide' : ''), 'data-cur': 'key-' + k, 'data-secret': true, 'aria-label': k === 'back' ? 'delete' : k, onclick: e => { e.currentTarget.blur(); press(k); }}, label);
    const kb = h('div', {class: 'words-keys'}, ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((line, i) => h('div', {}, i === 2 ? key('enter', 'Enter') : null, [...line].map(c => key(c, c)), i === 2 ? key('back', '⌫') : null)));
    const answer = h('div', {class: 'words-answer'}), verdict = h('p', {class: 'words-verdict'}), nextBtn = h('button', {class: 'btn primary big', 'data-cur': 'next', onclick: () => api.send({k: 'next'})});
    const result = h('div', {class: 'words-result'}, h('div', {}, h('span', {}, 'The word was'), answer), verdict, nextBtn);
    const root = h('div', {class: 'words'}, h('div', {class: 'words-scene', html: SCENE}), sign, boards[0].el, boards[1].el, h('div', {class: 'words-foot'}, kb, result));
    el.append(root);
    function paint(s) {
      const shown = s.phase === 'reveal';
      root.classList.toggle('shown', shown);
      roundName.textContent = `Round ${s.round + 1} of ${ROUNDS}`;
      pips.forEach((p, i) => p.className = i < s.round || (i === s.round && shown) ? 'done' : i === s.round ? 'now' : '');
      scores.forEach((x, p) => { x.w.textContent = s.wins[p]; x.pts.textContent = `${s.pts[p]} ${s.pts[p] === 1 ? 'point' : 'points'}`; });
      for (const b of boards) {
        const rows = s.rows[b.p], mine = b.p === me;
        b.tiles.forEach((line, i) => line.forEach((t, j) => {
          const row = rows[i], live = mine && !shown && !s.done[me] && i === rows.length;
          const ch = row ? (mine || shown ? row.w[j] : '') : live ? typed[j] || '' : '';
          if (t.textContent !== ch) t.textContent = ch;
          const cls = 'words-tile' + (row ? ' m-' + row.m[j] : ch ? ' typed' : '') + (live ? ' live' : '');
          if (t.className !== cls) { t.className = cls; t.style.setProperty('--d', j * 110 + 'ms'); }
          t.setAttribute('aria-label', row ? `${ch || 'hidden letter'} ${{g: 'right place', y: 'elsewhere', x: 'not in the word'}[row.m[j]]}` : ch || 'empty');
        }));
        b.note.textContent = solved(rows) ? `Solved in ${rows.length}` : s.done[b.p] ? 'Out of guesses' : mine ? '' : rows.length ? `${rows.length} ${rows.length === 1 ? 'guess' : 'guesses'} so far` : 'Still thinking';
      }
      const best = {};
      for (const r of s.rows[me]) [...r.w].forEach((c, i) => { const v = 'xyg'.indexOf(r.m[i]); if (!(c in best) || v > best[c]) best[c] = v; });
      for (const [k, b] of Object.entries(keyEls)) { b.className = 'words-key' + (k.length > 1 ? ' wide' : '') + (k in best ? ' m-' + 'xyg'[best[k]] : ''); b.disabled = s.done[me]; }
      kb.hidden = shown; result.hidden = !shown;
      if (shown) {
        const a = ANSWERS[s.order[s.round]];
        if (answer.dataset.w !== a) { answer.dataset.w = a; answer.replaceChildren(...[...a].map((c, i) => h('span', {class: 'words-tile m-g', style: {'--d': i * 110 + 'ms'}}, c))); }
        const t = s.took, n = t >= 0 ? s.rows[t].length : 0, tie = solved(s.rows[0]) && solved(s.rows[1]) && s.rows[0].length === s.rows[1].length;
        verdict.textContent = t < 0 ? 'It beat you both. No one takes this round.' : `${t === me ? 'You take' : api.names[t] + ' takes'} the round ${tie ? 'by being quicker' : `in ${n} ${n === 1 ? 'guess' : 'guesses'}`}.`;
        nextBtn.textContent = s.round >= ROUNDS - 1 || Math.max(...s.wins) >= 3 ? 'See who won' : 'Next word';
        say.textContent = '';
      } else if (s.done[me]) say.textContent = solved(s.rows[me]) ? 'Got it. Now you wait, smugly.' : 'No more guesses. Wait for the reveal.';
    }
    const onKey = e => {
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName) || !last || last.phase !== 'play') return;
      const k = e.key === 'Enter' ? 'enter' : e.key === 'Backspace' ? 'back' : /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : null;
      if (!k) return;
      e.preventDefault(); press(k);
    };
    addEventListener('keydown', onKey);
    return {
      update(s) {
        if (last && (s.round !== seen[1])) { typed = ''; say.textContent = ''; }
        const first = !last, n = s.rows[me].length;
        if (!first && s.round === seen[1] && n > seen[0]) { typed = ''; setTimeout(() => api.sfx(solved(s.rows[me] || []) ? 'good' : 'pop'), 500); }
        last = s; seen = [n, s.round];
        const shown = s.phase === 'reveal';
        if (!first && shown && !wasShown) setTimeout(() => api.sfx(s.took === me ? 'good' : 'pop'), 700);
        wasShown = shown;
        paint(s);
      },
      frame() {}, destroy() { removeEventListener('keydown', onKey); }
    };
  }
};

// A night-time print shop: type cases on the wall, prints pegged on a line, a lamp over the bench.
const R = (n, f) => Array.from({length: n}, (_, i) => f(i)).join('');
const SCENE = `<svg viewBox="0 0 1030 650" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><radialGradient id="wrg" cx=".5" cy="0" r=".9"><stop stop-color="#ffd58c" stop-opacity=".55"/><stop offset="1" stop-color="#ffd58c" stop-opacity="0"/></radialGradient></defs>
<rect width="1030" height="650" fill="#33262a"/>
${R(27, i => `<rect x="${i % 9 * 118 - 10}" y="${Math.floor(i / 9) * 92 + 90}" width="110" height="84" rx="4" fill="#4a3328"/><rect x="${i % 9 * 118 - 2}" y="${Math.floor(i / 9) * 92 + 98}" width="94" height="68" fill="#382419"/><path d="M${i % 9 * 118 + 29} ${Math.floor(i / 9) * 92 + 98}v68M${i % 9 * 118 + 61} ${Math.floor(i / 9) * 92 + 98}v68M${i % 9 * 118 - 2} ${Math.floor(i / 9) * 92 + 132}h94" stroke="#4a3328" stroke-width="4"/><rect x="${i % 9 * 118 + 33}" y="${Math.floor(i / 9) * 92 + 168}" width="24" height="7" rx="3" fill="#b8894a"/>`)}
<path d="M0 26Q515 74 1030 26" fill="none" stroke="#d8b98a" stroke-width="3"/>
${[[70, 34, '#f6ead4', 'Aa', -5], [190, 44, '#ef7a5f', '&amp;', 4], [820, 46, '#74c0dc', 'Qq', -3], [945, 34, '#f2b35b', '?', 6]].map(([x, y, f, t, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-38" width="76" height="92" fill="${f}"/><text y="62" font-size="42" text-anchor="middle" font-family="Gloock,serif" fill="#2a1d18">${t}</text><rect x="-5" y="-9" width="10" height="22" rx="3" fill="#a9723f"/></g>`).join('')}
<path d="M515 0V22" stroke="#111" stroke-width="4"/><path d="M462 56Q470 18 515 18T568 56Z" fill="#2f6f62"/><ellipse cx="515" cy="57" rx="30" ry="8" fill="#fff0c4"/>
<rect width="1030" height="650" fill="url(#wrg)"/>
<rect y="455" width="1030" height="195" fill="#6b4329"/><rect y="455" width="1030" height="14" fill="#a9723f"/>${R(4, i => `<path d="M0 ${505 + i * 40}H1030" stroke="#4b2d16" stroke-width="3" opacity=".6"/>`)}
</svg>`;
const CSS = `.words{position:relative;width:100%;height:100%;display:grid;grid-template-columns:auto auto auto;grid-template-rows:auto auto;justify-content:center;align-content:center;align-items:center;gap:14px clamp(12px,2.6cqw,34px);color:#f6ead4;--t:min(58px,(100cqh - 300px)/6,(100cqw - 460px)/8.6)}
.words [hidden]{display:none!important}
.words-scene{position:absolute;inset:0;overflow:hidden}.words-scene svg{width:100%;height:100%}
.words-tray{position:relative;padding:10px 14px 4px;border-radius:12px;background:#241710f2;border-top:6px solid var(--c);box-shadow:0 0 0 3px #a9723f,0 22px 40px #0009;text-align:center}
.words-tray h3{font:400 20px var(--disp);margin:0 0 8px;white-space:nowrap}
.words-tray.mine{grid-column:2;grid-row:1}.words-tray.theirs{grid-column:3;grid-row:1;--s:.66}
.words-row{display:flex;gap:6px;justify-content:center;margin-bottom:6px}.words-row.shake{animation:words-shake .4s}
@keyframes words-shake{25%{transform:translateX(-10px)}50%{transform:translateX(8px)}75%{transform:translateX(-4px)}}
.words-tile{width:var(--t);height:var(--t);display:grid;place-items:center;border-radius:7px;background:#3d2a1d;box-shadow:inset 0 3px 6px #0008;font:400 calc(var(--t)*.56)/1 var(--disp);text-transform:uppercase;color:#2a170b}
.theirs .words-tile{width:calc(var(--t)*.76);height:calc(var(--t)*.76);font-size:calc(var(--t)*.42)}.theirs .words-row{gap:4px;margin-bottom:4px}
.words-tile.live{box-shadow:inset 0 0 0 2px #f2b35b88}
.words-tile.typed{background:linear-gradient(150deg,#e9c48c,#c08f55);box-shadow:0 4px 0 #7c4f27,inset 0 1px 0 #fff6;animation:words-pop .18s}
@keyframes words-pop{from{transform:translateY(-10px) scale(1.15)}}
.words-tile.m-g,.words-tile.m-y,.words-tile.m-x{color:#fff;text-shadow:0 2px 0 #0006;animation:words-flip .5s var(--d) both;box-shadow:0 4px 0 #0007,inset 0 1px 0 #fff5}
.words-tile.m-g{background:linear-gradient(150deg,#4fa866,#2f7a48)}.words-tile.m-y{background:linear-gradient(150deg,#d99a24,#a96f0c)}.words-tile.m-x{background:linear-gradient(150deg,#6e6a68,#4f4b4a)}
@keyframes words-flip{0%{transform:rotateX(0);filter:brightness(1.6)}50%{transform:rotateX(90deg)}100%{transform:none}}
.words-note{margin:2px 0 4px;min-height:24px;font-weight:600}
.words-sign{grid-column:1;grid-row:1;position:relative;width:200px;padding:16px;border-radius:12px;background:#f6ead4;color:#1a2a22;text-align:center;box-shadow:0 0 0 3px #a9723f,0 22px 40px #0009;display:grid;gap:10px}
.words-sign h3{margin:0;font:400 23px var(--disp)}
.words-pips{display:flex;justify-content:center;gap:7px}.words-pips i{width:18px;height:18px;border-radius:4px;background:#d8c7a2}.words-pips .done{background:#7c4f27}.words-pips .now{background:#f2b35b;box-shadow:0 0 0 2px #7c4f27}
.words-score{display:grid;grid-template-columns:1fr auto;align-items:center;text-align:left;padding:6px 10px;border-radius:9px;background:var(--c);color:#14231d}
.words-score span{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.words-score b{grid-row:span 2;font:400 34px var(--disp);padding-left:8px}.words-score small{font-size:15px;font-weight:600}
.words-say{margin:0;min-height:46px;font-weight:600}
.words-foot{grid-column:1/-1;grid-row:2;position:relative;min-height:166px;display:flex;align-items:center;justify-content:center}
.words-keys{display:grid;gap:8px;justify-items:center}.words-keys>div{display:flex;gap:6px}
.words-key{width:min(48px,8.6cqw);height:min(50px,8cqh);padding:0;border-radius:12px;border:2px solid #c99a5b;background:#171210;color:#f6ead4;font:700 20px Figtree,sans-serif;text-transform:uppercase;box-shadow:0 5px 0 #0c0806;cursor:pointer}
.words-key.wide{width:min(84px,13cqw);font-size:16px;text-transform:none}
.words-key:hover:enabled{transform:translateY(-2px)}.words-key:active:enabled{transform:translateY(4px);box-shadow:0 1px 0 #0c0806}.words-key:disabled{opacity:.5}
.words-key.m-g{background:#2f7a48;border-color:#8fd3a0}.words-key.m-y{background:#a96f0c;border-color:#ffd98a}.words-key.m-x{background:#5a5654;border-color:#777;color:#c9c4c0;opacity:.55}
.words-result{display:flex;align-items:center;gap:28px;padding:16px 26px;border-radius:14px;background:#241710f5;box-shadow:0 0 0 3px #a9723f,0 22px 40px #0009;animation:rise .4s .5s both}
.words-result span{font-weight:600}.words-answer{display:flex;gap:5px;margin-top:4px}.words-answer .words-tile{width:44px;height:44px;font-size:26px}
.words-verdict{margin:0;max-width:240px;font:400 21px/1.25 var(--disp)}
@container (max-width:700px){.words{--t:min(46px,(100cqw - 74px)/9.2,(100cqh - 330px)/6);gap:10px 8px;grid-template-columns:auto auto}
.words-sign{grid-column:1/-1;grid-row:1;width:calc(100cqw - 20px);box-sizing:border-box;padding:6px 8px;grid-template-columns:1fr 1fr;gap:6px}.words-sign h3{font-size:18px;text-align:left}.words-say{grid-column:1/-1;min-height:0}.words-say:empty{display:none}.words-score small{display:none}.words-score b{grid-row:auto;font-size:22px}
.words-tray{padding:6px 6px 2px;grid-row:2!important}.words-tray.mine{grid-column:1}.words-tray.theirs{grid-column:2}.words-tray h3{font-size:16px;margin-inline:auto;max-width:calc(var(--t)*4);overflow:hidden;text-overflow:ellipsis}.theirs .words-tile{width:calc(var(--t)*.6);height:calc(var(--t)*.6);font-size:calc(var(--t)*.34)}.words-row{gap:3px;margin-bottom:3px}.theirs .words-row{gap:2px}.words-note{font-size:16px;max-width:calc(var(--t)*5.4)}
.words-foot{grid-row:3}.words-keys>div{gap:3px}.words-key{width:calc((100cqw - 40px)/10);height:46px;border-width:1px;font-size:18px}.words-key.wide{width:calc((100cqw - 40px)/10*1.55);font-size:14px}
.words-result{flex-direction:column;gap:8px;padding:10px 16px;text-align:center}.words-result .words-answer .words-tile{width:36px;height:36px;font-size:22px}.words-verdict{font-size:18px}}`;
