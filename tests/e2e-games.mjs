// Opens games on both screens, presses things on both sides, compares states, saves screenshots.
// Usage: PW=... node tests/e2e-games.mjs <url> <part> <parts>
import {join2, wait, SHOTS} from './e2e.mjs'; import {GAMES} from '../js/registry.js';
const part = +process.argv[3] || 0, parts = +process.argv[4] || 1, only = process.env.ONLY?.split(','), mine = GAMES.filter((G, i) => only ? only.includes(G.id) : i % parts === part), errors = [];
const {a, b} = await join2(errors); let bad = 0;
const state = p => p.page.evaluate(async () => { const k = 'nook:room:' + location.hash.slice(3); dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem(k)); });
for (const G of mine) {
  const e0 = errors.length, notes = [];
  try {
    await a.page.click(`[data-cur="g-${G.id}"] .open`); await b.page.click('[data-cur="play"]');
    for (const p of [a, b]) await p.page.waitForFunction(() => { const s = document.querySelector('.stage'); return s.children.length && !s.querySelector('.loading'); }, null, {timeout: 15000});
    for (const p of [a, b]) await p.page.evaluate(() => { document.querySelector('.howto').hidden = true; });
    await wait(500);
    for (let i = 0; i < 6; i++) for (const p of [a, b]) {
      const n = await p.page.evaluate(i => { const l = [...document.querySelectorAll('.stage button:not(:disabled)')].filter(x => x.offsetParent && !/resign|reset/i.test(x.textContent)); const x = l[(i * 7 + 3) % (l.length || 1)]; x?.click(); return l.length; }, i);
      const c = await p.page.$('.stage canvas'); if (c && i < 3) { const r = await c.boundingBox(); await p.page.mouse.move(r.x + r.width * .5, r.y + r.height * .5); await p.page.mouse.down(); await p.page.mouse.move(r.x + r.width * (.3 + i * .1), r.y + r.height * .45, {steps: 4}); await p.page.mouse.up(); await p.page.keyboard.down('KeyD'); await wait(120); await p.page.keyboard.up('KeyD'); }
      await wait(60);
    }
    await wait(700);
    const over = await a.page.evaluate(() => { const s = document.querySelector('.stage'); return [...s.querySelectorAll('*')].some(e => { const r = e.getBoundingClientRect(), q = s.getBoundingClientRect(), o = getComputedStyle(e); return r.width > 20 && o.visibility !== 'hidden' && (r.right > q.right + 6 || r.bottom > q.bottom + 6 || r.left < q.left - 6) && !e.closest('[style*="overflow"],.bd,.mys,.bw,.sh,.lw,.t3-lay,.unh-gob') && !(e instanceof SVGElement); }); }); if (over) notes.push('something sticks out of the stage');
    const [x, y] = await Promise.all([state(a), state(b)]); if (x.game?.id !== G.id || y.game?.id !== G.id || x.game.n !== y.game.n) notes.push('not on the same game'); else { const ks = Object.keys(x.game.state).filter(k => typeof x.game.state[k] !== 'number' && JSON.stringify(x.game.state[k]) !== JSON.stringify(y.game.state[k])); if (ks.length) (G.id === 'hockey' || ks.length < 3 && ['kitchen', 'space', 'golf', 'brains', 'island', 'dreamlife', 'blocks', 'hours', 'wilds', 'pool', 'racers', 'tanks'].includes(G.id) ? 0 : notes.push('states differ: ' + ks)); }
    await a.page.screenshot({path: `${SHOTS}/g-${G.id}-a.png`}); await b.page.screenshot({path: `${SHOTS}/g-${G.id}-b.png`});
    await b.page.evaluate(() => document.querySelector('[data-cur="b-lobby"]').click()); for (const p of [a, b]) await p.page.waitForFunction(() => document.querySelector('.game').hidden, null, {timeout: 8000});
  } catch (e) { notes.push(e.message.split('\n')[0]); await a.page.screenshot({path: `${SHOTS}/g-${G.id}-fail.png`}).catch(() => {}); await b.page.evaluate(() => document.querySelector('[data-cur="b-lobby"]')?.click()).catch(() => {}); await a.page.evaluate(() => document.querySelector('[data-cur="close"]')?.click()).catch(() => {}); await wait(1500); }
  const er = errors.slice(e0).filter(e => !/peerjs|websocket/i.test(e)); if (er.length) notes.push(...new Set(er.slice(0, 3))); if (notes.length) bad++; console.log(notes.length ? 'FAIL' : 'PASS', G.id, notes.join(' | '));
}
process.exitCode = bad ? 1 : 0; await Promise.all([a.ctx.close(), b.ctx.close()]);
