// Robot players for Little Wilds. They play by the real rules: walk to a place, press the same buttons, read the same state.
import G from '../js/games/wilds.js';
import {seeded} from './helpers.mjs';
import {KIN, ITEMS, stats} from '../js/wilds/data.js';
import {ZONES, FOLK, CAMPS, SKY, blocked, whereIs, crests} from '../js/wilds/map.js';
import {think, act as cur, waiting, foes, odds} from '../js/wilds/battle.js';
export class Bots {
  constructor(seed = 1, solo = 0, sp = ['dozel', 'smoulby']) { this.rand = seeded(seed); this.ctx = {rand: this.rand, names: ['Ann', 'Bo'], first: 0, solo}; this.on = solo == null ? [0, 1] : [solo]; this.s = G.create(this.ctx); this.log = {wild: 0, lost: 0, folk: 0, turns: 0, bag: 0}; for (const i of this.on) this.act(i, {k: 'start', sp: sp[i]}); }
  u(i) { return this.s['u' + i]; }
  act(i, a) { G.act(this.s, JSON.parse(JSON.stringify(a)), i, this.ctx); }
  wait(sec) { for (let t = 0; t < sec; t += .1) G.tick(this.s, .1, this.ctx); }
  go(x, z, spread = 1) { for (const i of this.on) { const p = [x + (i ? spread : 0), z]; if (blocked(p[0], p[1], crests(this.s))) p[0] = x; this.act(i, {k: 'm', e: this.s.tp[i], p: [p[0], p[1], 0]}); } }
  choose(i, b) { const s = this.s, c = b.c.find(q => q.own === i), u = this.u(i), T = c.team || u.team, me = T[c.cur]; if (b.ph === 'next') { let best = -1; T.forEach((m, k) => { if (m.hp > 0 && (best < 0 || m.lv > T[best].lv)) best = k; }); return {k: 'swap', i: best}; }
    if (b.kind === 'wild') { const f = foes(b, c).find(q => cur(s, b, q).hp > 0), m = f && cur(s, b, f), want = m && (u.dex[m.sp] || 0) < 2; if (want) { const id = ['gold', 'glass', 'paper'].find(k => u.bag[k] > 0 && (k !== 'gold' || m.sp === 'aurelk')); if (id && odds(m, ITEMS[id]) > .42) return {k: 'item', id, to: f.k}; } }
    if (me.hp < stats(me).hp * .3 && b.kind !== 'duel') { const id = stats(me).hp > 70 && u.bag.pie > 0 ? 'pie' : u.bag.berry > 0 ? 'berry' : ''; if (id && this.rand() < .7) return {k: 'item', id, i: c.cur}; }
    return think(s, b, c, this.rand, .7); }
  battle() { const s = this.s; let n = 0; while (s.inb.some((v, i) => v >= 0 && this.on.includes(i)) && n++ < 400) { for (const i of this.on) { const b = s['b' + s.inb[i]]; if (!b) continue; if (b.ph === 'end') { this.res = b.res; if (b.res === 'lose') this.log.lost++; this.act(i, {k: 'leave'}); } else if (waiting(s, b).includes(i)) { this.act(i, {k: 'do', a: this.choose(i, b)}); this.log.turns++; } } G.tick(s, .1, this.ctx); } if (n > 399) throw new Error('battle never ended'); this.tidy(); return this.res; }
  // Keep the strongest six, rest, and shop.
  tidy() { for (const i of this.on) { const u = this.u(i); for (let k = u.box.length; k--;) { const w = u.team.reduce((a, m, j) => m.lv < u.team[a].lv ? j : a, 0), better = u.box[k].lv > u.team[w].lv + 1; if (better) this.act(i, {k: 'unbox', i: k, j: w}); } } }
  rest(land) { const c = CAMPS.find(q => q.land === land) || CAMPS[4]; this.go(c.x - 1.6, c.z + 1.6); for (const i of this.on) { this.act(i, {k: 'camp', id: c.id}); const u = this.u(i); for (const [id, n] of [['berry', 5], [crests(this.s) ? 'glass' : 'paper', 5]]) while ((u.bag[id] || 0) < n && u.coins >= ITEMS[id].cost) this.act(i, {k: 'buy', id}); } }
  hurt() { return this.on.some(i => { const t = this.u(i).team; return t.reduce((a, m) => a + m.hp / stats(m).hp, 0) / t.length < .5; }); }
  wild(k) { const s = this.s, z = ZONES[k]; if (this.hurt()) this.rest(z.land); const a = z.at[Math.floor(this.rand() * z.at.length)]; this.go(a[0], a[1]); for (let t = 0; t < 60 && s.inb.every(v => v < 0); t++) { this.wait(1); const w = s.wild.find(q => q.zn === k); if (w && t > 1) { const p = whereIs(w, s.t); this.go(p.x, p.z, .6); this.act(this.on[0], {k: 'wild', id: w.i}); if (this.on.length > 1) this.act(this.on[1], {k: 'join'}); } } if (s.inb.every(v => v < 0)) throw new Error('nothing to meet in zone ' + k); this.log.wild++; return this.battle(); }
  folk(id) { const f = FOLK.find(q => q.id === id), land = ZONES.find(z => z.land === this.land(f))?.land; this.rest(land || 'cross'); this.go(f.x, f.z + 1.4); if (Math.hypot(this.s.p[this.on[0]].x - f.x, this.s.p[this.on[0]].z - f.z) > 4) this.go(f.x + 1.4, f.z); for (const i of this.on) this.act(i, {k: 'talk', id}); if (this.s.inb.every(v => v < 0)) throw new Error('no fight with ' + id); this.log.folk++; return this.battle(); }
  land(f) { return ZONES.slice().sort((a, b) => Math.hypot(a.at[0][0] - f.x, a.at[0][1] - f.z) - Math.hypot(b.at[0][0] - f.x, b.at[0][1] - f.z))[0].land; }
  top(i = this.on[0]) { return Math.max(...this.u(i).team.map(m => m.lv)); }
  // The whole adventure. Before each person it trains only as much as it has to.
  story(each = 3) { const out = []; const plan = [['pip', 0], ['bram', 1], ['tansy', 2], ['olive', 2], ['nell', 3], ['finn', 3], ['marlo', 3], ['edda', 4], ['corwin', 4], ['vesper', 4], ['dot', 5], ['gus', 5], ['cleo', 6], ['ash', 6], ['flint', 6], ['isla', 7], ['rowan', 7]];
    for (const [id, z] of plan) { for (let k = 0; k < each; k++) this.wild(z); let tries = 0; while (this.folk(id) !== 'win') { tries++; if (tries > 12) return {out, stuck: id}; for (let k = 0; k < 3; k++) this.wild(z); } out.push(`${id} lv${this.on.map(i => this.top(i)).join('/')} foe${Math.max(...FOLK.find(q => q.id === id).fight.map(q => q[1]))} tries${tries}`); }
    this.rest('summit'); let got = 0; for (let k = 0; k < 12 && !got; k++) { this.rest('summit'); this.go(SKY.x, SKY.z + 2); this.act(this.on[0], {k: 'sky'}); this.battle(); got = this.on.some(i => this.u(i).sky); } return {out, got}; }
}
