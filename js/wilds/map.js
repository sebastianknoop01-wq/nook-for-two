// The valley: carved out of forest and cliff from a few circles and paths, the same on every computer. x runs east, z runs south.
export const W = 144, H = 224;
const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const rnd = (x, z, k = 0) => hash(x + k * 311, z - k * 197);
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Places. blobs = open ground, y = how high it sits, edge = what closes it in.
export const LANDS = [
  {id: 'home', name: 'Hearthglen', y: .8, edge: 'wood', blobs: [[72, 195, 17], [72, 184, 10]]},
  {id: 'meadow', name: 'Dandelion Meadow', y: 1.4, edge: 'wood', blobs: [[72, 158, 19], [58, 160, 9], [86, 160, 9]]},
  {id: 'grove', name: 'Mossy Grove', y: 1.8, edge: 'wood', blobs: [[37, 150, 12.5], [24, 149, 8]]},
  {id: 'shore', name: 'Glimmer Shore', y: .5, edge: 'sea', blobs: [[118, 151, 13.5], [124, 138, 10], [118, 122, 9]]},
  {id: 'cross', name: 'Halfway Hill', y: 4, edge: 'wood', blobs: [[72, 118, 9]]},
  {id: 'dusk', name: 'Duskwood', y: 3, edge: 'dark', blobs: [[37, 107, 14], [21, 100, 8.5]]},
  {id: 'crags', name: 'The Crags', y: 7.5, edge: 'cliff', blobs: [[78, 84, 13]]},
  {id: 'ember', name: 'Ember Hills', y: 9, edge: 'burnt', blobs: [[108, 63, 14], [124, 54, 9]]},
  {id: 'summit', name: 'Lantern Summit', y: 16, edge: 'snow', blobs: [[64, 32, 14], [64, 18, 9]]}
];
export const PATHS = [[[72, 199], [72, 186], [71, 173], [72, 158]], [[72, 158], [56, 154], [40, 150], [25, 149]], [[72, 158], [88, 159], [100, 157], [113, 152], [122, 140], [119, 122]], [[72, 158], [73, 146], [72, 134], [72, 118]], [[72, 118], [57, 114], [42, 108], [30, 104], [21, 100]], [[72, 118], [73, 104], [78, 93], [77, 81]], [[78, 86], [92, 76], [104, 65], [124, 54]], [[77, 81], [73, 71], [72, 62], [68, 48], [64, 34], [64, 18]]];
export const POOLS = [{x: 60, z: 171, rx: 5, rz: 3.4}, {x: 30, z: 158, rx: 3.6, rz: 3}, {x: 26, z: 112, rx: 4, rz: 3}, {x: 84, z: 191, rx: 3.6, rz: 2.8}, {x: 116, z: 72, rx: 3.6, rz: 2.8, hot: 1}, {x: 98, z: 56, rx: 3, rz: 2.4, hot: 1}, {x: 108, z: 52, rx: 2.6, rz: 2.2, hot: 1}, {x: 74, z: 24, rx: 3.4, rz: 2.6}];
// Tall grass, who lives in it [id, how common, night only], and their levels.
export const ZONES = [
  {land: 'meadow', lv: [3, 5], at: [[59, 163, 7, 5], [66, 146, 7, 5]], who: [['tuffet', 5], ['pipwick', 5], ['budkin', 3], ['nibbat', 3, 1]]},
  {land: 'meadow', lv: [4, 7], at: [[86, 164, 7, 5], [84, 149, 6, 5]], who: [['tuffet', 3], ['pipwick', 3], ['budkin', 3], ['fizzby', 2], ['nibbat', 3, 1]]},
  {land: 'grove', lv: [6, 9], at: [[43, 157, 5, 4], [34, 142, 7, 4], [20, 155, 4, 4]], who: [['budkin', 4], ['fungling', 5], ['pipwick', 2], ['dozel', .7], ['wispurr', 2, 1]]},
  {land: 'shore', lv: [10, 14], at: [[112, 160, 6, 4], [127, 151, 5, 5], [117, 137, 5, 4], [124, 128, 4, 4]], who: [['koiby', 4], ['blubbin', 4], ['craglet', 3], ['kitelet', 3], ['fizzby', 2], ['paddlit', .7]]},
  {land: 'dusk', lv: [16, 20], at: [[44, 114, 5, 5], [33, 97, 6, 4], [38, 105, 4, 3], [16, 106, 4, 3]], who: [['wispurr', 4], ['nibbat', 4], ['fungling', 3], ['fizzby', 2], ['teslynx', 1]]},
  {land: 'crags', lv: [20, 24], at: [[70, 88, 4, 4], [86, 80, 4, 4], [86, 91, 4, 3], [71, 77, 3, 3]], who: [['pebbit', 4], ['craglet', 3], ['geodillo', 2], ['kitelet', 3], ['nimbaa', 2]]},
  {land: 'ember', lv: [24, 28], at: [[102, 70, 5, 4], [115, 63, 4, 4], [107, 56, 4, 3], [122, 60, 4, 3]], who: [['toastoad', 5], ['scorchid', 3], ['pebbit', 3], ['smoulby', 1], ['teslynx', 1]]},
  {land: 'summit', lv: [29, 33], at: [[56, 38, 5, 4], [55, 27, 4, 4], [73, 35, 4, 5]], who: [['nimbaa', 4], ['stratomanta', 2], ['galewick', 3], ['teslynx', 2], ['geodillo', 2], ['phantabby', 2, 1]]}
];
export const GATES = [{x: 100, z: 157, w: 1.2, d: 6, need: 1}, {x: 72, z: 133, w: 6, d: 1.2, need: 2}, {x: 73, z: 103, w: 6, d: 1.2, need: 3}, {x: 72, z: 60, w: 6, d: 1.2, need: 4}];
// Campfires: rest, save your spot, shop with Moss the pedlar, and travel between ones you have lit.
export const CAMPS = [{id: 'c0', land: 'home', name: 'Hearthglen', x: 68, z: 189}, {id: 'c1', land: 'meadow', name: 'Meadow', x: 77, z: 156}, {id: 'c2', land: 'grove', name: 'Grove', x: 39, z: 153.5}, {id: 'c3', land: 'shore', name: 'Shore', x: 116, z: 149}, {id: 'c4', land: 'cross', name: 'Halfway Hill', x: 75, z: 115}, {id: 'c5', land: 'dusk', name: 'Duskwood', x: 34, z: 109}, {id: 'c6', land: 'crags', name: 'Crags', x: 81, z: 86}, {id: 'c7', land: 'ember', name: 'Ember', x: 106, z: 67.5}, {id: 'c8', land: 'summit', name: 'Summit', x: 68, z: 43}];
export const HOUSES = [[59, 195, .5, '#c65b4a'], [84, 199, -.6, '#4d82b8'], [61, 183, .3, '#d79a3c'], [83, 183, -.4, '#5f9c63'], [72, 207.5, Math.PI, '#8f6bb0'], [111, 144.5, .7, '#4aa3a0'], [66, 121.5, .9, '#b86b4a']];
// People. fight: [wildling, level], more: who joins in when there are two of you. crest: this one is a warden.
export const FOLK = [
  {id: 'fern', name: 'Nan Fern', x: 74.6, z: 192.5, w: Math.PI * 1.15, look: [1, 5, 2], nan: 1},
  {id: 'pip', name: 'Pip', x: 67.5, z: 170, look: [0, 2, 1], kid: 1, fight: [['tuffet', 3], ['pipwick', 4]], say: 'I have been training since breakfast. Second breakfast. Fight me.', lost: 'I need a third breakfast.', won: 'Ha! Porridge power!'},
  {id: 'bram', name: 'Bram', x: 91, z: 156.5, look: [2, 1, 4], fight: [['fizzby', 6], ['budkin', 6]], say: 'My bees are friendly. The other one bites a bit.', lost: 'They were friendlier than I thought.', won: 'The bees send their regards.'},
  {id: 'tansy', name: 'Tansy', x: 48, z: 150.5, look: [3, 3, 3], fight: [['pipwick', 7], ['fungling', 8]], say: 'Nobody sees Olive without seeing me first. I made that rule today.', lost: 'I am unmaking the rule.', won: 'The rule stands!'},
  {id: 'olive', name: 'Warden Olive', x: 20, z: 148, w: Math.PI / 2, look: [1, 3, 3], crest: 0, type: 'leaf', fight: [['budkin', 9], ['fungling', 9], ['dozel', 11]], more: ['budkin', 10], prize: {paper: 4, glass: 1}, say: 'I have been talking to that tree for forty years. It says you look strong. Shall we see if it is lying?', lost: 'The tree is laughing at me. Here, the Leaf Light is yours.', won: 'It says to come back after some practice.'},
  {id: 'nell', name: 'Captain Nell', x: 109, z: 154, look: [2, 5, 5], fight: [['koiby', 11], ['craglet', 11]], say: 'Lost my boat, kept the hat. Fancy a scrap?', lost: 'There goes the hat too.', won: 'And the hat stays on!'},
  {id: 'finn', name: 'Finn', x: 126, z: 143, look: [0, 4, 4], kid: 1, fight: [['blubbin', 13], ['kitelet', 13]], say: 'I flew this one like a kite until it started flying me.', lost: 'Down we come.', won: 'Up, up, up!'},
  {id: 'marlo', name: 'Warden Marlo', x: 118, z: 117.5, w: 0, look: [3, 0, 4], crest: 1, type: 'tide', fight: [['blubbin', 15], ['koiby', 16], ['plashbill', 17]], more: ['craglet', 16], prize: {glass: 3, pie: 1}, say: 'The tide goes out, the tide comes in, and mostly I win. Ready?', lost: 'Out goes the tide. Take the Tide Light before I get weepy.', won: 'And in comes the tide.'},
  {id: 'edda', name: 'Edda', x: 47, z: 107, look: [1, 1, 6], fight: [['nibbat', 17], ['wispurr', 17]], say: 'Shh. I am ghost hunting. Oh, you are not a ghost. Fight anyway?', lost: 'Outplayed by the living.', won: 'Boo.'},
  {id: 'corwin', name: 'Corwin', x: 29, z: 107, look: [2, 0, 2], fight: [['morelord', 19], ['galewick', 19]], say: 'The mushroom chose me. I am its driver now.', lost: 'Its Lordship is displeased.', won: 'Its Lordship is pleased.'},
  {id: 'vesper', name: 'Warden Vesper', x: 16.5, z: 98, w: Math.PI / 2, look: [0, 0, 6], crest: 2, type: 'dusk', fight: [['vesperon', 21], ['morelord', 21], ['phantabby', 23]], more: ['wispurr', 21], prize: {glass: 4, seed: 1}, say: 'Everyone runs from the dark. I moved in. The rent is wonderful.', lost: 'Well. Even the dark needs a night light. Take mine.', won: 'Sleep on it. That is what the dark is for.'},
  {id: 'dot', name: 'Dot', x: 80.5, z: 93.5, look: [3, 2, 1], kid: 1, fight: [['pebbit', 21], ['geodillo', 21]], say: 'I collect rocks. These two collected me.', lost: 'Rock bottom.', won: 'Rock solid!'},
  {id: 'gus', name: 'Gus', x: 72, z: 81.5, look: [0, 5, 5], fight: [['cragantua', 23], ['stratomanta', 23]], say: 'Forty years up here. You are the second person I have met. The first was also me.', lost: 'Good to have company, even like this.', won: 'Still got it. Whatever it is.'},
  {id: 'cleo', name: 'Cleo', x: 99, z: 66, look: [2, 3, 0], fight: [['magmatoad', 25], ['scorchid', 25]], say: 'I came for the hot springs. They are just springs that are very angry.', lost: 'That was a warm welcome.', won: 'Feeling the heat?'},
  {id: 'ash', name: 'Ash', x: 113, z: 57.5, look: [1, 1, 1], fight: [['teslynx', 26], ['bouldhare', 26]], say: 'Flint says I am nearly ready to be a warden. Flint says that every year.', lost: 'Next year, then.', won: 'This is my year!'},
  {id: 'flint', name: 'Warden Flint', x: 128, z: 52, w: -Math.PI / 2, look: [3, 4, 0], crest: 3, type: 'ember', fight: [['magmatoad', 27], ['scorchid', 28], ['bouldhare', 28], ['pyranda', 30]], more: ['teslynx', 28], prize: {gold: 2, seed: 2}, say: 'I cook, I fight, I have singed both eyebrows today. Let us make it a hat trick.', lost: 'You are done. Perfectly done. Take the Ember Light.', won: 'Needs another ten minutes.'},
  {id: 'isla', name: 'Isla', x: 67, z: 50, look: [0, 3, 4], fight: [['nimbaa', 30], ['voltumble', 30]], say: 'Rowan is just ahead. I am the bit where you find out if you brought enough berries.', lost: 'You brought enough berries.', won: 'More berries next time.'},
  {id: 'rowan', name: 'Keeper Rowan', x: 64, z: 28, w: 0, look: [2, 2, 5], crest: 4, type: 'gust', fight: [['tuffalo', 32], ['koimperor', 33], ['stratomanta', 33], ['teslynx', 34], ['elderoak', 35]], more: ['belladaze', 33], prize: {gold: 5, pie: 3}, say: 'Four lights, and you carried them all the way up. The Sky Lantern only wakes for people it trusts. Convince me first.', lost: 'It was never me you had to convince. Go on up. It is waiting for you.', won: 'Rest, laugh about it, and climb again. I did, eleven times.'}
];
export const CRESTS = [['Leaf Light', '#7fd05a'], ['Tide Light', '#55b4f0'], ['Dusk Light', '#a583ea'], ['Ember Light', '#ff8a4a'], ['Sky Light', '#ffe08a']];
export const SKY = {id: 'aurelk', x: 64, z: 15.5, lv: 35};
// Things lying about. One for each of you. Bushes grow back.
export const FINDS = [['berry', 3, 63, 201, 1], ['paper', 3, 81.5, 193.5], ['berry', 3, 57, 153, 1], ['paper', 3, 89, 168], ['tea', 2, 52, 163], ['paper', 2, 73, 141], ['berry', 3, 31, 139.5, 1], ['paper', 4, 44, 144], ['tea', 1, 20, 144], ['berry', 3, 108, 147, 1], ['glass', 2, 129, 155.5], ['pie', 1, 130, 137], ['glass', 1, 111, 121], ['berry', 3, 78, 122, 1], ['seed', 1, 66, 113], ['berry', 3, 44, 100, 1], ['glass', 3, 25, 95], ['tea', 3, 47, 116], ['berry', 3, 88, 86, 1], ['glass', 3, 67, 82], ['seed', 1, 83, 75], ['berry', 3, 96, 70, 1], ['pie', 2, 119, 68], ['gold', 1, 102, 52.5], ['berry', 3, 74, 42.5, 1], ['gold', 2, 51.5, 34], ['pie', 2, 75, 29]].map(([item, n, x, z, bush], i) => ({id: 'f' + i, item, n, x, z, bush: !!bush}));
// ---------- the ground itself ----------
const N = W + 1, D = new Float32Array(N * (H + 1)), Y = new Float32Array(N * (H + 1)), L = new Uint8Array(N * (H + 1)), K = new Uint8Array(N * (H + 1)), P = new Float32Array(N * (H + 1));
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const KIND = {grass: 0, path: 1, tall: 2, pool: 3};
for (let z = 0; z <= H; z++) for (let x = 0; x <= W; x++) {
  const i = z * N + x, n = noise(x * .19, z * .19) * 3.4 - 1.7 + noise(x * .5 + 40, z * .5) - .5; let near = 1e9, land = 0, ws = 0, hs = 0, way = 1e9;
  LANDS.forEach((l, k) => { let d = 1e9; for (const b of l.blobs) d = Math.min(d, Math.hypot(x - b[0], z - b[1]) - b[2]); if (d < near) { near = d; land = k; } const w = 1 / (1 + Math.max(0, d) / 2.6) ** 3; ws += w; hs += w * l.y; }); for (const p of PATHS) for (let k = 0; k < p.length - 1; k++) way = Math.min(way, seg(x, z, p[k], p[k + 1]));
  let d = Math.min(near + n * .8, way - 3.1 + n * .5), y = hs / ws + (noise(x * .11 + 9, z * .11) - .5) * 1.1 + (noise(x * .33, z * .33 + 7) - .5) * .3; const e = LANDS[land].edge; L[i] = land; P[i] = way; let pool = 0;
  for (const p of POOLS) { const q = 1 - Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz); if (q > -.35) { pool = Math.max(pool, q); d = Math.max(d, q * p.rz); } } if (pool > 0) y -= sm(0, .5, pool) * 1.1;
  if (d > 0 && !pool) y += e === 'sea' ? (x < 105 || z > 166 || way < 8 && x < 108 ? sm(0, 4, d) * 1.4 : -sm(0, 3.5, d) * 2.6) : /cliff|burnt|snow/.test(e) ? sm(.2, 2.6, d) * (4.2 + 3 * noise(x * .16, z * .16 + 3)) + sm(4, 12, d) * 3 : sm(0, 5, d) * 1.5;
  if (z < 110 && d > .5) y += (-2.6 - y) * sm(W - 12, W - 4, x) * sm(110, 104, z); // cliffs in the east fall into the sea
  D[i] = d; Y[i] = y; K[i] = pool > 0 ? 3 : way < 1.25 + n * .3 ? 1 : 0;
}
for (const q of ZONES) for (const [x, z, a, b] of q.at) for (let j = Math.floor(z - b); j <= z + b; j++) for (let i = Math.floor(x - a); i <= x + a; i++) { const k = j * N + i; if (K[k] === 0 && D[k] < -.8 && P[k] > 1.9 && Math.hypot((i - x) / a, (j - z) / b) + noise(i * .5, j * .5) * .3 < 1.1) K[k] = 2; }
const lerp = (A, x, z) => { x = clamp(x, 0, W - .001); z = clamp(z, 0, H - .001); const i = x | 0, j = z | 0, f = x - i, g = z - j, k = j * N + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + N] * (1 - f) + A[k + N + 1] * f) * g; };
export const ground = (x, z) => lerp(Y, x, z), wall = (x, z) => lerp(D, x, z);
const cell = (A, x, z) => A[clamp(Math.round(z), 0, H) * N + clamp(Math.round(x), 0, W)];
export const kind = (x, z) => cell(K, x, z), landAt = (x, z) => LANDS[cell(L, x, z)], trackAt = (x, z) => lerp(P, x, z);
// Round things you bump into: houses, people, campfires.
export const SOLID = [...HOUSES.map(q => [q[0], q[1], 3.1]), ...FOLK.map(q => [q.x, q.z, .55]), ...CAMPS.flatMap(q => [[q.x, q.z, .8], [q.x + 2.6, q.z - 1.6, 1.15]])];
export const shut = (g, crests) => crests < g.need;
const M = .42, atGate = (x, z, n) => GATES.some(g => shut(g, n) && Math.abs(x - g.x) < g.w + M && Math.abs(z - g.z) < g.d + M);
export const blocked = (x, z, crests = 9) => !(x > 2 && z > 2 && x < W - 2 && z < H - 2) || wall(x, z) > -.25 || atGate(x, z, crests);
// Walk from a to b, sliding along anything in the way.
export function walk(p, dx, dz, crests) {
  for (const [a, b] of [[dx, 0], [0, dz]]) { let x = p.x + a, z = p.z + b; const w = wall(x, z); if (w > -.3) { const gx = wall(x + .25, z) - wall(x - .25, z), gz = wall(x, z + .25) - wall(x, z - .25), l = Math.hypot(gx, gz) || 1; x -= gx / l * (w + .3); z -= gz / l * (w + .3); } if (!blocked(x, z, crests)) { p.x = x; p.z = z; } }
  for (const [x, z, r] of SOLID) { const ax = p.x - x, az = p.z - z, d = Math.hypot(ax, az); if (d < r + M && d > 1e-4) { const nx = x + ax / d * (r + M), nz = z + az / d * (r + M); if (!blocked(nx, nz, crests)) { p.x = nx; p.z = nz; } } } return p;
}
export const zoneAt = (x, z) => ZONES.findIndex(q => q.at.some(a => Math.hypot((x - a[0]) / a[2], (z - a[1]) / a[3]) < 1.15));
// Day runs 0 to 1 over ten minutes. Night is the last third.
export const DAY = 600, hour = t => ((t + 60) % DAY) / DAY, night = t => hour(t) > .7;
// A wildling's hop runs from (x, zz) to (tx, tz) between t0 and t1, so it only needs sending when it changes its mind.
export const whereIs = (w, t) => { const k = Math.max(0, Math.min(1, (t - w.t0) / (w.t1 - w.t0 || 1))); return {x: w.x + (w.tx - w.x) * k, z: w.zz + (w.tz - w.zz) * k}; };
export const crests = s => s.crest.filter(Boolean).length;
