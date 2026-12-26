// Battles, turn by turn. The host resolves a whole turn at once and leaves a list of what happened for both screens to act out.
import {KIN, MOVES, ITEMS, WOE, TOP, effect, stats, need} from './data.js';
export const act = (s, b, c) => (c.team || s['u' + c.own].team)[c.cur];
export const alive = c => !c.out, called = m => m.nm || KIN[m.sp].name;
export const people = b => b.c.filter(c => c.own >= 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), stage = n => n >= 0 ? 1 + n * .4 : 1 / (1 - n * .4);
export const face = m => ({sp: m.sp, lv: m.lv, hp: m.hp, max: stats(m).hp, st: m.st, g: m.g || 0, nm: m.nm || '', id: m.id});
export function begin(s, b, sides) { // sides: [{side, own, name, team?}]
  b.c = sides.map((q, k) => ({k, side: q.side, own: q.own, name: q.name, team: q.team || null, cur: 0, up: {atk: 0, def: 0, spd: 0}, out: false, met: []})); for (const c of b.c) { const t = c.team || s['u' + c.own].team; c.cur = Math.max(0, t.findIndex(m => m.hp > 0)); }
  Object.assign(b, {turn: 1, sel: [null, null], log: [], ph: 'pick', res: ''}); return b;
}
const damage = (a, d, m, up, dn, rand, bonus = 1) => { const A = stats(a), D = stats(d); return Math.max(1, Math.floor(((2 * a.lv / 5 + 2) * m.pow * A.atk * stage(up.atk) / (D.def * stage(dn.def)) / 50 + 2) * (KIN[a.sp].type === m.type ? 1.35 : 1) * effect(m.type, KIN[d.sp].type) * (a.st === 'burn' ? .75 : 1) * bonus * (.86 + rand * .14))); };
export const foes = (b, c) => b.c.filter(q => q.side !== c.side && alive(q));
// Is this choice allowed? Returns a clean copy or null.
export function check(s, b, c, a) {
  const T = c.team || s['u' + c.own].team, me = T[c.cur]; if (!a || typeof a !== 'object') return null;
  if (b.ph === 'next') return a.k === 'swap' && me.hp <= 0 && Number.isInteger(a.i) && T[a.i]?.hp > 0 ? {k: 'swap', i: a.i} : null;
  if (b.ph !== 'pick' || c.out || me.hp <= 0) return null; const to = foes(b, c).find(q => q.k === a.to) || foes(b, c)[0];
  if (a.k === 'move') return me.mv.includes(a.m) ? {k: 'move', m: a.m, to: to.k} : null;
  if (a.k === 'swap') return Number.isInteger(a.i) && a.i !== c.cur && T[a.i]?.hp > 0 ? {k: 'swap', i: a.i} : null;
  if (a.k === 'run') return b.kind === 'wild' ? {k: 'run'} : null; if (b.kind === 'duel') return null;
  if (a.k === 'item') { const it = Object.hasOwn(ITEMS, a.id) && ITEMS[a.id], bag = s['u' + c.own].bag; if (!it || !(bag[a.id] > 0)) return null; if (it.catch) return b.kind === 'wild' ? {k: 'throw', id: a.id, to: to.k} : null; const m = T[a.i]; return m && usable(it, m) ? {k: 'item', id: a.id, i: a.i} : null; } return null;
}
export const usable = (it, m) => it.wake ? m.hp <= 0 : m.hp > 0 && (it.heal && m.hp < stats(m).hp || it.cure && !!m.st);
export function useItem(it, m) { const M = stats(m).hp; if (it.wake) m.hp = Math.ceil(M * it.wake); if (it.heal) m.hp = Math.min(M, m.hp + it.heal); if (it.cure) m.st = ''; }
// The computer's choice for one fighter.
export function think(s, b, c, rand, wit = .7) {
  const me = act(s, b, c), F = foes(b, c); let best = null, bv = -1; for (const id of me.mv) { const m = MOVES[id]; for (const f of F) { const d = act(s, b, f); if (d.hp <= 0) continue; let v; if (m.pow) v = Math.min(d.hp, damage(me, d, m, c.up, f.up, .5)) / stats(d).hp * m.acc / 100 * 100 + 4; else if (m.x.st) v = d.st ? 0 : 26; else if (m.x.heal) v = me.hp < stats(me).hp * .45 ? 45 : 0; else if (m.x.up) v = c.up[m.x.up[0]] >= 1 ? 0 : 20; else v = f.up.def <= -1 ? 0 : 16; v *= 1 - wit * .5 + rand() * wit * .5 + (1 - wit) * rand(); if (v > bv) { bv = v; best = {k: 'move', m: id, to: f.k}; } } } return best || {k: 'move', m: me.mv[0], to: F[0]?.k ?? 0};
}
export const odds = (m, it) => clamp(KIN[m.sp].ease * it.catch * (1.12 - .85 * m.hp / stats(m).hp) * (m.st ? 1.35 : 1), .03, .97);
export function gain(lv) { return Math.round(lv * lv * .34 + lv * 2.4 + 6); }
// xp for one friend. Pushes level and move news to the log.
export function grow(log, seat, i, m, n) { if (m.lv >= TOP || m.hp <= 0) return; const l0 = m.lv, h0 = stats(m).hp, kn = []; m.xp += n; while (m.lv < TOP && m.xp >= need(m.lv)) { m.xp -= need(m.lv); m.lv++; for (const [l, q] of KIN[m.sp].moves) if (l === m.lv && !m.kn.includes(q)) { m.kn.push(q); const free = m.mv.length < 4; if (free) m.mv.push(q); else { const weak = m.mv.filter(k => MOVES[k].pow && MOVES[k].type === MOVES[q].type && MOVES[k].pow < MOVES[q].pow).sort((a, b) => MOVES[a].pow - MOVES[b].pow)[0]; if (weak) m.mv[m.mv.indexOf(weak)] = q; } kn.push([q, m.mv.includes(q) ? 1 : 0]); } } m.hp += stats(m).hp - h0; if (m.lv > l0) log.push({k: 'level', seat, i, sp: m.sp, lv: m.lv, kn}); }
export function evolve(log, seat, i, m) { const n = KIN[m.sp].next; if (!n || m.lv < n[0]) return false; const from = m.sp, h = stats(m).hp; m.sp = n[1]; m.hp = Math.max(1, m.hp + stats(m).hp - h); log.push({k: 'evolve', seat, i, from, to: m.sp}); return true; }
// Play out one turn. `keep(seat, mon)` stores a befriended wildling.
export function resolve(s, b, rand, keep) {
  const log = [], say = t => log.push({k: 'say', t}), nm = c => (c.side === 0 || b.kind === 'duel' ? '' : b.kind === 'wild' ? 'Wild ' : 'Foe ') + called(act(s, b, c)), jobs = [], hits = {}; let done = '';
  const setHp = (c, v) => { const m = act(s, b, c); m.hp = clamp(Math.round(v), 0, stats(m).hp); return m.hp; };
  const enter = (c, i) => { c.cur = i; c.up = {atk: 0, def: 0, spd: 0}; log.push({k: 'in', c: c.k, m: face(act(s, b, c))}); for (const f of foes(b, c)) if (!f.met.includes(act(s, b, c).id) && c.own >= 0) f.met.push(act(s, b, c).id); };
  const faint = c => { const m = act(s, b, c); log.push({k: 'faint', c: c.k}); m.st = ''; if (c.own >= 0 || b.kind === 'duel') return; const P = people(b), g = gain(m.lv) * (b.kind === 'trainer' ? 1.25 : 1) * (P.length > 1 ? .56 : 1); for (const q of P) { const T = s['u' + q.own].team; log.push({k: 'xp', seat: q.own, n: Math.round(g)}); T.forEach((t, i) => grow(log, q.own, i, t, Math.round(g * (i === q.cur ? 1 : .55)))); log.push({k: 'sync', seat: q.own, c: q.k, m: face(act(s, b, q))}); } };
  const strike = (c, a) => {
    const me = act(s, b, c), m = MOVES[a.m]; let f = b.c[a.to]; if (!f || !alive(f) || act(s, b, f).hp <= 0) f = foes(b, c).find(q => act(s, b, q).hp > 0); if (!f) return; if (me.st === 'doze') { if (rand() < .4) { me.st = ''; log.push({k: 'st', c: c.k, st: ''}); say(`${nm(c)} woke up.`); } else { say(`${nm(c)} is fast asleep.`); return; } } if (me.st === 'numb' && rand() < .2) { say(`${nm(c)} is too numb to move.`); return; }
    log.push({k: 'move', c: c.k, m: a.m, to: f.k, t: `${nm(c)} used ${m.name}.`}); const own = !m.acc; if (!own && rand() * 100 >= m.acc) { log.push({k: 'miss', c: f.k}); return; } const d = act(s, b, f);
    if (m.pow) { const team = hits[f.k] !== undefined && hits[f.k] !== c.k && c.side === 0 && b.kind !== 'duel', crit = rand() < .06, n = damage(me, d, m, c.up, f.up, rand(), (team ? 1.25 : 1) * (crit ? 1.5 : 1)), e = effect(m.type, KIN[d.sp].type), h0 = d.hp; hits[f.k] = c.k; log.push({k: 'hit', c: f.k, hp: setHp(f, d.hp - n), n: h0 - d.hp, e, crit, team, y: m.type}); if (m.x.drain) log.push({k: 'heal', c: c.k, hp: setHp(c, me.hp + (h0 - d.hp) * m.x.drain)}); if (d.st === 'doze' && d.hp > 0 && rand() < .5) { d.st = ''; log.push({k: 'st', c: f.k, st: ''}); } }
    const luck = q => rand() * 100 < (q ?? 100); if (m.x.heal) for (const q of m.x.all ? b.c.filter(k => k.side === c.side && alive(k)) : [c]) { const t = act(s, b, q); if (t.hp > 0) log.push({k: 'heal', c: q.k, hp: setHp(q, t.hp + stats(t).hp * m.x.heal)}); }
    if (m.x.up && luck(m.x.up[2])) for (const q of m.x.all ? b.c.filter(k => k.side === c.side && alive(k)) : [c]) { q.up[m.x.up[0]] = clamp(q.up[m.x.up[0]] + m.x.up[1], -3, 3); log.push({k: 'stat', c: q.k, s: m.x.up[0], d: m.x.up[1]}); }
    if (m.x.dn && d.hp > 0 && luck(m.x.dn[2])) { f.up[m.x.dn[0]] = clamp(f.up[m.x.dn[0]] - m.x.dn[1], -3, 3); log.push({k: 'stat', c: f.k, s: m.x.dn[0], d: -m.x.dn[1]}); }
    if (m.x.st && d.hp > 0) { if (!d.st && luck(m.x.st[1])) { d.st = m.x.st[0]; log.push({k: 'st', c: f.k, st: d.st}); } else if (!m.pow) say('Nothing happened.'); } if (d.hp <= 0) faint(f);
  };
  if (b.ph === 'next') { for (const c of b.c) if (c.own >= 0 && b.sel[c.own]?.k === 'swap' && act(s, b, c).hp <= 0) { say(`${c.name} calls ${called((c.team || s['u' + c.own].team)[b.sel[c.own].i])}.`); enter(c, b.sel[c.own].i); } }
  else {
    for (const c of b.c) if (alive(c) && act(s, b, c).hp > 0) jobs.push({c, a: c.own >= 0 ? b.sel[c.own] : think(s, b, c, rand, b.wit)}); const rank = j => ({run: 9, swap: 8, item: 7, throw: 6})[j.a.k] || (MOVES[j.a.m].x.first ? 1 : 0), pace = j => stats(act(s, b, j.c)).spd * stage(j.c.up.spd) * (act(s, b, j.c).st === 'numb' ? .5 : 1); for (const j of jobs) { j.r = rank(j); j.p = pace(j) + rand() * .5; } jobs.sort((x, y) => y.r - x.r || y.p - x.p);
    for (const {c, a} of jobs) { if (done || !alive(c)) continue; if (a.k !== 'swap' && act(s, b, c).hp <= 0) continue; if (!foes(b, c).some(f => act(s, b, f).hp > 0)) continue;
      if (a.k === 'run') { say('You slipped away.'); done = 'run'; } else if (a.k === 'swap') { say(`${c.name} calls ${called((c.team || s['u' + c.own].team)[a.i])}.`); enter(c, a.i); }
      else if (a.k === 'item') { const u = s['u' + c.own], m = u.team[a.i], it = ITEMS[a.id]; if (!(u.bag[a.id] > 0) || !usable(it, m)) continue; u.bag[a.id]--; useItem(it, m); log.push({k: 'item', c: c.k, id: a.id, t: `${c.name} gave ${called(m)} a ${it.name.toLowerCase()}.`}); if (a.i === c.cur) log.push({k: 'heal', c: c.k, hp: m.hp}, {k: 'st', c: c.k, st: m.st}); }
      else if (a.k === 'throw') { const u = s['u' + c.own]; let f = b.c[a.to]; if (!alive(f) || act(s, b, f).hp <= 0) f = foes(b, c).find(q => act(s, b, q).hp > 0); if (!f || !(u.bag[a.id] > 0)) continue; u.bag[a.id]--; const m = act(s, b, f), ok = rand() < odds(m, ITEMS[a.id]); log.push({k: 'throw', c: c.k, to: f.k, id: a.id, ok, n: ok ? 3 : 1 + Math.floor(rand() * 2.4), t: `${c.name} threw a ${ITEMS[a.id].name.toLowerCase()}.`}); if (ok) { f.out = true; b.got = 1; const g = Math.round(gain(m.lv) * (people(b).length > 1 ? .48 : .8)); for (const q of people(b)) { log.push({k: 'xp', seat: q.own, n: g}); s['u' + q.own].team.forEach((t, i) => grow(log, q.own, i, t, Math.round(g * (i === q.cur ? 1 : .55)))); log.push({k: 'sync', seat: q.own, c: q.k, m: face(act(s, b, q))}); } keep(c.own, m, log); } else say(`${KIN[m.sp].name} hopped back out.`); }
      else strike(c, a); }
    if (!done) for (const c of b.c) { const m = act(s, b, c); if (alive(c) && m.hp > 0 && m.st === 'burn') { log.push({k: 'burn', c: c.k, hp: setHp(c, m.hp - Math.max(1, stats(m).hp / 14))}); if (m.hp <= 0) faint(c); } }
  }
  // Who is still standing?
  const left = c => (c.team || s['u' + c.own].team).some(m => m.hp > 0); for (const c of b.c) if (alive(c) && act(s, b, c).hp <= 0) { if (!left(c)) c.out = true; else if (c.own < 0) { const T = c.team, i = T.findIndex(m => m.hp > 0); say(`${b.name} calls ${KIN[T[i].sp].name}.`); enter(c, i); } }
  const up = n => b.c.some(c => c.side === n && alive(c)); if (!done) done = !up(1) ? 'win' : !up(0) ? 'lose' : ''; b.sel = [null, null]; b.log = log; b.turn++; if (done) { b.ph = 'end'; b.res = done; } else b.ph = b.c.some(c => alive(c) && act(s, b, c).hp <= 0) ? 'next' : 'pick'; return b;
}
// Seats that still have to choose.
export const waiting = (s, b) => b.ph === 'end' ? [] : b.c.filter(c => c.own >= 0 && alive(c) && !b.sel[c.own] && (b.ph === 'pick' ? act(s, b, c).hp > 0 : act(s, b, c).hp <= 0)).map(c => c.own);
