// Small Hours: the chapters as plain data. Forward is +z, `y` is always the top of a solid.
// Solids: {id, x, y, z, w, h, d} boxes or {r} round ones, kind = how it looks. Moving parts:
//   on / not: only there while a switch is on / off.   mv: glides back and forth.   orb: circles.   lift: travels while its switch is on.
// Targets are what a power can reach: seat 0 is the fox, 1 the bear. A hit turns switch `id` on for `dur` seconds (0 = for good).
export const CHAPTERS = [
  {name: 'The Sewing Room', theme: 0, powers: [['Needle and ribbon', 'Look at a big button to string a ribbon to it. Only one ribbon holds at a time.'], ['Belly flop', 'Flop on a cushion to launch whoever is on the matching one.']]},
  {name: 'The Night Garden', theme: 1, powers: [['Lantern', 'Light wakes moon caps, opens flowers and scares thorns away. For a while.'], ['Watering can', 'Water makes things grow. They shrink again when they dry.']]},
  {name: 'Inside the Clock', theme: 2, powers: [['Pause', 'Stop one moving part of the clock for a few seconds.'], ['Winding key', 'Wind a gold key to set its machine going until it runs down.']]}
];
function chapter(n, list) {
  let o = [0, 0, 0]; const secs = [];
  list.forEach(([name, say, build], i) => {
    const s = {name, say, at: [...o], solids: [], targets: [], hazards: [], plates: [], pairs: [], stars: [], i}, P = (x, y, z) => [o[0] + x, o[1] + y, o[2] + z], id = q => `${n}${i}${q}`, ids = q => q && (Array.isArray(q) ? q.map(id) : id(q));
    const fix = e => { for (const k of ['on', 'not', 'alt', 'pause']) if (e[k]) e[k] = ids(e[k]); if (e.lift) e.lift = {...e.lift, on: ids(e.lift.on)}; return e; };
    const b = {
      box: (x, y, z, w, h, d, kind = 'wood', e = {}) => { const [X, Y, Z] = P(x, y, z); s.solids.push(fix({...e, id: id(e.id || 's' + s.solids.length), x: X, y: Y, z: Z, w, h, d, kind})); },
      cyl: (x, y, z, r, h, kind = 'spool', e = {}) => { const [X, Y, Z] = P(x, y, z); s.solids.push(fix({...e, id: id(e.id || 's' + s.solids.length), x: X, y: Y, z: Z, r, h, kind})); },
      tgt: (q, seat, x, y, z, e = {}) => { const [X, Y, Z] = P(x, y, z); s.targets.push(fix({range: 17, dur: 0, ...e, id: id(q), seat, x: X, y: Y, z: Z})); },
      haz: (kind, x, y, z, e = {}) => { const [X, Y, Z] = P(x, y, z); s.hazards.push(fix({...e, id: id(e.id || 'h' + s.hazards.length), kind, x: X, y: Y, z: Z})); },
      plate: (q, x, y, z, r = 1.1) => { const [X, Y, Z] = P(x, y, z); s.plates.push({id: id(q), x: X, y: Y, z: Z, r}); },
      pair: (a, c, va, vc) => { s.pairs.push({a: P(...a), b: P(...c), va, vb: vc, r: 1.35}); }, // stomp on a -> whoever is on b flies with vb
      star: (x, y, z) => { s.stars.push(P(x, y, z)); }
    };
    b.cyl(0, 0, 0, 3.4, i ? 1.2 : 1.6, 'pad'); const end = build(b); s.end = P(...end); s.boat = s.boat ?? null; if (s.solids.some(q => q.boat)) s.boat = s.solids.find(q => q.boat).id; s.boss = name === 'The Hush'; o = s.end; secs.push(s);
  });
  const last = secs.at(-1); if (!last.boss) last.solids.push({id: n + 'end', x: o[0], y: o[1], z: o[2], r: 3.4, h: 1.2, kind: 'pad'});
  return secs;
}
export const LEVELS = [
  chapter('a', [
    ['Off the shelf', ['Midnight. The music box has stopped, and with it, everything that was holding you two together.', 'I am Tock. I am a pocket watch. I am in charge. Walk forward.'], b => {
      b.box(0, 0, 6.8, 4, 1, 4.6, 'book'); b.box(0, 1.2, 12.4, 4, 1, 3.6, 'book'); b.cyl(-2.5, 2.9, 17, 1.7, 3, 'spool'); b.cyl(2.6, 4.4, 20.5, 1.7, 4, 'spool'); b.box(0, 4.4, 28.8, 5, 1, 4.4, 'book'); b.cyl(6, 6, 24.4, 1.1, 5, 'spool'); b.star(-2.5, 4, 17); b.star(6, 7.1, 24.4); return [0, 4.4, 36.4];
    }],
    ['One long ribbon', ['Fox, that needle is not a toothpick. Aim it at the big button.', 'Bear, stay close. Ribbon only goes so far.'], b => {
      b.box(0, 0, 9.9, 1.7, .22, 13.2, 'ribbon', {id: 'r1', on: 'r1', tint: 0}); b.tgt('r1', 0, 0, 2.6, 18.9, {g: 'x', range: 21}); b.box(0, 0, 18, 5, 1.2, 5, 'book');
      b.box(9.4, 0, 18, 14, .22, 1.7, 'ribbon', {id: 'r2', on: 'r2', tint: 1}); b.tgt('r2', 0, 18.4, 2.6, 18, {g: 'x', range: 21}); b.cyl(18, 0, 18, 2.2, 2, 'spool'); b.star(18, 1.2, 18); b.star(9.4, 1.6, 18);
      b.box(0, 0, 27.5, 1.7, .22, 14.2, 'ribbon', {id: 'r3', on: 'r3', tint: 2}); b.tgt('r3', 0, 0, 2.8, 37, {g: 'x', range: 21}); return [0, 0, 37.6];
    }],
    ['Soft landing', ['Two cushions. One bear. One fox. You can see where this is going.', 'Fox, stand on one. Bear, flop on the other. Press your power while you are on it.'], b => {
      b.box(0, 0, 7.4, 9, 1.2, 8.4, 'cloth'); b.pair([-2.6, 0, 7], [2.6, 0, 7], [0, 17.4, 6.2], [0, 17.4, 6.2]); b.box(0, 5.2, 16.2, 9, 6.4, 6, 'drawer'); b.star(2.6, 6.6, 9.4);
      b.tgt('t', 0, 0, 7.6, 18.6, {min: 4.4, range: 9}); b.cyl(-6.6, 0, 9.4, 1.5, .6, 'bobbin', {id: 'el', on: 't', mv: {to: [0, 5.2, 0], per: 7}}); b.cyl(6.4, 6.4, 15, 1.2, 7.6, 'spool'); b.star(6.4, 7.6, 15); return [0, 5.2, 24.6];
    }],
    ['Take turns', ['Now it gets complicated. I drew a diagram. Nobody asked to see it.'], b => {
      b.box(-6, 0, 4, 7, 1.2, 7, 'cloth'); b.box(3.2, 0, 10.4, 1.7, .22, 14.2, 'ribbon', {id: 'r1', on: 'r1', tint: 1}); b.box(2.6, 0, 2.2, 3.4, 1, 3, 'book'); b.tgt('r1', 0, 3.2, 2.7, 19.2, {g: 'x', range: 20}); b.box(3.2, 0, 19.2, 5, 1.2, 4.6, 'book');
      b.pair([3.2, 0, 18.8], [-6, 0, 4.4], [0, 14, 0], [0, 18.6, 11.4]); b.box(-6, 3.6, 19.4, 6, 4.8, 7, 'drawer'); b.star(-6, 8.2, 11.4);
      b.tgt('r3', 0, 3.2, 3.2, 35, {g: 'x', min: 2.6, range: 21}); b.box(3.2, 0, 28, 1.7, .22, 13.6, 'ribbon', {id: 'r3', on: 'r3', tint: 2}); b.cyl(-5, 2.4, 26.6, 1.4, 4, 'spool'); b.cyl(-2.4, 1.4, 31, 1.4, 3, 'spool'); b.star(-5, 3.6, 26.6); return [2.2, 0, 37];
    }],
    ['Mind the machine', ['That is a sewing machine. It does not know you are here, and it would not care.', 'Someone holds the pedal. Someone runs. Then swap.'], b => {
      b.box(0, 0, 15.4, 6, 1.2, 25.4, 'tape'); b.plate('p1', 1.9, 0, 4.7); b.plate('p2', -1.9, 0, 14.6); b.plate('p3', 1.9, 0, 24.6);
      for (let i = 0; i < 4; i++) b.haz('needle', 0, 0, 7.4 + i * 1.4, {w: 6, d: .5, h: 3, not: i % 2 ? 'p1' : 'p1', alt: 'p2', per: .9, off: i * .22}); for (let i = 0; i < 4; i++) b.haz('needle', 0, 0, 17.6 + i * 1.4, {w: 6, d: .5, h: 3, not: 'p2', alt: 'p3', per: .8, off: i * .2});
      b.star(-1.9, 1, 17); b.star(1.9, 1, 10.1); return [0, 0, 31.8];
    }]
  ]),
  chapter('b', [
    ['Moonlight', ['The garden. Everything here sleeps until somebody rudely shines a light on it.', 'Fox, that would be you.'], b => {
      b.cyl(1, 0, 8, 1.7, .7, 'cap', {id: 'm1', on: 'm1'}); b.cyl(-1.6, .8, 13, 1.7, .7, 'cap', {id: 'm2', on: 'm2'}); b.cyl(1.6, 1.6, 18, 1.7, .7, 'cap', {id: 'm3', on: 'm3'}); b.cyl(-6.6, 1.6, 15.5, 1.5, .7, 'cap', {id: 'm4', on: 'm4'});
      [['m1', 1, 0, 8], ['m2', -1.6, .8, 13], ['m3', 1.6, 1.6, 18], ['m4', -6.6, 1.6, 15.5]].forEach(([q, x, y, z]) => b.tgt(q, 0, x, y - .2, z, {dur: 9, range: 13})); b.star(-6.6, 2.8, 15.5); return [0, 1.6, 25.6];
    }],
    ['Just add water', ['Bear, water the sprouts. Then stand on the leaf. I will explain no further.'], b => {
      b.box(0, 0, 7, 8, 1.2, 8, 'moss'); b.cyl(-2, .1, 9, 1.5, .3, 'leaf', {id: 'l1', lift: {to: [0, 5.4, 0], on: 'w1', sp: .5}}); b.tgt('w1', 1, -2, .5, 9, {dur: 9, range: 10}); b.box(0, 5, 15, 9, 6.2, 6, 'root'); b.star(3.4, 1.2, 9.6);
      b.cyl(0, 5.1, 19.8, 1.6, .3, 'leaf', {id: 'l2', lift: {to: [0, 0, 11.4], on: 'w2', sp: .28}}); b.tgt('w2', 1, 0, 5.6, 19.4, {dur: 10, range: 12}); b.star(0, 6.8, 25.6); return [0, 5, 36.6];
    }],
    ['In full bloom', ['Flowers need water and light. Relationships, similar. Do not quote me.'], b => {
      [['1', 0, 0, 8.6], ['2', 2.6, .6, 14.4], ['3', -1, 1.2, 20]].forEach(([q, x, y, z]) => { b.cyl(x, y, z, 1.9, .5, 'bloom', {id: 'f' + q, on: ['w' + q, 'g' + q]}); b.tgt('w' + q, 1, x, y - .5, z, {dur: 14, range: 15}); b.tgt('g' + q, 0, x, y + .3, z, {dur: 14, range: 15}); });
      b.cyl(8, 1.4, 16.4, 1.2, 1, 'stump'); b.star(8, 2.5, 16.4); b.star(2.6, 3.4, 14.4); return [0, 1.2, 27.4];
    }],
    ['Two sides of a hedge', ['Thorns on one side, a long drop on the other. Pick whichever you hate less.', 'Bear on the left. Fox on the right. Help each other across.'], b => {
      b.box(0, 0, 5, 13, 1.2, 5, 'moss'); b.box(4.4, 0, 18, 4, 1.2, 21, 'moss'); b.box(0, 2.6, 18, 1, 3.8, 20.8, 'hedge');
      [['1', 12], ['2', 18], ['3', 24]].forEach(([q, z]) => { b.haz('thorns', 4.4, 0, z, {id: 'n' + q, w: 4, d: 1.6, h: 3.4, not: 'g' + q}); b.tgt('g' + q, 0, 4.4, 1.8, z, {dur: 8, range: 14}); });
      b.cyl(-4.4, 0, 10.6, 1.8, 1.2, 'stump'); b.cyl(-4.4, 0, 21, 1.8, 1.2, 'stump'); b.cyl(-4.4, 0, 15.8, 1.7, .3, 'leaf', {id: 'v1', lift: {to: [0, 6.5, 0], on: 'w1', sp: .8, from: -6.5}}); b.tgt('w1', 1, -4.4, .8, 15.8, {dur: 10, range: 13}); b.star(-4.4, 2.4, 15.8); b.star(4.4, 1, 26.6);
      b.box(-4.4, 0, 27.2, 4, 1.2, 4, 'moss'); b.box(0, 0, 30.6, 13, 1.2, 4.2, 'moss'); return [0, 0, 36];
    }],
    ['The leaf boat', ['A boat. It leaves when you are both on it. It does not have brakes.', 'Fox lights the thorns. Bear wakes the lilies. Both of you duck. Well, jump.'], b => {
      b.cyl(0, -.2, 5.2, 2.1, .5, 'boat', {id: 'boat', boat: true, lift: {to: [0, 0, 74], on: 'go', sp: .036}});
      [['1', 20], ['2', 46], ['3', 64]].forEach(([q, z]) => { b.haz('thorns', 0, -.4, z, {id: 'n' + q, w: 7, d: 1.2, h: 5, not: 'g' + q}); b.tgt('g' + q, 0, 0, 2, z, {dur: 12, range: 15}); });
      [['4', 32], ['5', 56]].forEach(([q, z]) => { b.haz('lily', 0, -.4, z, {id: 'n' + q, w: 7, d: 1.2, h: 5, not: 'w' + q}); b.tgt('w' + q, 1, 0, 2, z, {dur: 12, range: 15}); });
      for (const z of [26, 39, 51]) b.haz('branch', 0, -.1, z, {w: 7, d: .3, h: .34}); b.star(0, 2, 26); b.star(0, 2, 51); return [0, 0, 84.6];
    }]
  ]),
  chapter('c', [
    ['Stop right there', ['Home at last. Well, my home. Mind the pendulums, they have a schedule.', 'Fox can pause one part at a time. Do not tell my manufacturer.'], b => {
      b.box(0, 0, 12.6, 1.6, .8, 19.4, 'brass'); [7, 12, 17].forEach((z, i) => { b.haz('pendulum', 0, 7, z, {id: 'k' + i, len: 6, amp: .95, per: 1.7, off: i * .5, r: 1.05}); b.tgt('q' + i, 0, 0, 2.6, z, {dur: 6, range: 15, pause: 'k' + i, one: 1}); }); b.star(0, 1.1, 12); return [0, 0, 25.6];
    }],
    ['Wind it up', ['See the gold key? Bear, wind it. No, the other way. There.'], b => {
      b.box(0, 0, 6.4, 7, 1, 6, 'brass'); b.tgt('w1', 1, 2.6, 1, 7.4, {dur: 7, range: 8, key: 1}); b.cyl(0, .1, 11.2, 1.8, .5, 'gear', {id: 'e1', lift: {to: [0, 6, 0], on: 'w1', sp: .45}}); b.box(0, 6, 16.6, 7, 1, 7, 'brass'); b.star(0, 9.2, 11.2);
      b.tgt('w2', 1, -2.6, 7, 18, {dur: 8, range: 8, key: 1}); b.cyl(0, 6, 21.9, 1.8, .5, 'gear', {id: 'e2', lift: {to: [0, 0, 11.4], on: 'w2', sp: .26}}); b.star(0, 7.4, 28); return [0, 6, 38.6];
    }],
    ['Merry go round', ['The minute wheel. Sixty times faster than it should be. I have complained.', 'Fox, stop it when it is close. Hop on. Then set it going again.'], b => {
      b.cyl(0, 0, 10, 1.5, .6, 'gear', {id: 'o1', orb: {r: 4.2, per: 4.4}}); b.tgt('q1', 0, 0, 1.2, 10, {dur: 7, range: 18, pause: 'o1', one: 1, tog: 1}); b.cyl(0, .6, 17.4, 2, 3, 'brassround'); b.cyl(0, 1.4, 25, 1.5, .6, 'gear', {id: 'o2', orb: {r: 4.4, per: 3.8}}); b.tgt('q2', 0, 0, 2.6, 25, {dur: 7, range: 18, pause: 'o2', one: 1, tog: 1}); b.star(0, 3.6, 17.4); b.star(6, 1.4, 17.4); b.cyl(6, .3, 17.4, 1, 2, 'brassround'); return [0, 1.6, 34];
    }],
    ['Tick, then tock', ['Bear winds, fox pauses, and nobody falls into my mainspring. Deal?'], b => {
      b.box(0, 0, 5, 6, 1, 4.4, 'brass'); b.tgt('w1', 1, -2.2, 1, 5.6, {dur: 13, range: 13, key: 1}); b.cyl(0, 0, 9.4, 2, .5, 'gear', {id: 'e1', lift: {to: [0, 0, 20], on: 'w1', sp: .12}});
      [15, 21, 26].forEach((z, i) => { b.haz('pendulum', 0, 7, z, {id: 'k' + i, len: 6, amp: 1, per: 1.3 + i * .1, off: i * .4, r: 1.35}); b.tgt('q' + i, 0, 0, 2.6, z, {dur: 7, range: 15, pause: 'k' + i, one: 1}); }); b.star(0, 3.1, 18.2); b.star(0, 3.1, 23.6); return [0, 0, 35.6];
    }],
    ['The Hush', ['That is the Hush. It eats sound. It ate the tune, and it is looking at you.', 'Jump its rings. When its heart glows, fox stops it, and bear winds the lit bell.'], b => {
      b.cyl(0, 0, 15, 11, 1.4, 'arena'); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3; b.tgt('b' + i, 1, Math.cos(a) * 9.4, 1.2, 15 + Math.sin(a) * 9.4, {dur: 1, range: 4.5, bell: i, key: 1}); } b.tgt('hush', 0, 0, 3.6, 15, {dur: 7, range: 16, heart: 1}); return [0, 0, 15];
    }]
  ])
];
export const STARS = LEVELS.map(c => c.reduce((n, s) => n + s.stars.length, 0));
