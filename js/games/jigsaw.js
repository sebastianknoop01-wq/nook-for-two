import {h, canvas, css, shuffle, clamp, Smooth} from '../kit.js';
export const COLS = 6, ROWS = 4, S = 90, BX = 230, BY = 120, SNAP = 18;
const W = 1000, H = 600, N = COLS * ROWS, PW = COLS * S, PH = ROWS * S, M = 24;
export const home = i => [BX + i % COLS * S, BY + Math.floor(i / COLS) * S];
const free = (s, i) => Number.isInteger(i) && i >= 0 && i < N && !s.placed[i];

// One side from (x,y) heading along (ux,uy); k = +1 tab outwards, -1 blank, 0 flat edge.
function side(p, x, y, ux, uy, k) {
  const at = (u, v) => [x + ux * u * S + uy * v * k * S, y + uy * u * S - ux * v * k * S];
  if (k) {
    p.lineTo(...at(.36, 0));
    p.bezierCurveTo(...at(.44, 0), ...at(.42, .05), ...at(.38, .1));
    p.bezierCurveTo(...at(.30, .25), ...at(.70, .25), ...at(.62, .1));
    p.bezierCurveTo(...at(.58, .05), ...at(.56, 0), ...at(.64, 0));
  }
  p.lineTo(...at(1, 0));
}
function outline(s, i) {
  const c = i % COLS, r = Math.floor(i / COLS), p = new Path2D(), v = r * (COLS - 1) + c, hz = r * COLS + c;
  p.moveTo(0, 0);
  side(p, 0, 0, 1, 0, r ? -s.down[hz - COLS] : 0);
  side(p, S, 0, 0, 1, c < COLS - 1 ? s.right[v] : 0);
  side(p, S, S, -1, 0, r < ROWS - 1 ? s.down[hz] : 0);
  side(p, 0, S, 0, -1, c ? -s.right[v - 1] : 0);
  p.closePath();
  return p;
}
function paint(pic) {
  const el = document.createElement('canvas'); el.width = PW * 2; el.height = PH * 2;
  const g = el.getContext('2d'); g.scale(2, 2);
  let n = 1; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
  const sky = (...cols) => { const l = g.createLinearGradient(0, 0, 0, PH); cols.forEach((c, i) => l.addColorStop(i / (cols.length - 1), c)); g.fillStyle = l; g.fillRect(0, 0, PW, PH); };
  const box = (c, x, y, w, hh) => { g.fillStyle = c; g.fillRect(x, y, w, hh); };
  const oval = (c, x, y, rx, ry = rx, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
  const poly = (c, ...q) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.fill(); };
  const stars = k => { for (let i = 0; i < k; i++) oval('#fff8e0', rnd() * PW, rnd() * PH * .45, rnd() * 1.8 + .4); };
  if (pic === 0) { // harbour at night
    sky('#0b1533', '#2b3a6b', '#6b5a7e'); stars(90); oval('#f8eec0', 440, 60, 30); oval('#1c2a55', 452, 52, 26);
    box('#12294a', 0, 210, PW, 150);
    for (let x = 0, i = 0; x < PW; x += 54, i++) {
      const t = 110 + rnd() * 55, c = ['#8a3b46', '#3d6478', '#a86a3d', '#4f5d45', '#6d4a75'][i % 5];
      box(c, x, t, 50, 215 - t); poly('#241a2b', x - 4, t, x + 25, t - 26, x + 54, t);
      for (let y = t + 12; y < 195; y += 26) for (const dx of [9, 30]) if (rnd() > .3) { box('#ffd97a', x + dx, y, 11, 14); box('#ffd97a55', x + dx, 420 - y, 11, 5); }
    }
    box('#5b4636', 0, 212, PW, 12);
    for (const [x, y, c] of [[110, 290, '#c2483f'], [300, 320, '#2f8f83'], [450, 265, '#d9a03f']]) { poly(c, x - 55, y, x + 55, y, x + 34, y + 24, x - 36, y + 24); box('#f6ead4', x - 2, y - 75, 4, 75); poly('#f6ead4', x + 4, y - 72, x + 4, y - 10, x + 46, y - 10); }
    box('#e9e2d0', 505, 130, 24, 90); box('#b8403a', 505, 155, 24, 20); oval('#ffe9a0', 517, 122, 11); poly('#ffe9a033', 517, 122, 340, 60, 340, 120);
    for (let i = 0; i < 70; i++) box('#9fc1ff44', rnd() * PW, 230 + rnd() * 125, 10 + rnd() * 25, 2);
  } else if (pic === 1) { // hot-air balloons
    sky('#4aa3df', '#a9d8ef', '#ffe3b0'); oval('#fff3c4', 60, 60, 34);
    for (let i = 0; i < 9; i++) { const x = rnd() * PW, y = 30 + rnd() * 190; for (let k = 0; k < 4; k++) oval('#ffffffcc', x + k * 18, y + (k % 2) * 7, 20, 13); }
    for (const [x, y, r, a, b] of [[130, 120, 68, '#e0524d', '#f7c548'], [330, 90, 52, '#7b5ea7', '#f29ac0'], [455, 170, 62, '#2f8f83', '#f6ead4'], [250, 215, 30, '#ef8a3c', '#3d6478']]) {
      poly(a, x - r * .85, y + r * .5, x + r * .85, y + r * .5, x + 10, y + r * 1.55, x - 10, y + r * 1.55); oval(a, x, y, r);
      for (const k of [.68, .34]) oval(k > .5 ? b : a, x, y, r * k, r); oval(b, x, y, r * .1, r);
      g.strokeStyle = '#5b4636'; g.strokeRect(x - 9, y + r * 1.55, 18, 10); box('#8a5a34', x - 11, y + r * 1.55 + 10, 22, 16);
    }
    for (const [y, c] of [[285, '#8fbf6a'], [310, '#5f9e52'], [335, '#3f7d46']]) for (let x = -30; x < PW + 60; x += 120) oval(c, x + rnd() * 60, y + 60, 110, 60 + rnd() * 25);
    for (let i = 0; i < 26; i++) { const x = rnd() * PW, y = 290 + rnd() * 60; box('#5b4636', x - 2, y, 4, 10); oval('#2c5e38', x, y - 4, 9, 12); }
  } else if (pic === 2) { // mountain cabin
    sky('#2d2a5a', '#c56b7a', '#f7b267'); stars(30); oval('#ffdf9e', 400, 150, 42);
    poly('#5b5380', 0, 250, 130, 60, 260, 250); poly('#4a4370', 150, 260, 330, 40, PW, 260);
    poly('#f4f1fa', 98, 107, 130, 60, 163, 108, 142, 98, 128, 116, 113, 97); poly('#f4f1fa', 289, 90, 330, 40, 374, 90, 348, 82, 330, 102, 310, 80);
    box('#e8edf5', 0, 240, PW, 120); oval('#cbd8ea', 420, 320, 110, 26);
    for (let i = 0; i < 24; i++) { const x = i < 12 ? rnd() * 140 : 350 + rnd() * 190, y = 215 + i % 12 * 9; for (let k = 0; k < 3; k++) poly(k % 2 ? '#24533f' : '#1d4534', x - 26 + k * 5, y - k * 17, x, y - 34 - k * 17, x + 26 - k * 5, y - k * 17); box('#4a3020', x - 3, y, 6, 9); }
    box('#8a5332', 185, 215, 160, 95); for (let y = 228; y < 310; y += 14) box('#5f3720', 185, y, 160, 2);
    box('#6a5048', 300, 140, 24, 55); poly('#5a2f28', 165, 220, 265, 145, 365, 220); poly('#fff', 165, 220, 265, 145, 365, 220, 350, 220, 265, 157, 180, 220);
    for (const x of [200, 295]) { box('#ffd97a', x, 238, 34, 34); box('#5f3720', x + 16, 238, 3, 34); box('#5f3720', x, 254, 34, 3); }
    box('#4a2a1a', 248, 248, 34, 62); oval('#ffd97a', 275, 281, 3);
    for (let i = 0; i < 6; i++) oval('#ffffff66', 315 + i * 14, 128 - i * 19, 10 + i * 3);
    for (let i = 0; i < 120; i++) oval('#ffffffcc', rnd() * PW, rnd() * PH, 1.6);
  } else { // koi pond
    sky('#1f6f6b', '#2e8b7a', '#175552');
    for (let i = 0; i < 70; i++) oval(['#7d8a80', '#9a9282', '#5f6f68'][i % 3], i < 35 ? rnd() * PW : (i % 2) * PW, i < 35 ? (i % 2) * PH : rnd() * PH, 14 + rnd() * 16, 10 + rnd() * 10);
    g.strokeStyle = '#bfeee433'; g.lineWidth = 3;
    for (const [x, y] of [[150, 90], [400, 260], [300, 170]]) for (let r = 22; r < 90; r += 22) { g.beginPath(); g.ellipse(x, y, r, r * .6, 0, 0, 7); g.stroke(); }
    for (const [x, y, a, c, d] of [[140, 130, .4, '#f47b30', '#fff'], [330, 90, 2.6, '#fff5e8', '#e0452f'], [410, 210, 4, '#f4c430', '#e0452f'], [220, 260, -.3, '#e0452f', '#fff'], [90, 250, 5.2, '#fff5e8', '#222'], [280, 165, 1.4, '#f47b30', '#222']]) {
      g.save(); g.translate(x, y); g.rotate(a); oval('#0003', 8, 14, 52, 17);
      poly(c, -44, 0, -76, -20, -66, 0, -76, 20); oval(c, 6, -18, 16, 8, -.6); oval(c, 6, 18, 16, 8, .6); oval(c, 0, 0, 52, 19);
      oval(d, 14, -4, 16, 11); oval(d, -20, 6, 13, 9); oval('#111', 38, -8, 3); oval('#111', 38, 8, 3); g.restore();
    }
    for (const [x, y, r] of [[60, 60, 40], [485, 70, 34], [470, 310, 46], [70, 320, 30], [260, 40, 26], [360, 320, 24]]) { g.fillStyle = '#5da55a'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, .5, 6.1); g.fill(); }
    for (const [x, y] of [[48, 50], [480, 315], [492, 62]]) { for (let k = 0; k < 8; k++) oval('#f8b6cf', x + Math.cos(k * .785) * 11, y + Math.sin(k * .785) * 11, 11, 5, k * .785); oval('#ffe27a', x, y, 6); }
  }
  return el;
}
const CSS = `.jigsaw{width:100%;height:100%;display:flex;align-items:center;justify-content:center}.jigsaw canvas{touch-action:none;cursor:grab}`;
export default {
  create(ctx) {
    const slots = [];
    for (const x of [20, 125, 785, 890]) for (const y of [15, 130, 245, 360, 475]) slots.push([x, y]);
    for (const x of [250, 380, 510, 640]) slots.push([x, 493]);
    const edge = n => Array.from({length: n}, () => ctx.rand() < .5 ? 1 : -1);
    const s = {pic: Math.floor(ctx.rand() * 4), right: edge((COLS - 1) * ROWS), down: edge(COLS * (ROWS - 1)), held: [null, null], placed: Array(N).fill(false), order: [...Array(N).keys()]};
    shuffle(slots, ctx.rand).forEach((p, i) => s['p' + i] = p); // one key per piece keeps updates tiny
    return s;
  },
  resume(s) { s.held = [null, null]; },
  act(s, a, seat) {
    if (s.over || (seat !== 0 && seat !== 1) || !a) return;
    if (a.t === 'grab') {
      if (!free(s, a.i) || s.held[1 - seat] === a.i) return;
      s.held = s.held.map((v, p) => p === seat ? a.i : v);
      s.order = [...s.order.filter(i => i !== a.i), a.i];
      return;
    }
    const i = s.held[seat];
    if ((a.t !== 'move' && a.t !== 'drop') || i === null || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return;
    let p = [Math.round(clamp(a.x, 0, W - S)), Math.round(clamp(a.y, 0, H - S))];
    if (a.t === 'drop') {
      s.held = s.held.map((v, q) => q === seat ? null : v);
      const [x, y] = home(i);
      if (Math.hypot(p[0] - x, p[1] - y) <= SNAP) { p = [x, y]; s.placed = s.placed.map((v, k) => k === i || v); }
    }
    s['p' + i] = p;
    if (s.placed.every(Boolean)) s.over = {winner: 'team', text: 'The picture is complete'};
  },
  status(s) { return `${s.placed.filter(Boolean).length} of ${N} pieces placed`; },
  mount(el, api) {
    css('jigsaw', CSS);
    const box = h('div', {class: 'jigsaw'}); el.append(box);
    const cv = canvas(box, W, H), sm = new Smooth();
    let cur = null, drag = null, sent = 0, done = 0, art = null, key = '', paths = [], sprites = [];
    function build(s) {
      const k = JSON.stringify([s.pic, s.right, s.down]);
      if (k === key) return;
      key = k; art = paint(s.pic); done = s.placed.filter(Boolean).length;
      paths = s.placed.map((_, i) => outline(s, i));
      sprites = paths.map((path, i) => {
        const c = document.createElement('canvas'); c.width = c.height = (S + 2 * M) * 2;
        const g = c.getContext('2d'); g.scale(2, 2); g.translate(M, M);
        g.save(); g.clip(path); g.drawImage(art, -(i % COLS) * S, -Math.floor(i / COLS) * S, PW, PH); g.restore();
        g.strokeStyle = '#fff7'; g.lineWidth = 2; g.stroke(path); g.strokeStyle = '#0009'; g.lineWidth = .8; g.stroke(path);
        return c;
      });
    }
    cv.el.addEventListener('pointerdown', e => {
      if (!cur || cur.over) return;
      const q = cv.pos(e), g = cv.g;
      for (const i of [...cur.order].reverse()) {
        if (cur.placed[i] || cur.held[1 - api.seat] === i) continue;
        const [x, y] = cur['p' + i];
        g.setTransform(1, 0, 0, 1, 0, 0);
        if (!g.isPointInPath(paths[i], q.x - x, q.y - y)) continue;
        drag = {i, dx: q.x - x, dy: q.y - y, x, y};
        try { cv.el.setPointerCapture(e.pointerId); } catch {}
        api.send({t: 'grab', i}); api.sfx('tap');
        return;
      }
    });
    cv.el.addEventListener('pointermove', e => {
      if (!drag) return;
      const q = cv.pos(e);
      drag.x = clamp(q.x - drag.dx, 0, W - S); drag.y = clamp(q.y - drag.dy, 0, H - S); drag.dirty = true;
    });
    const release = () => { if (drag) { api.send({t: 'drop', x: drag.x, y: drag.y}); drag = null; } };
    cv.el.addEventListener('pointerup', release);
    cv.el.addEventListener('pointercancel', release);
    return {
      update(s) {
        cur = s; build(s);
        const n = s.placed.filter(Boolean).length;
        if (n > done) api.sfx('good');
        done = n;
        if (drag && (s.placed[drag.i] || s.held[1 - api.seat] === drag.i)) drag = null;
      },
      frame(s, dt) {
        const c = s || cur; if (!c) return;
        build(c);
        const now = performance.now();
        if (drag?.dirty && now - sent >= 40) { api.send({t: 'move', x: drag.x, y: drag.y}); drag.dirty = false; sent = now; }
        const g = cv.begin();
        g.clearRect(0, 0, W, H);
        g.fillStyle = '#0004'; g.fillRect(BX, BY, PW, PH);
        g.globalAlpha = .13; g.drawImage(art, BX, BY, PW, PH); g.globalAlpha = 1;
        g.strokeStyle = '#f2b35b'; g.lineWidth = 2; g.strokeRect(BX - 1, BY - 1, PW + 2, PH + 2);
        const rank = i => c.placed[i] ? 0 : drag?.i === i || c.held.includes(i) ? 2 : 1;
        for (const i of [...c.order].sort((a, b) => rank(a) - rank(b))) {
          const mine = drag?.i === i, p = c['p' + i];
          const x = mine ? drag.x : sm.to('x' + i, p[0], dt, 20), y = mine ? drag.y : sm.to('y' + i, p[1], dt, 20);
          g.drawImage(sprites[i], x - M, y - M, S + 2 * M, S + 2 * M);
          const seat = mine ? api.seat : c.held.indexOf(i);
          if (seat >= 0) { g.save(); g.translate(x, y); g.strokeStyle = api.colors[seat]; g.lineWidth = 4; g.stroke(paths[i]); g.restore(); }
        }
      },
      destroy() {}
    };
  }
};
