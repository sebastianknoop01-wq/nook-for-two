// Moves the parts of a model: breathing, blinking, walking, flapping, dozing and falling over.
import {M4} from '../hours/gl.js';
import {BUILD} from './models.js';
const at = M4.at, mul = M4.mul;
export const GOLD = {tint: [1.5, 1.12, .42], glow: [.05, .035, 0]};
export class Cast {
  constructor(R) { this.R = R; this.k = {}; }
  get(id, make = BUILD[id]) { return this.k[id] ||= (m => ({size: m.size, o: m.o, parts: m.parts.map(p => ({...p, s: null, m: this.R.mesh(p.s)})), head: m.parts.find(p => p.kind === 'head')?.at}))(make()); }
  drop(id) { const q = this.k[id]; if (q) { for (const p of q.parts) this.R.free(p.m); delete this.k[id]; } }
  // q: x y z w, t: clock, walk: step phase, run 0..1, doze, fall 0..1, sq: squash, s: size, seed, up: extra lift, look: head turn
  draw(id, q, o = {}, make) {
    const G = this.get(id, make), {t, run = 0, walk = 0, fall = 0, sq = 1, seed = 0} = q, f = G.o, k = G.size * (q.s ?? 1), z = q.doze ? .35 : 1; let y = q.y + (q.up || 0), rx = (q.lean || 0) + (f.lean || 0) * (1 - fall), rz = 0;
    if (f.fly) y += (f.fly * .55 * (q.doze ? .4 : 1) + Math.sin(t * 2.1 * z + seed) * .07) * k * (1 - fall); if (f.hop) y += Math.abs(Math.sin(walk * .5)) * .34 * run * k; else if (!f.fly) y += Math.abs(Math.sin(walk)) * .045 * run * k; const br = 1 + Math.sin(t * 2.4 * z + seed) * .018; if (f.float && !f.fish) rx += run * .16; if (fall) { rz = fall * 1.45; y += .1 * fall * k; }
    const B = at(q.x, y, q.z, {ry: q.w, rx, rz, sx: k * (1.5 - sq * .5) * (2 - br), sy: k * sq * br, sz: k * (1.5 - sq * .5)}), hd = {rx: (q.doze ? .3 : Math.sin(t * 1.3 + seed) * .035) + (q.nod || 0), ry: (q.look || 0) + Math.sin(t * .6 + seed * 2) * .1 * (1 - run), rz: Math.sin(t * .9 + seed) * .04 + (q.tilt || 0)}, blink = q.doze || fall > .3 || (t * .31 + seed * .37) % 1 > .965;
    for (const p of G.parts) { const [x, Y, Z] = p.at, ph = p.ph || 0; let M;
      if (p.kind === 'head') M = mul(B, at(x, Y, Z, {...hd, ...(p.soft ? {sy: 1 + Math.sin(t * 2.4 + seed) * .03} : {})})); else if (p.kind === 'eyes') { M = blink ? at(x, Y, Z, {sy: .12}) : at(x, Y, Z); if (G.head) { const [a, b, c] = G.head; M = mul(mul(at(a, b, c, hd), at(-a, -b, -c)), M); } M = mul(B, M); }
      else if (p.kind === 'leg') M = mul(B, at(x, Y, Z, {rx: f.hop ? -Math.abs(Math.sin(walk * .5)) * .9 * run : Math.sin(walk + ph) * .75 * run})); else if (p.kind === 'arm') M = mul(B, at(x, Y, Z, {rx: -Math.sin(walk + (p.side > 0 ? 0 : Math.PI)) * .6 * run - (q.reach || 0) * 1.5, rz: p.side * (.06 + Math.sin(t * 1.7 + seed) * .05)}));
      else if (p.kind === 'wing') { const a = p.fast ? Math.sin(t * 46 + seed) * .55 : f.fly ? Math.sin(t * (f.fish ? 3 : 6.5) * z + seed + walk * .2) * (f.fish ? .35 : .5) : Math.sin(t * 2 + seed) * .06 + run * Math.sin(walk) * .3; M = mul(B, at(x, Y, Z, {rz: p.side * a})); }
      else if (p.kind === 'tail') M = mul(B, at(x, Y, Z, {ry: Math.sin(t * (p.fish ? 4.5 + run * 5 : 2.3) * z + seed + ph) * (p.fish ? .45 : .24), rx: Math.sin(t * 1.6 * z + ph * 1.3) * .08})); else if (p.kind === 'orb') M = mul(B, at(x + Math.sin(t * 1.4) * .1, Y + Math.sin(t * 2.2) * .08, Z + Math.cos(t * 1.4) * .1)); else M = mul(B, at(x, Y, Z));
      this.R.add(p.m, M, o); } return k; }
}
