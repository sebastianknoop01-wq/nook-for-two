// Little Wilds: every wildling, move, item and type. Plain data, shared by the rules and the screen.
export const TYPES = {plain: ['Plain', '#c9b79c'], leaf: ['Leaf', '#6fbf4f'], ember: ['Ember', '#f0713a'], tide: ['Tide', '#3f9fe0'], spark: ['Spark', '#f3c52e'], stone: ['Stone', '#a08a6c'], gust: ['Gust', '#8fd3d6'], dusk: ['Dusk', '#8a62c9']};
const STRONG = {plain: '', leaf: 'tide stone', ember: 'leaf dusk', tide: 'ember stone', spark: 'tide gust', stone: 'ember spark', gust: 'leaf dusk', dusk: 'plain spark'}, WEAK = {plain: 'stone dusk', leaf: 'ember gust leaf', ember: 'tide stone ember', tide: 'leaf tide', spark: 'leaf stone spark', stone: 'leaf tide', gust: 'spark stone', dusk: 'ember dusk'};
export const effect = (a, d) => STRONG[a].split(' ').includes(d) ? 1.6 : WEAK[a].split(' ').includes(d) ? .6 : 1;
export const against = t => ({strong: STRONG[t].split(' ').filter(Boolean), weak: WEAK[t].split(' ').filter(Boolean)});
// Moves: [name, type, power, accuracy, extra, what it says]. extra: st = [condition, chance], up/dn = [stat, steps, chance], heal, all = both friends, drain, first = goes early.
const M = {
  bump: ['Bump', 'plain', 42, 100], tumble: ['Tumble', 'plain', 60, 100], bonk: ['Big Bonk', 'plain', 88, 90], silly: ['Silly Face', 'plain', 0, 100, {dn: ['def', 1]}, 'Lowers a foe\'s guard'], pep: ['Pep Talk', 'plain', 0, 0, {up: ['atk', 1], all: 1}, 'Raises your side\'s attack'], dart: ['Quick Dart', 'plain', 40, 100, {first: 1}, 'Goes first'],
  leafflick: ['Leaf Flick', 'leaf', 42, 100], vine: ['Vine Snap', 'leaf', 62, 100], acorn: ['Acorn Storm', 'leaf', 82, 95], pollen: ['Sleepy Pollen', 'leaf', 0, 75, {st: ['doze', 100]}, 'Makes a foe doze off'], sunsip: ['Sun Sip', 'leaf', 0, 0, {heal: .45}, 'Heals itself'], forest: ['Forest Crash', 'leaf', 104, 85],
  hotpaw: ['Hot Paw', 'ember', 42, 100, {st: ['burn', 10]}], cinder: ['Cinder Spit', 'ember', 60, 100, {st: ['burn', 20]}], flare: ['Flare Up', 'ember', 82, 95, {st: ['burn', 20]}], warm: ['Warm Glow', 'ember', 0, 0, {up: ['atk', 2]}, 'Raises its own attack a lot'], bonfire: ['Bonfire', 'ember', 104, 85, {st: ['burn', 10]}],
  splosh: ['Splosh', 'tide', 42, 100], bubble: ['Bubble Pop', 'tide', 60, 100, {dn: ['spd', 1, 30]}], riptide: ['Rip Current', 'tide', 82, 95], rain: ['Soft Rain', 'tide', 0, 0, {heal: .3, all: 1}, 'Heals your whole side'], wallop: ['Wave Wallop', 'tide', 104, 85],
  static: ['Static', 'spark', 42, 100, {st: ['numb', 10]}], fizz: ['Fizz Bolt', 'spark', 62, 100], clap: ['Sky Clap', 'spark', 82, 95, {st: ['numb', 20]}], tingle: ['Tingle', 'spark', 0, 85, {st: ['numb', 100]}, 'Numbs a foe, so it is slow'], storm: ['Whole Storm', 'spark', 104, 80, {st: ['numb', 20]}],
  pebble: ['Pebble Toss', 'stone', 42, 100], rock: ['Rock and Roll', 'stone', 62, 100], boulder: ['Boulder Drop', 'stone', 84, 90], brace: ['Brace', 'stone', 0, 0, {up: ['def', 2]}, 'Raises its own guard a lot'], slide: ['Mountain Slide', 'stone', 104, 80],
  flutter: ['Flutter', 'gust', 42, 100], swipe: ['Air Swipe', 'gust', 62, 100], dive: ['Cloud Dive', 'gust', 82, 95], breeze: ['Kind Breeze', 'gust', 0, 0, {up: ['spd', 1], all: 1}, 'Speeds up your side'], skyfall: ['Sky Tumble', 'gust', 104, 85],
  spook: ['Spook', 'dusk', 42, 100], nip: ['Shadow Nip', 'dusk', 62, 100], chill: ['Midnight Chill', 'dusk', 80, 95, {dn: ['atk', 1, 25]}], lullaby: ['Lullaby', 'dusk', 0, 65, {st: ['doze', 100]}, 'Sings a foe to sleep'], sip: ['Dream Sip', 'dusk', 62, 100, {drain: .5}, 'Heals half the harm it does'], eclipse: ['Blackout', 'dusk', 104, 85],
  aurora: ['Aurora Crown', 'gust', 98, 95, {up: ['def', 1, 100]}, 'Hits hard and raises its guard']
};
export const MOVES = Object.fromEntries(Object.entries(M).map(([id, [name, type, pow, acc, x = {}, say]]) => [id, {id, name, type, pow, acc, x, say: say || (x.st ? `May ${({burn: 'burn', numb: 'numb', doze: 'doze'})[x.st[0]]} the foe` : x.dn ? 'May slow the foe' : pow > 100 ? 'Huge, but can miss' : 'A solid hit')}]));
// Wildlings: id, name, type, [health, attack, guard, speed], how easy to befriend 0..1, moves by level, next form [level, id], about.
const learn = s => s.split(' ').map(q => { const [l, m] = q.split(':'); return [+l, m]; });
const S = (id, name, type, b, ease, moves, next, about) => ({id, name, type, b, ease, moves: learn(moves), next, about});
export const LIST = [
  S('dozel', 'Dozel', 'leaf', [52, 48, 52, 46], .35, '1:bump 1:leafflick 7:silly 10:vine 15:sunsip 19:acorn 24:pollen 31:forest', [14, 'dormoak'], 'Sleeps in the acorn cap it hatched in. Refuses to discuss what happens when it outgrows it.'),
  S('dormoak', 'Dormoak', 'leaf', [68, 62, 70, 56], .2, '1:bump 1:leafflick 7:silly 10:vine 15:sunsip 19:acorn 24:pollen 31:forest', [28, 'elderoak'], 'Its cap has started to sprout. It waters itself by standing in the rain and looking pleased.'),
  S('elderoak', 'Elderoak', 'leaf', [92, 84, 92, 66], .1, '1:bump 1:leafflick 7:silly 10:vine 15:sunsip 19:acorn 24:pollen 31:forest', null, 'Birds nest in its branches. It walks very smoothly so as not to wake them.'),
  S('smoulby', 'Smoulby', 'ember', [44, 55, 42, 58], .35, '1:bump 1:hotpaw 7:dart 10:cinder 15:warm 19:flare 24:tumble 31:bonfire', [14, 'ashpaw'], 'The end of its tail never goes out. Very popular at picnics, less so in hay barns.'),
  S('ashpaw', 'Ashpaw', 'ember', [58, 72, 56, 72], .2, '1:bump 1:hotpaw 7:dart 10:cinder 15:warm 19:flare 24:tumble 31:bonfire', [28, 'pyranda'], 'Leaves warm paw prints. You can find one in winter by looking for the snow it melted.'),
  S('pyranda', 'Pyranda', 'ember', [76, 98, 72, 92], .1, '1:bump 1:hotpaw 7:dart 10:cinder 15:warm 19:flare 24:tumble 31:bonfire', null, 'Its collar burns brighter when it is showing off, which is always.'),
  S('paddlit', 'Paddlit', 'tide', [54, 50, 50, 46], .35, '1:bump 1:splosh 7:silly 10:bubble 15:rain 19:riptide 24:tumble 31:wallop', [14, 'plashbill'], 'Slaps the water with its tail to say hello. And goodbye. And for lunch.'),
  S('plashbill', 'Plashbill', 'tide', [70, 66, 66, 58], .2, '1:bump 1:splosh 7:silly 10:bubble 15:rain 19:riptide 24:tumble 31:wallop', [28, 'maelbill'], 'Can hold its breath for an hour and a grudge for a year.'),
  S('maelbill', 'Maelbill', 'tide', [94, 88, 84, 68], .1, '1:bump 1:splosh 7:silly 10:bubble 15:rain 19:riptide 24:tumble 31:wallop', null, 'Carries a small tide pool on its back. Something lives in there. It will not say what.'),
  S('tuffet', 'Tuffet', 'plain', [56, 42, 46, 40], .85, '1:bump 5:silly 9:tumble 13:pep 20:bonk 26:brace', [16, 'tuffalo'], 'Nobody is sure how much of it is wool. One was shaved once and nothing was underneath.'),
  S('tuffalo', 'Tuffalo', 'plain', [98, 82, 78, 52], .35, '1:bump 5:silly 9:tumble 13:pep 20:bonk 26:brace', null, 'Charges first and apologises after.'),
  S('pipwick', 'Pipwick', 'gust', [40, 44, 36, 64], .85, '1:flutter 5:dart 9:swipe 14:breeze 20:dive 28:skyfall', [15, 'galewick'], 'The wick on its head lights when it sings. Travellers follow them home.'),
  S('galewick', 'Galewick', 'gust', [66, 78, 58, 104], .35, '1:flutter 5:dart 9:swipe 14:breeze 20:dive 28:skyfall', null, 'Delivers letters in stormy weather. Reads them first.'),
  S('budkin', 'Budkin', 'leaf', [46, 46, 50, 38], .8, '1:leafflick 6:silly 9:vine 13:pollen 18:sunsip 22:acorn 30:forest', [17, 'belladaze'], 'Keeps its petals shut until it trusts you. Bribery with sunlight is accepted.'),
  S('belladaze', 'Belladaze', 'leaf', [78, 80, 80, 66], .3, '1:leafflick 6:silly 9:vine 13:pollen 18:sunsip 22:acorn 30:forest', null, 'Its scent makes people forget what they walked into the room for.'),
  S('fungling', 'Fungling', 'dusk', [50, 46, 52, 34], .75, '1:spook 6:pollen 10:nip 15:sip 21:chill 29:eclipse', [18, 'morelord'], 'Grows a new spot for every secret it is told.'),
  S('morelord', 'Morelord', 'dusk', [88, 78, 90, 48], .3, '1:spook 6:pollen 10:nip 15:sip 21:chill 29:eclipse', null, 'Rules a small patch of forest with great seriousness.'),
  S('fizzby', 'Fizzby', 'spark', [42, 50, 40, 60], .7, '1:static 6:dart 10:fizz 15:tingle 20:clap 29:storm', [17, 'voltumble'], 'Makes honey that pops on your tongue. Do not store it near a radio.'),
  S('voltumble', 'Voltumble', 'spark', [70, 86, 64, 88], .28, '1:static 6:dart 10:fizz 15:tingle 20:clap 29:storm', null, 'Bounces off things on purpose to build up a charge. Mostly on purpose.'),
  S('blubbin', 'Blubbin', 'tide', [58, 42, 46, 40], .8, '1:splosh 6:tingle 10:bubble 15:rain 20:riptide 29:wallop', [18, 'bellagoon'], 'Mostly water and good intentions.'),
  S('bellagoon', 'Bellagoon', 'tide', [96, 74, 74, 62], .3, '1:splosh 6:tingle 10:bubble 15:rain 20:riptide 29:wallop', null, 'Whole bays glow when they gather to dance.'),
  S('koiby', 'Koiby', 'tide', [44, 52, 42, 56], .7, '1:splosh 6:dart 10:bubble 16:pep 20:riptide 29:wallop', [20, 'koimperor'], 'Swims through air when it is damp enough. It has never explained how.'),
  S('koimperor', 'Koimperor', 'tide', [78, 92, 70, 82], .22, '1:splosh 6:dart 10:bubble 16:pep 20:riptide 29:wallop', null, 'Expects a small bow. A nod will do if your hands are full.'),
  S('kitelet', 'Kitelet', 'gust', [42, 46, 44, 58], .7, '1:flutter 6:silly 10:swipe 15:breeze 20:dive 29:skyfall', [19, 'stratomanta'], 'Was let go by a child on a windy day, the story goes, and decided to stay up.'),
  S('stratomanta', 'Stratomanta', 'gust', [82, 80, 74, 84], .25, '1:flutter 6:silly 10:swipe 15:breeze 20:dive 29:skyfall', null, 'When it passes over, people take their washing in.'),
  S('craglet', 'Craglet', 'stone', [46, 52, 62, 30], .7, '1:pebble 6:brace 10:rock 16:tumble 20:boulder 29:slide', [20, 'cragantua'], 'Picks a rock to live under and defends it with its life. Then finds a nicer rock.'),
  S('cragantua', 'Cragantua', 'stone', [90, 86, 106, 36], .22, '1:pebble 6:brace 10:rock 16:tumble 20:boulder 29:slide', null, 'Appears on some maps by mistake.'),
  S('wispurr', 'Wispurr', 'dusk', [42, 52, 40, 62], .6, '1:spook 7:lullaby 10:nip 16:sip 20:chill 29:eclipse', [20, 'phantabby'], 'Knocks things off shelves in houses where nobody owns a cat.'),
  S('phantabby', 'Phantabby', 'dusk', [70, 88, 64, 94], .22, '1:spook 7:lullaby 10:nip 16:sip 20:chill 29:eclipse', null, 'Has nine lives and is haunting you with the first four.'),
  S('nibbat', 'Nibbat', 'dusk', [40, 50, 38, 66], .7, '1:spook 6:flutter 10:nip 15:dart 20:chill 27:dive 32:eclipse', [18, 'vesperon'], 'Only eats fruit but likes the drama of living in a cave.'),
  S('vesperon', 'Vesperon', 'dusk', [68, 82, 62, 98], .25, '1:spook 6:flutter 10:nip 15:dart 20:chill 27:dive 32:eclipse', null, 'The stars on its wings match the sky on the night it evolved.'),
  S('pebbit', 'Pebbit', 'stone', [44, 50, 54, 50], .65, '1:pebble 6:dart 10:rock 16:brace 20:boulder 29:slide', [21, 'bouldhare'], 'Sits so still that hikers stack it into little towers.'),
  S('bouldhare', 'Bouldhare', 'stone', [76, 90, 84, 72], .22, '1:pebble 6:dart 10:rock 16:brace 20:boulder 29:slide', null, 'One hop, one new valley.'),
  S('toastoad', 'Toastoad', 'ember', [54, 52, 52, 34], .65, '1:hotpaw 6:silly 10:cinder 16:brace 20:flare 29:bonfire', [22, 'magmatoad'], 'Its back is the right temperature for exactly two slices.'),
  S('magmatoad', 'Magmatoad', 'ember', [94, 88, 86, 44], .2, '1:hotpaw 6:silly 10:cinder 16:brace 20:flare 29:bonfire', null, 'Burps count as weather.'),
  S('scorchid', 'Scorchid', 'ember', [62, 80, 60, 78], .3, '1:hotpaw 8:pollen 12:cinder 18:vine 22:flare 28:sunsip 32:bonfire', null, 'A flower that caught fire, liked it, and kept going.'),
  S('nimbaa', 'Nimbaa', 'gust', [76, 64, 70, 62], .35, '1:flutter 8:lullaby 12:swipe 18:rain 22:dive 30:skyfall', null, 'Counting them does work, but they drift off before you do.'),
  S('geodillo', 'Geodillo', 'stone', [70, 74, 100, 40], .3, '1:pebble 8:brace 12:rock 18:tumble 22:boulder 31:slide', null, 'Dull as a brick outside. Rolls over to show the good side to friends.'),
  S('teslynx', 'Teslynx', 'spark', [64, 86, 58, 98], .22, '1:static 8:dart 12:fizz 18:nip 22:clap 31:storm', null, 'If your hair stands up, one is behind you.'),
  S('aurelk', 'Aurelk', 'gust', [108, 104, 100, 96], .14, '1:swipe 1:dive 1:sunsip 1:aurora 40:skyfall', null, 'The Sky Lantern. Its antlers light the valley at night, when it is in the mood.')
];
LIST.forEach((q, i) => { q.n = i + 1; });
export const KIN = Object.fromEntries(LIST.map(q => [q.id, q])), STARTERS = ['dozel', 'smoulby', 'paddlit'];
// Things in the bag. use: heal (part of health), cure, wake (brings back a fainted friend), catch (how good a lantern is).
export const ITEMS = {
  paper: {name: 'Paper lantern', say: 'A wildling that likes you may climb in', cost: 15, catch: 1}, glass: {name: 'Glass lantern', say: 'Harder to say no to', cost: 45, catch: 1.7, need: 1}, gold: {name: 'Gold lantern', say: 'Almost nobody says no', cost: 140, catch: 3, need: 3},
  berry: {name: 'Berry', say: 'Heals 40 health', cost: 12, heal: 40}, pie: {name: 'Berry pie', say: 'Heals all health and any trouble', cost: 45, heal: 999, cure: 1, need: 1}, tea: {name: 'Mint tea', say: 'Cures burns, numbness and dozing', cost: 12, cure: 1}, seed: {name: 'Sunrise seed', say: 'Brings a fainted friend back at half health', cost: 60, wake: .5}
};
export const WOE = {burn: 'burned', numb: 'numb', doze: 'dozing'};
export const need = lv => Math.round(8 + lv * lv * 1.05), TOP = 50;
export const stats = m => { const b = KIN[m.sp].b, f = v => Math.floor(v * 2 * m.lv / 100) + 5; return {hp: Math.floor(b[0] * 2 * m.lv / 100) + m.lv + 12, atk: f(b[1]), def: f(b[2]), spd: f(b[3])}; };
export function make(sp, lv, id = 0, gold = 0) { const kn = KIN[sp].moves.filter(q => q[0] <= lv).map(q => q[1]), m = {id, sp, lv, xp: 0, hp: 0, st: '', mv: kn.slice(-4), kn}; if (gold) m.g = 1; if (!m.mv.some(q => MOVES[q].pow)) m.mv[0] = kn.find(q => MOVES[q].pow); m.hp = stats(m).hp; return m; }
