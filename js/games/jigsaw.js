import {h, canvas, css, shuffle, clamp, Smooth} from '../kit.js';
import {still} from '../art2d.js';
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
  const glow = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const line = (c, w, ...q) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.stroke(); };
  const curve = (c, w, x, y, ax, ay, bx, by, ex, ey) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(ax, ay, bx, by, ex, ey); g.stroke(); };
  const gull = (x, y, k, c) => { curve(c, 2, x - k, y, x - k * .6, y - k * .6, x - k * .2, y - k * .4, x, y); curve(c, 2, x, y, x + k * .2, y - k * .4, x + k * .6, y - k * .6, x + k, y); };
  const stars = k => { for (let i = 0; i < k; i++) oval('#fff8e0', rnd() * PW, rnd() * PH * .45, rnd() * 1.8 + .4); };
  if (pic === 0) { // harbour at night
    sky('#0b1533', '#2b3a6b', '#6b5a7e'); stars(90); oval('#f8eec0', 440, 60, 30); oval('#1c2a55', 452, 52, 26);
    glow(440, 60, 90, '#fff2c055'); for (const [x, y] of [[80, 45], [230, 70], [330, 30]]) for (let k = 0; k < 5; k++) oval('#8d86b844', x + k * 17, y + (k % 2) * 5, 24, 8);
    gull(190, 40, 13, '#dfe6ff'); gull(226, 56, 9, '#dfe6ff'); gull(370, 82, 10, '#dfe6ff');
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
    for (let x = 0; x < 500; x += 90) { curve('#1a1426', 1.5, x, 96 + 90, x + 30, 208, x + 60, 208, x + 90, 186); for (let k = 1; k < 6; k++) { const lx = x + k * 15, ly = 187 + Math.sin(k / 6 * Math.PI) * 15; glow(lx, ly + 3, 9, '#ffd97a99'); oval(['#ffd97a', '#ff8a6a', '#8fe0d0'][k % 3], lx, ly + 3, 3); } }
    for (let i = 0; i < 40; i++) box(['#ffd97a55', '#ff8a6a44', '#8fe0d033'][i % 3], 420 + rnd() * 40, 232 + i * 3.2, 8 + rnd() * 30, 2);
    for (const x of [30, 62, 205, 215]) { box('#3a2a20', x, 212, 8, 34 + x % 3 * 6); oval('#5b4636', x + 4, 213, 6, 3); }
    for (const [x, y] of [[110, 290], [300, 320], [450, 265]]) { for (const dx of [-28, -6, 16]) oval('#ffe9a0', x + dx, y + 11, 3.5); box('#e0524d', x - 2, y - 78, 16, 7); }
  } else if (pic === 1) { // hot-air balloons
    sky('#4aa3df', '#a9d8ef', '#ffe3b0'); oval('#fff3c4', 60, 60, 34);
    for (let i = 0; i < 9; i++) { const x = rnd() * PW, y = 30 + rnd() * 190; for (let k = 0; k < 4; k++) oval('#ffffffcc', x + k * 18, y + (k % 2) * 7, 20, 13); }
    for (const [x, y, r, a, b] of [[130, 120, 68, '#e0524d', '#f7c548'], [330, 90, 52, '#7b5ea7', '#f29ac0'], [455, 170, 62, '#2f8f83', '#f6ead4'], [250, 215, 30, '#ef8a3c', '#3d6478']]) {
      poly(a, x - r * .85, y + r * .5, x + r * .85, y + r * .5, x + 10, y + r * 1.55, x - 10, y + r * 1.55); oval(a, x, y, r);
      for (const k of [.68, .34]) oval(k > .5 ? b : a, x, y, r * k, r); oval(b, x, y, r * .1, r);
      g.strokeStyle = '#5b4636'; g.strokeRect(x - 9, y + r * 1.55, 18, 10); box('#8a5a34', x - 11, y + r * 1.55 + 10, 22, 16);
    }
    for (const [x, y] of [[45, 190], [200, 40], [232, 56], [500, 40], [420, 30]]) gull(x, y, 11, '#3d5670');
    poly('#86b9c9', -10, 280, 80, 215, 190, 270, 300, 222, 420, 272, 500, 232, 550, 270, 550, 300, -10, 300);
    for (const [y, c] of [[285, '#8fbf6a'], [310, '#5f9e52'], [335, '#3f7d46']]) for (let x = -30; x < PW + 60; x += 120) oval(c, x + rnd() * 60, y + 60, 110, 60 + rnd() * 25);
    for (let i = 0; i < 26; i++) { const x = rnd() * PW, y = 290 + rnd() * 60; box('#5b4636', x - 2, y, 4, 10); oval('#2c5e38', x, y - 4, 9, 12); oval('#3f7a48', x - 3, y - 8, 4, 6); }
    curve('#6fc3e8', 22, 300, 372, 250, 330, 420, 320, 372, 272); curve('#c9ecfa', 3, 296, 368, 252, 332, 414, 322, 370, 276);
    for (const [x, y, w, c] of [[70, 318, 30, '#f6ead4'], [106, 326, 24, '#f2c46d'], [140, 314, 28, '#f0a58e'], [452, 316, 34, '#f6ead4'], [492, 328, 26, '#c9d8ef']]) { box(c, x, y, w, 22); poly('#b04a3a', x - 4, y, x + w / 2, y - 17, x + w + 4, y); box('#4a3020', x + w / 2 - 3, y + 10, 7, 12); box('#5d7fa8', x + 4, y + 5, 6, 6); }
    poly('#efe3cd', 188, 345, 196, 290, 214, 290, 222, 345); poly('#8a3b46', 193, 291, 205, 276, 217, 291); for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { line('#5b4636', 2, 205, 296, 205 + dx * 30, 296 + dy * 30); poly('#fff8e8', 205 + dx * 8, 296 + dy * 8, 205 + dx * 30, 296 + dy * 30, 205 + dx * 30 - dy * 9, 296 + dy * 30 + dx * 9); }
    for (let i = 0; i < 90; i++) oval(['#fff3a0', '#ff9db5', '#ffffff'][i % 3], rnd() * PW, 326 + rnd() * 34, 1.7);
  } else if (pic === 2) { // mountain cabin
    sky('#2d2a5a', '#c56b7a', '#f7b267'); stars(30); oval('#ffdf9e', 400, 150, 42);
    for (const [y, c, w] of [[48, '#7ff0c030', 26], [66, '#8fd8ff2a', 16], [34, '#c9a0ff25', 12]]) curve(c, w, -20, y + 30, 140, y - 60, 300, y + 70, 560, y - 20);
    glow(400, 150, 110, '#ffd98a55');
    poly('#5b5380', 0, 250, 130, 60, 260, 250); poly('#4a4370', 150, 260, 330, 40, PW, 260);
    poly('#f4f1fa', 98, 107, 130, 60, 163, 108, 142, 98, 128, 116, 113, 97); poly('#f4f1fa', 289, 90, 330, 40, 374, 90, 348, 82, 330, 102, 310, 80);
    box('#e8edf5', 0, 240, PW, 120); oval('#cbd8ea', 420, 320, 110, 26);
    for (let i = 0; i < 24; i++) { const x = i < 12 ? rnd() * 140 : 350 + rnd() * 190, y = 215 + i % 12 * 9; for (let k = 0; k < 3; k++) poly(k % 2 ? '#24533f' : '#1d4534', x - 26 + k * 5, y - k * 17, x, y - 34 - k * 17, x + 26 - k * 5, y - k * 17); box('#4a3020', x - 3, y, 6, 9); }
    box('#8a5332', 185, 215, 160, 95); for (let y = 228; y < 310; y += 14) box('#5f3720', 185, y, 160, 2);
    box('#6a5048', 300, 140, 24, 55); poly('#5a2f28', 165, 220, 265, 145, 365, 220); poly('#fff', 165, 220, 265, 145, 365, 220, 350, 220, 265, 157, 180, 220);
    for (const x of [200, 295]) { box('#ffd97a', x, 238, 34, 34); box('#5f3720', x + 16, 238, 3, 34); box('#5f3720', x, 254, 34, 3); }
    box('#4a2a1a', 248, 248, 34, 62); oval('#ffd97a', 275, 281, 3);
    for (let i = 0; i < 6; i++) oval('#ffffff66', 315 + i * 14, 128 - i * 19, 10 + i * 3);
    glow(217, 255, 46, '#ffc86a66'); glow(312, 255, 46, '#ffc86a66');
    curve('#cbd8ea', 30, 265, 312, 265, 340, 215, 340, 232, 372); for (const [x, y] of [[262, 320], [252, 332], [238, 340], [232, 352]]) oval('#9fb0ca', x, y, 7, 3.500);
    for (let x = 20; x < 170; x += 24) { box('#6a4a32', x, 318, 6, 28); oval('#fff', x + 3, 318, 5, 3); } box('#6a4a32', 20, 326, 150, 4); box('#6a4a32', 20, 338, 150, 4);
    oval('#f7faff', 395, 318, 22); oval('#f7faff', 395, 286, 15); oval('#222', 390, 283, 2); oval('#222', 400, 283, 2); poly('#f0873a', 395, 288, 414, 291, 395, 293); box('#b8403a', 381, 297, 28, 6); box('#b8403a', 399, 300, 6, 16); box('#2a2430', 383, 270, 24, 4); box('#2a2430', 387, 256, 16, 15); for (const y of [308, 318, 328]) oval('#333', 395, y, 2.500); line('#5b4030', 2.500, 374, 312, 354, 296); line('#5b4030', 2.500, 416, 312, 434, 298);
    for (const [x, y] of [[105, 290], [119, 290], [132, 290], [142, 290]]) line('#4a3020', 4, x, y, x, y + 20); oval('#8a5a34', 122, 286, 25, 12); oval('#8a5a34', 147, 270, 9, 10); line('#8a5a34', 8, 140, 282, 147, 271); oval('#222', 150, 268, 2); line('#e8d5b0', 2, 144, 262, 136, 246, 128, 242); line('#e8d5b0', 2, 138, 252, 141, 242); line('#e8d5b0', 2, 150, 261, 158, 246, 168, 244); line('#e8d5b0', 2, 156, 250, 154, 240); oval('#f4ece0', 100, 284, 5);
    for (let i = 0; i < 60; i++) { const x = rnd() < .5 ? rnd() * 140 : 360 + rnd() * 180; oval(['#ffd97a', '#ff8a6a', '#8fe0d0'][i % 3], x, 205 + rnd() * 100, 2); }
    for (let i = 0; i < 120; i++) oval('#ffffffcc', rnd() * PW, rnd() * PH, 1.6);
  } else { // koi pond
    sky('#1f6f6b', '#2e8b7a', '#175552');
    for (let i = 0; i < 70; i++) oval(['#7d8a80', '#9a9282', '#5f6f68'][i % 3], i < 35 ? rnd() * PW : (i % 2) * PW, i < 35 ? (i % 2) * PH : rnd() * PH, 14 + rnd() * 16, 10 + rnd() * 10);
    g.strokeStyle = '#bfeee433'; g.lineWidth = 3;
    for (const [x, y] of [[150, 90], [400, 260], [300, 170]]) for (let r = 22; r < 90; r += 22) { g.beginPath(); g.ellipse(x, y, r, r * .6, 0, 0, 7); g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = rnd() * PW, y = rnd() * PH; curve('#a8efe026', 4, x, y, x + 20, y - 18, x + 40, y + 18, x + 62, y); }
    for (let k = 0; k < 9; k++) { const x = 505 + rnd() * 30, y = 250 + rnd() * 30; curve('#8fb356', 3, x, 372, x - 6, 330, x + 8, 300, x + 2, y - 60 + k * 6); oval('#8a5a34', x + 2, y - 60 + k * 6, 3.500, 11); }
    for (const [x, y, a, c, d] of [[140, 130, .4, '#f47b30', '#fff'], [330, 90, 2.6, '#fff5e8', '#e0452f'], [410, 210, 4, '#f4c430', '#e0452f'], [220, 260, -.3, '#e0452f', '#fff'], [90, 250, 5.2, '#fff5e8', '#222'], [280, 165, 1.4, '#f47b30', '#222']]) {
      g.save(); g.translate(x, y); g.rotate(a); oval('#0003', 8, 14, 52, 17);
      poly(c, -44, 0, -76, -20, -66, 0, -76, 20); oval(c, 6, -18, 16, 8, -.6); oval(c, 6, 18, 16, 8, .6); oval(c, 0, 0, 52, 19);
      oval(d, 14, -4, 16, 11); oval(d, -20, 6, 13, 9); oval('#111', 38, -8, 3); oval('#111', 38, 8, 3); oval('#fff', 39, -9, 1); oval('#fff', 39, 7, 1); for (let k = -2; k < 3; k++) curve('#0002', 1.500, k * 11 + 4, -12, k * 11 + 11, -6, k * 11 + 11, 6, k * 11 + 4, 12); curve('#fff5', 2, -30, -8, -5, -16, 20, -15, 34, -10); curve(c, 1.500, 48, -6, 60, -8, 62, -14, 66, -18); curve(c, 1.500, 48, 6, 60, 8, 62, 14, 66, 18); g.restore();
    }
    for (const [x, y, r] of [[60, 60, 40], [485, 70, 34], [470, 310, 46], [70, 320, 30], [260, 40, 26], [360, 320, 24]]) { g.fillStyle = '#5da55a'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, .5, 6.1); g.fill(); }
    for (const [x, y] of [[48, 50], [480, 315], [492, 62]]) { for (let k = 0; k < 8; k++) oval('#f8b6cf', x + Math.cos(k * .785) * 11, y + Math.sin(k * .785) * 11, 11, 5, k * .785); oval('#ffe27a', x, y, 6); }
    for (const [x, y, r] of [[60, 60, 40], [485, 70, 34], [470, 310, 46], [70, 320, 30], [260, 40, 26], [360, 320, 24]]) for (let k = 0; k < 7; k++) line('#4a8a4a', 1.500, x, y, x + Math.cos(.8 + k * .8) * r * .85, y + Math.sin(.8 + k * .8) * r * .85);
    oval('#7fc04a', 473, 296, 17, 13); oval('#7fc04a', 466, 284, 7); oval('#7fc04a', 482, 284, 7); oval('#fff', 466, 283, 4); oval('#fff', 482, 283, 4); oval('#111', 467, 283, 2); oval('#111', 481, 283, 2); curve('#2c5e2c', 2, 464, 297, 470, 303, 478, 303, 484, 297);
    for (const [x, y] of [[195, 55], [395, 150]]) { oval('#dff8ff99', x - 12, y - 6, 15, 4.500, .4); oval('#dff8ff99', x + 12, y - 6, 15, 4.500, -.4); oval('#dff8ff77', x - 11, y + 5, 12, 3.500, -.35); oval('#dff8ff77', x + 11, y + 5, 12, 3.500, .35); line('#2b7fd0', 4, x, y - 10, x, y + 22); oval('#2b7fd0', x, y - 12, 5); }
    for (let i = 0; i < 24; i++) { const x = rnd() * PW, y = rnd() * PH, r = 1.500 + rnd() * 3; oval('#d8fff455', x, y, r); oval('#ffffffaa', x - r * .3, y - r * .3, r * .3); }
  }
  return el;
}
// The wooden table with a felt mat for the picture, painted once.
function table() {
  const el = document.createElement('canvas'); el.width = W * 2; el.height = H * 2;
  const g = el.getContext('2d'); g.scale(2, 2);
  let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let y = 0, k = 0; y < H; y += 75, k++) {
    g.fillStyle = ['#8a5a34', '#94633a', '#82522f', '#8f5e37'][k % 4]; g.fillRect(0, y, W, 75);
    for (let i = 0; i < 26; i++) { const x = rnd() * W, yy = y + 5 + rnd() * 65, l = 60 + rnd() * 220; g.strokeStyle = i % 3 ? '#4a2a1455' : '#ffd8a022'; g.lineWidth = .8 + rnd() * 1.6; g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + l * .3, yy - 5, x + l * .7, yy + 5, x + l, yy); g.stroke(); }
    g.fillStyle = '#2e180a99'; g.fillRect(0, y, W, 2.5); g.fillRect((k * 373) % W, y, 2.5, 75);
  }
  const lamp = g.createRadialGradient(W / 2, H * .38, 60, W / 2, H * .38, 640); lamp.addColorStop(0, '#ffdfa044'); lamp.addColorStop(.55, '#ffdfa000'); lamp.addColorStop(1, '#0007'); g.fillStyle = lamp; g.fillRect(0, 0, W, H);
  g.save(); g.shadowColor = '#000a'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = '#c9975c'; g.beginPath(); g.roundRect(BX - 22, BY - 22, PW + 44, PH + 44, 16); g.fill(); g.restore();
  g.strokeStyle = '#f0c98e'; g.lineWidth = 2; g.beginPath(); g.roundRect(BX - 20, BY - 20, PW + 40, PH + 40, 14); g.stroke();
  g.fillStyle = '#1d4a3a'; g.fillRect(BX - 9, BY - 9, PW + 18, PH + 18);
  for (let i = 0; i < 1400; i++) { g.fillStyle = i % 2 ? '#ffffff14' : '#00000022'; g.fillRect(BX - 9 + rnd() * (PW + 16), BY - 9 + rnd() * (PH + 16), 2, 1.5); }
  return el;
}
// Each piece gets a thick bevelled face, a flat face for when it is home, and a soft shadow.
function cut(art, path, i) {
  const make = (draw, pad = M) => { const c = document.createElement('canvas'); c.width = c.height = (S + 2 * pad) * 2; const g = c.getContext('2d'); g.scale(2, 2); g.translate(pad, pad); draw(g); return c; };
  const face = g => { g.save(); g.clip(path); g.drawImage(art, -(i % COLS) * S, -Math.floor(i / COLS) * S, PW, PH); g.restore(); };
  const edge = (g, dx, dy, colour, width) => { g.save(); g.clip(path); g.translate(dx, dy); g.strokeStyle = colour; g.lineWidth = width; g.stroke(path); g.restore(); };
  return {
    loose: make(g => {
      for (let k = 5; k > 0; k--) { g.save(); g.translate(k * .35, k); g.fillStyle = k === 5 ? '#4d341f' : k > 2 ? '#8d6a45' : '#b58f63'; g.fill(path); g.restore(); }
      face(g); edge(g, 2.2, 2.2, '#ffffffb0', 4.5); edge(g, -2.2, -2.2, '#00000077', 4.5);
      g.strokeStyle = '#2a180a99'; g.lineWidth = .8; g.stroke(path);
    }),
    flat: make(g => { face(g); edge(g, 1, 1, '#ffffff55', 1.6); edge(g, -1, -1, '#00000044', 1.6); }),
    shadow: make(g => { g.shadowColor = '#000'; g.shadowBlur = 16; g.shadowOffsetX = 4000; g.translate(-2000, 0); g.fill(path); }, M + 12)
  };
}
const CSS = `.jigsaw{width:100cqw;height:100cqh;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 40%,#6a4326,#2c1a0e)}.jigsaw canvas.fit{touch-action:none;cursor:grab;width:min(99cqw,calc(99cqh*var(--w)/var(--h)));box-shadow:0 14px 34px #000b;border:0}.jigsaw canvas:active{cursor:grabbing}`;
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
    let cur = null, drag = null, sent = 0, done = 0, art = null, key = '', paths = [], sprites = [], was = null, flashes = [], won = 0;
    const wood = table();
    function build(s) {
      const k = JSON.stringify([s.pic, s.right, s.down]);
      if (k === key) return;
      key = k; art = paint(s.pic); done = s.placed.filter(Boolean).length; was = [...s.placed]; flashes = []; won = 0;
      paths = s.placed.map((_, i) => outline(s, i));
      sprites = paths.map((path, i) => cut(art, path, i));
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
        const now = performance.now();
        s.placed.forEach((v, i) => { if (v && !was[i]) { flashes.push({i, at: now}); if (n === N) won = now + 300; } });
        was = [...s.placed];
        if (drag && (s.placed[drag.i] || s.held[1 - api.seat] === drag.i)) drag = null;
      },
      frame(s, dt) {
        const c = s || cur; if (!c) return;
        build(c);
        const now = performance.now();
        if (drag?.dirty && now - sent >= 40) { api.send({t: 'move', x: drag.x, y: drag.y}); drag.dirty = false; sent = now; }
        const g = cv.begin(), calm = still(), grow = (S + 2 * M), wide = grow + 24;
        g.drawImage(wood, 0, 0, W, H);
        g.globalAlpha = .2; g.drawImage(art, BX, BY, PW, PH); g.globalAlpha = 1;
        g.strokeStyle = '#f2b35bcc'; g.lineWidth = 2; g.setLineDash([7, 6]); g.strokeRect(BX - 1, BY - 1, PW + 2, PH + 2); g.setLineDash([]);
        const rank = i => c.placed[i] ? 0 : drag?.i === i || c.held.includes(i) ? 2 : 1;
        for (const i of [...c.order].sort((a, b) => rank(a) - rank(b))) {
          const mine = drag?.i === i, p = c['p' + i];
          const x = mine ? drag.x : sm.to('x' + i, p[0], dt, 20), y = mine ? drag.y : sm.to('y' + i, p[1], dt, 20);
          if (c.placed[i] && Math.hypot(x - p[0], y - p[1]) < 1.5) { g.drawImage(sprites[i].flat, x - M, y - M, grow, grow); continue; }
          const seat = mine ? api.seat : c.held.indexOf(i), up = calm ? +(seat >= 0) : sm.to('l' + i, seat >= 0 ? 1 : 0, dt, 14);
          g.globalAlpha = .62 - up * .14; g.drawImage(sprites[i].shadow, x - M - 12 + 3 + up * 11, y - M - 12 + 7 + up * 15, wide, wide); g.globalAlpha = 1;
          g.save(); g.translate(x + S / 2, y + S / 2 - up * 4); g.scale(1 + up * .07, 1 + up * .07); g.translate(-S / 2, -S / 2);
          g.drawImage(sprites[i].loose, -M, -M, grow, grow);
          if (seat >= 0) { g.strokeStyle = api.colors[seat]; g.lineWidth = 4; g.stroke(paths[i]); }
          g.restore();
        }
        flashes = flashes.filter(f => now - f.at < 700);
        if (!calm) for (const f of flashes) {
          const k = (now - f.at) / 700, [x, y] = home(f.i);
          g.save(); g.translate(x, y); g.globalAlpha = Math.max(0, 1 - k * 1.6); g.fillStyle = '#fff'; g.fill(paths[f.i]);
          g.globalAlpha = 1 - k; g.strokeStyle = '#ffe49a'; g.lineWidth = 3 + 12 * (1 - k); g.shadowColor = '#ffd97a'; g.shadowBlur = 24; g.stroke(paths[f.i]);
          g.shadowBlur = 0; g.fillStyle = '#fff6d0';
          for (let j = 0; j < 10; j++) { const a = j * .628 + f.i, d = 40 + k * (50 + j % 3 * 22), r = 6 * (1 - k); g.beginPath(); for (let q = 0; q < 8; q++) g.lineTo(S / 2 + Math.cos(a) * d + Math.cos(q * .785) * (q % 2 ? r * .3 : r), S / 2 + Math.sin(a) * d + Math.sin(q * .785) * (q % 2 ? r * .3 : r)); g.fill(); }
          g.restore();
        }
        // A sweep of light across the finished picture.
        const t = (now - won) / 1400;
        if (won && !calm && t > 0 && t < 1) {
          const x = BX - 200 + t * (PW + 400), l = g.createLinearGradient(x - 120, BY, x + 120, BY + 80);
          l.addColorStop(0, '#fff0'); l.addColorStop(.5, '#fffc'); l.addColorStop(1, '#fff0');
          g.fillStyle = l; g.fillRect(BX, BY, PW, PH);
        }
      },
      destroy() {}
    };
  }
};
