import {join2, playing, person, wait, SHOTS} from './e2e.mjs';
const errors = [], out = (n, ok) => { console.log(ok ? 'PASS' : 'FAIL', n); if (!ok) process.exitCode = 1; };
const {a, b, link} = await join2(errors); out('two browsers join one link', true);
out('Ann sees Bo moving', await playing(a)); out('Bo sees Ann moving', await playing(b));
out('audio track is live both ways', (await Promise.all([a, b].map(p => p.page.evaluate(() => document.querySelector('.them video').srcObject.getAudioTracks()[0]?.readyState === 'live')))).every(Boolean));
await a.page.hover('[data-cur="g-reversi"]'); await wait(700);
out('Bo sees Ann\'s cursor on the same card', await b.page.evaluate(() => document.querySelector('[data-cur="g-reversi"]').classList.contains('hot')));
await a.page.hover('[data-cur="g-wilds"]'); await wait(600); // a card both can see without scrolling
out('cursor drawn', await b.page.evaluate(() => !document.querySelector('.cursor').hidden));
await b.page.screenshot({path: SHOTS + '/lobby.png'});
await a.page.click('[data-cur="g-connect4"] .open'); await b.page.waitForSelector('[data-cur="play"]'); await b.page.screenshot({path: SHOTS + '/sheet.png'});
await b.page.click('[data-cur="play"]'); await Promise.all([a, b].map(p => p.page.waitForSelector('.stage .cell, .stage [data-cur^="c"]'))); out('either person can start a game on both screens', true);
await wait(800); await a.page.screenshot({path: SHOTS + '/connect4.png'});
await b.page.click('[aria-label="Camera"]'); await wait(800);
out('camera off shows on the other side', await a.page.evaluate(() => document.querySelector('.them').classList.contains('nocam')));
await b.page.click('[aria-label="Camera"]'); await wait(1500); out('camera comes back', await playing(a));
for (const [who, other] of [[b, a], [a, b]]) {
  await who.page.reload(); await wait(500); await who.page.click('text=Join the room');
  const ok = await who.page.waitForFunction(() => document.querySelector('.invite')?.hidden && !document.querySelector('.game').hidden, null, {timeout: 60000}).then(() => true, () => false);
  out(`${who.name} refreshes mid-game and comes back to it`, ok); out(`video returns for ${other.name}`, await playing(other));
}
const c = await person('Cy', errors); await c.page.goto(link); await c.page.fill('[aria-label="Your name"]', 'Cy'); await c.page.click('text=Join the room');
out('a third person is refused', await c.page.waitForFunction(() => document.querySelector('.invite')?.textContent.includes('already has two'), null, {timeout: 60000}).then(() => true, () => false));
const real = errors.filter(e => !/peer|ERROR PeerJS|WebSocket/i.test(e)); out('no page errors', !real.length); if (real.length) console.log(real.slice(0, 8));
for (const p of [a, b, c]) await p.ctx.close();
