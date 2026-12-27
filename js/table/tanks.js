// Tiny Tanks on the table: wind-up tin tanks among books, building blocks and biscuits.
import {h, css, keys, readPad} from '../kit.js';
import {Table, M4, at, spin, slab, mark, heart, grain, plates, calm, rnd, rgb} from './table.js';
import {ARENAS, HW, HD, START, MINES, SHELLS, WIN} from '../games/tanks.js';

const H = .2, BRASS = '#e3b45a', TOY = ['#d8574a', '#3f86b5', '#e7b23e', '#5c9a55', '#efe3c6'];
const mat = arena => (g, w, hh) => {
  const u = w / (HW * 2), tone = ['#4f7a52', '#8a6248', '#4c6c86', '#7d6a45', '#6f5a7a'][arena];
  g.fillStyle = tone; g.fillRect(0, 0, w, hh);
  for (let i = 0; i < 9000; i++) { g.fillStyle = i & 1 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.07)'; g.fillRect(rnd(i + arena * 31) * w, rnd(i + 9001) * hh, 3, 3); }
  g.strokeStyle = 'rgba(255,240,205,.11)'; g.lineWidth = 2;
  for (let x = u * 2; x < w; x += u * 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, hh); g.stroke(); }
  for (let y = u * 2; y < hh; y += u * 2) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.setLineDash([16, 14]); g.strokeStyle = 'rgba(255,240,205,.4)'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w / 2, hh - 14); g.stroke(); g.beginPath(); g.ellipse(w / 2, hh / 2, u * 2.6, u * 2.6, 0, 0, 7); g.stroke(); g.setLineDash([]);
  for (const [x, z] of START) { g.strokeStyle = 'rgba(255,240,205,.45)'; g.lineWidth = 6; g.beginPath(); g.arc((x + HW) * u, (z + HD) * u, u * .95, 0, 7); g.stroke(); }
};
// ---------- the furniture of the battlefield ----------
function book(s, w, d, seed) {
  const c = ['#9d3f35', '#2f5f73', '#5d7041', '#7a4a72', '#a8722d'][seed % 5], along = w >= d, L = Math.max(w, d), T = Math.min(w, d), m = along ? M4.id() : at(0, 0, 0, {ry: Math.PI / 2}), put = (x, y, z, a, b, cc, col, k, r = .04) => s.box(M4.mul(m, at(x, y, z)), a, b, cc, col, k, r);
  for (const y of [.07, .63]) put(0, y, 0, L, .14, T, c, 'cloth', .05);
  put(.03, .35, .02, L - .14, .44, T - .14, '#efe3c6', 'paper', .02); put(0, .35, -T / 2 + .06, L, .64, .12, c, 'cloth', .05);
  for (const x of [-L / 2 + .22, -L / 2 + .34, L / 2 - .22]) put(x, .71, 0, .05, .012, T - .04, BRASS, 'metal', .004);
  put(.1, .708, 0, Math.min(1.1, L * .45), .014, T * .42, '#efe3c6', 'paper', .004);
}
function block(s, k) {
  s.box(at(0, .44, 0), .94, .88, .94, '#e6c493', 'wood', .09);
  const c = TOY[k % 4];
  s.box(at(0, .885, 0), .7, .03, .7, c, 'lacquer', .012);
  for (const q of [-1, 1]) { s.box(at(q * .475, .44, 0), .02, .6, .66, c, 'lacquer', .008); s.box(at(0, .44, q * .475), .66, .6, .02, TOY[(k + 1) % 4], 'lacquer', .008); }
  if (k % 2) heart(s, at(0, .91, .02), .22, .05, '#fff3e0'); else s.torus(at(0, .91, 0), .17, .045, '#fff3e0', 'lacquer', 28, 8);
}
function biscuit(s) {
  for (const [y, r, turn] of [[0, .5, 0], [.24, .48, 1.3], [.48, .46, 2.9]]) {
    spin(s, at(0, y, 0, {ry: turn}), [[0, 0], [r - .06, 0], [r, .09], [r - .05, .2], [r - .2, .235], [0, .25]], '#b4702f', 'stone', 24);
    for (let i = 0; i < 6; i++) { const a = i * 1.9 + turn; s.ball(at(Math.cos(a) * r * (.2 + rnd(i + y * 9) * .55), y + .235, Math.sin(a) * r * (.2 + rnd(i + y * 9) * .55), {sx: .07, sy: .04, sz: .07}), '#3a1d10', 'lacquer', 8); }
  }
}
function body(s, c) {
  for (const q of [-1, 1]) {
    s.box(at(0, .17, q * .34), 1.0, .24, .2, '#241c18', 'matte', .1);
    for (const x of [-.32, 0, .32]) spin(s, at(x, .17, q * .44, {rx: q * Math.PI / 2}), [[0, 0], [.11, 0, 1], [.11, .02], [.04, .035], [0, .05]], BRASS, 'metal', 16);
    s.box(at(0, .33, q * .34), 1.04, .05, .26, c, 'lacquer', .02);
  }
  s.box(at(0, .34, 0), .86, .2, .5, c, 'lacquer', .09); s.box(at(.4, .34, 0), .06, .09, .36, BRASS, 'metal', .02);
  for (const q of [-1, 1]) { s.ball(at(.45, .4, q * .17, {s: .055}), '#fff6d8', 'glow', 8); for (const x of [-.34, .34]) s.ball(at(x, .445, q * .2, {s: .022}), BRASS, 'metal', 8); }
}
function turret(s, c) {
  spin(s, M4.id(), [[0, .42], [.3, .42, 1], [.31, .48], [.27, .58], [.17, .66], [0, .68]], c, 'lacquer', 32);
  s.torus(at(0, .455, 0), .305, .025, BRASS, 'metal', 36, 6);
  s.ball(at(-.07, .69, 0, {sx: .11, sy: .05, sz: .11}), BRASS, 'metal', 14);
  heart(s, at(.08, .665, 0, {ry: -Math.PI / 2}), .09, .025, '#fff3e0');
}
const barrel = s => { s.tube(M4.id(), [[.2, .53, 0], [.5, .53, 0], [.82, .53, 0]], .075, '#4b4644', 'metal', 14); s.torus(at(.84, .53, 0, {rz: Math.PI / 2}), .08, .032, BRASS, 'metal', 20, 8); s.ball(at(.84, .53, 0, {sx: .02, sy: .06, sz: .06}), '#14100e', 'matte', 10); };
const key = s => { s.tube(M4.id(), [[0, 0, 0], [-.22, 0, 0]], .04, BRASS, 'metal', 8); for (const q of [-1, 1]) s.torus(at(-.25, q * .13, 0, {rz: Math.PI / 2}), .1, .035, BRASS, 'metal', 20, 8); };

export function tanks(el, api) {
  css('tanks3d', `.tk{cursor:crosshair}.tk-say{left:50%;top:44%;transform:translate(-50%,-50%);padding:14px 30px;border-radius:18px;background:#0e1f19e0;border:1px solid var(--lamp);color:#f6ead4;font:400 clamp(20px,5cqw,34px)/1.2 var(--disp);text-align:center;pointer-events:none;width:max-content;max-width:88%}.tk-say[hidden]{display:none}.tk-help{position:absolute;z-index:2;left:14px;bottom:12px;color:#f6ead4;font-weight:600;font-size:16px;text-shadow:0 1px 4px #000;pointer-events:none}.tk .t3-plates{left:50%;top:8px;transform:translateX(-50%);flex-direction:row;right:auto}.tk-stick{position:absolute;z-index:3;left:18px;bottom:18px;width:112px;height:112px;border-radius:50%;background:#0e1f19b0;border:2px solid #f6ead455;touch-action:none}.tk-stick i{position:absolute;left:34px;top:34px;width:44px;height:44px;border-radius:50%;background:#f6ead4;box-shadow:0 4px 10px #0008}.tk-bar .btn{min-width:74px}@media(max-width:700px){.tk .t3-plates{left:8px;right:8px;transform:none}.tk-help{display:none}}`);
  const me = api.seat, you = 1 - me, touch = matchMedia('(pointer:coarse)').matches;
  let S = null, T = null, seen = -1, round = -1, ptr = null, held = {x: 0, z: 0}, aimed = null, sentAt = 0, stick = null;
  const view = [0, 1].map(i => ({x: START[i][0], z: START[i][1], a: 0, t: 0, roll: 0, kick: 0, recoil: 0, dust: 0})), shells = new Map(), flashes = [], scorch = [];
  T = new Table(el, {w: HW * 2 + 1.1, d: HD * 2 + 1.1, h: 1, pitch: 1.1, fov: .36, left: 8, right: 8, top: 58, bottom: 8, under: 130, wood: '#5a3b28', mood: 'lamp', rest: 60, props: [['candle', -12.6, -5, 0, 1.2], ['mug', 12.8, 3.4, -2.6, 1.2], ['plant', 12.8, -5, 0, 1.2], ['match', -12.6, 4.6, .6, 1.3]], draw});
  T.el.classList.add('tk'); T.el.setAttribute('data-cur', 'tanks');
  const P = plates(api), say = h('div', {class: 't3-ui tk-say', role: 'status', hidden: true});
  const press = a => e => { e.preventDefault(); e.stopPropagation(); e.currentTarget.blur(); api.send(a()); };
  const mineBtn = h('button', {class: 'btn', 'data-cur': 'tk-mine', onpointerdown: press(() => ({k: 'mine'}))}, 'Mine');
  const fireBtn = h('button', {class: 'btn primary', 'data-cur': 'tk-fire', onpointerdown: press(() => ({k: 'fire'}))}, 'Fire');
  T.el.append(P.el, say, h('div', {class: 't3-bar tk-bar'}, mineBtn, touch ? fireBtn : null));
  if (touch) {
    const knob = h('i'), pad = h('div', {class: 'tk-stick', 'aria-label': 'drive'}, knob);
    const move = e => { const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, z = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } stick = {x, z}; knob.style.transform = `translate(${x * 34}px,${z * 34}px)`; drive(x, z); };
    const stop = () => { stick = null; knob.style.transform = ''; drive(0, 0); };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pad.setPointerCapture(e.pointerId); move(e); });
    pad.addEventListener('pointermove', e => stick && move(e)); pad.addEventListener('pointerup', stop); pad.addEventListener('pointercancel', stop);
    T.el.append(pad);
  } else T.el.append(h('div', {class: 'tk-help'}, 'WASD to drive · click or Space to fire · Q drops a mine'));
  function drive(x, z) { x = Math.round(x * 20) / 20; z = Math.round(z * 20) / 20; if (x === held.x && z === held.z) return; held = {x, z}; api.send({k: 'drive', x, z}); }
  const angleTo = e => { const p = T.pick(e, .55), v = view[me]; return Math.atan2(p.z - v.z, p.x - v.x); };
  const aim = a => { const now = performance.now(); if (aimed !== null && (Math.abs(Math.atan2(Math.sin(a - aimed), Math.cos(a - aimed))) < .025 || now - sentAt < 45)) return; aimed = a; sentAt = now; api.send({k: 'aim', a: Math.round(a * 1000) / 1000}); };
  T.el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !stick) ptr = {clientX: e.clientX, clientY: e.clientY}; });
  T.el.addEventListener('pointerdown', e => { if (e.button !== 0 || !T.cam || e.target.closest('.btn,.tk-stick')) return; e.preventDefault(); if (e.pointerType === 'mouse') ptr = {clientX: e.clientX, clientY: e.clientY}; const a = angleTo(e); aimed = a; api.send({k: 'fire', a: Math.round(a * 1000) / 1000}); });
  const stopKeys = keys((k, name, v) => {
    drive(k.right - k.left, k.down - k.up);
    if (v && name === 'act') api.send(aimed === null ? {k: 'fire'} : {k: 'fire', a: Math.round(aimed * 1000) / 1000});
    if (v && name === 'alt') api.send({k: 'mine'});
  });
  // A tank taken over from the robot (or from before) starts still.
  api.send({k: 'drive', x: 0, z: 0});
  // ---------- things that happen ----------
  function happen(e) {
    const {x, z} = e, col = e.p === 0 || e.p === 1 ? api.colors[e.p] : BRASS;
    if (e.k === 'shot') { T.burst(x, .75, z, 10, ['#fff0b0', '#ffb347'], 2.6, .22, .14, 0); T.puff(x, .7, z, .14, .7, [.35, .32, .28], [0, .6, 0]); flashes.push({x, z, t: .12, k: 1}); view[e.p].recoil = 1; api.sfx('pop'); }
    else if (e.k === 'bounce') { T.burst(x, .55, z, 8, ['#fff0b0', '#e3b45a'], 2, .3, .08, 4); api.sfx('tick'); }
    else if (e.k === 'fizz') T.puff(x, .55, z, .16, .6, [.3, .28, .25], [0, .5, 0]);
    else if (e.k === 'mine') api.sfx('clack');
    else if (e.k === 'break') { T.burst(x, .6, z, 26, e.p ? ['#d8a05a', '#8a5a2c', '#3a1d10'] : ['#e6c493', '#d8574a', '#3f86b5', '#e7b23e'], 3.6, .9, .14, 9); T.puff(x, .4, z, .45, 1.1, [.4, .32, .22], [0, .5, 0]); api.sfx('clack'); }
    else if (e.k === 'boom' || e.k === 'blast') {
      T.burst(x, .6, z, 70, ['#fff0b0', '#ffb347', '#ff6a3d', col], 6, .9, .2, 7); for (let i = 0; i < 7; i++) T.puff(x + (Math.random() - .5), .4 + Math.random() * .4, z + (Math.random() - .5), .5, 1.6, [.09, .07, .06], [0, 1.1, 0]);
      flashes.push({x, z, t: .45, k: 2.4}); scorch.push({x, z}); if (scorch.length > 8) scorch.shift(); api.sfx('bad');
      if (e.k === 'boom') T.burst(x, 1, z, 9, [BRASS, col], 4, 1.5, .11, 8);
    }
  }
  function draw(dt, t) {
    if (!S) return false;
    const a = S.arena, A = ARENAS[a];
    slab(T, 'tk' + a, HW * 2, HD * 2, H, '#5a3a24', null, {rim: .1});
    // The mat sits a little proud of the board, so it cannot flicker through from far away.
    T.face('tk' + a, HW * 2, HD * 2, H + .018, T.picture('tkmat' + a, 1280, 768, mat(a)), {mat: 'matte'});
    // A rail of toy blocks round the edge.
    T.add(T.mesh('tk-rail', s => {
      for (const q of [-1, 1]) { for (let i = 0; i < 14; i++) { const x = -HW + (i + .5) * HW / 7; s.box(at(x, H + .2, q * (HD + .27)), HW / 7 - .05, .4, .46, i % 2 ? '#c99a62' : '#b07f4c', 'wood', .09); } for (let i = 0; i < 8; i++) { const z = -HD + (i + .5) * HD / 4; s.box(at(q * (HW + .27), H + .2, z), .46, .4, HD / 4 - .05, i % 2 ? '#c99a62' : '#b07f4c', 'wood', .09); } }
      for (const x of [-1, 1]) for (const z of [-1, 1]) { s.box(at(x * (HW + .27), H + .3, z * (HD + .27)), .58, .6, .58, x === z ? '#d8574a' : '#3f86b5', 'lacquer', .12); s.ball(at(x * (HW + .27), H + .66, z * (HD + .27), {s: .14}), BRASS, 'metal', 14); }
    }), M4.id());
    A.walls.forEach((w, i) => {
      if (S.broken.includes(i)) { for (let k = 0; k < 6; k++) T.add(T.mesh('crumb' + (w.k === 'biscuit' ? 1 : 0), s => s.box(at(0, 0, 0, {ry: .5}), .17, .09, .13, w.k === 'biscuit' ? '#c88a48' : '#e6c493', w.k === 'biscuit' ? 'stone' : 'wood', .02)), at(w.x + (rnd(i * 7 + k) - .5) * .9, H + .04, w.z + (rnd(i * 5 + k * 3) - .5) * .9, {ry: k * 2.1})); return; }
      const where = at(w.x, H, w.z);
      if (w.k === 'book') T.add(T.mesh(`bk${w.w}x${w.d}-${i % 5}`, s => book(s, w.w - .02, w.d - .02, i)), where);
      else if (w.k === 'block') T.add(T.mesh('bl' + i % 4, s => block(s, i % 4)), at(w.x, H, w.z, {ry: (rnd(i + a * 13) - .5) * .12}));
      else T.add(T.mesh('bis', biscuit), where);
    });
    for (const m of scorch) T.add(T.mesh('scorch', s => { s.ball(at(0, 0, 0, {sx: .75, sy: .012, sz: .65}), '#17110d', 'matte', 18); for (let i = 0; i < 8; i++) s.ball(at(Math.cos(i * .8) * .75, 0, Math.sin(i * .8) * .65, {sx: .2, sy: .01, sz: .17}), '#221912', 'matte', 8); }), at(m.x, H + .008, m.z));
    for (const m of S.mines) {
      T.add(T.mesh('mine' + m.o, s => { spin(s, M4.id(), [[0, 0], [.3, 0, 1], [.3, .06], [.22, .13], [.1, .15], [0, .15]], '#35302d', 'metal', 24); s.torus(at(0, .065, 0), .29, .028, api.colors[m.o], 'lacquer', 32, 6); for (let i = 0; i < 6; i++) s.ball(at(Math.cos(i * 1.047) * .19, .13, Math.sin(i * 1.047) * .19, {s: .035}), BRASS, 'metal', 8); }), at(m.x, H, m.z));
      const armed = m.t > .9, blink = armed && Math.sin(t * 7 + m.id) > 0;
      T.add(T.mesh('minelamp', s => s.ball(at(0, 0, 0, {s: .08}), '#ffffff', 'glow', 10)), at(m.x, H + .19, m.z), {ghost: 1, tint: blink ? [1.6, .2, .1] : [.3, .12, .08]});
    }
    S.tanks.forEach((k, i) => {
      const v = view[i];
      if (Math.hypot(k.x - v.x, k.z - v.z) > 2) Object.assign(v, {x: k.x, z: k.z, a: k.a, t: k.t});
      const f = Math.min(1, dt * 24), turn = (p, q) => p + Math.atan2(Math.sin(q - p), Math.cos(q - p)) * f;
      const moved = Math.hypot(k.x - v.x, k.z - v.z) * f;
      v.x += (k.x - v.x) * f; v.z += (k.z - v.z) * f; v.a = turn(v.a, k.a); v.t = turn(v.t, k.t); v.roll = k.roll; v.recoil = Math.max(0, v.recoil - dt * 5);
      if (k.alive && moved > .012 && (v.dust -= dt) <= 0) { v.dust = .09; const bx = v.x - Math.cos(v.a) * .55, bz = v.z - Math.sin(v.a) * .55; T.puff(bx, H + .08, bz, .1, .6, [.33, .27, .19], [0, .25, 0]); }
      const base = at(v.x, H, v.z, {ry: -v.a, s: 1.16}), dim = k.alive ? {} : {tint: [.22, .2, .19]}, mesh = (name, f2) => T.mesh(name + i, s => f2(s, api.colors[i]));
      T.add(mesh('tkbody', body), base, dim);
      // Tread plates run round as the tank drives.
      for (const q of [-1, 1]) for (let n = 0; n < 7; n++) { const x = (((n * .14 + v.roll) % .98) + .98) % .98 - .49; T.add(T.mesh('cleat', s => s.box(at(0, 0, 0), .06, .035, .22, '#6a5f55', 'metal', .01)), M4.mul(base, at(x, .295, q * .34)), dim); }
      T.add(mesh('tkkey', key), M4.mul(base, at(-.45, .42, 0, {rx: v.roll * 5 + (k.alive ? t * 1.2 : 0)})), dim);
      const top = at(v.x, H + (k.alive ? 0 : .12), v.z, {ry: -v.t, rz: k.alive ? 0 : .35, s: 1.16});
      T.add(mesh('tkturret', turret), top, dim);
      T.add(T.mesh('tkbarrel', barrel), M4.mul(top, at(-v.recoil * .2, 0, 0)), dim);
      if (!k.alive) { if (Math.random() < dt * 9) T.puff(v.x, .7, v.z, .25, 1.7, [.08, .07, .07], [.15, 1.2, 0]); return; }
      mark(T, 'ring', v.x, H + .03, v.z, rgb(api.colors[i]).map(c => c * (i === me ? 1.5 : .8)), 1.6);
    });
    // Where you are aiming.
    const mine = S.tanks[me];
    if (mine.alive && S.phase !== 'end') { const v = view[me], c = Math.cos(v.t), q = Math.sin(v.t), left = SHELLS - S.shells.filter(b => b.o === me).length; for (let n = 0; n < 6; n++) { const d = 1.25 + n * .5; if (Math.abs(v.x + c * d) > HW || Math.abs(v.z + q * d) > HD) break; mark(T, 'dot', v.x + c * d, H + .55, v.z + q * d, left ? [.9, .7, .35] : [.35, .3, .25], .45 - n * .035); } }
    // Shells and the light they trail behind them.
    const live = new Set();
    for (const b of S.shells) {
      live.add(b.id); let q = shells.get(b.id);
      if (!q) shells.set(b.id, q = {x: b.x, z: b.z, sx: b.x, sz: b.z});
      if (b.x !== q.sx || b.z !== q.sz) Object.assign(q, {x: b.x, z: b.z, sx: b.x, sz: b.z}); else { q.x += b.vx * dt * .5; q.z += b.vz * dt * .5; }
      T.add(T.mesh('shell', s => { s.ball(at(0, 0, 0, {s: .15}), '#ffd36a', 'metal', 14); s.torus(M4.id(), .15, .02, '#fff0c0', 'glow', 20, 6); }), at(q.x, H + .62, q.z, {rz: Math.PI / 2}), {glow: [.35, .2, .04]});
      for (let n = 0; n < 3; n++) T.bit(q.x - b.vx * n * .012, H + .62, q.z - b.vz * n * .012, 0, 0, 0, .2, .11, api.colors[b.o], 0);
    }
    for (const id of shells.keys()) if (!live.has(id)) shells.delete(id);
    for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; if ((f.t -= dt) <= 0) { flashes.splice(i, 1); continue; } const k = Math.min(1, f.t * 6) * f.k; T.lit.push([f.x, 1.6, f.z, 4 + f.k * 2, [2.4 * k, 1.4 * k, .5 * k]]); }
    return true;
  }
  return T.view({
    update(s) {
      S = s;
      if (seen < 0 || s.n < seen) seen = s.n;
      for (const e of s.ev) if (e.id > seen) happen(e);
      seen = s.n;
      if (s.round !== round) { round = s.round; scorch.length = 0; aimed = null; }
      for (const i of [0, 1]) P.set(i, s.score[i], false);
      mineBtn.textContent = `Mine (${s.tanks[me].mines})`; mineBtn.disabled = !s.tanks[me].mines;
      const text = s.over ? '' : s.phase === 'ready' ? `${s.round ? ARENAS[s.arena].name : 'First to ' + WIN + '. ' + ARENAS[s.arena].name}` : s.phase === 'end' ? (s.won < 0 ? 'Both tanks went pop' : s.won === me ? 'Got them!' : `${api.names[s.won]} got you`) : '';
      say.hidden = !text; if (say.textContent !== text) { say.textContent = text; if (text && s.phase === 'end') api.sfx(s.won === me ? 'good' : 'bad'); }
      T.wake(.5);
    },
    frame(s) {
      S = s || S; if (!S || !T.cam) return;
      const p = readPad();
      if (p && Math.hypot(p.rx, p.ry) > .35) {
        // Right stick aims, with a little help when it is nearly on target.
        let a = Math.atan2(p.ry, p.rx); const o = view[you], v = view[me], to = Math.atan2(o.z - v.z, o.x - v.x); if (Math.abs(Math.atan2(Math.sin(to - a), Math.cos(to - a))) < .16) a = to; ptr = null; aim(a);
      } else if (ptr) aim(angleTo(ptr));
      else if (held.x || held.z) aim(Math.atan2(held.z, held.x));
    },
    destroy() { stopKeys(); }
  });
}
