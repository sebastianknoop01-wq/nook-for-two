// Two separate Chrome profiles over the real broker. Usage: PW=<dir with playwright-core> node tests/e2e.mjs [baseURL]
import {createRequire} from 'node:module'; import {tmpdir} from 'node:os'; import {mkdtempSync, mkdirSync} from 'node:fs'; import {join} from 'node:path';
const {chromium} = createRequire(join(process.env.PW, 'x.js'))('playwright-core');
export const URL0 = process.argv[2] || 'http://localhost:4173/';
export const SHOTS = process.env.SHOTS || join(tmpdir(), 'nook-shots'); mkdirSync(SHOTS, {recursive: true});
export const wait = ms => new Promise(r => setTimeout(r, ms));
export async function person(name, errors) {
  const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'nook-')), {channel: 'chrome', headless: true, viewport: {width: 1280, height: 720}, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']});
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('pageerror', e => errors.push(`${name}: ${e.message}`)); page.on('console', m => m.type() === 'error' && errors.push(`${name}: ${m.text()}`)); page.on('dialog', d => d.accept());
  return {ctx, page, name};
}
export async function join2(errors) {
  const a = await person('Ann', errors), b = await person('Bo', errors);
  await a.page.goto(URL0); await a.page.fill('[aria-label="Your name"]', 'Ann'); await a.page.click('text=Open a room');
  await a.page.waitForFunction(() => location.hash.includes('r=')); const link = await a.page.evaluate(() => location.href);
  await b.page.goto(link); await b.page.fill('[aria-label="Your name"]', 'Bo'); await b.page.click('text=Join the room');
  for (const p of [a, b]) await p.page.waitForFunction(() => document.querySelector('.invite')?.hidden, null, {timeout: 45000});
  return {a, b, link};
}
export const playing = p => p.page.waitForFunction(() => { const v = document.querySelector('.them video'); return v.videoWidth > 100 && v.currentTime > .5; }, null, {timeout: 30000}).then(() => true, () => false);
