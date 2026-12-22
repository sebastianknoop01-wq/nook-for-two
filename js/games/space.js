import {h, css, pick, shuffle, isInt, section} from '../kit.js';
const NAMES = 'Flux Whisk,Gravity Sock,Moon Kettle,Plasma Doorbell,Quantum Mop,Star Toaster,Warp Teapot,Comet Leash,Nebula Fan,Ion Blender,Oxygen Harp,Turbo Slippers,Cosmic Zip,Laser Curtain,Photon Spoon,Orbit Lamp,Cryo Biscuit,Asteroid Bell,Hyper Hoover,Solar Bathtub,Void Umbrella,Antimatter Jam'.split(',');
const VERB = {push: ['Press the', 'Slap the', 'Boop the'], flip: ['on', 'off'], dial: ['Set the']};
export const SYM = ['M12 3l9 16H3Z', 'M12 2l3 7h7l-6 5 2 8-6-5-6 5 2-8-6-5h7Z', 'M4 4h16v16H4Z', 'M12 3a9 9 0 1 0 .1 0Z', 'M12 2l10 10-10 10L2 12Z', 'M3 9h6V3h6v6h6v6h-6v6H9v-6H3Z'];
const TINT = ['#ef7a5f', '#74c0dc', '#f2b35b', '#8fce7a'], TNAME = ['red', 'blue', 'yellow', 'green'], SECTORS = 3, NEED = 12;
function panels(s, rand) { const n = shuffle(NAMES, rand); s.ctl = [0, 1].map(p => Array.from({length: 6}, (_, i) => { const kind = ['push', 'flip', 'dial'][i % 3]; return {n: n[p * 6 + i], kind, v: 0}; })); s.order = [null, null]; s.fault = null; s.nextFault = 14; s.manual = SYM.map(() => Array.from({length: 4}, () => Math.floor(rand() * 4))); [0, 1].forEach(i => give(s, i, rand)); }
function give(s, i, rand) {
  const busy = s.order[1 - i], opts = []; s.ctl.forEach((l, p) => l.forEach((c, k) => { if (busy && busy.p === p && busy.k === k) return; opts.push([p, k]); if (p !== i) opts.push([p, k], [p, k]); }));
  const [p, k] = pick(opts, rand), c = s.ctl[p][k]; let v = 1, t; if (c.kind === 'push') t = `${pick(VERB.push, rand)} ${c.n}`; else if (c.kind === 'flip') { v = 1 - c.v; t = `Switch ${v ? 'on' : 'off'} the ${c.n}`; } else { v = pick([0, 1, 2, 3, 4].filter(x => x !== c.v), rand); t = `Set the ${c.n} to ${v}`; }
  const m = Math.max(7, 13.5 - s.sector * 2); s.order[i] = {p, k, v, t, left: m, m, id: ++s.id};
}
const good = (s, n) => { s.dist += n; s.good++; };
export default {
  create({rand}) { const s = {sector: 0, hull: 100, dist: 0, good: 0, id: 0, rest: 3, shake: 0, press: []}; panels(s, rand); return s; },
  act(s, a, seat, {rand}) {
    if (s.rest > 0) return;
    if (a.k === 'use' && isInt(a.i, 0, 5)) { const c = s.ctl[seat][a.i]; let v = 1; if (c.kind === 'flip') v = c.v = 1 - c.v; else if (c.kind === 'dial') { if (!isInt(a.v, 0, 4)) return; v = c.v = a.v; } [0, 1].forEach(i => { const o = s.order[i]; if (o && o.p === seat && o.k === a.i && o.v === v) { good(s, 1); give(s, i, rand); } }); }
    else if (a.k === 'code' && s.fault && s.fault.p === seat && isInt(a.i, 0, 3)) { const f = s.fault, w = s.manual[f.sym]; if (a.i === w[f.in]) { if (++f.in === 4) { good(s, 2); s.hull = Math.min(100, s.hull + 8); s.fault = null; s.nextFault = 16; } } else { f.in = 0; s.hull -= 3; s.shake++; } }
    if (s.hull <= 0) { s.hull = 0; s.over = {winner: 'lost', text: `The hull gave up in sector ${s.sector + 1}. The kettle survived.`}; }
  },
  tick(s, dt, {rand}) {
    if (s.rest > 0) { s.rest = Math.max(0, s.rest - dt); return; }
    s.order.forEach((o, i) => { o.left -= dt; if (o.left <= 0) { s.hull -= 7 + s.sector * 2; s.shake++; give(s, i, rand); } });
    if (s.fault) { s.fault.left -= dt; if (s.fault.left <= 0) { s.hull -= 15; s.shake++; s.fault = null; s.nextFault = 14; } } else if ((s.nextFault -= dt) <= 0) s.fault = {p: Math.floor(rand() * 2), sym: Math.floor(rand() * SYM.length), in: 0, left: 24, m: 24};
    if (s.hull <= 0) { s.hull = 0; s.over = {winner: 'lost', text: `The hull gave up in sector ${s.sector + 1}. The kettle survived.`}; return; }
    if (s.dist >= NEED + s.sector * 3) { if (++s.sector >= SECTORS) { s.sector = SECTORS - 1; s.over = {winner: 'team', text: `Home safe with ${Math.round(s.hull)}% of a ship, after ${s.good} jobs.`}; return; } s.dist = 0; s.hull = Math.min(100, s.hull + 25); s.rest = 4; panels(s, rand); }
  },
  status: s => s.rest > 0 ? `Sector ${s.sector + 1} in ${Math.ceil(s.rest)}` : `Sector ${s.sector + 1} of ${SECTORS}`,
  mount(el, api) {
    css('space', `.space{width:min(980px,97cqw);height:96cqh;display:grid;grid-template-rows:auto auto 1fr auto;gap:12px;align-content:center;background:radial-gradient(circle at 70% 0,#27345f,#10182f 70%);border-radius:20px;padding:16px 20px}.space.hit{animation:spsh .4s}@keyframes spsh{25%{transform:translate(9px,-5px) rotate(.6deg)}50%{transform:translate(-9px,5px)}75%{transform:translate(5px,3px)}}
.space .bars{display:grid;grid-template-columns:1fr 1fr;gap:16px;font-weight:600}.space .b{height:12px;border-radius:7px;background:#0a1022;overflow:hidden;margin-top:4px}.space .b i{display:block;height:100%;width:100%;transform-origin:0;background:var(--c);transition:transform .2s}.space .ord{background:#0a1022;border-radius:14px;padding:14px 20px;text-align:center}.space .ord strong{font:400 clamp(24px,6cqh,38px)/1.15 Gloock,serif;color:#f2b35b;display:block;min-height:1.15em}
.space .pan{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;min-height:0}.space .ctl2{background:#d7dbe0;color:#1b2333;border-radius:14px;padding:10px 14px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;gap:6px;box-shadow:inset 0 -5px 0 #a4abb6}.space .ctl2 b{font-size:17px;text-align:center}
.space .push{width:96px;height:46px;border-radius:24px;background:#d9533c;box-shadow:0 6px 0 #9b3323;transition:.08s}.space .push:active{transform:translateY(5px);box-shadow:0 1px 0 #9b3323}.space .flip{width:86px;height:42px;border-radius:22px;background:#56607a;position:relative}.space .flip::after{content:"";position:absolute;width:34px;height:34px;border-radius:50%;background:#f6ead4;top:4px;left:5px;transition:.15s}.space .flip.on{background:#4f8f4d}.space .flip.on::after{left:47px}.space .dial{display:flex;gap:4px}.space .dial button{width:36px;height:42px;border-radius:8px;background:#aeb5c1;font-weight:700}.space .dial .on{background:#f2b35b}
.space .low{display:grid;grid-template-columns:1fr 1.300fr;gap:14px;min-height:92px}.space .low>div{background:#0a1022;border-radius:14px;padding:10px 14px;display:flex;align-items:center;gap:14px}.space svg{width:36px;height:36px;fill:#f6ead4;flex:none}.space .keys{display:flex;gap:8px}.space .keys button{width:44px;height:44px;border-radius:10px;background:var(--c)}.space .man{flex-wrap:wrap;gap:6px 14px!important}.space .man span{display:flex;align-items:center;gap:4px}.space .man svg{width:24px;height:24px}.space .man i{width:15px;height:15px;border-radius:4px;background:var(--c)}.space .alarm{background:#5c1f1a!important}`);
    const box = h('div', {class: 'space', 'data-cur': 'space'}), hull = h('i', {style: {'--c': '#8fce7a'}}), dist = h('i', {style: {'--c': '#74c0dc'}}), time = h('i', {style: {'--c': '#f2b35b'}}), text = h('strong'), pan = h('div', {class: 'pan'}), fault = h('div'), man = h('div', {class: 'man'});
    box.append(h('div', {class: 'bars'}, h('div', {}, 'Hull', h('div', {class: 'b'}, hull)), h('div', {}, 'Way home', h('div', {class: 'b'}, dist))), h('div', {class: 'ord'}, text, h('div', {class: 'b'}, time)), pan, h('div', {class: 'low'}, fault, man)); el.append(box);
    const dp = section(pan), df = section(fault), dm = section(man), svg = i => h('span', {html: `<svg viewBox="0 0 24 24"><path d="${SYM[i]}"/></svg>`}); let sh = 0, gd = 0;
    return {update(s) {
      const me = api.seat; if (s.shake !== sh) { sh = s.shake; box.classList.remove('hit'); void box.offsetWidth; box.classList.add('hit'); api.sfx('bad'); } if (s.good !== gd) { gd = s.good; api.sfx('pop'); }
      hull.style.transform = `scaleX(${Math.max(0, s.hull) / 100})`; hull.style.setProperty('--c', s.hull < 35 ? '#ef7a5f' : '#8fce7a'); dist.style.transform = `scaleX(${Math.min(1, s.dist / (NEED + s.sector * 3))})`; const o = s.order[me], t = s.rest > 0 ? `Strap in. Sector ${s.sector + 1}` : o.t; if (text.textContent !== t) text.textContent = t; time.style.transform = `scaleX(${s.rest > 0 ? 1 : Math.max(0, o.left / o.m)})`;
      dp(s.ctl[me], () => s.ctl[me].map((c, i) => h('div', {class: 'ctl2'}, h('b', {}, c.n), c.kind === 'push' ? h('button', {class: 'push', 'aria-label': c.n, onclick: () => api.send({k: 'use', i})}) : c.kind === 'flip' ? h('button', {class: 'flip' + (c.v ? ' on' : ''), 'aria-label': c.n, 'aria-pressed': String(!!c.v), onclick: () => api.send({k: 'use', i})}) : h('div', {class: 'dial'}, [0, 1, 2, 3, 4].map(v => h('button', {class: c.v === v ? 'on' : '', onclick: () => api.send({k: 'use', i, v})}, v))))));
      const f = s.fault, mine = f && f.p === me; fault.classList.toggle('alarm', !!mine); df([f && f.p, f && f.sym, f && f.in], () => !f ? h('span', {class: 'small'}, 'No faults. Enjoy it.') : mine ? [svg(f.sym), h('div', {}, h('div', {class: 'small'}, `Fault! Ask for the code. ${f.in} of 4`), h('div', {class: 'keys'}, TINT.map((c, i) => h('button', {style: {'--c': c}, 'aria-label': TNAME[i], onclick: () => api.send({k: 'code', i})}))))] : h('b', {}, `${api.names[f.p]} has a fault. Read them the code for their symbol.`));
      dm(s.manual, () => s.manual.map((q, i) => h('span', {}, svg(i), q.map(c => h('i', {style: {'--c': TINT[c]}, title: TNAME[c]})))));
    }};
  }
};
