import {h, css, canvas, isInt, section} from '../kit.js';
import {sheet, oval, dot, block, shape, noise, glow, heart, kisser, buddy, still} from '../art2d.js';
export const N = 14, CROPS = {carrot: {n: 'Carrots', cost: 4, pay: 9, s: 60, lv: 1, c: '#ef8a3c'}, berry: {n: 'Strawberries', cost: 10, pay: 26, s: 240, lv: 2, c: '#d9435c'}, pumpkin: {n: 'Pumpkins', cost: 24, pay: 70, s: 900, lv: 4, c: '#e07b2a'}, star: {n: 'Starfruit', cost: 60, pay: 210, s: 3600, lv: 6, c: '#f4d35e'}};
export const BUILD = {path: {n: 'Path', w: 0, st: 1, c: 0, lv: 1}, fence: {n: 'Fence', w: 1, st: 0, c: 0, lv: 1}, flowers: {n: 'Flowers', w: 0, st: 0, c: 6, lv: 1}, bench: {n: 'Bench', w: 4, st: 0, c: 5, lv: 2}, lamp: {n: 'Lantern', w: 2, st: 3, c: 10, lv: 2}, hive: {n: 'Beehive', w: 6, st: 0, c: 40, lv: 3}, tent: {n: 'Tent', w: 8, st: 0, c: 30, lv: 2}, house: {n: 'Cottage', w: 30, st: 20, c: 150, lv: 4}, mill: {n: 'Windmill', w: 25, st: 25, c: 220, lv: 5}, tower: {n: 'Lighthouse', w: 40, st: 60, c: 500, lv: 7}};
export const GOALS = [['Harvest 5 crops', 'crops', 5, 30], ['Chop 6 trees', 'trees', 6, 30], ['Clear 4 patches of mist', 'mist', 4, 50], ['Catch 6 fish', 'fish', 6, 60], ['Place 10 things', 'built', 10, 80], ['Harvest 40 crops', 'crops', 40, 150], ['Clear 20 patches of mist', 'mist', 20, 200], ['Build a cottage together', 'house', 1, 250], ['Catch 30 fish', 'fish', 30, 300], ['Light the lighthouse', 'tower', 1, 1000]];
const now = () => Math.floor(Date.now() / 1000), mid = (N - 1) / 2, REGROW = 420;
export const level = s => 1 + Math.floor(Math.sqrt(s.xp / 30)), mistCost = s => 10 + s.stat.mist * 6;
const near = (s, i) => { const x = i % N, y = Math.floor(i / N); return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && Y >= 0 && X < N && Y < N && !s.t[Y * N + X].m; }); };
const ripe = p => now() >= p.at + CROPS[p.k].s;
export default {
  create({rand}) {
    const t = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - mid, y - mid) + Math.sin(x * 1.7 + y) * .45, g = d > 6.3 ? 'w' : d > 5.3 ? 's' : 'g', q = {g}; if (d > 2.6) q.m = 1; if (g === 'g' && d > 1.2) { const r = rand(); if (r < .24) q.o = 'tree'; else if (r < .36) q.o = 'rock'; } t.push(q); }
    t[6 * N + 4].o = 'tree'; t[8 * N + 8].o = 'rock'; return {t, coins: 40, wood: 4, stone: 2, xp: 0, stat: {crops: 0, trees: 0, mist: 0, fish: 0, built: 0, house: 0, tower: 0}, goal: 0, pos: [6 * N + 6, 7 * N + 7], fish: [null, null], ev: [], id: 0, bees: now()};
  },
  resume(s) { s.fish = [null, null]; s.ev = []; },
  act(s, a, seat, {rand}) {
    const say = (i, m, c) => { s.ev = [...s.ev, {id: ++s.id, i, m, c: c || 0}].slice(-6); };
    if (a.k === 'reel') { const f = s.fish[seat]; if (!f) return; if (f.bite > 0) { const v = 6 + Math.floor(rand() * 10) + level(s); s.coins += v; s.xp += 3; s.stat.fish++; say(f.i, `Fish! +${v}`, 1); goal(s, say); } else say(f.i, 'Too early'); s.fish[seat] = null; return; }
    if (a.k !== 'do' || !isInt(a.i, 0, N * N - 1) || typeof a.tool !== 'string') return; const q = s.t[a.i], T = a.tool, i = a.i, lv = level(s); s.pos[seat] = q.m ? s.pos[seat] : i; s.fish[seat] = null;
    if (q.m) { if (!near(s, i)) return say(i, 'Clear next to land you can see'); const c = mistCost(s); if (s.coins < c) return say(i, `Needs ${c} coins`); s.coins -= c; delete q.m; s.stat.mist++; s.xp += 6; say(i, 'Clear!', 1); return goal(s, say); }
    if (q.p) { const c = CROPS[q.p.k]; if (ripe(q.p)) { s.coins += c.pay; s.xp += 2 + c.lv * 2; s.stat.crops++; delete q.p; say(i, `+${c.pay}`, 1); return goal(s, say); } if (T === 'water' && !q.p.w) { q.p.w = 1; q.p.at -= Math.ceil(Math.max(0, q.p.at + c.s - now()) * .4); return say(i, 'Splash'); } return say(i, wait(q.p)); }
    if (q.o === 'tree') { s.wood += 3; s.stat.trees++; s.xp++; q.o = 'stump'; q.r = now() + REGROW; say(i, '+3 wood', 1); return goal(s, say); }
    if (q.o === 'rock') { s.stone += 3; s.xp++; q.o = 'pebble'; q.r = now() + REGROW; return say(i, '+3 stone', 1); }
    if (q.o === 'hive' && T !== 'remove') { const n = Math.min(60, Math.floor((now() - (q.r || now())) / 30)); if (n < 5) return say(i, 'The bees are busy'); s.coins += n; q.r = now(); return say(i, `Honey +${n}`, 1); }
    if (T === 'remove') { if (BUILD[q.o]) { const b = BUILD[q.o]; s.wood += Math.floor(b.w / 2); s.stone += Math.floor(b.st / 2); delete q.o; delete q.r; say(i, 'Packed away'); } return; }
    if (q.g === 'w') { if (T === 'rod' || T === 'hand') { s.fish[seat] = {i, wait: 1.5 + rand() * 4, bite: 0}; } return; }
    if (q.o) return;
    if (Object.hasOwn(CROPS, T)) { const c = CROPS[T]; if (q.g !== 'g') return say(i, 'Plant on grass'); if (lv < c.lv) return; if (s.coins < c.cost) return say(i, `Needs ${c.cost} coins`); s.coins -= c.cost; q.p = {k: T, at: now()}; return; }
    if (Object.hasOwn(BUILD, T)) { const b = BUILD[T]; if (lv < b.lv) return; if (s.wood < b.w || s.stone < b.st || s.coins < b.c) return say(i, 'Not enough yet'); s.wood -= b.w; s.stone -= b.st; s.coins -= b.c; q.o = T; if (T === 'hive') q.r = now(); s.stat.built++; if (s.stat[T] !== undefined) s.stat[T]++; s.xp += 2 + b.lv * 2; say(i, b.n, 1); goal(s, say); }
  },
  tick(s, dt) {
    for (const k of [0, 1]) { const f = s.fish[k]; if (!f) continue; if (f.wait > 0) { f.wait -= dt; if (f.wait <= 0) f.bite = 1.3; } else if ((f.bite -= dt) <= 0) { s.ev = [...s.ev, {id: ++s.id, i: f.i, m: 'It got away', c: 0}].slice(-6); s.fish[k] = null; } }
    const n = now(); if (n !== s.sec) { s.sec = n; for (const q of s.t) if ((q.o === 'stump' || q.o === 'pebble') && n >= q.r) { q.o = q.o === 'stump' ? 'tree' : 'rock'; delete q.r; } }
  },
  status: (s, seat) => s.fish[seat] ? (s.fish[seat].bite > 0 ? 'Now! Click!' : 'Wait for the splash…') : s.goal < GOALS.length ? `Next: ${GOALS[s.goal][0]} (${Math.min(s.stat[GOALS[s.goal][1]], GOALS[s.goal][2])} of ${GOALS[s.goal][2]})` : 'Every goal done. The island is yours.',
  mount(el, api) {
    css('isl', `.isl{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;gap:8px;width:100cqw;height:100cqh;padding:6px 14px 10px;justify-items:center;background:linear-gradient(#123447,#0d2636)}.isl .res{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;font-weight:700;align-items:center}.isl .res span{background:#f6ead4;color:#1a2a22;border-radius:99px;padding:2px 14px;box-shadow:0 3px 0 #a8916a}.isl .res b{color:#9a5410;font-size:19px;margin-left:6px}.isl .map{min-height:0;display:grid;place-items:center;width:100%;container-type:size}.isl canvas.fit{border-radius:20px;box-shadow:0 18px 40px #0009,0 0 0 4px #8a5a32}
.isl .tools{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.isl .tl{background:linear-gradient(#8a5a34,#6a4226);border-radius:10px;padding:5px 11px;font-weight:700;font-size:16px;line-height:1.2;text-align:left;border:2px solid #b98150;color:#fff8ea;box-shadow:0 4px 0 #3f2714}.isl .tl small{display:block;color:#f0dcbc;font-weight:500;font-size:13px}.isl .tl.on{background:linear-gradient(#ffd98a,#f2b35b);border-color:#fff1c4;color:#2a1a06;translate:0 2px;box-shadow:0 2px 0 #3f2714}.isl .tl.on small{color:#4a2f10}.isl .tl:disabled{opacity:.45}
@container (max-width:600px){.isl{padding:6px 6px 8px}.isl .res{gap:5px;font-size:14px}.isl .res span{padding:1px 8px}.isl .res b{font-size:15px}.isl .tools{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;width:100%;padding-bottom:6px}.isl .tl{flex:none}}`);
    const res = h('div', {class: 'res'}), map = h('div', {class: 'map'}), tools = h('div', {class: 'tools'}); el.append(h('div', {class: 'isl'}, res, map, tools)); const W = 1120, H = 610, TW = 76, TH = 38, cv = canvas(map, W, H), dr = section(res), dt2 = section(tools); let tool = 'hand', hov = -1, seen = 0, S, fx = [];
    const iso = i => [W / 2 + (i % N - Math.floor(i / N)) * TW / 2, 62 + (i % N + Math.floor(i / N)) * TH / 2]; const hit = e => { const p = cv.pos(e), a = (p.x - W / 2) / (TW / 2), b = (p.y - 62 + TH / 2) / (TH / 2), x = Math.floor((a + b) / 2), y = Math.floor((b - a) / 2); return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1; };
    cv.el.addEventListener('pointermove', e => { hov = hit(e); }); cv.el.addEventListener('pointerleave', () => { hov = -1; }); cv.el.addEventListener('pointerdown', e => { if (!S) return; if (S.fish[api.seat]) return api.send({k: 'reel'}); const i = hit(e); if (i >= 0) { api.send({k: 'do', i, tool}); api.sfx('tap'); } });
    const cost = b => [b.w && b.w + ' wood', b.st && b.st + ' stone', b.c && b.c + ' coins'].filter(Boolean).join(', ');
    const bar = () => { const lv = level(S); dt2([tool, lv], () => [['hand', 'Hand', 'gather, fish'], ['water', 'Water', 'grows faster'], ...Object.entries(CROPS).map(([k, c]) => [k, c.n, `${c.cost} coins, ${c.s < 3600 ? c.s / 60 + ' min' : '1 hour'}`, c.lv]), ...Object.entries(BUILD).map(([k, b]) => [k, b.n, cost(b), b.lv]), ['remove', 'Pack away', 'half back']].map(([k, n, d, l = 1]) => h('button', {class: 'tl' + (tool === k ? ' on' : ''), 'data-cur': 't-' + k, disabled: lv < l, onclick: () => { tool = k; api.sfx('tick'); bar(); }}, n, h('small', {}, lv < l ? `Level ${l}` : d)))); };
    const order = [...Array(N * N).keys()].sort((a, b) => (a % N + Math.floor(a / N)) - (b % N + Math.floor(b / N)) || a - b);
    const sea = seaSheet(W, H), clouds = [0, 1, 2].map(cloudSheet), crown = [0, 1].map(treeSheet), kiss = kisser(), walk = [null, null];
    let ground = null, coast = [], bank = null, wisps = [], key = '';
    // The land only changes when somebody does something, so it is painted once and kept.
    function land(s) {
      const k = s.t.map(q => q.m ? 'm' : q.g + (q.o === 'path' ? 'p' : '') + (q.p ? (q.p.w ? 'w' : 's') : '')).join();
      if (k === key) return; key = k; const L = groundSheet(s.t, iso, W, H); ground = L.canvas; coast = L.coast; wisps = order.filter(i => s.t[i].m); bank = wisps.length ? mistSheet(wisps, i => near(s, i), iso, W, H) : null;
    }
    return {
      kiss: seat => kiss.kiss(seat),
      update(s) { S = s; const lv = level(s); dr([s.coins, s.wood, s.stone, s.xp, s.stat.mist], () => [['Coins', s.coins], ['Wood', s.wood], ['Stone', s.stone], ['Level', lv], ['Next level', `${Math.ceil(lv * lv * 30 - s.xp)} xp`], ['Mist', `${mistCost(s)} coins a patch`]].map(([k, v]) => h('span', {}, k, h('b', {}, v)))); bar(); for (const e of s.ev) if (e.id > seen) { if (seen || s.ev.length < 3) { fx.push({...e, at: performance.now()}); api.sfx(e.c ? 'pop' : 'tick'); } } seen = Math.max(seen, ...s.ev.map(e => e.id), 0); },
      frame(s, dt) {
        const g = cv.begin(), calm = still(), now = performance.now() / 1000, T = calm ? 0 : now, hr = new Date().getHours(), night = hr < 6 || hr >= 20, dusk = !night && (hr < 8 || hr >= 17), dim = night || dusk, lights = [], sparkles = [];
        land(s); g.drawImage(sea, 0, 0, W, H);
        // moving water: little crests, fish shadows and a boat going round
        g.lineCap = 'round'; g.lineWidth = 2.5; for (let k = 0; k < 44; k++) { const x = (noise(k) * W + T * (6 + k % 5 * 2)) % (W + 80) - 40, y = 14 + noise(k, 1) * (H - 28), a = .5 + .5 * Math.sin(T * 1.6 + k); g.strokeStyle = `rgba(214,248,255,${.08 + a * .26})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 5, x + 18, y); g.quadraticCurveTo(x + 25, y + 3, x + 30, y); g.stroke(); }
        for (let k = 0; k < 4; k++) { const x = 90 + k * 310 + Math.sin(T * .3 + k * 2) * 60, y = (k % 2 ? 500 : 90) + Math.cos(T * .4 + k) * 24, d = Math.cos(T * .3 + k * 2) > 0 ? 1 : -1; oval(g, x, y, 13, 5, '#06283a55'); shape(g, '#06283a55', x - d * 10, y, x - d * 21, y - 6, x - d * 21, y + 6); }
        boat(g, 130 + Math.sin(T * .08) * 90, 470 + Math.sin(T * 1.4) * 2.5, T);
        g.drawImage(ground, 0, 0, W, H);
        // foam washing against the shore
        for (const [ax, ay, bx, by, nx, ny, n] of coast) { const wave = Math.sin(T * 1.8 + n * .9), off = 7 + wave * 4; g.strokeStyle = `rgba(255,255,255,${.75 - wave * .2})`; g.lineWidth = 3.5; g.beginPath(); g.moveTo(ax + nx * off, ay + 9 + ny * off); g.quadraticCurveTo((ax + bx) / 2 + nx * (off + 5 + Math.sin(T * 3 + n) * 3), (ay + by) / 2 + 9 + ny * (off + 5), bx + nx * off, by + 9 + ny * off); g.stroke(); g.strokeStyle = `rgba(255,255,255,${Math.max(0, wave) * .35})`; g.lineWidth = 2; g.beginPath(); g.moveTo(ax + nx * (off + 9), ay + 9 + ny * (off + 9)); g.lineTo(bx + nx * (off + 9), by + 9 + ny * (off + 9)); g.stroke(); }
        const people = [0, 1].map(k => {
          const [x, y] = iso(s.pos[k]), tx = x + (k ? 11 : -11), ty = y + 6, w = walk[k] ||= {x: tx, y: ty, f: k ? -1 : 1};
          const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy), step = Math.min(d, Math.max(90, d * 1.8) * dt); if (d > .5) { w.x += dx / d * step; w.y += dy / d * step; if (Math.abs(dx) > 2) w.f = Math.sign(dx); }
          w.go = d > 2; w.row = d > 2 ? Math.max(0, Math.round((w.y - 68) / (TH / 2))) : s.pos[k] % N + Math.floor(s.pos[k] / N); return w;
        });
        const person = k => { const w = people[k]; buddy(g, k, w.x, w.y, .86, w.f, {t: now, walk: w.go ? now * 13 : 0, kiss: kiss.pose(k)}); };
        order.forEach((i, n) => {
          const q = s.t[i], [x, y] = iso(i), depth = i % N + Math.floor(i / N);
          if (i === hov && !q.m) tileEdge(g, x, y, '#ffffff', .35);
          if (!q.m) {
            if (q.p) { const c = CROPS[q.p.k], f = Math.min(1, Math.max(0, 1 - (q.p.at + c.s - Date.now() / 1000) / c.s)), r = ripe(q.p); crop(g, q.p.k, x, y, f, r, T, i); if (r) sparkles.push([x, y - 14, i]); }
            if (q.o && q.o !== 'path') { object(g, q.o, x, y, i, {T, dim, lights, crown, t: s.t}); if (q.o === 'hive' && Math.floor((now_() - (q.r || now_())) / 30) >= 5) sparkles.push([x, y - 26, i]); }
            for (const k of [0, 1]) if (s.fish[k]?.i === i) { const bite = s.fish[k].bite > 0, by = y - 4 + (bite ? Math.sin(now * 40) * 5 : Math.sin(T * 3) * 2); g.strokeStyle = '#ffffffcc'; g.lineWidth = 2; for (const p of [0, .5]) { const a = (T * .8 + p) % 1; g.globalAlpha = 1 - a; g.beginPath(); g.ellipse(x, y, 8 + a * 20, 4 + a * 10, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(people[k].x, people[k].y - 24); g.quadraticCurveTo((people[k].x + x) / 2, Math.min(people[k].y, y) - 50, x, by); g.stroke(); oval(g, x, by, 6, 7, '#fff'); oval(g, x, by - 3, 6, 4, api.colors[k]); if (bite) { block(g, x - 13, by - 44, 26, 30, 9, '#f2b35b'); g.fillStyle = '#2a1a06'; g.font = '700 24px Gloock'; g.textAlign = 'center'; g.fillText('!', x, by - 21); g.textAlign = 'left'; } }
          }
          const next = order[n + 1], last = next === undefined || next % N + Math.floor(next / N) !== depth;
          if (last) for (const k of [0, 1]) if (people[k].row === depth) person(k);
        });
        // one bank of cloud over everything not yet explored, breathing slowly, with thinner wisps sliding across
        if (bank) { g.drawImage(bank, Math.sin(T * .23) * 5, Math.cos(T * .19) * 3, W, H); g.globalAlpha = .4; g.drawImage(bank, Math.sin(T * .31 + 2) * 12 - 6, Math.cos(T * .27 + 1) * 6 - 4, W + 12, H + 8); g.globalAlpha = 1;
          for (let k = 0; k < 9; k++) { const i = wisps[(k * 7) % wisps.length]; if (i === undefined) continue; const [x, y] = iso(i), a = (T * .045 + k / 9) % 1; g.globalAlpha = Math.sin(a * Math.PI) * .55; g.drawImage(clouds[k % 3], x - 80 + a * 70 - 35, y - 46, 160, 74); g.globalAlpha = 1; } }
        for (const i of order) if (s.t[i].m && near(s, i)) { const [x, y] = iso(i); if (i === hov) { tileEdge(g, x, y, '#ffd97a', 1); } else { g.globalAlpha = .5 + Math.sin(T * 2 + i) * .25; dot(g, x, y - 2, 2.6, '#4a7f96'); g.globalAlpha = 1; } }
        // evening and night colour the island, then the lights come on
        if (dim) { g.globalCompositeOperation = 'multiply'; g.fillStyle = night ? '#98a6dc' : '#ffc9a0'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
        g.globalCompositeOperation = 'lighter'; for (const [x, y, r, a = 1] of lights) glow(g, x, y, r, '#ffb350', (night ? .6 : dusk ? .4 : .14) * a); g.globalCompositeOperation = 'source-over';
        if (dim) for (let k = 0; k < 24; k++) { const x = noise(k, 5) * W + Math.sin(T * .7 + k) * 24, y = 80 + noise(k, 6) * 460 + Math.cos(T + k) * 12, a = Math.max(0, Math.sin(T * 1.8 + k * 2.3)); glow(g, x, y, 9, '#ffe28a', a * .8); dot(g, x, y, 1.4, `rgba(255,246,190,${a})`); }
        for (let k = 0; k < 3; k++) if (!night) gull(g, (k * 420 + T * (26 + k * 7)) % (W + 120) - 60, 50 + k * 190 + Math.sin(T + k * 2) * 14, T * 7 + k);
        for (const [x, y, n] of sparkles) for (let k = 0; k < 3; k++) { const a = (T * .9 + k / 3 + noise(n, k)) % 1, size = Math.sin(a * 3.14) * 6; star(g, x + (noise(n + k, 2) - .5) * 40, y - a * 14 + (k - 1) * 4, size, '#fff6b0'); }
        for (const k of [0, 1]) { const w = people[k]; kiss.draw(g, k, w.x, w.y - 14, w.f, 1); if (k === api.seat) { const b = Math.sin(now * 4) * 2.5; shape(g, '#fff8e8', w.x - 8, w.y - 58 + b, w.x + 8, w.y - 58 + b, w.x, w.y - 47 + b); shape(g, api.colors[k], w.x - 5, w.y - 56.5 + b, w.x + 5, w.y - 56.5 + b, w.x, w.y - 50 + b); } }
        g.font = '700 17px Figtree'; g.textAlign = 'center'; fx = fx.filter(f => performance.now() - f.at < 1500); for (const f of fx) { const a = (performance.now() - f.at) / 1500, [x, y] = iso(f.i); g.globalAlpha = 1 - a * a; const w = g.measureText(f.m).width + 20; block(g, x - w / 2, y - 76 - a * 26, w, 28, 9, '#12261fee'); g.fillStyle = f.c ? '#f2b35b' : '#f6ead4'; g.fillText(f.m, x, y - 57 - a * 26); } g.globalAlpha = 1;
        const q = s.t[hov]; if (q?.p && !q.m) { const [x, y] = iso(hov), m = ripe(q.p) ? 'Ready to pick' : wait(q.p); block(g, x - 76, y + 22, 152, 28, 9, '#12261fee'); g.fillStyle = '#f6ead4'; g.fillText(m, x, y + 42); } g.textAlign = 'left';
      }
    };
  }
};
// ---------- drawing ----------
const now_ = () => Math.floor(Date.now() / 1000);
const diamond = (g, x, y, f, k = 1) => shape(g, f, x, y - 19 * k, x + 38 * k, y, x, y + 19 * k, x - 38 * k, y);
function tileEdge(g, x, y, c, a) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 36, y); g.lineTo(x, y + 18); g.lineTo(x - 36, y); g.closePath(); g.stroke(); g.globalAlpha = 1; }
const star = (g, x, y, r, c) => { if (r <= .5) return; shape(g, c, x, y - r, x + r * .28, y - r * .28, x + r, y, x + r * .28, y + r * .28, x, y + r, x - r * .28, y + r * .28, x - r, y, x - r * .28, y - r * .28); };
function seaSheet(W, H) {
  return sheet(W, H, g => {
    const q = g.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 640); q.addColorStop(0, '#3fb0bd'); q.addColorStop(.55, '#27869f'); q.addColorStop(1, '#135272'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) { g.globalAlpha = .08; oval(g, noise(i, 1) * W, noise(i, 2) * H, 20 + noise(i) * 50, 5 + noise(i, 3) * 8, i % 2 ? '#bff4f0' : '#063a55'); } g.globalAlpha = 1;
    for (const [x, y, z] of [[70, 80, 1], [1040, 110, .8], [1010, 540, 1.2], [96, 560, .7]]) { glow(g, x, y + 4, 60 * z, '#8ff0e0', .5); oval(g, x, y + 6, 30 * z, 11 * z, '#2f6a78'); oval(g, x - 6 * z, y, 20 * z, 13 * z, '#8d9a92'); oval(g, x + 14 * z, y + 4, 12 * z, 9 * z, '#748279'); oval(g, x - 10 * z, y - 5 * z, 8 * z, 4 * z, '#b9c6bb'); }
  });
}
// The land: shallow water, sandy cliffs, textured grass, paths and dug beds.
function groundSheet(t, iso, W, H) {
  const coast = [], dry = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !t[y * N + x].m && t[y * N + x].g !== 'w', wet = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !t[y * N + x].m && t[y * N + x].g === 'w';
  const canvas = sheet(W, H, g => {
    const tiles = [...Array(N * N).keys()].filter(i => dry(i % N, Math.floor(i / N))).sort((a, b) => (a % N + Math.floor(a / N)) - (b % N + Math.floor(b / N)));
    for (const i of tiles) { const [x, y] = iso(i); glow(g, x, y + 10, 70, '#9af3e4', .55); }
    for (const i of tiles) { const [x, y] = iso(i); diamond(g, x, y + 13, '#e8d9a8', 1.3); }
    // cliffs first, so the tops overlap them
    for (const i of tiles) { const [x, y] = iso(i), tx = i % N, ty = Math.floor(i / N), sand = t[i].g === 's', deep = 13;
      if (!dry(tx, ty + 1)) { shape(g, sand ? '#caa86a' : '#8a5f3a', x - 38, y, x, y + 19, x, y + 19 + deep, x - 38, y + deep); shape(g, '#0000002a', x - 38, y + deep - 4, x, y + 15 + deep, x, y + 19 + deep, x - 38, y + deep); }
      if (!dry(tx + 1, ty)) { shape(g, sand ? '#b08e56' : '#6e4a2c', x + 38, y, x, y + 19, x, y + 19 + deep, x + 38, y + deep); shape(g, '#0000002a', x + 38, y + deep - 4, x, y + 15 + deep, x, y + 19 + deep, x + 38, y + deep); }
      if (wet(tx + 1, ty)) coast.push([x + 38, y, x, y + 19, .45, .9, i]); if (wet(tx, ty + 1)) coast.push([x, y + 19, x - 38, y, -.45, .9, i]); if (wet(tx - 1, ty)) coast.push([x - 38, y, x, y - 19, -.45, -.9, i]); if (wet(tx, ty - 1)) coast.push([x, y - 19, x + 38, y, .45, -.9, i]);
    }
    for (const i of tiles) {
      const q = t[i], [x, y] = iso(i), tx = i % N, ty = Math.floor(i / N), sand = q.g === 's', r = k => noise(i, k), inside = () => { const a = r(k1++) - .5, b = r(k1++) - .5; return [x + (a - b) * 34, y + (a + b) * 17]; }; let k1 = 3;
      diamond(g, x, y, sand ? `hsl(43 ${66 + r(1) * 8}% ${74 + r(2) * 4}%)` : `hsl(${96 + r(1) * 8} ${42 + r(2) * 8}% ${51 + Math.sin(tx * .9 + ty * .6) * 4 + r(2) * 3}%)`, 1.03);
      for (let k = 0; k < (sand ? 9 : 7); k++) { const [a, b] = inside(); if (sand) oval(g, a, b, 1.4, .9, k % 2 ? '#b8975a88' : '#fff6d888'); else oval(g, a, b, 5 + r(k + 20) * 6, 2.5, k % 2 ? '#b6e07a40' : '#2f6a3240'); }
      if (!sand) { g.lineWidth = 1.3; g.lineCap = 'round'; for (let k = 0; k < 5; k++) { const [a, b] = inside(); g.strokeStyle = k % 2 ? '#a9da72' : '#4c8a3c'; g.beginPath(); g.moveTo(a - 3, b - 4); g.lineTo(a, b); g.lineTo(a + 1, b - 6); g.moveTo(a, b); g.lineTo(a + 4, b - 3.5); g.stroke(); } if (r(40) > .72) { const [a, b] = inside(); for (const [u, v] of [[0, 0], [5, 2], [-3, 3]]) { dot(g, a + u, b + v, 1.7, r(41) > .5 ? '#fff6e0' : '#ffd1dc'); dot(g, a + u, b + v, .7, '#f2b33b'); } } }
      else if (r(42) > .7) { const [a, b] = inside(); shape(g, '#f7a58a', a, b - 4, a + 1.5, b - 1, a + 5, b - 1, a + 2, b + 1, a + 3, b + 4, a, b + 2, a - 3, b + 4, a - 2, b + 1, a - 5, b - 1, a - 1.5, b - 1); }
      if (!dry(tx, ty - 1)) { g.strokeStyle = '#ffffff66'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 19); g.lineTo(x + 38, y); g.stroke(); }
      if (q.o === 'path') {
        const links = [[1, 0, 19, 9.5], [-1, 0, -19, -9.5], [0, 1, -19, 9.5], [0, -1, 19, -9.5]].filter(([a, b]) => tx + a >= 0 && tx + a < N && ty + b >= 0 && ty + b < N && t[(ty + b) * N + tx + a].o === 'path');
        g.strokeStyle = '#d9bf8c'; g.lineWidth = 17; g.lineCap = 'round'; for (const [, , a, b] of links) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + a, y + b); g.stroke(); } oval(g, x, y, 21, 11, '#d9bf8c');
        for (const [a, b] of [[-10, -1], [4, -5], [10, 2], [-1, 4], ...links.map(l => [l[2] * .7, l[3] * .7])]) { oval(g, x + a, y + b + 1, 6, 3.4, '#9a8260'); oval(g, x + a, y + b, 6, 3.2, '#f0e2c0'); }
      }
      if (q.p) { diamond(g, x, y, q.p.w ? '#4a2f1c' : '#7a4f2c', .9); diamond(g, x, y - 1, q.p.w ? '#5e3c23' : '#96653a', .8); g.strokeStyle = q.p.w ? '#3a2416' : '#6a4324'; g.lineWidth = 2.5; for (const k of [-10, 0, 10]) { g.beginPath(); g.moveTo(x - 20 + k, y - k * .5 - 1); g.lineTo(x + 8 + k, y + 13 - k * .5 - 1); g.stroke(); } if (q.p.w) for (const [a, b] of [[-14, 2], [8, -6], [12, 5]]) oval(g, x + a, y + b, 3, 1.3, '#9fd8ff77'); }
    }
  });
  return {canvas, coast};
}
// The mist is one painted cloud: a soft body with lumps of every size, so no tile grid shows.
function mistSheet(tiles, edge, iso, W, H) {
  return sheet(W, H, g => {
    const soft = (x, y, rx, ry, c, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c + a); q.addColorStop(.55, c + a); q.addColorStop(1, c + '00'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    for (const i of tiles) { const [x, y] = iso(i); soft(x, y + 4, edge(i) ? 46 : 62, edge(i) ? 25 : 34, '#a9c6d4', edge(i) ? 'b0' : 'ee'); }
    for (const i of tiles) { const [x, y] = iso(i); for (let k = 0; k < (edge(i) ? 1 : 2); k++) { const r = 13 + noise(i, k + 3) * 30; soft(x + (noise(i, k) - .5) * (edge(i) ? 30 : 64), y - 4 + (noise(k, i) - .5) * 30, r * 1.35, r * .75, k || noise(i, 9) > .5 ? '#eaf3f6' : '#c4dae4', edge(i) ? 'a0' : 'b8'); } }
    for (const i of tiles) if (noise(i, 11) > .72) { const [x, y] = iso(i); soft(x + (noise(i, 12) - .5) * 40, y - 9, 34 + noise(i, 13) * 30, 7, '#ffffff', '99'); }
  });
}
const cloudSheet = v => sheet(116, 70, g => {
  const puff = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y - r * .3, 0, x, y, r); q.addColorStop(0, c + 'ff'); q.addColorStop(.6, c + a); q.addColorStop(1, c + '00'); dot(g, x, y, r, q); };
  for (const [x, y, r] of [[34, 44, 24], [62, 40, 29], [86, 45, 22]]) puff(x, y + 4, r, '#9dbccb', 'cc');
  for (let i = 0; i < 7; i++) puff(26 + noise(v, i) * 64, 24 + noise(i, v) * 20, 15 + noise(i + v, 3) * 11, i % 3 ? '#eef6f8' : '#ffffff', 'dd');
});
const treeSheet = v => sheet(64, 70, g => {
  const lobes = v ? [[32, 22, 17], [20, 34, 14], [44, 34, 14], [32, 38, 16]] : [[32, 14, 11], [32, 26, 15], [22, 40, 14], [42, 40, 14], [32, 42, 15]], [dark, mid, lit] = v ? ['#2f6e3a', '#4f9a48', '#8fd068'] : ['#1f5c48', '#357f5a', '#6cbc7a'];
  for (const [x, y, r] of lobes) dot(g, x + 1.5, y + 3, r, dark); for (const [x, y, r] of lobes) dot(g, x, y, r - 1, mid); for (const [x, y, r] of lobes) dot(g, x - r * .3, y - r * .35, r * .45, lit);
  if (v) for (const [x, y] of [[22, 30], [41, 24], [38, 40], [27, 43]]) { dot(g, x, y, 3.2, '#e2483c'); dot(g, x - 1, y - 1, 1, '#ffb3a0'); }
});
function crop(g, k, x, y, f, ripe, T, i) {
  const stage = ripe ? 2 : f < .4 ? 0 : 1, spots = k === 'pumpkin' ? [[-12, 1], [11, -3], [2, 9]] : [[-15, 0], [1, -7], [15, 1], [-1, 8]];
  spots.forEach(([a, b], n) => {
    const X = x + a, Y = y + b, sway = Math.sin(T * 2 + i + n) * 1.2;
    if (!stage) { g.strokeStyle = '#4c8a3c'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + sway * .5, Y - 6 - f * 8); g.stroke(); oval(g, X - 3.5 + sway, Y - 6 - f * 8, 4, 2.2, '#9ad85e', .5); oval(g, X + 3.5 + sway, Y - 7 - f * 8, 4, 2.2, '#7cc24c', -.5); return; }
    if (k === 'carrot') { if (ripe) { shape(g, '#f28a2c', X - 5, Y - 3, X + 5, Y - 3, X, Y + 4); oval(g, X, Y - 3, 5, 3, '#ffa94a'); } for (const [u, v, r] of [[-6, -11, -.7], [6, -11, .7], [0, -15, 0]]) oval(g, X + u * .8 + sway, Y + v + (ripe ? 0 : 3), 2.6, ripe ? 7.5 : 5.5, u ? '#4f9a3c' : '#77c254', r); }
    else if (k === 'berry') { for (const [u, v] of [[-5, -5], [5, -5], [0, -10]]) oval(g, X + u + sway * .5, Y + v, 6, 5, v < -6 ? '#6fb24c' : '#4a8c3a'); if (ripe) for (const [u, v] of [[-6, -3], [4, -7], [6, 0]]) { shape(g, '#e2334f', X + u - 3.4, Y + v - 2, X + u + 3.4, Y + v - 2, X + u, Y + v + 4); oval(g, X + u, Y + v - 2, 3.4, 2.2, '#ef4a62'); dot(g, X + u - 1, Y + v - 2, .8, '#ffe0a0'); } else { dot(g, X - 2, Y - 9, 2.2, '#fff6e8'); dot(g, X - 2, Y - 9, .9, '#f2b33b'); } }
    else if (k === 'pumpkin') { oval(g, X - 7, Y - 5, 6, 4, '#4a8c3a', .4); oval(g, X + 8, Y - 3, 6, 4, '#63a646', -.4); const z = ripe ? 1 : .45 + (f - .4) * .5; oval(g, X, Y - 5 * z, 10.5 * z, 8 * z, ripe ? '#d86a1c' : '#8aa83c'); oval(g, X, Y - 5 * z, 6 * z, 8.2 * z, ripe ? '#f28a2c' : '#a8c24c'); oval(g, X - 3 * z, Y - 8 * z, 2 * z, 3 * z, '#ffffff55'); block(g, X - 1.5, Y - 15 * z, 3, 4, 1, '#5a7a2c'); }
    else { g.strokeStyle = '#3f7d46'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X - 2, Y - 8, X + sway, Y - (ripe ? 17 : 11)); g.stroke(); oval(g, X - 5, Y - 6, 6, 2.6, '#4f9a5a', .5); oval(g, X + 5, Y - 8, 6, 2.6, '#63b06a', -.5); if (ripe) { glow(g, X + sway, Y - 19, 17, '#ffe866', .7); star(g, X + sway, Y - 19, 8, '#ffd84a'); dot(g, X + sway, Y - 19, 2.4, '#fff6b0'); } else dot(g, X + sway, Y - 12, 3, '#c8d860'); }
  });
}
function object(g, o, x, y, i, {T, dim, lights, crown, t}) {
  if (!['flowers', 'fence'].includes(o)) oval(g, x + 4, y + 4, o === 'house' || o === 'mill' || o === 'tower' ? 30 : 18, o === 'house' || o === 'mill' || o === 'tower' ? 12 : 8, '#0a2a1a44');
  const glass = dim ? '#ffdc8a' : '#ffe9b4', win = (a, b, w, h2, r = 2) => { block(g, a - 1.5, b - 1.5, w + 3, h2 + 3, r + 1, '#6a4228'); block(g, a, b, w, h2, r, glass); g.fillStyle = '#6a4228'; g.fillRect(a + w / 2 - .8, b, 1.6, h2); g.fillRect(a, b + h2 / 2 - .8, w, 1.6); lights.push([a + w / 2, b + h2 / 2, 26]); };
  if (o === 'tree') { const v = noise(i) > .62 ? 1 : 0, z = .86 + noise(i, 2) * .24; block(g, x - 3.5, y - 16 * z, 7, 19 * z, 2, '#7a4b2c'); g.fillStyle = '#a06a40'; g.fillRect(x - 2.5, y - 14 * z, 2, 15 * z); g.save(); g.translate(x, y - 12 * z); g.transform(1, 0, Math.sin(T * 1.3 + i) * .06, 1, 0, 0); g.drawImage(crown[v], -32 * z, -54 * z, 64 * z, 70 * z); g.restore(); }
  else if (o === 'stump') { block(g, x - 8, y - 7, 16, 11, 4, '#7a4b2c'); oval(g, x, y - 7, 8, 4.5, '#d9a866'); oval(g, x, y - 7, 4.5, 2.5, '#b4803f'); oval(g, x, y - 7, 1.8, 1, '#d9a866'); oval(g, x + 9, y - 1, 4, 2, '#7cc24c', -.4); }
  else if (o === 'rock') { shape(g, '#6f8288', x - 19, y + 4, x - 13, y - 11, x + 2, y - 19, x + 16, y - 7, x + 18, y + 3, x + 2, y + 8); shape(g, '#a9bcbc', x - 13, y - 11, x + 2, y - 19, x + 3, y - 6, x - 7, y - 3); shape(g, '#8a9da0', x + 2, y - 19, x + 16, y - 7, x + 3, y - 6); oval(g, x - 8, y + 3, 7, 3, '#5f9e4c'); }
  else if (o === 'pebble') { oval(g, x - 6, y, 6, 4, '#8a9da0'); oval(g, x + 6, y + 3, 4.5, 3, '#a9bcbc'); oval(g, x + 2, y - 5, 3.5, 2.5, '#6f8288'); }
  else if (o === 'fence') {
    const tx = i % N, ty = Math.floor(i / N), is = (a, b) => a >= 0 && b >= 0 && a < N && b < N && t[b * N + a].o === 'fence', alongY = (is(tx, ty - 1) || is(tx, ty + 1)) && !(is(tx - 1, ty) || is(tx + 1, ty)), dx = alongY ? -19 : 19, dy = 9.5;
    for (const up of [6, 12]) { g.strokeStyle = '#9a6535'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x - dx, y - dy - up); g.lineTo(x + dx, y + dy - up); g.stroke(); }
    for (const k of [-.85, 0, .85]) { block(g, x + dx * k - 3, y + dy * k - 17, 6, 20, [3, 3, 1, 1], '#d9a866'); g.fillStyle = '#f4d29a'; g.fillRect(x + dx * k - 2, y + dy * k - 15, 1.8, 15); }
  }
  else if (o === 'flowers') { [[-16, 0, '#ef7a5f'], [-3, 7, '#f2b35b'], [13, -1, '#e070ac'], [-3, -8, '#fff6e0'], [9, 8, '#9a8cf0'], [18, 3, '#fff6e0']].forEach(([a, b, f], n) => { const s = Math.sin(T * 2 + i + n) * 1.3; oval(g, x + a, y + b, 5, 2.5, '#3f7d46'); g.strokeStyle = '#3f7d46'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + a + s, y + b - 9); g.stroke(); for (let p = 0; p < 5; p++) dot(g, x + a + s + Math.cos(p * 1.256) * 3.2, y + b - 10 + Math.sin(p * 1.256) * 2.8, 2.5, f); dot(g, x + a + s, y + b - 10, 1.8, '#ffd23f'); }); }
  else if (o === 'bench') { for (const a of [-17, 14]) block(g, x + a, y - 9, 4, 13, 1, '#4a2f1a'); block(g, x - 21, y - 12, 42, 6, 2, '#d99a58'); g.fillStyle = '#f2c080'; g.fillRect(x - 20, y - 12, 40, 1.8); for (const a of [-17, 14]) g.fillStyle = '#4a2f1a', g.fillRect(x + a, y - 27, 3.5, 16); for (const b of [-27, -20]) block(g, x - 21, y + b, 42, 5, 2, '#b97a40'); heart(g, x, y - 23, 3.4, '#e2445c'); }
  else if (o === 'lamp') { block(g, x - 6, y - 2, 12, 6, 2, '#2f3c38'); block(g, x - 2, y - 36, 4, 36, 2, '#3b4a45'); block(g, x - 8, y - 50, 16, 16, 4, '#2f3c38'); block(g, x - 5.5, y - 48, 11, 12, 3, glass); shape(g, '#2f3c38', x - 10, y - 49, x, y - 58, x + 10, y - 49); lights.push([x, y - 42, 78]); }
  else if (o === 'hive') { for (let k = 0; k < 5; k++) oval(g, x, y - 3 - k * 6.5, 17 - k * 2.6 - (k ? 0 : 1), 6.5, k % 2 ? '#d99a3c' : '#f7bc58'); oval(g, x, y - 7, 4.5, 5.5, '#3f240f'); for (let k = 0; k < 3; k++) { const a = T * (2 + k * .6) + i + k * 2, bx = x + Math.cos(a) * (19 + k * 4), by = y - 22 + Math.sin(a * 1.4) * 10; oval(g, bx - 1, by - 3, 2.6, 2, '#ffffffcc'); oval(g, bx, by, 3.4, 2.6, '#ffcc33'); g.fillStyle = '#2a1c14'; g.fillRect(bx - .6, by - 2.4, 1.3, 4.8); } }
  else if (o === 'tent') { shape(g, '#e2604a', x - 27, y + 2, x - 4, y - 37, x + 8, y + 12); shape(g, '#b8402f', x - 4, y - 37, x + 27, y - 1, x + 8, y + 12); shape(g, '#f6e2c0', x - 12, y + 4.5, x - 5, y - 24, x + 2, y + 9); shape(g, '#4a1f18', x - 8, y + 6, x - 5, y - 17, x - 1, y + 8); g.strokeStyle = '#6a4228'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y - 36); g.lineTo(x - 4, y - 48); g.stroke(); shape(g, '#f2b35b', x - 4, y - 48, x + 10 + Math.sin(T * 5) * 2, y - 44, x - 4, y - 41); const fx = x + 22, fy = y + 9; oval(g, fx, fy + 1, 7, 3, '#6a5a50'); if (dim) { for (const [a, h2, c] of [[-2.5, 8, '#ff8a2a'], [2, 11, '#ffc23c']]) shape(g, c, fx + a - 3, fy, fx + a + Math.sin(T * 9 + a), fy - h2 - Math.sin(T * 13) * 2, fx + a + 3, fy); lights.push([fx, fy - 5, 48]); } }
  else if (o === 'house') {
    shape(g, '#f6e2bc', x - 30, y - 6, x + 6, y + 10, x + 6, y - 20, x - 30, y - 36); shape(g, '#d9bd90', x + 6, y + 10, x + 30, y - 3, x + 30, y - 33, x + 6, y - 20); shape(g, '#d9bd90', x - 30, y - 36, x + 6, y - 20, x - 12, y - 52);
    shape(g, '#c4523f', x - 36, y - 33, x - 12, y - 58, x + 14, y - 46, x + 9, y - 17); shape(g, '#9a3a2e', x - 12, y - 58, x + 14, y - 46, x + 36, y - 31, x + 9, y - 17);
    g.strokeStyle = '#00000028'; g.lineWidth = 1.5; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - 36 + k * 6, y - 33 - k * 6.2); g.lineTo(x + 9 + k * 1.2, y - 17 - k * 7.2); g.lineTo(x + 36 - k * 5.5, y - 31 - k * 6.8); g.stroke(); }
    block(g, x + 13, y - 66, 9, 22, 1, '#8a5a46'); block(g, x + 11, y - 69, 13, 5, 1, '#6a4030');
    for (let k = 0; k < 3; k++) { const a = (T * .35 + k / 3) % 1; g.globalAlpha = .55 * (1 - a); dot(g, x + 18 + a * 16 + Math.sin(a * 6) * 4, y - 72 - a * 30, 4 + a * 7, '#f4f6f6'); g.globalAlpha = 1; }
    block(g, x - 22, y - 18, 11, 21, [6, 6, 0, 0], '#7a4b2c'); dot(g, x - 14, y - 7, 1.4, '#ffd27a'); win(x - 6, y - 17, 9, 10); win(x + 13, y - 19, 11, 11); block(g, x - 8, y - 6, 13, 3.5, 1, '#4a8c3a'); for (const a of [-5, -1, 3]) dot(g, x + a, y - 6, 1.6, '#ff8fa0');
  }
  else if (o === 'mill') {
    shape(g, '#efe0c0', x - 20, y + 3, x - 12, y - 46, x + 2, y - 46, x + 2, y + 9); shape(g, '#cfbd9a', x + 2, y + 9, x + 2, y - 46, x + 14, y - 46, x + 20, y + 1); shape(g, '#a4463a', x - 16, y - 45, x + 1, y - 64, x + 18, y - 45); shape(g, '#7d3229', x + 1, y - 64, x + 18, y - 45, x + 2, y - 41);
    for (const [a, b] of [[-11, -14], [-6, -28], [9, -8]]) block(g, x + a, y + b, 5, 3, 1, '#00000022'); block(g, x - 11, y - 10, 9, 15, [5, 5, 0, 0], '#7a4b2c'); win(x - 8, y - 32, 7, 8, 3);
    g.save(); g.translate(x + 1, y - 45); g.rotate(T * .9); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); block(g, -1.5, 0, 3, 36, 1, '#6a4228'); block(g, 1.5, 9, 10, 26, 1, '#fff6e4'); g.fillStyle = '#c9a878'; for (let r = 14; r < 34; r += 6) g.fillRect(1.5, r, 10, 1.3); g.fillRect(6, 9, 1.3, 26); } g.restore(); dot(g, x + 1, y - 45, 4, '#4a2f1a');
  }
  else if (o === 'tower') {
    oval(g, x, y + 3, 22, 10, '#8a9da0'); shape(g, '#fff6e4', x - 15, y + 3, x - 9, y - 68, x + 2, y - 68, x + 2, y + 8); shape(g, '#dccdb0', x + 2, y + 8, x + 2, y - 68, x + 10, y - 68, x + 16, y + 2);
    for (const [a, b] of [[-22, -36], [-52, -62]]) { const w = v => 9 + (v + 68) / 71 * 6; shape(g, '#d9483a', x - w(a), y + a, x + w(a), y + a, x + w(b), y + b, x - w(b), y + b); shape(g, '#0000001f', x + 2, y + a, x + w(a), y + a, x + w(b), y + b, x + 2, y + b); }
    block(g, x - 5, y - 10, 9, 16, [5, 5, 0, 0], '#7a4b2c'); block(g, x - 14, y - 72, 28, 6, 2, '#3b4a45'); block(g, x - 10, y - 86, 20, 15, 2, '#ffe7a0'); g.fillStyle = '#3b4a45'; for (const a of [-10, -1, 8]) g.fillRect(x + a, y - 86, 2, 15); shape(g, '#a4463a', x - 14, y - 85, x, y - 100, x + 14, y - 85); dot(g, x, y - 101, 2.5, '#ffd27a'); lights.push([x, y - 79, 90]);
    g.save(); g.globalAlpha = dim ? .3 : .1; const a = T * .7, bx = Math.cos(a) * 380, by = Math.sin(a) * 130; const q = g.createLinearGradient(x, y - 79, x + bx, y - 79 + by); q.addColorStop(0, '#fff2b0'); q.addColorStop(1, '#fff2b000'); shape(g, q, x, y - 79, x + bx, y - 79 + by - 30, x + bx, y - 79 + by + 30); g.restore();
  }
}
function boat(g, x, y, T) { oval(g, x, y + 9, 30, 6, '#06384f55'); g.strokeStyle = '#ffffff77'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 46, y + 8); g.quadraticCurveTo(x - 34, y + 4 + Math.sin(T * 3) * 2, x - 26, y + 8); g.stroke(); shape(g, '#8a5332', x - 26, y - 2, x + 30, y - 2, x + 18, y + 9, x - 18, y + 9); g.fillStyle = '#f6ead4'; g.fillRect(x - 24, y - 3, 52, 2.5); g.fillRect(x, y - 44, 2.5, 42); shape(g, '#fff8e8', x + 4, y - 42, x + 25, y - 8, x + 4, y - 8); shape(g, '#ef7a5f', x - 2, y - 36, x - 18, y - 8, x - 2, y - 8); }
function gull(g, x, y, f) { const b = Math.sin(f) * 5; oval(g, x + 10, y + 46, 7, 2.5, '#06384f33'); g.strokeStyle = '#f4f8fa'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 12, y - b); g.quadraticCurveTo(x - 5, y - 6, x, y); g.quadraticCurveTo(x + 5, y - 6, x + 12, y - b); g.stroke(); dot(g, x, y, 2.2, '#fff'); }
function wait(p) { const l = Math.max(1, p.at + CROPS[p.k].s - now()); return l > 90 ? `${Math.ceil(l / 60)} min to go` : `${l} s to go`; }
function goal(s, say) { const g = GOALS[s.goal]; if (g && s.stat[g[1]] >= g[2]) { s.coins += g[3]; s.goal++; say(s.pos[0], `Goal done! +${g[3]}`, 1); } }
