// Small drawing helpers shared by the illustrated games. Nothing here touches the DOM until it is called.
import {h, css} from './kit.js';
export const still = () => !!globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
// Play a short animation, unless the person has asked for less movement.
export const move = (el, frames, opts) => still() || !el?.animate ? null : el.animate(frames, {easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards', ...opts});
// A painted scene that covers the whole game, behind everything else.
export function backdrop(inner, vb = '0 0 1000 640') {
  css('art2d', `.art-bg{position:absolute;inset:0;pointer-events:none;z-index:0}.art-bg>svg{width:100%;height:100%;display:block}.art-bit{position:absolute;pointer-events:none;z-index:9;border-radius:2px}`);
  return h('div', {class: 'art-bg', 'aria-hidden': 'true', html: `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`});
}
// A spray of paper bits from a point given in percentages of the parent.
export function burst(parent, x = 50, y = 50, colors = ['#f2b35b', '#ef7a5f', '#74c0dc', '#f6ead4'], n = 40) {
  if (still()) return;
  for (let i = 0; i < n; i++) {
    const s = 6 + Math.random() * 9, a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 190;
    const bit = h('i', {class: 'art-bit', style: {left: x + '%', top: y + '%', width: s + 'px', height: s * (i % 3 ? 1 : .45) + 'px', background: colors[i % colors.length], borderRadius: i % 3 ? '2px' : '50%'}});
    parent.append(bit);
    const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
    bit.animate([{transform: 'translate(0,0) scale(.3)', opacity: 1}, {transform: `translate(${dx}px,${dy}px) rotate(${d * 3}deg)`, opacity: 1, offset: .55}, {transform: `translate(${dx * 1.15}px,${dy + 130}px) rotate(${d * 5}deg)`, opacity: 0}], {duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'forwards'}).onfinish = () => bit.remove();
  }
}

// ---------- canvas helpers ----------
// An offscreen picture at twice the size, painted once and reused every frame.
export function sheet(w, ht, paint) { const c = Object.assign(document.createElement('canvas'), {width: Math.ceil(w * 2), height: Math.ceil(ht * 2)}), g = c.getContext('2d'); g.scale(2, 2); paint?.(g); return c; }
export const oval = (g, x, y, a, b, f, r = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, 7); g.fill(); };
export const dot = (g, x, y, r, f) => oval(g, x, y, r, r, f);
export const block = (g, x, y, w, ht, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, ht, r); g.fill(); };
export const shape = (g, f, ...p) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
export const noise = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// A soft round light, made once per colour ('#rrggbb') and stretched to any size.
const lights = new Map();
export function glow(g, x, y, r, colour, alpha = 1) {
  let s = lights.get(colour);
  if (!s) lights.set(colour, s = sheet(64, 64, q => { const f = q.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, colour + 'ff'); f.addColorStop(.45, colour + '77'); f.addColorStop(1, colour + '00'); q.fillStyle = f; q.fillRect(0, 0, 64, 64); }));
  const was = g.globalAlpha; g.globalAlpha = was * Math.max(0, Math.min(1, alpha)); g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = was;
}
export function heart(g, x, y, r, f = '#e2445c') {
  g.fillStyle = f; g.beginPath(); g.moveTo(x, y + r * .9); g.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .8, y - r * 1.2, x, y - r * .45); g.bezierCurveTo(x + r * .8, y - r * 1.2, x + r * 1.5, y - r * .1, x, y + r * .9); g.fill();
  g.strokeStyle = '#ffffffcc'; g.lineWidth = Math.max(1, r * .16); g.stroke(); oval(g, x - r * .42, y - r * .35, r * .2, r * .13, '#ffffffaa', -.6);
}
// Kisses blown by characters. pose() says who is puckering up; draw() floats the hearts from that character.
export function kisser() {
  const at = [-1e9, -1e9], age = seat => (performance.now() - at[seat]) / 1000;
  return {
    kiss(seat) { if (seat === 0 || seat === 1) at[seat] = performance.now(); },
    pose: seat => age(seat) < .9,
    draw(g, seat, x, y, face = 1, z = 1) {
      const t = age(seat); if (!(t < 2)) return;
      if (still()) { if (t < 1.2) heart(g, x + face * 18 * z, y - 14 * z, 11 * z); return; }
      for (let i = 0; i < 7; i++) {
        const k = (t - i * .12) / (i ? 1.15 : 1.5); if (k <= 0 || k >= 1) continue;
        const out = face * z * (12 + (i ? 16 + i * 3 : 40) * k), sway = Math.sin(k * 7 + i * 2) * (i ? 12 : 4) * z, up = z * (i ? 74 : 52) * k * (i ? .6 + noise(i) * .7 : 1);
        g.globalAlpha = Math.min(1, (1 - k) * 2.2); heart(g, x + out + sway, y - up, z * (i ? 4 + noise(i, 2) * 5 : 6 + 9 * Math.min(1, k * 2.5)), ['#e2445c', '#ff8fa0', '#ef7a5f', '#f2b35b'][i % 4]); g.globalAlpha = 1;
      }
    }
  };
}

// ---------- the fox (seat 0) and the bear (seat 1) ----------
const FUR = [{a: '#ffa070', b: '#e8663f', d: '#b9432b', ear: '#6e2a20', scarf: '#3f9a86', apron: '#c2452f'}, {a: '#a8e4f6', b: '#63b8da', d: '#3b86a8', ear: '#f6b7ae', scarf: '#f2b35b', apron: '#2a6f92'}];
const CREAM = '#fff4de', LINE = '#3a2019', INK = '#20150f';
// Feet at x,y; about 50 units tall at z = 1. o: t clock, walk phase, air, vy, chef, carry, chop (0..1), kiss, happy, sx, sy.
export function buddy(g, who, x, y, z = 1, face = 1, o = {}) {
  const P = FUR[who], t = o.t ?? performance.now() / 1000, w = o.walk || 0, moving = !!w && !o.air, swing = moving ? Math.sin(w) : 0;
  const bob = moving ? Math.abs(Math.cos(w)) * 2 : still() ? 0 : Math.sin(t * 2.4 + who * 2) * .6, blink = (t + who * 1.7) % 3.4 < .13;
  g.save(); g.translate(x, y); if (!o.air) oval(g, 0, 0, 16 * z, 4.2 * z, '#1a0d0844');
  g.scale(z * (face < 0 ? -1 : 1) * (o.sx ?? 1), z * (o.sy ?? 1)); g.lineJoin = g.lineCap = 'round';
  const edge = (wide = 1.4) => { g.strokeStyle = LINE; g.lineWidth = wide; g.stroke(); };
  const e = (a, b, c, d, f, r = 0, line = true) => { oval(g, a, b, c, d, f, r); if (line) edge(); };
  const fur = (a, b, r) => { const q = g.createRadialGradient(a - r * .4, b - r * .55, 1, a, b, r * 1.3); q.addColorStop(0, P.a); q.addColorStop(1, P.b); return q; };
  // tail
  if (!who) { g.save(); g.translate(-8, -9 - bob); g.rotate(-.5 + Math.sin(t * 3) * .14 + swing * .12 - (o.air ? .25 : 0)); g.fillStyle = fur(-10, 0, 13); g.beginPath(); g.moveTo(1, -2); g.bezierCurveTo(-8, -12, -25, -9, -25, 1); g.bezierCurveTo(-22, 9, -8, 8, 1, 3); g.closePath(); g.fill(); edge(); g.fillStyle = CREAM; g.beginPath(); g.moveTo(-18, -6.5); g.bezierCurveTo(-27, -5, -27, 4, -18, 6); g.lineTo(-20, 1.5); g.lineTo(-17, .5); g.closePath(); g.fill(); g.restore(); }
  else e(-13, -9 - bob, 4.4, 4.4, P.b);
  // feet
  for (const [side, fx] of [[-1, -5.500], [1, 6]]) { const step = swing * side * 4.5, lift = moving ? Math.max(0, Math.cos(w) * side) * 3.6 : o.air ? (side > 0 ? 4 : 1.5) : 0; e(fx + step, -3.2 - lift, 5.8, 4.2, P.d, o.air ? side * .35 : 0); }
  g.translate(0, -bob);
  const arm = (sx, ang, len = 9) => { g.save(); g.translate(sx, -15); g.rotate(ang); g.beginPath(); g.roundRect(-3.6, -2, 7.2, len + 4, 3.6); g.fillStyle = P.b; g.fill(); edge(); dot(g, 0, len + 1, 3.1, P.d); g.restore(); };
  const chop = o.chop ? Math.abs(Math.sin(o.chop * Math.PI * 3)) : null;
  // far arm
  arm(-6, o.carry ? -1.15 : o.air ? 2.3 : .35 - swing * .7);
  // body
  g.beginPath(); g.moveTo(-10, -18); g.bezierCurveTo(-17, -10, -15, -1, 0, -2); g.bezierCurveTo(15, -1, 17, -10, 10, -18); g.closePath(); g.fillStyle = fur(0, -12, who ? 16 : 13); g.fill(); edge();
  oval(g, 3, -9, who ? 8.5 : 7, 7, CREAM);
  if (o.chef) { block(g, -6, -18, 17, 15.5, [2, 2, 6, 6], P.apron); edge(1.1); g.strokeStyle = CREAM; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, -13); g.lineTo(11, -13); g.stroke(); block(g, -1.5, -10.500, 9, 5.500, 1.5, CREAM); }
  else { block(g, -10.500, -19.500, 22, 5, 2.5, P.scarf); edge(1.1); const flap = Math.sin(t * 7) * (moving || o.air ? 2.5 : .7); shape(g, P.scarf, -8, -16, -18 - (moving || o.air ? 3 : 0), -13 + flap, -15, -8 + flap, -6, -14.500); edge(1.1); }
  // head
  g.save(); g.translate(1, -28); g.rotate(o.kiss ? .14 : moving ? swing * .04 : Math.sin(t * 1.3 + who) * .025);
  if (who) for (const q of [-9.5, 10]) { e(q, -9.5, 5.6, 5.6, P.b); oval(g, q + .3, -9, 3, 3, P.ear); }
  else for (const q of [-1, 1]) { g.fillStyle = P.b; g.beginPath(); g.moveTo(q * 2, -8); g.quadraticCurveTo(q * 7, -21, q * 11.500, -20); g.quadraticCurveTo(q * 15, -11, q * 13, -1); g.closePath(); g.fill(); edge(); shape(g, P.ear, q * 5.500, -9, q * 10.500, -17, q * 11.500, -6); }
  g.beginPath(); if (who) g.ellipse(0, 0, 15, 12.500, 0, 0, 7); else { g.moveTo(-14.500, -1); g.bezierCurveTo(-13, -16, 13, -16, 14.500, -1); g.lineTo(18, 4); g.bezierCurveTo(10, 14, -10, 14, -17, 5); g.closePath(); } g.fillStyle = fur(0, -1, 16); g.fill(); edge();
  if (who) e(5, 4.500, 7.600, 5.800, CREAM, 0, false);
  else { g.fillStyle = CREAM; g.beginPath(); g.moveTo(-15, 4); g.quadraticCurveTo(-6, 4, 0, -1); g.quadraticCurveTo(4, 3, 7, 1); g.quadraticCurveTo(12, -2, 16.500, 3.500); g.quadraticCurveTo(10, 12.500, 0, 12); g.quadraticCurveTo(-9, 11.500, -15, 4); g.fill(); }
  oval(g, -7, 4.500, 3, 1.9, '#ff6f7a66'); oval(g, 12.500, 4, 2.2, 1.9, '#ff6f7a66');
  g.strokeStyle = INK; g.lineWidth = 1.7; const falling = o.air && (o.vy || 0) > 3;
  for (const q of [-3, 8.500]) {
    if (o.kiss || o.happy) { g.beginPath(); g.arc(q, o.kiss ? -1.5 : -.5, 2.6, o.kiss ? .25 : Math.PI + .25, o.kiss ? Math.PI - .25 : -.25); g.stroke(); }
    else if (blink) { g.beginPath(); g.moveTo(q - 2.4, -1.5); g.lineTo(q + 2.4, -1.5); g.stroke(); }
    else { oval(g, q, -2, falling ? 3.200 : 2.500, falling ? 3.800 : 3.200, INK); dot(g, q + .9, -3.200, 1.1, '#fff'); dot(g, q - .8, -.6, .5, '#fff'); }
  }
  if (falling || o.carry) { g.beginPath(); g.moveTo(-5.500, -7.500); g.lineTo(-1, -6.500 - (falling ? 1.5 : 0)); g.moveTo(11, -7.500); g.lineTo(6.500, -6.500 - (falling ? 1.5 : 0)); g.lineWidth = 1.2; g.stroke(); }
  oval(g, 6, 2.200, 2.800, 2, INK); oval(g, 5.300, 1.600, .9, .5, '#ffffffaa');
  if (o.kiss) heart(g, 8.500, 7.200, 3, '#e2445c');
  else if (o.air || o.chop) e(5.500, 7.300, 2.200, 2.500, '#8a2f35', 0, false);
  else { g.lineWidth = 1.3; g.beginPath(); g.moveTo(2.500, 5.800); g.quadraticCurveTo(4.500, 8.200, 6, 5.800); g.quadraticCurveTo(7.500, 8.200, 9.800, 5.600); g.stroke(); }
  if (o.chef) { for (const [a, b, r] of [[-6.500, -20, 6], [7, -20, 6], [.5, -23.500, 7.500]]) e(a, b, r, r * .9, '#fffdf6'); block(g, -8, -17, 17, 7.500, 2, '#fffdf6'); edge(); g.fillStyle = P.apron; g.fillRect(-7.400, -13, 15.800, 2.800); }
  g.restore();
  // near arm
  if (chop !== null) { g.save(); g.translate(8, -15); g.rotate(-1.9 + chop * 1.1); g.beginPath(); g.roundRect(-3.600, -2, 7.200, 14, 3.600); g.fillStyle = P.b; g.fill(); edge(); block(g, -2, 10, 4, 7, 1.5, '#5a3820'); block(g, -3, 15, 11, 9, 2, '#dfe7ea'); edge(1); dot(g, 0, 11, 3.100, P.d); g.restore(); }
  else arm(8, o.carry ? -1.4 : o.air ? -2.4 : o.kiss ? -2.5 : -.25 + swing * .7, o.carry ? 10 : 9);
  g.restore();
}
