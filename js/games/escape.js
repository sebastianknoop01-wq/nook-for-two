import {h, css, shuffle, pick, isInt, section} from '../kit.js';
// Each puzzle: {title, obj: how it is drawn, by: who holds the lock, see: [what 0 sees, what 1 sees], lock, ans}
// Clues carry their facts as plain fields next to the words, so the tests can solve every seed from them.
export const HUE = [['red', '#c9473a'], ['blue', '#3f8dab'], ['green', '#5a9a56'], ['yellow', '#f2b35b'], ['purple', '#8a6296'], ['white', '#f6ead4'], ['black', '#17211e']];
export const GLYPH = ['M12 3l9 17H3Z', 'M12 3a9 9 0 1 0 .1 0Z', 'M4 4h16v16H4Z', 'M12 2l10 10-10 10L2 12Z', 'M3 9h6V3h6v6h6v6h-6v6H9v-6H3Z', 'M12 2l3 7h7l-6 5 2 8-6-5-6 5 2-8-6-5h7Z', 'M16 3a9 9 0 1 0 5 13A8 8 0 0 1 16 3Z', 'M12 21S3 14 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 14 12 21 12 21Z', 'M4 12a8 8 0 0 1 16 0v8H4Z', 'M12 2c5 7 7 9 7 13a7 7 0 0 1-14 0c0-4 2-6 7-13Z'];
const GNAME = ['triangle', 'circle', 'square', 'diamond', 'cross', 'star', 'moon', 'heart', 'arch', 'drop'];
export const ROOMS = [['The Study', 'Rain on the window, one locked desk, and a door that wants three answers.'], ['The Greenhouse', 'Warm, dripping, and full of plants that seem to be listening.'], ['The Observatory', 'The dome is open to the night. Somebody has stopped the sky half way.'], ['The Vault', 'Cold air. A round door. Almost out.']];
export const TIME = 1500, COST = 60;
const pair = (seat, mine, other) => seat ? [other, mine] : [mine, other], two = n => String(n).padStart(2, '0');
const hhmm = m => { m = ((m % 720) + 720) % 720; return two(Math.floor(m / 60) || 12) + two(m % 60); };
const txt = (v, more) => ({t: 'text', v, ...more});

function room(n, r) {
  const f = n % 2, R = k => Math.floor(r() * k), some = (list, k) => shuffle(list, r).slice(0, k), all = k => some([...Array(k).keys()], k), coin = () => R(2) === 0;
  if (n === 0) {
    // Books: two torn pages give two orders, and only the lock holder knows which ink to believe.
    const c = all(7), d = c.map(() => R(10)), code = o => o.map(x => d[c.indexOf(x)]).join('');
    let blue, black; do { blue = some(c, 4); black = some(c, 4); } while (code(blue) === code(black));
    const ink = pick(['blue', 'black'], r);
    const page = (col, o) => ({t: 'page', ink: col, order: o, v: o.map((x, k) => ['First', 'then', 'then', 'and last'][k] + ' the ' + HUE[x][0] + ' one').join(', ') + '.'});
    const slow = 5 * (2 + R(8)), fast = 5 * (2 + R(8)), tall = R(144) * 5, other = R(144) * 5, weekend = coin(), day = pick(weekend ? ['Saturday', 'Sunday'] : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], r);
    const tags = some([...GLYPH.keys()], 5), flip = some(tags, 2);
    let plan, up; do { plan = tags.map(() => R(2)); up = plan.map((x, i) => flip.includes(tags[i]) ? 1 - x : x); } while (!up.includes(1) || !up.includes(0));
    return [
      {title: 'The bookshelf', obj: 'shelf', by: f, see: pair(f,
        [txt('A shelf of coloured books. Each spine has a number.'), {t: 'books', v: c.map((x, i) => [x, d[i]])}, txt(`Scratched into the shelf: "Believe only what I wrote in ${ink} ink."`, {trust: ink})],
        [txt('Two torn pages, both in the same handwriting.'), ...shuffle([page('blue', blue), page('black', black)], r)]), lock: {t: 'digits', n: 4}, ans: code(ink === 'blue' ? blue : black)},
      {title: 'The stopped clock', obj: 'clock', by: 1 - f, see: pair(1 - f,
        [txt(`A note in the desk: "From Monday to Friday I ran the tall clock ${slow} minutes slow, so guests stayed longer. At weekends I ran it ${fast} minutes fast, to be rid of them."`, {slow, fast}), txt('The lock wants the true time when the clock stopped.')],
        [txt(`The wall calendar stopped with it, on a ${day}.`, {weekend}), {t: 'clock', label: 'Tall clock', v: [Math.floor(tall / 60) || 12, tall % 60]}, {t: 'clock', label: 'Mantel clock', v: [Math.floor(other / 60) || 12, other % 60]}]),
        lock: {t: 'digits', n: 4, hint: 'Hours then minutes, like 0725'}, ans: hhmm(weekend ? tall - fast : tall + slow)},
      {title: 'The fuse box', obj: 'fuse', by: f, see: pair(f,
        [txt('Five brass levers, each with a mark. The wiring plan is missing.'), txt(`Chalked inside the lid: "I wired the ${GNAME[flip[0]]} and the ${GNAME[flip[1]]} upside down. Set those two against the plan."`, {flip})],
        [txt('A wiring plan, pinned behind the curtain. Its marks are in no special order.'), {t: 'wires', v: shuffle(tags.map((g, i) => [g, plan[i]]), r)}]), lock: {t: 'levers', n: 5, tags}, ans: up.join('')}];
  }
  if (n === 1) {
    // Vines: two carry all four tiles, and a fifth leaf tells them apart.
    const g = all(10), want = g.slice(0, 4), X = g[4], Y = g[5], has = coin(), upward = coin();
    const good = shuffle([...want, has ? X : Y], r); let twin; do { twin = shuffle([...want, has ? Y : X], r); } while (twin.filter(x => want.includes(x)).join() === good.filter(x => want.includes(x)).join());
    const miss = k => shuffle([...want.filter(x => x !== want[k]), has ? X : Y, g[6 + k]], r);
    const read = good.filter(x => want.includes(x)); if (upward) read.reverse();
    const sun = 1 + R(6), moon = 1 + R(6), rain = 2 + R(5), sum = sun + moon, total = sum + rain, autumn = coin();
    const wrong = sum >= 10 || sun > 1 && moon > 1 && coin() ? sum - 2 : sum + 2;
    const diary = (season, v) => ({t: 'diary', season, sum: v, v: `"In ${season}, sun and moon together make ${v}. The rest is rain."`});
    let seq, ans, mirror, reverse; do {
      seq = Array.from({length: 6}, () => R(4)); [mirror, reverse] = pick([[1, 0], [0, 1], [1, 1]], r);
      const t = (m, v) => (v ? [...seq].reverse() : seq).map(x => m ? 3 - x : x).join(''); ans = t(mirror, reverse);
      if (new Set([t(0, 0), t(0, 1), t(1, 0), t(1, 1)]).size < 4) ans = null;
    } while (!ans);
    return [
      {title: 'The garden gate', obj: 'gate', by: f, see: pair(f,
        [txt('Four stone tiles. They sink when pressed, and only in the right order.'), txt(`A plant label: "The true vine carries all four tiles, and ${has ? 'a' : 'never a'} ${GNAME[X]}${has ? ' as well' : ''}."`, {has, extra: X})],
        [txt(`Four vines climb the wall. A tag says: "Read the true one from the ${upward ? 'root upwards' : 'top downwards'}."`, {upward}), {t: 'cols', v: shuffle([good, twin, miss(0), miss(1)], r)}]),
        lock: {t: 'glyphs', opts: shuffle(want, r)}, ans: read.join()},
      {title: 'The feeding tank', obj: 'tank', by: 1 - f, see: pair(1 - f,
        [txt('Three taps: sun water, moon water and rain water. Each goes from 0 to 9.'), txt(`On the tank: "In all, ${total} measures." Under it: "${sun === moon ? 'Sun and moon take the same.' : sun > moon ? `Sun beats moon by ${sun - moon}.` : `Moon beats sun by ${moon - sun}.`}"`, {total, diff: sun - moon}), txt(`Outside, the leaves are ${autumn ? 'turning brown: it is autumn' : 'just opening: it is spring'}.`, {season: autumn ? 'autumn' : 'spring'})],
        [txt('A gardener\'s diary with two marked pages.'), ...shuffle([diary(autumn ? 'autumn' : 'spring', sum), diary(autumn ? 'spring' : 'autumn', wrong)], r)]),
        lock: {t: 'digits', n: 3, hint: 'Sun, moon, rain'}, ans: `${sun}${moon}${rain}`},
      {title: 'The singing flowers', obj: 'pond', by: f, see: pair(f,
        [txt('Four flowers. Each hums when touched.'), txt(`Carved on a stone: "${mirror ? 'The pond swaps left for right.' : 'The pond keeps left as left.'} ${reverse ? 'Sing the song backwards, last note first.' : 'Sing the song as you see it.'}"`, {mirror, reverse})],
        [txt('In the pond, a reflection of four pale flowers glowing one at a time, over and over.'), {t: 'blink', v: seq}]), lock: {t: 'flowers', n: 6}, ans}];
  }
  if (n === 2) {
    const g = some([...GLYPH.keys()], 4), bear = some([...Array(72).keys()], 4).map(x => String(x * 5).padStart(3, '0')), tails = all(4).map(x => x + 1), rank = R(4);
    const RANK = ['longest', 'second longest', 'second shortest', 'shortest'];
    const cols = some([0, 1, 2, 3, 4, 5], 5), orbit = all(5), size = all(5), moon = R(5), by = pick(['orbit', 'size'], r), rise = coin();
    const planets = cols.map((c, i) => [c, orbit[i] + 1, size[i] + 1, i === moon ? 1 : 0]);
    const wake = planets.filter(p => !p[3]).sort((a, b) => { const k = by === 'orbit' ? 1 : 2; return rise ? a[k] - b[k] : b[k] - a[k]; }).map(p => p[0]);
    const born = 1800 + R(60), fav = pick(['red', 'white'], r);
    const comet = col => { let first, every; do { every = 35 + 5 * R(9); first = 1600 + R(120); } while ((born - first) % every === 0); return {col, first, every}; };
    const next = c => c.first + Math.ceil((born - c.first) / c.every) * c.every;
    let red, white; do { red = comet('red'); white = comet('white'); } while (next(red) === next(white));
    return [
      {title: 'The telescope', obj: 'scope', by: f, see: pair(f,
        [txt(`A card on the eyepiece: "Point me at the comet with the ${RANK[rank]} tail."`, {rank}), {t: 'log', v: g.map((x, i) => [x, bear[i]])}],
        [txt('Through the slit in the dome you can see four comets.'), {t: 'sky', v: shuffle(g.map((x, i) => [x, tails[i]]), r)}]),
        lock: {t: 'digits', n: 3, hint: 'The bearing, three figures'}, ans: bear[tails.indexOf(4 - rank)]},
      {title: 'The clockwork sky', obj: 'orrery', by: 1 - f, see: pair(1 - f,
        [txt('Five brass keys, one for each planet. Only four should turn.'), txt(`Engraved below: "Let the planet with a moon sleep. Wake the rest from the ${by === 'orbit' ? (rise ? 'nearest the sun to the farthest' : 'farthest from the sun to the nearest') : (rise ? 'smallest to the largest' : 'largest to the smallest')}."`, {by, rise})],
        [txt('A model of the planets going round a brass sun.'), {t: 'orrery', v: planets}]),
        lock: {t: 'planets', opts: shuffle(cols, r), n: 4}, ans: wake.join()},
      {title: 'The comet cabinet', obj: 'cabinet', by: f, see: pair(f,
        [txt(`A plaque: "Born ${born}. I saw my favourite, the ${fav} comet, when it first came back after that."`, {born, fav}), txt('The drawer wants the year he saw it.')],
        [txt('A logbook of two comets.'), {t: 'comets', v: shuffle([red, white], r)}]),
        lock: {t: 'digits', n: 4, hint: 'A year'}, ans: String(next(fav === 'red' ? red : white))}];
  }
  const g = some([...GLYPH.keys()], 4), [a, b, c] = some([1, 2, 3, 4, 5, 6, 7, 8], 3), d = 1 + R(8);
  const sum = (x, y, v) => ({t: 'sum', v: [x, '+', y, '=', v]});
  const SHAPE = [[5, 'star'], [6, 'moon'], [3, 'diamond']];
  let marks, from, dx, dy, flip, tx, ty; do {
    const cells = some([...Array(36).keys()], 3); marks = cells.map((k, i) => [k % 6, Math.floor(k / 6), SHAPE[i][0]]); from = R(3); dx = pick([-3, -2, -1, 1, 2, 3], r); dy = pick([-3, -2, -1, 1, 2, 3], r); flip = pick(['lr', 'ud'], r);
    tx = marks[from][0] + (flip === 'lr' ? -dx : dx); ty = marks[from][1] + (flip === 'ud' ? -dy : dy);
  } while (tx < 0 || tx > 5 || ty < 0 || ty > 5 || marks.some(m => m[0] === tx && m[1] === ty));
  const handles = () => [txt('Two handles, too far apart for one person. Count down out loud and pull together.')];
  return [
    {title: 'The three seals', obj: 'seals', by: f, see: pair(f,
      [txt('Scratched on the left wall:'), ...shuffle([sum(g[0], g[1], a + b), sum(g[0], g[2], a + c), sum(g[3], g[3], 2 * d)], r)],
      [txt('Scratched on the right wall:'), sum(g[1], g[2], b + c), txt('Over the lock, the order to turn the dials:'), {t: 'order', v: [g[2], g[0], g[1]]}]), lock: {t: 'digits', n: 3}, ans: `${c}${a}${b}`},
    {title: 'The sea chart', obj: 'chart', by: 1 - f, see: pair(1 - f,
      [txt('A brass chart with three marks. Something is hidden under one square.'), txt(`A warning on the frame: "The old sailor always said ${flip === 'lr' ? 'left when he meant right, and right when he meant left' : 'up when he meant down, and down when he meant up'}."`, {flip})],
      [txt(`The sailor's rhyme: "Start at the ${SHAPE[from][1]}. Go ${Math.abs(dx)} ${dx > 0 ? 'right' : 'left'}, then ${Math.abs(dy)} ${dy > 0 ? 'down' : 'up'}, and knock."`, {from: SHAPE[from][0], dx, dy})]),
      lock: {t: 'grid', n: 6, marks}, ans: `${tx},${ty}`},
    {title: 'The last door', obj: 'door', by: 2, see: [handles(), handles()], lock: {t: 'pull'}, ans: 'pull'}];
}
const window_ = ctx => ctx?.solo == null ? .8 : 5; // one person has to swap seats between the two handles

const P = (d, f, s, w = 2) => `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linecap="round"` : ''}/>`;
const Q = (x, y, w, hh, f, q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${q}" fill="${f}"/>`, O = (x, y, q, f) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`;
const many = (n, fn) => Array.from({length: n}, (_, i) => fn(i)).join('');
// The room behind the puzzles, 1200 x 700.
function scene(n) {
  if (n === 0) return Q(0, 0, 1200, 700, '#3a2420') + many(16, i => Q(i * 80, 0, 36, 500, '#44291f')) + Q(0, 500, 1200, 12, '#8a5630') + many(10, i => Q(i * 125 + 10, 525, 105, 110, '#4a2c1b', 6) + Q(i * 125 + 24, 539, 77, 82, '#3b2216', 4)) + Q(0, 645, 1200, 55, '#2a170f')
    + Q(470, 8, 260, 150, '#8a5630', 8) + Q(482, 18, 236, 130, '#1b2c45') + O(668, 48, 17, '#c9d6e8') + P('M482 118Q540 92 600 112T718 100V148H482Z', '#101b2c') + `<g class="rain" stroke="#a9c6e6" stroke-width="1.6" opacity=".6">${many(40, i => `<path d="M${490 + (i * 53) % 228} ${18 + (i * 31) % 116}l-5 14"/>`)}</g>` + Q(596, 18, 8, 130, '#8a5630') + Q(482, 80, 236, 7, '#8a5630') + P('M470 0q40 70-6 160h-34V0Z', '#7a2f34') + P('M730 0q-40 70 6 160h34V0Z', '#7a2f34')
    + O(130, 40, 110, '#f2b35b14') + O(130, 40, 60, '#f2b35b22') + P('M104 58l12-34h28l12 34Z', '#f2b35b') + Q(128, 0, 4, 26, '#1b1210') + Q(980, 30, 130, 90, '#c9a15a', 4) + Q(990, 40, 110, 70, '#2d5a49') + P('M990 100l35-35 25 22 20-15 30 28v10H990Z', '#4b8d50');
  if (n === 1) return Q(0, 0, 1200, 700, '#123028') + many(9, i => Q(i * 140 + 8, 0, 126, 440, '#1d4a40') + P(`M${i * 140 + 8} 440L${i * 140 + 134} 0h-30L${i * 140 + 8} 330Z`, '#ffffff0a')) + many(10, i => Q(i * 140 - 2, 0, 10, 470, '#9db8a4')) + Q(0, 150, 1200, 7, '#9db8a4') + Q(0, 455, 1200, 16, '#9db8a4') + Q(0, 470, 1200, 230, '#5a3a28') + many(60, i => Q((i % 12) * 105 + (Math.floor(i / 12) % 2) * 50 - 30, 480 + Math.floor(i / 12) * 44, 99, 38, i % 3 ? '#6e452f' : '#7a4c33', 3))
    + many(14, i => { const x = i * 92 + 10, y = 20 + (i * 67) % 70; return P(`M${x} 0q${(i % 2 ? 30 : -30)} ${y} 0 ${y + 50}`, 'none', '#3d7a45', 4) + many(4, k => `<ellipse cx="${x + (k % 2 ? 11 : -11)}" cy="${18 + k * (y + 30) / 4}" rx="13" ry="7" fill="${k % 2 ? '#4b8d50' : '#6fa85a'}" transform="rotate(${k % 2 ? 30 : -30} ${x} ${18 + k * (y + 30) / 4})"/>`); })
    + [40, 1160, 600].map(x => P(`M${x} 640q-70-60-60-170q50 40 60 130q0-90 30-150q35 80-10 160q30-70 80-80q-10 80-80 120Z`, '#3d7a45') + P(`M${x - 46} 630h92l-14 70h-64Z`, '#b5603f') + Q(x - 52, 620, 104, 16, '#c9734d', 4)).join('') + `<g class="drip" fill="#bfe6f0">${many(12, i => `<path style="animation-delay:-${(i * .37) % 2.4}s" d="M${50 + i * 97} ${150 + (i % 3) * 8}q5 8 0 11q-5-3 0-11Z"/>`)}</g>`;
  if (n === 2) return Q(0, 0, 1200, 700, '#1a1d33') + P('M0 520V260Q150 0 600 0T1200 260V520Z', '#2b2f4d') + P('M430 0Q470 130 440 300H760Q730 130 770 0Z', '#070b1c') + many(70, i => O(448 + (i * 89) % 304, 6 + (i * 53) % 290, i % 7 ? 1.4 : 2.6, i % 5 ? '#e8ecff' : '#f2d38a')) + many(7, i => P(`M${i * 200} 520Q${600 + (i * 200 - 600) * .8} 20 600 -40`, 'none', '#4a507a', 5)) + Q(0, 505, 1200, 20, '#b88a3e') + Q(0, 522, 1200, 178, '#3b2a22') + many(12, i => P(`M${i * 110 - 40} 700L${380 + i * 40} 522`, 'none', '#2b1d17', 3))
    + '<g transform="translate(930 330) rotate(-34)">' + Q(-150, -28, 250, 56, '#b88a3e', 10) + Q(90, -38, 46, 76, '#d6ab5c', 8) + Q(-60, -30, 14, 60, '#8a6528') + Q(-170, -16, 30, 32, '#8a6528', 5) + '</g>' + P('M930 350L870 520M930 350L1000 520M930 350V520', 'none', '#8a6528', 11) + O(150, 610, 60, '#f2b35b18') + O(150, 610, 26, '#f2b35b') + [52, 84, 116].map((q, i) => `<ellipse cx="150" cy="610" rx="${q}" ry="${q * .34}" fill="none" stroke="#b88a3e" stroke-width="3"/>` + O(150 + q * [.8, -.9, .5][i], 610 + q * [.2, .15, -.29][i], 8, HUE[i][1])).join('');
  return Q(0, 0, 1200, 700, '#1f2a36') + many(24, i => Q((i % 6) * 204 + 4, Math.floor(i / 6) * 160 + 4, 196, 152, i % 2 ? '#2a3746' : '#273342', 6) + [14, 182].map(x => [14, 138].map(y => O((i % 6) * 204 + 4 + x, Math.floor(i / 6) * 160 + 4 + y, 4, '#56697d')).join('')).join(''))
    + O(600, 330, 320, '#5c6b7b') + O(600, 330, 290, '#3c4857') + O(600, 330, 250, '#46546499') + many(12, i => { const a = i * Math.PI / 6; return O(600 + Math.cos(a) * 305, 330 + Math.sin(a) * 305, 9, '#c2ced9'); }) + many(6, i => { const a = i * Math.PI / 3; return P(`M600 330L${600 + Math.cos(a) * 150} ${330 + Math.sin(a) * 150}`, 'none', '#8a9aab', 14); }) + `<circle cx="600" cy="330" r="150" fill="none" stroke="#8a9aab" stroke-width="18"/>` + O(600, 330, 40, '#c2ced9')
    + Q(0, 640, 1200, 60, '#10161e') + [80, 180, 1040, 1130].map((x, i) => many(4, k => P(`M${x + k % 2 * 14} ${630 - k * 17}h62l-10 15h-62Z`, k % 2 ? '#d6ab5c' : '#f2b35b'))).join('') + `<path d="M0 0H1200V40Q1100 70 1040 40T900 46T760 30T620 52T440 30T300 54T150 32T0 56Z" fill="#dff1f7" opacity=".5"/>`;
}
// A small picture at the top of each puzzle, 300 x 56.
const ART = {
  shelf: many(16, i => Q(14 + i * 17, 12 + (i * 7) % 16, 14, 40 - (i * 7) % 16, HUE[(i * 3) % 5][1], 2)) + Q(6, 50, 290, 6, '#3b2216'),
  clock: P('M122 14Q150-10 178 14Z', '#8a5630') + Q(126, 10, 48, 46, '#6b4128', 3) + O(150, 30, 19, '#c9a15a') + O(150, 30, 15, '#f6ead4') + P('M150 30V19M150 30l8 4', 'none', '#17211e', 3) + [[78, 14], [96, 26], [204, 26], [222, 14]].map(([x, l]) => P(`M${x} 0v${l + 8}`, 'none', '#c9a15a') + Q(x - 6, l + 8, 12, 20, '#d6ab5c', 5)).join(''),
  fuse: Q(70, 6, 160, 46, '#57616b', 6) + many(5, i => Q(84 + i * 29, 14, 14, 30, '#1b222a', 7) + O(91 + i * 29, i % 2 ? 36 : 22, 6, '#f2b35b')) + P('M10 30q30-30 60 0M230 30q30 30 60 0', 'none', '#c9473a', 4),
  gate: P('M90 56V30Q150-22 210 30V56', 'none', '#b7b3a4', 9) + many(7, i => Q(108 + i * 13, 18, 4, 38, '#22302a')) + P('M84 56Q70 30 96 16M216 56Q232 30 204 14', 'none', '#6fa85a', 5) + many(6, i => O(i < 3 ? 80 + i * 6 : 212 + i * 3, 44 - (i % 3) * 14, 6, '#6fa85a')),
  tank: [[78, '#f2b35b'], [138, '#c9d6e8'], [198, '#74c0dc']].map(([x, f]) => Q(x, 8, 26, 16, '#b87a4b', 4) + P(`M${x + 13} 0v10M${x + 4} 2h18`, 'none', '#d6ab5c', 4) + P(`M${x + 13} 28q11 15 0 22q-11-7 0-22Z`, f)).join('') + Q(50, 16, 200, 5, '#b87a4b'),
  pond: `<ellipse cx="150" cy="36" rx="130" ry="19" fill="#2f6f7f"/><ellipse cx="150" cy="36" rx="96" ry="12" fill="none" stroke="#8fd0e6" stroke-width="2"/>` + [70, 120, 182, 232].map((x, i) => many(5, k => O(x + Math.cos(k * 1.256) * 8, 26 + Math.sin(k * 1.256) * 8, 6, ['#c65f93', '#3f8dab', '#f2b35b', '#6fa85a'][i])) + O(x, 26, 4, '#f6ead4')).join(''),
  scope: '<g transform="translate(150 28) rotate(-20)">' + Q(-60, -10, 100, 20, '#d6ab5c', 5) + Q(36, -15, 22, 30, '#b88a3e', 4) + Q(-72, -6, 14, 12, '#8a6528', 2) + '</g>' + P('M150 34l-18 22M150 34l18 22', 'none', '#8a6528', 5) + many(9, i => O(20 + (i * 67) % 270, 6 + (i * 23) % 30, 1.8, '#fff')),
  orrery: [30, 62, 100].map(q => `<ellipse cx="150" cy="29" rx="${q * 1.3}" ry="${q * .25}" fill="none" stroke="#d6ab5c" stroke-width="2"/>`).join('') + O(150, 29, 12, '#f2b35b') + O(112, 33, 6, '#74c0dc') + O(226, 24, 8, '#ef7a5f') + O(40, 36, 5, '#8fce7a'),
  cabinet: Q(84, 4, 132, 50, '#6b4128', 5) + [0, 1].map(i => Q(92, 10 + i * 22, 116, 18, '#8a5630', 3) + Q(138, 16 + i * 22, 24, 6, '#d6ab5c', 3)).join('') + P('M20 46L62 14', 'none', '#ef7a5f', 3) + O(64, 12, 6, '#ef7a5f') + P('M280 46L240 14', 'none', '#f6ead4', 3) + O(238, 12, 6, '#f6ead4'),
  seals: [90, 150, 210].map((x, i) => O(x, 29, 25, '#8a9aab') + O(x, 29, 19, '#a4322a') + P(`M${x - 8} 29h16M${x} 21v16`, 'none', '#f6ead4', 3)).join(''),
  chart: Q(60, 4, 180, 50, '#e8d3a6', 4) + P('M72 40q30-36 62-8t50-12t44 18', 'none', '#8a5630', 2) + P('M96 16l12 12m0-12l-12 12', 'none', '#a4322a', 4) + O(206, 24, 10, 'none') + P('M206 10v28M192 24h28', 'none', '#8a5630', 2),
  door: O(150, 30, 27, '#8a9aab') + O(150, 30, 19, '#3c4857') + many(6, i => P(`M150 30L${150 + Math.cos(i * 1.047) * 24} ${30 + Math.sin(i * 1.047) * 24}`, 'none', '#c2ced9', 4)) + [30, 250].map(x => Q(x, 22, 30, 12, '#c9473a', 6) + Q(x + (x < 150 ? 24 : -6), 14, 12, 28, '#57616b', 3)).join('')
};
const STYLE = `.esc{position:relative;width:100cqw;height:100cqh;overflow:hidden;color:#f6ead4}.esc .bg{position:absolute;inset:0;width:100%;height:100%}.esc .rain{animation:escr .5s linear infinite}@keyframes escr{to{transform:translate(-5px,14px)}}.esc .drip path{animation:escd 2.4s ease-in infinite}@keyframes escd{60%{opacity:1}100%{transform:translateY(300px);opacity:0}}
.esc .in{position:absolute;inset:0;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:10px 14px 14px}.esc .in::after{content:"";flex:none;margin-bottom:-10px}
.esc header{flex:none;display:flex;justify-content:space-between;align-items:flex-start;gap:14px;min-height:clamp(76px,17cqh,118px)}.esc header>div{background:#120c0ae0;border-radius:14px;padding:8px 18px;border:1px solid #f2b35b55}.esc header>div:first-child{max-width:350px}.esc header h3{font-size:27px}.esc header p{font-size:16px;color:#e4d6bd}.esc .time{text-align:center;font:34px var(--disp);color:#f2b35b;font-variant-numeric:tabular-nums;line-height:1}.esc .time small{display:block;font:14px Figtree,sans-serif;color:#e4d6bd}.esc .time.low{color:#ff8a70}.esc .time.hit{animation:escb .5s}
.esc .ps{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.esc .p{position:relative;border-radius:16px;padding:10px 14px 14px;display:flex;flex-direction:column;gap:9px;min-height:0;overflow:auto;box-shadow:0 18px 34px #000a,inset 0 2px 0 #fff3;border:5px solid var(--edge);background:var(--w);animation:escin .5s backwards}@keyframes escin{from{opacity:0;transform:translateY(26px)}}
.esc .p>*{flex:none}.esc .p.ok{--edge:#8fce7a!important;box-shadow:0 0 26px #8fce7a99,0 18px 34px #000a}.esc .p.bad{animation:escb .4s}@keyframes escb{25%,75%{transform:translateX(-8px)}50%{transform:translateX(8px)}}.esc h4{font:400 21px var(--disp);margin:0;text-align:center}.esc .art{width:100%;height:clamp(34px,8cqh,56px);display:block}.esc p{font-size:16px;line-height:1.3}
.esc .o-shelf{--w:repeating-linear-gradient(90deg,#5b3420 0 46px,#633a24 46px 92px);--edge:#8a5630}.esc .o-clock{--w:linear-gradient(#4d2b22,#331b16);--edge:#c9a15a}.esc .o-fuse{--w:linear-gradient(#46505a,#2c333b);--edge:#7d8994}.esc .o-gate{--w:linear-gradient(#4a5a4c,#2b3a30);--edge:#b7b3a4}.esc .o-tank{--w:linear-gradient(#6a4331,#3f271d);--edge:#b87a4b}.esc .o-pond{--w:linear-gradient(#1f4c56,#122c34);--edge:#8fb8a0}
.esc .o-scope{--w:linear-gradient(#222a52,#11162e);--edge:#b88a3e}.esc .o-orrery{--w:linear-gradient(#2c2440,#171327);--edge:#d6ab5c}.esc .o-cabinet{--w:linear-gradient(#5b3420,#371f13);--edge:#b88a3e}.esc .o-seals{--w:linear-gradient(#4a5666,#2b333f);--edge:#8a9aab}.esc .o-chart{--w:linear-gradient(#1d3a52,#10222f);--edge:#c9a15a}.esc .o-door{--w:linear-gradient(#53413a,#2c211e);--edge:#c2ced9}
.esc .paper{background:#f6ead4;color:#1a2a22;border-radius:3px 9px 4px 8px;padding:8px 11px;font-size:16px;line-height:1.3;box-shadow:0 4px 10px #0007}.esc .paper.blue{color:#1b4a9c;font-weight:600}.esc .paper.black{color:#111;font-weight:600}.esc .paper small{display:block;font-size:14px;font-weight:700}
.esc .lock{margin-top:auto!important;display:grid;gap:8px;background:#0006;border-radius:12px;padding:10px;box-shadow:inset 0 2px 8px #0008}.esc .books{display:flex;gap:3px;align-items:flex-end;border-bottom:10px solid #2e1a0d;padding:0 4px}.esc .books i{flex:1;border-radius:4px 4px 0 0;display:grid;place-items:center;font:23px var(--disp);font-style:normal;box-shadow:inset 4px 0 0 #fff3,inset -5px 0 0 #0004;background-image:linear-gradient(#0000 10px,#f2d38a 10px 13px,#0000 13px calc(100% - 13px),#f2d38a calc(100% - 13px) calc(100% - 10px),#0000 calc(100% - 10px))}
.esc .clocks{display:flex;gap:8px;justify-content:center}.esc .clock{width:min(112px,46%);margin:0;text-align:center;font-size:15px}.esc .plan{display:flex;gap:9px;justify-content:center}.esc .lvw{display:grid;justify-items:center;gap:3px}.esc .lv{width:34px;height:66px;border-radius:17px;background:#0008;position:relative;box-shadow:inset 0 3px 6px #000}.esc .lv::after{content:"";position:absolute;left:4px;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe0a3,#c98a2c);box-shadow:0 3px 5px #0009;top:36px;transition:top .18s cubic-bezier(.5,1.8,.6,1)}.esc .lv.on::after{top:4px}
.esc .wires{display:flex;justify-content:space-around;background:#e8d3a6;color:#2a1a16;border-radius:6px;padding:8px 4px;font-size:15px;font-weight:700}.esc .wires span{display:grid;justify-items:center;gap:2px}
.esc .g{width:30px;height:30px;fill:currentColor;display:block}.esc .cols{display:flex;justify-content:space-around}.esc .cols div{display:grid;justify-items:center;gap:5px;padding:7px 8px;border-radius:20px;background:#1b3a24;box-shadow:inset 0 0 0 2px #6fa85a}.esc .cols .g{width:24px;height:24px;color:#e4f2c8}.esc .sum{display:flex;justify-content:center;align-items:center;gap:9px;font:26px var(--disp);background:#0005;border-radius:9px;padding:5px}
.esc .rows{display:grid;gap:4px}.esc .rows>div{display:flex;justify-content:space-between;align-items:center;background:#f6ead4;color:#1a2a22;border-radius:6px;padding:3px 12px;font-size:16px}.esc .rows .g{width:24px;height:24px}.esc .rows b{font:22px var(--disp)}
.esc .view{width:100%;display:block;border-radius:10px;background:#070b1c}.esc .keysr{display:flex;gap:7px;justify-content:center;flex-wrap:wrap}.esc .keysr button{padding:9px;border-radius:12px;background:linear-gradient(#fffaf0,#d8c9a8);color:#1a2a22;box-shadow:0 5px 0 #8c7c5c}.esc .keysr button:active{transform:translateY(4px);box-shadow:0 1px 0 #8c7c5c}.esc .keysr button:disabled{opacity:.35}.esc .keysr .pl{width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff8,var(--c) 45%);font-size:0}
.esc .keysr .fl{width:48px;height:48px;border-radius:50%;background:radial-gradient(circle,#f6ead4 22%,#0000 25%),radial-gradient(circle at 50% 12%,var(--c) 30%,#0000 32%),radial-gradient(circle at 86% 38%,var(--c) 30%,#0000 32%),radial-gradient(circle at 72% 82%,var(--c) 30%,#0000 32%),radial-gradient(circle at 28% 82%,var(--c) 30%,#0000 32%),radial-gradient(circle at 14% 38%,var(--c) 30%,#0000 32%),var(--c);box-shadow:none;opacity:.6;transition:opacity .1s,transform .1s}.esc .keysr .fl.on,.esc .keysr button.fl:active{opacity:1;transform:scale(1.2);filter:drop-shadow(0 0 9px #fff)}.esc .pale .fl{--c:#9fc7cf}.esc .pale .fl.on{--c:#fff}
.esc .sg{display:grid;grid-template-columns:repeat(6,1fr);gap:3px;width:min(100%,32cqh,250px);min-width:190px;margin:auto}.esc .sg>*{aspect-ratio:1;border-radius:5px;background:#0d2436;display:grid;place-items:center;color:#f2b35b;box-shadow:inset 0 0 0 1px #c9a15a77}.esc .sg .g{width:72%;height:72%}.esc button.c:hover{background:#2c5a80}
.esc .dg{display:flex;gap:8px}.esc .dg input{flex:1;width:0;font:26px var(--disp);letter-spacing:.3em;text-align:center;background:#0b0806;color:#ffd58f;border:3px solid #b88a3e;border-radius:9px}.esc .hint{font-size:15px;color:#f2d9ae}.esc .opened{font:400 26px var(--disp);color:#b9eaa6;text-align:center}
.esc .pull{height:96px;font:32px var(--disp);color:#fff;background:linear-gradient(#e0604f,#9b2c22);border-radius:18px;box-shadow:0 8px 0 #5d1710}.esc .pull:active,.esc .pull.on{transform:translateY(6px);box-shadow:0 2px 0 #5d1710}.esc .pull.on{background:#f2b35b;color:#1a2a22}
@media(max-width:820px){.wrap:has(.esc){min-height:max(560px,calc(100dvh - 250px))}.game:has(.esc) .gtop{flex-shrink:0}}@media(max-width:700px){.esc .ps{grid-template-columns:minmax(0,1fr);flex:none}.esc .p{overflow:visible}.esc header{min-height:0;align-items:stretch}.esc header h3{font-size:22px}.esc header p{display:none}.esc .art{height:44px}}@media(prefers-reduced-motion:reduce){.esc .rain,.esc .drip path,.esc .p,.esc .p.bad,.esc .time.hit{animation:none}}`;

export default {
  create({rand}) { return {n: 0, room: room(0, rand), ok: [0, 0, 0], left: TIME, clock: 0, wrong: 0, at: [-9, -9], t: 0, last: null, lev: [0, 0, 0, 0, 0]}; },
  act(s, a, seat, ctx) {
    if (s.over) return;
    if (a.k === 'lev' && isInt(a.i, 0, 4)) { s.lev[a.i] = 1 - s.lev[a.i]; return; }
    if (a.k !== 'try' || !isInt(a.i, 0, 2) || s.ok[a.i]) return; const p = s.room[a.i]; let ok;
    if (p.lock.t === 'pull') { if (!s.ok[0] || !s.ok[1]) return; s.at[seat] = s.t; if (s.at[1 - seat] < 0) return; ok = Math.abs(s.at[0] - s.at[1]) <= window_(ctx); if (!ok) { s.at[1 - seat] = -9; return; } }
    else { if (p.by !== seat || typeof a.v !== 'string' || a.v.length > 30) return; ok = a.v === p.ans; }
    s.last = {i: a.i, ok: ok ? 1 : 0, id: (s.last?.id || 0) + 1}; if (!ok) { s.wrong++; s.left = Math.max(1, s.left - COST); return; }
    s.ok[a.i] = 1; if (!s.ok.every(Boolean)) return;
    if (s.n === ROOMS.length - 1) { const m = Math.floor((TIME - s.left) / 60); s.over = {winner: 'team', text: `Out in ${m < 1 ? 'under a minute' : m + (m === 1 ? ' minute' : ' minutes')}, with ${s.wrong} wrong ${s.wrong === 1 ? 'try' : 'tries'}.`}; }
    else { s.n++; s.room = room(s.n, ctx.rand); s.ok = [0, 0, 0]; s.lev = [0, 0, 0, 0, 0]; s.at = [-9, -9]; }
  },
  tick(s, dt, ctx) {
    if (s.over) return;
    if (s.ok[0] && s.ok[1] && s.room[2].lock.t === 'pull') { s.t += dt; [0, 1].forEach(i => { if (s.at[i] >= 0 && s.t - s.at[i] > window_(ctx) + .4) s.at[i] = -9; }); }
    s.clock += ctx?.solo == null ? dt : dt / 2; // alone, you have to read both sides
    if (s.clock >= 1) { s.clock -= 1; if (--s.left <= 0) s.over = {winner: 'lost', text: 'Time ran out. The door opens anyway, but it feels different.'}; }
  },
  status: s => `Room ${s.n + 1} of ${ROOMS.length}: ${ROOMS[s.n][0]}. ${Math.floor(s.left / 60)}:${two(s.left % 60)} left`,
  mount(el, api) {
    css('esc', STYLE);
    const bg = h('div'), clock = h('div', {class: 'time', role: 'timer'}), head = h('div'), sub = h('p'), ps = h('div', {class: 'ps'});
    el.append(h('div', {class: 'esc', 'data-cur': 'esc'}, bg, h('div', {class: 'in'}, h('header', {}, h('div', {}, head, sub), clock), ps)));
    let last = 0, timer = null, cards = [], cur = null, key = '', wrong = 0;
    const G = i => h('span', {title: GNAME[i], html: `<svg class="g" viewBox="0 0 24 24" aria-label="${GNAME[i]}"><path d="${GLYPH[i]}"/></svg>`}), FL = ['#c65f93', '#3f8dab', '#f2b35b', '#6fa85a'];
    const svg = (vb, body) => h('div', {html: `<svg class="view" viewBox="${vb}">${body}</svg>`});
    const clockFace = ([H, M]) => { const hand = (a, l, w) => `<line x1="50" y1="50" x2="${50 + Math.sin(a) * l}" y2="${50 - Math.cos(a) * l}" stroke="#17211e" stroke-width="${w}" stroke-linecap="round"/>`; return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#f6ead4" stroke="#c9a15a" stroke-width="5"/>${Array.from({length: 12}, (_, i) => `<text x="${50 + Math.sin((i + 1) * Math.PI / 6) * 36}" y="${53.5 - Math.cos((i + 1) * Math.PI / 6) * 36}" font-size="10" text-anchor="middle" fill="#17211e">${i + 1}</text>`).join('')}${hand((H + M / 60) * Math.PI / 6, 21, 5)}${hand(M * Math.PI / 30, 31, 3)}</svg>`; };
    const show = v => { switch (v.t) {
      case 'text': return h('p', {class: Object.keys(v).length > 2 ? 'paper' : ''}, v.v);
      case 'page': return h('div', {class: 'paper ' + v.ink}, h('small', {}, `In ${v.ink} ink`), v.v);
      case 'diary': return h('div', {class: 'paper'}, v.v);
      case 'books': return h('div', {class: 'books'}, v.v.map(([c, d], i) => h('i', {style: {backgroundColor: HUE[c][1], color: [3, 5].includes(c) ? '#1a2a22' : '#fff', height: 78 + i * 17 % 30 + 'px'}, title: HUE[c][0], 'aria-label': `${HUE[c][0]} book, number ${d}`}, d)));
      case 'clock': return h('figure', {class: 'clock'}, h('span', {html: clockFace(v.v)}), h('figcaption', {}, v.label || 'Clock'));
      case 'wires': return h('div', {class: 'wires'}, v.v.map(([g, up]) => h('span', {}, G(g), up ? 'up' : 'down')));
      case 'cols': return h('div', {class: 'cols'}, v.v.map(c => h('div', {}, c.map(G))));
      case 'sum': return h('div', {class: 'sum'}, v.v.map((x, i) => typeof x === 'number' && v.v[i - 1] !== '=' ? G(x) : h('span', {}, x)));
      case 'order': return h('div', {class: 'sum'}, v.v.map((x, i) => [i ? h('span', {}, '›') : null, G(x)]));
      case 'log': return h('div', {class: 'rows'}, v.v.map(([g, b]) => h('div', {}, G(g), h('span', {}, 'bearing'), h('b', {}, b))));
      case 'sky': return svg('0 0 300 176', many(30, i => O((i * 83) % 297, (i * 47) % 172, 1.2, '#dfe6ff')) + v.v.map(([g, len], i) => { const x = 62 + (i % 2) * 150 + (i > 1 ? 24 : 0), y = 46 + Math.floor(i / 2) * 82; return P(`M${x} ${y - 9}L${x + len * 19} ${y - len * 7}L${x + 7} ${y + 7}Z`, '#bfe6f066') + P(`M${x} ${y}L${x + len * 19} ${y - len * 7}`, 'none', '#e8f6ff', 3) + O(x, y, 17, '#f6ead4') + `<path transform="translate(${x - 11} ${y - 11}) scale(.92)" d="${GLYPH[g]}" fill="#1a2a22"/>`; }).join(''));
      case 'orrery': return svg('-150 -96 300 192', many(5, i => `<circle r="${26 + i * 16}" fill="none" stroke="#b88a3e" stroke-width="1.5"/>`) + O(0, 0, 14, '#f2b35b') + v.v.map(([c, orbit, size, moon], i) => { const a = i * 2.4 + 1, q = 10 + orbit * 16, x = Math.cos(a) * q, y = Math.sin(a) * q; return (moon ? O(x + 4 + size * 2.4, y - 4 - size * 2.4, 3.5, '#dfe6ff') + `<circle cx="${x}" cy="${y}" r="${size * 2.4 + 8}" fill="none" stroke="#dfe6ff88"/>` : '') + `<circle cx="${x}" cy="${y}" r="${2.6 + size * 2.4}" fill="${HUE[c][1]}" stroke="#fff8"/>`; }).join(''));
      case 'comets': return h('div', {class: 'rows'}, v.v.map(c => h('div', {class: 'paper'}, h('span', {}, h('b', {style: {color: c.col === 'red' ? '#a4322a' : '#44515c'}}, `The ${c.col} comet`), h('br'), `First seen in ${c.first}. Back every ${c.every} years.`))));
      case 'blink': { const fl = FL.map(() => h('span', {class: 'fl'})); let k = 0; clearInterval(timer); timer = setInterval(() => { fl.forEach(f => f.classList.remove('on')); const step = k++ % (v.v.length * 2 + 4); if (step % 2 === 0 && step / 2 < v.v.length) fl[v.v[step / 2]].classList.add('on'); }, 420); return h('div', {class: 'keysr pale'}, fl); }
      default: return null; } };
    // The lock at the foot of one puzzle. Rebuilt only when it opens or changes hands.
    const lock = (p, i) => { const L = p.lock, s = cur, go = v => api.send({k: 'try', i, v});
      if (s.ok[i]) return h('div', {class: 'opened'}, 'Open');
      if (L.t === 'pull') return !(s.ok[0] && s.ok[1]) ? h('p', {}, 'The handles are locked until the other two are solved.') : h('button', {class: 'pull', 'data-cur': 'pull', onclick: () => { go('pull'); api.sfx('tap'); }}, 'Pull');
      if (p.by !== api.seat) return h('p', {}, `${api.names[p.by]} has the lock for this one. Tell them what you see.`);
      if (L.t === 'digits') return [L.hint ? h('span', {class: 'hint'}, L.hint) : null, h('form', {class: 'dg', onsubmit: e => { e.preventDefault(); const v = e.target.elements[0].value.replace(/\D/g, ''); if (v.length === L.n) go(v); }}, h('input', {inputmode: 'numeric', maxlength: L.n, 'aria-label': p.title, autocomplete: 'off', placeholder: '0'.repeat(L.n), 'data-cur': 'in' + i}), h('button', {class: 'btn primary', 'data-cur': 'try' + i}, 'Try'))];
      if (L.t === 'levers') return [h('div', {class: 'plan'}, s.lev.map((x, k) => h('span', {class: 'lvw'}, h('button', {class: 'lv', 'data-cur': 'lv' + k, 'aria-label': 'Lever ' + (k + 1), onclick: () => { api.sfx('tap'); api.send({k: 'lev', i: k}); }}), L.tags ? G(L.tags[k]) : null))), h('button', {class: 'btn primary', 'data-cur': 'switch', onclick: () => go(cur.lev.join(''))}, 'Switch on')];
      if (L.t === 'glyphs' || L.t === 'planets') { const got = [], planets = L.t === 'planets', n = planets ? L.n : L.opts.length, out = h('span', {class: 'hint'}, `Press ${n} in order.`);
        const bs = L.opts.map((g, k) => h('button', {class: planets ? 'pl' : '', style: planets ? {'--c': HUE[g][1]} : null, 'data-cur': `o${i}-${k}`, 'aria-label': planets ? HUE[g][0] + ' planet' : GNAME[g], title: planets ? HUE[g][0] : GNAME[g], onclick: e => { api.sfx('tap'); got.push(g); e.currentTarget.disabled = true; out.textContent = `${got.length} of ${n}`; if (got.length === n) { go(got.join()); setTimeout(() => { got.length = 0; bs.forEach(b => { b.disabled = false; }); out.textContent = `Press ${n} in order.`; }, 500); } }}, planets ? HUE[g][0] : G(g)));
        return [h('div', {class: 'keysr'}, bs), out]; }
      if (L.t === 'flowers') { let got = ''; const out = h('span', {class: 'hint'}, `Touch ${L.n} in order.`); return [h('div', {class: 'keysr'}, FL.map((c, k) => h('button', {class: 'fl', style: {'--c': c}, 'data-cur': 'fl' + k, 'aria-label': 'Flower ' + (k + 1), onclick: () => { api.sfx('tap'); got += k; out.textContent = `${got.length} of ${L.n}`; if (got.length === L.n) { go(got); got = ''; out.textContent = `Touch ${L.n} in order.`; } }}))), out]; }
      if (L.t === 'grid') return h('div', {class: 'sg'}, Array.from({length: 36}, (_, k) => { const x = k % 6, y = Math.floor(k / 6), m = L.marks?.find(q => q[0] === x && q[1] === y); return h('button', {class: 'c', 'data-cur': `sq${k}`, 'aria-label': `column ${x + 1} row ${y + 1}${m ? ', ' + GNAME[m[2]] : ''}`, onclick: () => go(`${x},${y}`)}, m ? G(m[2]) : null); })); };
    const build = s => {
      clearInterval(timer); bg.innerHTML = `<svg class="bg" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice">${scene(s.n)}</svg>`;
      head.replaceChildren(h('h3', {}, ROOMS[s.n][0])); sub.textContent = ROOMS[s.n][1];
      cards = s.room.map((p, i) => { const foot = h('div', {class: 'lock'}), card = h('div', {class: 'p o-' + p.obj, 'data-cur': 'p' + i, style: {animationDelay: i * .12 + 's'}}, h('h4', {}, p.title), h('div', {html: `<svg class="art" viewBox="0 0 300 56" aria-hidden="true">${ART[p.obj] || ''}</svg>`}), p.see[api.seat].filter(v => v.t !== 'clock').map(show), p.see[api.seat].some(v => v.t === 'clock') ? h('div', {class: 'clocks'}, p.see[api.seat].filter(v => v.t === 'clock').map(show)) : null, foot); return {card, foot: section(foot)}; });
      ps.replaceChildren(...cards.map(c => c.card));
    };
    return {destroy() { clearInterval(timer); }, update(s) { cur = s;
      const k = JSON.stringify([s.n, api.seat, s.room.map(p => p.ans)]); if (k !== key) { key = k; build(s); }
      s.room.forEach((p, i) => { const c = cards[i]; c.card.classList.toggle('ok', !!s.ok[i]); c.foot([s.ok[i], p.lock.t === 'pull' && s.ok[0] && s.ok[1]], () => lock(p, i)); });
      ps.querySelectorAll('button.lv').forEach((b, i) => { b.classList.toggle('on', !!s.lev[i]); b.setAttribute('aria-pressed', !!s.lev[i]); });
      ps.querySelector('.pull')?.classList.toggle('on', s.at[api.seat] >= 0);
      const t = `${Math.floor(s.left / 60)}:${two(s.left % 60)}`; if (clock.firstChild?.textContent !== t) clock.replaceChildren(t, h('small', {}, api.solo ? 'half speed for one' : 'left'));
      clock.classList.toggle('low', s.left < 300); if (s.wrong !== wrong) { wrong = s.wrong; clock.classList.remove('hit'); void clock.offsetWidth; clock.classList.add('hit'); }
      if (s.last && s.last.id !== last) { last = s.last.id; api.sfx(s.last.ok ? 'good' : 'bad'); if (!s.last.ok) { const c = cards[s.last.i].card; c.classList.remove('bad'); void c.offsetWidth; c.style.animationDelay = '0s'; c.classList.add('bad'); } }
    }};
  }
};
