// Small helpers shared by every game.
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? el.style.setProperty(a, b) : (el.style[a] = b);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(x => x != null && x !== false).map(x => x instanceof Node ? x : String(x)));
  return el;
}
export function css(id, text) {
  if (document.getElementById('css-' + id)) return;
  document.head.append(h('style', {id: 'css-' + id}, text));
}
// A fitted board of buttons. Cells are addressed in board coordinates even when flipped.
export function grid(rows, cols, {onclick, flip = false, cls = '', label} = {}) {
  const el = h('div', {class: 'grid ' + cls, style: {'--rows': rows, '--cols': cols}});
  const cells = Array.from({length: rows}, () => []);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const r = flip ? rows - 1 - i : i, c = flip ? cols - 1 - j : j;
    const b = h('button', {class: 'cell', 'data-cur': `c${r}-${c}`, 'data-r': r, 'data-c': c, 'aria-label': label ? label(r, c) : `row ${r + 1} column ${c + 1}`, onclick: () => onclick?.(r, c)});
    cells[r][c] = b; el.append(b);
  }
  return {el, cells};
}
// A canvas drawn in logical units (w x h), scaled to fit the stage and the screen's pixels.
export function canvas(parent, w, H) {
  const el = h('canvas', {class: 'fit', 'data-cur': 'cv', style: {'--w': w, '--h': H}});
  parent.append(el);
  const g = el.getContext('2d');
  return {
    el, g,
    begin() {
      const d = Math.min(devicePixelRatio || 1, 2), r = el.getBoundingClientRect();
      const W = Math.max(1, Math.round(r.width * d)), hh = Math.max(1, Math.round(r.height * d));
      if (el.width !== W || el.height !== hh) { el.width = W; el.height = hh; }
      g.setTransform(W / w, 0, 0, hh / H, 0, 0);
      return g;
    },
    pos(ev) { const r = el.getBoundingClientRect(); return {x: (ev.clientX - r.left) / r.width * w, y: (ev.clientY - r.top) / r.height * H}; }
  };
}
// Held keys -> onChange({left,right,up,down,act,alt}). Arrows or WASD; Space/E = act; Shift/Q = alt.
const KEYS = {ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'act', KeyE: 'act', Enter: 'act', ShiftLeft: 'alt', ShiftRight: 'alt', KeyQ: 'alt'};
export function keys(onChange) {
  const held = {left: 0, right: 0, up: 0, down: 0, act: 0, alt: 0};
  const set = (e, v) => {
    const k = KEYS[e.code];
    if (!k || /INPUT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey) return;
    if (e.target.tagName === 'BUTTON') e.target.blur();
    e.preventDefault();
    if (held[k] !== v) { held[k] = v; onChange({...held}, k, v); }
  };
  // A controller presses the same things: stick or d-pad, A = up and act, X/RT = act, B = alt.
  let raf = 0, last = {}; const pad = () => {
    raf = requestAnimationFrame(pad); const p = readPad(); if (!p) return; const b = p.b, now = {left: p.x < -.4 || b[14], right: p.x > .4 || b[15], up: p.y < -.5 || b[12], down: p.y > .5 || b[13], act: b[0] || b[2] || b[7], alt: b[1]};
    for (const k in now) { const v = now[k] ? 1 : 0; if (v !== (last[k] || 0)) { last[k] = v; if (held[k] !== v) { held[k] = v; onChange({...held}, k, v); } } }
  }; pad();
  const dn = e => set(e, 1), up = e => set(e, 0);
  const clear = () => { let any = 0; for (const k in held) { any |= held[k]; held[k] = 0; } if (any) onChange({...held}); };
  addEventListener('keydown', dn); addEventListener('keyup', up); addEventListener('blur', clear);
  return () => { cancelAnimationFrame(raf); removeEventListener('keydown', dn); removeEventListener('keyup', up); removeEventListener('blur', clear); };
}
export const shuffle = (arr, rand = Math.random) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const pick = (arr, rand = Math.random) => arr[Math.floor(rand() * arr.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const cleanText = (v, max = 80) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
// Eases drawn positions towards the synced ones so 25 updates a second look smooth.
export class Smooth {
  constructor() { this.m = {}; }
  to(key, target, dt, rate = 18, snap = 200) {
    const v = this.m[key];
    if (v == null || Math.abs(target - v) > snap) return this.m[key] = target;
    return this.m[key] = v + (target - v) * Math.min(1, dt * rate);
  }
}
export function rr(g, x, y, w, hh, r = 8) { g.beginPath(); g.roundRect(x, y, w, hh, r); }
// Rebuilds an element's children only when its key changes, so clicks and focus survive.
export function section(el) { let last; return (key, build) => { const k = JSON.stringify(key); if (k === last) return; last = k; el.replaceChildren(...[build()].flat(9).filter(x => x != null && x !== false)); }; }
// The first connected controller: sticks with a dead zone, and which buttons are down.
export function readPad() {
  const p = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected && q.buttons.length >= 10); if (!p) return null;
  const z = v => Math.abs(v || 0) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
  return {x: z(p.axes[0]), y: z(p.axes[1]), rx: z(p.axes[2]), ry: z(p.axes[3]), b: p.buttons.map(q => q.pressed || q.value > .4), pad: p};
}
