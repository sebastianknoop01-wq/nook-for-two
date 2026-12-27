import {h, readPad} from './kit.js';
import {GAMES, CATS, registry} from './registry.js';
import {Session, newShared, Differ, applyDiff} from './session.js';
import {Net} from './net.js';
import {Media, sound} from './media.js';
import {cover, scene} from './covers.js';

const $ = id => document.getElementById(id), store = localStorage;
const read = (k, d) => { try { return JSON.parse(store.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { toast('This browser is out of storage, so progress may not be saved here.'); } };
const COLORS = ['#ef7a5f', '#74c0dc'], AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint32Array(8))].map(n => AB[n % AB.length]).join('');
const tidy = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
let uid = store.getItem('nook:uid'); if (!uid) store.setItem('nook:uid', uid = crypto.randomUUID());
let favs = read('nook:favs', []), layout = read('nook:layout', 'side');
let code, me, net, media, session, differ, sh, partner = null, view = null, viewN = null, mounting = null, signalFn = null, lastFrame = 0, ui = {};
const isHost = () => net?.slot !== 1;
// Playing alone: `pure` is the private practice shelf (no link, no camera), `alone` is one person in a normal room. `side` is the seat being tried out.
let pure = false, alone = false, side = null;
const online = () => !!(net?.online && partner), canSolo = () => !online() && (pure || net?.slot === 0), solo = () => alone && canSolo();
const playSeat = () => solo() ? side ?? mySeat() : mySeat();
const mySeat = () => sh?.seats[uid] ?? (net?.slot === 1 ? 1 : 0);
const theirName = () => partner?.name || sh?.names[1 - mySeat()] || 'your partner';

let toastT; function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200); }

// ---------- front page ----------
const hashCode = () => tidy(new URLSearchParams(location.hash.slice(1)).get('r') || '');
function home() {
  const invited = hashCode(), last = store.getItem('nook:last');
  const name = h('input', {class: 'text', maxlength: 16, placeholder: 'Your name', value: store.getItem('nook:name') || '', autocomplete: 'off', 'aria-label': 'Your name'});
  const codeIn = h('input', {class: 'text code', maxlength: 9, placeholder: 'Room code', 'aria-label': 'Room code', autocomplete: 'off'});
  const go = c => {
    const n = name.value.trim(); if (!n) { name.focus(); return toast('Add your name first.'); }
    if (c.length !== 8) { codeIn.focus(); return toast('Room codes have 8 letters and numbers.'); }
    store.setItem('nook:name', n); me = n; enter(c);
  };
  const form = h('form', {class: 'entry', onsubmit: e => { e.preventDefault(); go(invited || tidy(codeIn.value) || last || newCode()); }},
    h('h1', {}, 'Nook for Two'),
    h('p', {class: 'lead'}, invited ? 'Someone saved you a seat. Turn on your camera and come in.' : `A private room with your faces, both your cursors, and ${GAMES.length} games on the shelf.`),
    name,
    invited || !last ? h('button', {class: 'btn primary big'}, invited ? 'Join the room' : 'Open a room')
      : [h('button', {class: 'btn primary big', type: 'button', onclick: () => go(last)}, 'Back to our room'), h('button', {class: 'btn', type: 'button', onclick: () => go(newCode())}, 'Open a new room')],
    h('button', {class: 'btn', type: 'button', onclick: () => { me = name.value.trim() || 'Player 1'; enter(null); }}, 'Look around on your own'),
    invited ? null : h('div', {class: 'join'}, codeIn, h('button', {class: 'btn', type: 'button', onclick: () => go(tidy(codeIn.value))}, 'Join')),
    h('p', {class: 'small'}, 'Your browser will ask for your camera and microphone. Video goes straight between the two of you.'));
  $('home').replaceChildren(h('div', {class: 'scene', html: scene()}), form);
  if (!name.value) name.focus();
}

// ---------- entering a room ----------
async function enter(c) {
  pure = !c; code = c || 'SOLO'; if (!pure) { store.setItem('nook:last', c); history.replaceState(null, '', '#r=' + c); }
  sh = Object.assign(newShared(), read('nook:room:' + code, {}));
  session = new Session(sh, registry); differ = new Differ();
  media = new Media((kind, track) => net?.swap(kind, track));
  media.onchange = () => { paintMedia(); net?.send({t: 'av', cam: media.cam, mic: media.mic}); };
  build(); $('home').hidden = true; $('room').hidden = false; $('home').replaceChildren();
  ui.self.srcObject = media.stream;
  if (pure) { session.seat(uid, me, uid); await goSolo(); startLoop(); return; }
  paint();
  const res = await Promise.allSettled([media.set('cam', true), media.set('mic', true)]);
  if (res.some(r => r.status === 'rejected')) toast(res.every(r => r.status === 'rejected') ? 'No camera or microphone yet. Allow them in the address bar, then use the buttons under your picture.' : res[0].status === 'rejected' ? 'Camera is off. You can still talk.' : 'Microphone is off. You can still be seen.');
  net = new Net(c);
  net.addEventListener('slot', () => { session.seat(uid, me, uid); paint(); });
  net.addEventListener('full', () => { ui.wait.textContent = 'This room already has two people in it. If one of them is you in another tab, close that tab and wait a few seconds.'; });
  net.addEventListener('trouble', () => { ui.wait.textContent = 'Having trouble reaching the connection service. Trying again…'; });
  net.addEventListener('up', () => net.send({t: 'hello', uid, name: me, cam: media.cam, mic: media.mic, sh}));
  net.addEventListener('down', () => { partner = null; cur.k = null; ui.other.srcObject = null; persist(); paint(); });
  net.addEventListener('stream', e => { if (ui.other.srcObject === e.detail) return; ui.other.srcObject = e.detail; ui.other.play().then(() => { ui.unmute.hidden = true; }, x => { if (x.name === 'NotAllowedError') ui.unmute.hidden = false; }); });
  net.addEventListener('msg', e => receive(e.detail));
  net.start(media.stream);
  startLoop();
}

// Carry on without a partner. They can still join at any moment and take the other seat.
async function goSolo() {
  if (!canSolo()) return false; const o = 1 - mySeat(); if (!sh.names[o]) sh.names[o] = 'Player 2';
  alone = true; session.solo = playSeat(); try { await session.ready(); } catch { toast('That game could not be loaded. Check your connection and try again.'); } paint(); return true;
}
function switchSide(to = 1 - playSeat()) {
  if (!solo() || to === playSeat()) return;
  dispatchEvent(new Event('blur')); // lets go of held keys on the side we are leaving
  side = to; session.solo = to; sound.play('tick'); paint();
}
async function receive(m) {
  if (m.t === 'hello') {
    alone = false; side = null; session.solo = null; soloPeek = null;
    partner = {uid: String(m.uid), name: String(m.name || 'Player').slice(0, 16), cam: !!m.cam, mic: !!m.mic};
    if (isHost()) {
      if (m.sh && m.sh.rev > sh.rev && m.sh.seats && m.sh.score) { sh = Object.assign(newShared(), m.sh); session = new Session(sh, registry); }
      session.seat(uid, me, uid); session.seat(partner.uid, partner.name, uid); sh.rev++;
      differ = new Differ(); await session.ready().catch(() => {}); flush();
    }
    sound.play('good'); toast(partner.name + ' is here.'); paint();
    const kept = +store.getItem('nook:kept:' + code) || 0; if (kept) { store.removeItem('nook:kept:' + code); setTimeout(() => { net?.send({t: 'kiss', n: Math.min(kept, 999)}); command({c: 'kiss'}); kissFx(true); toast(`${kept === 1 ? 'The kiss' : `All ${kept} kisses`} you saved went to ${theirName()}.`); }, 2500); }
  }
  else if (m.t === 's' && !isHost()) { applyDiff(sh, m); paint(); }
  else if (m.t === 'cmd' && isHost() && partner) { try { await session.cmd(m.cmd, sh.seats[partner.uid]); } catch (e) { console.error(e); toast('That game could not be loaded. Try again.'); } flush(); }
  else if (m.t === 'c') { cur.k = m.k; cur.x = +m.x || 0; cur.y = +m.y || 0; }
  else if (m.t === 'click') ripple();
  else if (m.t === 'av' && partner) { partner.cam = !!m.cam; partner.mic = !!m.mic; paintMedia(); }
  else if (m.t === 'sig' && m.n === viewN) signalFn?.(m.d);
  else if (m.t === 'react') react(m.e, false);
  else if (m.t === 'kiss') gotKiss(m.n);
}
async function command(cmd) {
  if (!online()) {
    if (!canSolo() || cmd.c === 'act' && !alone) return toast('Waiting for ' + theirName() + ' to be here.');
    if (!alone) await goSolo(); if (cmd.c === 'start') { soloPeek = null; side = null; } session.solo = playSeat();
  }
  if (!isHost()) return net.send({t: 'cmd', cmd});
  try { await session.cmd(cmd, playSeat()); } catch (e) { console.error(e); toast('That game could not be loaded. Check your connection and try again.'); }
  flush();
}
function flush() { const m = differ.make(sh); if (m) { net?.send(m); paint(); } }

// ---------- clock: a worker keeps time even when the tab is in the background ----------
function startLoop() {
  const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'], {type: 'text/javascript'})));
  let last = performance.now(), acc = 0, sent = 0, bump = 0;
  w.onmessage = () => {
    const now = performance.now(); acc = Math.min(acc + (now - last) / 1000, .25); last = now;
    if (!isHost() || !online() && !solo()) { acc = 0; return; }
    let ran = false; while (acc >= 1 / 60) { acc -= 1 / 60; ran = session.step(1 / 60) || ran; }
    if (ran && now - sent > 40) { sent = now; if (now - bump > 1000) { bump = now; sh.rev++; } flush(); }
  };
  setInterval(persist, 3000); addEventListener('pagehide', persist);
  const tick = t => { const dt = Math.max(0, Math.min((t - lastFrame) / 1000, .1)); lastFrame = t; drawCursor(dt); if (view?.frame && sh.game?.n === viewN) { try { view.frame(sh.game.state, dt); } catch (e) { console.error(e); } } padKiss(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
let savedRev = -1; function persist() { if (sh && sh.rev !== savedRev) { savedRev = sh.rev; write('nook:room:' + code, sh); } }

// ---------- room layout ----------
const ICON = {
  mic: '<path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM6 11a6 6 0 0 0 12 0M12 17v4"/>', cam: '<path d="M3 7h12v10H3ZM15 11l6-4v10l-6-4"/>',
  layout: '<path d="M3 5h18v14H3ZM15 5v14"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9ZM17 9q2 3 0 6"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  mouse: '<path d="M5 3L19 11.500L12.500 13L9.500 19.500Z"/>', nomouse: '<path d="M5 3L19 11.500L12.500 13L9.500 19.500ZM3 21L21 3"/>',
  heart: '<path d="M12 20S4 14.500 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5.500-8 11-8 11Z"/>'
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const LAYOUTS = ['side', 'float', 'big'], LNAME = {side: 'Cameras at the side', float: 'Floating cameras: drag them, resize from the corner', big: 'Big cameras'};
let cat = 'all', query = '';
function build() {
  const tile = (cls, seatName) => { const v = h('video', {autoplay: true, playsinline: true}); const el = h('div', {class: 'tile ' + cls}, v, h('div', {class: 'off'}, h('span')), h('div', {class: 'tag'}, h('b'), h('i', {class: 'muted', title: 'Muted', html: icon('mic')}))); return {v, el}; };
  const o = tile('them'), s = tile('me'); ui.other = o.v; ui.self = s.v; ui.self.muted = true; ui.tO = o.el; ui.tS = s.el;
  const ib = (name, label, fn) => h('button', {class: 'ib', 'aria-label': label, title: label, html: icon(name), onclick: fn});
  const toggle = async k => { try { await media.set(k, !media[k]); } catch { toast(`Your browser blocked the ${k === 'cam' ? 'camera' : 'microphone'}. Allow it from the address bar and try again.`); } };
  ui.bCam = ib('cam', 'Camera', () => toggle('cam')); ui.bMic = ib('mic', 'Microphone', () => toggle('mic'));
  ui.bSnd = ib('sound', 'Game sounds', () => { sound.on = !sound.on; store.setItem('nook:sound', sound.on ? 1 : 0); paintMedia(); });
  const lay = ib('layout', 'Change camera layout', () => { layout = LAYOUTS[(LAYOUTS.indexOf(layout) + 1) % 3]; write('nook:layout', layout); setLayout(); toast(LNAME[layout]); });
  ui.unmute = h('button', {class: 'btn primary', hidden: true, onclick: () => { ui.other.play(); ui.unmute.hidden = true; }}, 'Tap to hear them');
  ui.ping = h('span', {class: 'ping'});
  ui.rail = h('aside', {class: 'rail', 'data-cur': 'rail'}, o.el, s.el, ui.unmute,
    h('div', {class: 'ctl'}, ui.bMic, ui.bCam, lay, ui.bSnd),
    h('div', {class: 'reacts'}, ['❤️', '😂', '😮', '👏', '😘'].map(e => h('button', {'aria-label': 'React ' + e, onclick: () => { net?.send({t: 'react', e}); react(e, true); }}, e))), ui.ping);
  dragRail();
  // lobby
  ui.score = h('div', {class: 'score'}); ui.look = h('div', {class: 'look'});
  ui.wait = h('p', {}, pure ? 'Try anything. In games for two you can switch sides and play both. Nothing here changes the room you share.' : 'Send this link to your partner. It stays yours, so you can both bookmark it. Every game also works on your own while you wait.');
  const copy = async () => { const u = location.href; try { await navigator.clipboard.writeText(u); toast('Link copied. Send it over.'); } catch { prompt('Copy this link', u); } };
  ui.invite = h('section', {class: 'invite'}, h('div', {}, h('h2', {}, pure ? 'You are looking around on your own' : 'The other seat is empty'), ui.wait), pure ? h('button', {class: 'btn primary', onclick: () => location.reload()}, 'Open a room for two') : h('div', {class: 'invcode'}, h('strong', {}, code.slice(0, 4) + ' ' + code.slice(4)), h('button', {class: 'btn primary', onclick: copy}, 'Copy invite link')));
  ui.tabs = h('nav', {class: 'tabs', 'aria-label': 'Categories'}, [['all', 'Everything'], ['fav', 'Favourites'], ['recent', 'Recently played'], ['orig', 'Nook originals'], ...CATS].map(([id, n]) => h('button', {'data-id': id, 'data-cur': 'tab-' + id, onclick: () => { cat = id; filter(); }}, n)));
  const search = h('input', {class: 'text search', type: 'search', placeholder: 'Find a game', 'aria-label': 'Find a game', oninput: e => { query = e.target.value.trim().toLowerCase(); filter(); }});
  ui.cards = {}; ui.empty = h('p', {class: 'none', hidden: true});
  ui.shelf = h('div', {class: 'shelf'}, GAMES.map((g, i) => {
    const fav = h('button', {class: 'fav', 'aria-label': 'Favourite ' + g.title, 'aria-pressed': 'false', html: icon('heart'), onclick: () => { favs = favs.includes(g.id) ? favs.filter(x => x !== g.id) : [...favs, g.id]; write('nook:favs', favs); filter(); }});
    const open = h('button', {class: 'open', onclick: () => { sound.play('tap'); net?.online ? command({c: 'peek', id: g.id}) : localPeek(g.id); }}, h('span', {class: 'pic', html: cover(g.id)}), h('span', {class: 'txt'}, h('b', {}, g.title), h('small', {}, g.blurb), h('em', {}, g.persistent ? 'Saves your progress' : g.mins)));
    return ui.cards[g.id] = h('article', {class: 'card' + (g.original ? ' orig' : ''), 'data-cur': 'g-' + g.id, style: {'--i': Math.min(i, 14)}}, open, fav);
  }), ui.empty);
  ui.lobby = h('section', {class: 'lobby', 'data-cur': 'lobby'}, h('header', {class: 'top'}, h('h1', {}, 'Pick something'), ui.look, ui.score), ui.invite, h('div', {class: 'bar'}, ui.tabs, search), ui.shelf);
  // game shell
  const miceBtn = () => h('button', {class: 'btn ic mice', 'data-cur': 'b-mice', onclick: e => { e.currentTarget.blur(); command({c: 'mice', v: miceOn() ? 0 : 1}); }}, h('i'), h('span')), kissBtn = () => h('button', {class: 'btn ic kiss', 'data-cur': 'b-kiss', title: 'Send a kiss. Shortcut: K, or the View button on a controller', onclick: e => { e.currentTarget.blur(); kiss(); }}, h('i', {html: LIPS}), h('span', {}, 'Kiss'), h('b'));
  ui.mice = [miceBtn(), miceBtn()]; ui.kiss = [kissBtn(), kissBtn()]; ui.lobby.querySelector('.top').append(ui.mice[0], ui.kiss[0]);
  ui.title = h('h2'); ui.status = h('div', {class: 'status', role: 'status'}); ui.gscore = h('div', {class: 'gscore'});
  ui.how = h('button', {class: 'btn', 'data-cur': 'b-how', onclick: () => { ui.howto.hidden = !ui.howto.hidden; }}, 'How to play');
  ui.howto = h('div', {class: 'howto', hidden: true, onclick: () => { ui.howto.hidden = true; }});
  ui.again = h('button', {class: 'btn', 'data-cur': 'b-again', onclick: () => { const g = registry.get(sh.game?.id); if (confirm(g?.persistent ? `Start ${g.title} over? This deletes everything you have both built in it.` : solo() ? 'Restart this game?' : 'Restart this game for both of you?')) command({c: 'again'}); }}, 'Restart');
  ui.stage = h('div', {class: 'stage', 'data-cur': 'stage'}); ui.over = h('div', {class: 'over', hidden: true}); ui.pause = h('div', {class: 'over', hidden: true});
  ui.game = h('section', {class: 'game', hidden: true}, h('header', {class: 'gtop'}, h('button', {class: 'btn', 'data-cur': 'b-lobby', onclick: () => command({c: 'lobby'})}, 'Lobby'), ui.title, ui.status, ui.gscore, ui.kiss[1], ui.mice[1], ui.side = h('button', {class: 'btn', hidden: true, title: 'Shortcut: Tab', onclick: e => { e.currentTarget.blur(); switchSide(); }}), ui.how, ui.again), h('div', {class: 'wrap'}, ui.stage, ui.howto, ui.over, ui.pause));
  ui.sheet = h('div', {class: 'sheet', hidden: true});
  $('room').replaceChildren(h('div', {class: 'main'}, ui.lobby, ui.game, ui.sheet), ui.rail);
  $('room').classList.toggle('pure', pure);
  addEventListener('keydown', e => { if (e.key === 'Tab' && !e.shiftKey && solo() && !ui.side.hidden && !(/INPUT|TEXTAREA/.test(e.target.tagName) && e.target.value)) { e.preventDefault(); switchSide(); } });
  addEventListener('keydown', e => { if (e.code !== 'KeyK' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || registry.get(sh.game?.id)?.typing) return; kiss(); }, true);
  setLayout(); filter(); trackMouse();
}
function setLayout() {
  $('room').dataset.layout = layout; Object.assign(ui.rail.style, {left: '', top: '', right: '', bottom: '', width: '', height: ''});
}
function dragRail() {
  let d = null;
  ui.rail.addEventListener('pointerdown', e => { if (layout !== 'float' || e.target.closest('button')) return; const r = ui.rail.getBoundingClientRect(); if (e.clientX > r.right - 22 && e.clientY > r.bottom - 22) return; d = {x: e.clientX - r.left, y: e.clientY - r.top}; ui.rail.setPointerCapture(e.pointerId); });
  ui.rail.addEventListener('pointermove', e => { if (!d) return; const w = ui.rail.offsetWidth, H = ui.rail.offsetHeight; Object.assign(ui.rail.style, {left: Math.max(0, Math.min(innerWidth - w, e.clientX - d.x)) + 'px', top: Math.max(0, Math.min(innerHeight - H, e.clientY - d.y)) + 'px', right: 'auto', bottom: 'auto'}); });
  for (const n of ['pointerup', 'pointercancel']) ui.rail.addEventListener(n, () => { d = null; });
}
function filter() {
  let n = 0; const rec = sh.recent;
  for (const g of GAMES) {
    const inCat = cat === 'all' || (cat === 'fav' ? favs.includes(g.id) : cat === 'recent' ? rec.includes(g.id) : cat === 'orig' ? g.original : g.cats.includes(cat));
    const ok = inCat && (!query || (g.title + ' ' + g.blurb).toLowerCase().includes(query)), el = ui.cards[g.id]; el.hidden = !ok; n += ok;
    el.style.order = cat === 'recent' ? rec.indexOf(g.id) : ''; const f = el.querySelector('.fav'); f.classList.toggle('on', favs.includes(g.id)); f.setAttribute('aria-pressed', favs.includes(g.id));
  }
  for (const b of ui.tabs.children) b.classList.toggle('on', b.dataset.id === cat);
  ui.empty.hidden = n > 0; ui.empty.textContent = query ? 'No game by that name.' : cat === 'fav' ? 'Press the heart on a game to keep it here.' : 'Games you play together will show up here.';
}

// ---------- drawing the shared state ----------
let turnKey = '', soloPeek = null, sheetKey = '', overKey = '', recKey = '';
function localPeek(id) { soloPeek = id; paint(); }
function paintMedia() {
  const s = mySeat(), set = (el, name, cam, mic, seat) => { el.classList.toggle('nocam', !cam); el.classList.toggle('nomic', !mic); el.querySelector('b').textContent = name; el.querySelector('.off span').textContent = (name || '?')[0].toUpperCase(); el.style.setProperty('--c', COLORS[seat]); };
  set(ui.tS, me + ' (you)', media.cam, media.mic, s); set(ui.tO, partner ? partner.name : 'Waiting…', partner?.cam, partner ? partner.mic : true, 1 - s);
  ui.bCam.classList.toggle('no', !media.cam); ui.bMic.classList.toggle('no', !media.mic); ui.bSnd.classList.toggle('no', !sound.on);
  ui.bCam.title = media.cam ? 'Turn camera off' : 'Turn camera on'; ui.bMic.title = media.mic ? 'Mute' : 'Unmute'; ui.bSnd.title = sound.on ? 'Turn game sounds off' : 'Turn game sounds on';
}
let mediaKey = '';
function paint() {
  const both = online(), g = sh.game, s = mySeat(), ps = playSeat(), can = canSolo();
  const mk = [s, partner?.name, partner?.cam, partner?.mic, media.cam, media.mic].join(); if (mk !== mediaKey) { mediaKey = mk; paintMedia(); }
  document.documentElement.style.setProperty('--them', COLORS[1 - ps]);
  ui.side.hidden = !solo() || registry.get(g?.id)?.single; const st = 'Play as ' + sh.names[1 - ps]; if (ui.side.textContent !== st) ui.side.textContent = st;
  for (const b of ui.mice) { b.hidden = !both; const on = miceOn(), k = on + '|' + theirName(); if (b.k !== k) { b.k = k; b.classList.toggle('no', !on); b.firstChild.innerHTML = icon(on ? 'mouse' : 'nomouse'); b.children[1].textContent = on ? 'Mice on' : 'Mice off'; b.title = on ? 'You can see each other\'s mice. Click to hide both.' : 'Both mice are hidden. Click to show them.'; b.setAttribute('aria-pressed', on); } }
  if (both && lastMice !== null && lastMice !== miceOn()) toast(miceOn() ? 'You can see each other\'s mice again.' : 'Both mice are hidden now.'); lastMice = both ? miceOn() : null;
  for (const b of ui.kiss) { const n = String(sh.kisses || ''); if (b.lastChild.textContent !== n) b.lastChild.textContent = n; }
  ui.invite.hidden = both; const inGame = !!g; if (ui.game.hidden === inGame) { ui.game.hidden = !inGame; ui.lobby.hidden = inGame; }
  const [a, b] = sh.score.w, names = sh.names, sc = `${a}|${b}|${sh.score.team}|${names}|${both}`;
  if (ui.sc !== sc) { ui.sc = sc; for (const el of [ui.score, ui.gscore]) el.replaceChildren(...[0, 1].map(i => h('span', {style: {'--c': COLORS[i]}}, names[i] || '…', h('b', {}, sh.score.w[i]))), h('span', {style: {'--c': '#f2b35b'}}, 'Together', h('b', {}, sh.score.team))); }
  const rk = sh.recent.join(); if (rk !== recKey) { recKey = rk; filter(); }
  // game sheet, open on both screens
  const pk = both ? (g ? null : sh.peek) : g ? null : soloPeek, key = pk + '|' + both + can + '|' + (sh.saves[pk] ? 1 : 0);
  if (key !== sheetKey) {
    sheetKey = key; const G = registry.get(pk); ui.sheet.hidden = !G;
    if (G) { const close = () => { soloPeek = null; both ? command({c: 'peek', id: null}) : paint(); }; const play = h('button', {class: 'btn primary big', 'data-cur': 'play', disabled: !both && !can, onclick: () => command({c: 'start', id: pk})}, sh.saves[pk] ? 'Carry on' : 'Play');
      ui.sheet.replaceChildren(h('div', {class: 'back', onclick: close}), h('div', {class: 'panel', role: 'dialog', 'aria-label': G.title, 'data-cur': 'panel'}, h('div', {class: 'pic', html: cover(pk)}), h('div', {class: 'body'}, h('h2', {}, G.title), h('p', {}, G.how), h('p', {class: 'small'}, both ? 'You can both see this. Either of you can start.' : !can ? 'Getting the room ready…' : G.single ? 'You can play this one by yourself.' : pure ? 'You play both sides. Switch with the button at the top, or Tab.' : 'You can play both sides until your partner joins. Switch with the button at the top, or Tab.'), h('div', {class: 'row'}, play, h('button', {class: 'btn', 'data-cur': 'close', onclick: close}, 'Keep looking'))))); }
  }
  if (g) paintGame(g, ps, both || solo()); else if (viewN !== null || mounting) unmount();
}
function unmount() { try { view?.destroy?.(); } catch (e) { console.error(e); } view = null; viewN = null; mounting = null; signalFn = null; ui.stage.replaceChildren(); ui.over.hidden = true; ui.howto.hidden = true; overKey = ''; }
async function paintGame(g, seat, live) {
  const key = g.n + ':' + seat, G = registry.get(g.id);
  ui.pause.hidden = live; if (!live) { const can = canSolo(), m = `${theirName()} is not here. Everything is saved, and the game picks up when they are back.`; if (ui.pause.m !== m + can) { ui.pause.m = m + can; ui.pause.replaceChildren(h('div', {class: 'card2'}, h('p', {}, m), can ? h('div', {class: 'row'}, h('button', {class: 'btn primary', onclick: goSolo}, 'Carry on alone'), h('button', {class: 'btn', onclick: () => command({c: 'lobby'})}, 'Back to the lobby')) : null)); } }
  if (mounting !== key) {
    unmount(); mounting = key; ui.title.textContent = G.title; ui.howto.textContent = G.how; ui.again.textContent = G.persistent ? 'Start over' : 'Restart';
    ui.stage.replaceChildren(h('p', {class: 'loading'}, 'Setting the table…'));
    let mod; try { mod = await registry.load(g.id); } catch { if (mounting === key) { ui.stage.replaceChildren(h('p', {class: 'loading'}, 'This game could not be loaded. Go back to the lobby and try again.')); } return; }
    if (mounting !== key || !sh.game) return;
    ui.stage.replaceChildren(); viewN = g.n; const n = g.n;
    if (!store.getItem('nook:how:' + g.id)) { store.setItem('nook:how:' + g.id, 1); ui.howto.hidden = false; }
    view = mod.mount(ui.stage, {seat, names: sh.names, colors: COLORS, send: a => sh.game?.n === n && command({c: 'act', n, a}), sfx: x => sound.play(x), get solo() { return solo(); }, signal: d => net?.send({t: 'sig', n, d}), onSignal: f => { signalFn = f; }}); view.mod = mod;
  }
  if (!view || viewN !== sh.game?.n) return;
  const st = sh.game.state;
  // On your own in a turn-based game, the seat follows the turn.
  const tn = 'white' in st ? (st.turn === 'w' ? st.white : 1 - st.white) : st.turn, tk = g.n + ':' + tn;
  if (solo() && !('artist' in st) && !st.over && (tn === 0 || tn === 1) && tk !== turnKey) { turnKey = tk; if (tn !== seat) setTimeout(() => { if (turnKey === tk && sh.game?.n === g.n && !sh.game.state.over) switchSide(tn); }, 900); }
  try { view.update?.(st); } catch (e) { console.error(e); }
  const line = st.over ? '' : view.mod.status?.(st, seat, sh.names) || ''; if (ui.status.textContent !== line) ui.status.textContent = line;
  const ok = st.over ? key + JSON.stringify(st.over) : ''; if (ok === overKey) return; overKey = ok; ui.over.hidden = true;
  if (st.over) setTimeout(() => {
    if (overKey !== ok) return; const w = st.over.winner, won = w === seat || w === 'team';
    ui.over.replaceChildren(h('div', {class: 'card2', 'data-cur': 'over'}, h('h2', {}, w === 'team' ? 'You did it together' : w === 'lost' ? 'Not this time' : w === 'draw' ? 'A draw' : won ? 'You win' : sh.names[w] + ' wins'), st.over.text ? h('p', {}, st.over.text) : null, h('div', {class: 'row'}, h('button', {class: 'btn primary', 'data-cur': 'rematch', onclick: () => command({c: 'again'})}, w === 'lost' ? 'Try again' : w === 'team' ? 'Play again' : 'Rematch'), h('button', {class: 'btn', 'data-cur': 'tolobby', onclick: () => command({c: 'lobby'})}, 'Back to the lobby'), h('button', {class: 'btn', onclick: () => { ui.over.hidden = true; }}, 'Look at the board'))));
    ui.over.hidden = false; sound.play(won ? 'win' : w === 'draw' ? 'pop' : 'bad'); if (won) confetti();
  }, 900);
}

// ---------- kisses ----------
const LIPS = '<svg viewBox="0 0 64 44" aria-hidden="true"><path d="M2 20C12 8 20 2 26 3c3 .4 4.500 2 6 3.500C33.500 5 35 3.400 38 3c6-1 14 5 24 17-9 13-19 21-30 21S11 33 2 20Z" fill="#e2445c"/><path d="M2 20c10 1 16-3 23-3 3 0 5 1.500 7 1.500s4-1.500 7-1.500c7 0 13 4 23 3-10 5-17 7-23 7-3 0-5-1-7-1s-4 1-7 1c-6 0-13-2-23-7Z" fill="#8e1f35"/><path d="M14 13c4-4 8-6 11-6M40 34c4-1 8-3 11-6" stroke="#ff9aa8" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
let kissAt = [-1e9, -1e9], padWas = false; // [mine, theirs]
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function kiss() {
  const now = performance.now(); if (now - kissAt[0] < 550) return; kissAt[0] = now;
  if (online()) { net.send({t: 'kiss'}); command({c: 'kiss'}); }
  else if (pure) toast('A good practice kiss. Open a room to send a real one.');
  else { const n = (+store.getItem('nook:kept:' + code) || 0) + 1; store.setItem('nook:kept:' + code, n); toast(`${n === 1 ? 'One kiss' : n + ' kisses'} saved. ${sh.names[1 - mySeat()] || 'Your partner'} gets ${n === 1 ? 'it' : 'them'} on arrival.`); }
  kissFx(true);
}
function gotKiss(n) {
  if (!partner) return; const now = performance.now(); if (now - kissAt[1] < 300) return; kissAt[1] = now; kissFx(false);
  if (Number.isInteger(n) && n > 1) toast(`${partner.name} saved ${n} kisses for you.`); else if (Number.isInteger(n)) toast(`${partner.name} saved a kiss for you.`);
}
// A pair of lips flies from one camera to the other and leaves a mark. Two kisses at once bring the two pictures together.
function kissFx(mine) {
  const seen = el => { const r = el.getBoundingClientRect(); return r.width > 20 ? r : null; }, A = seen(mine ? ui.tS : ui.tO), B = seen(mine ? ui.tO : ui.tS), W = innerWidth, H = innerHeight;
  const from = A ? [A.x + A.width / 2, A.y + A.height * .6] : mine ? [W / 2, H + 40] : [W / 2, -40], to = B ? [B.x + B.width / 2, B.y + B.height * .5] : [W / 2, H * .42], size = Math.min(150, W * .3);
  try { view?.kiss?.(mine ? playSeat() : 1 - playSeat()); } catch (e) { console.error(e); }
  if (online() && Math.abs(kissAt[0] - kissAt[1]) < 2600) { kissAt = [-1e9, performance.now()]; return together(); }
  const mid = [Math.max(size, Math.min(W * .52, Math.min(from[0], to[0]) - W * .22)), (from[1] + to[1]) / 2], el = h('div', {class: 'lips', style: {width: size + 'px'}, html: LIPS}); $('fx').append(el); const at = (p, s, r) => `translate(${p[0] - size / 2}px,${p[1] - size * .35}px) scale(${s}) rotate(${r}deg)`;
  const flight = calm() ? [{transform: at(to, .8, 0), opacity: 0}, {transform: at(to, .8, 0), opacity: 1}, {transform: at(to, .8, 0), opacity: 0}] : [{transform: at(from, .15, -20), opacity: 0}, {transform: at(from, .5, -12), opacity: 1, offset: .12}, {transform: at(mid, 1.5, 9), offset: .48, easing: 'ease-in'}, {transform: at(to, .8, -6), opacity: 1, offset: .86}, {transform: at(to, .62, -6), opacity: 0}];
  el.animate(flight, {duration: 1250, easing: 'ease-out'}).onfinish = () => el.remove(); setTimeout(() => sound.kiss(), 420);
  setTimeout(() => { hearts(to[0], to[1], 12); if (B) { const box = mine ? ui.tO : ui.tS, m = h('div', {class: 'mark', html: LIPS, style: {left: 18 + Math.random() * 44 + '%', top: 14 + Math.random() * 40 + '%', rotate: Math.random() * 50 - 25 + 'deg'}}); box.append(m); const L = box.querySelectorAll('.mark'); if (L.length > 6) L[0].remove(); setTimeout(() => m.remove(), 9000); } }, 1050);
}
function hearts(x, y, n) { if (calm()) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = 40 + Math.random() * 110, s = h('span', {class: 'heart', html: '<svg viewBox="0 0 24 24"><path d="M12 21S3 14 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 14 12 21 12 21Z"/></svg>', style: {left: x + 'px', top: y + 'px', color: ['#e2445c', '#ff8fa0', '#f2b35b', '#ef7a5f'][i % 4], width: 14 + Math.random() * 20 + 'px'}}); $('fx').append(s); s.animate([{transform: 'translate(-50%,-50%) scale(.2)', opacity: 1}, {transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 50}px) scale(1) rotate(${Math.random() * 80 - 40}deg)`, opacity: 0}], {duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.15,.7,.3,1)'}).onfinish = () => s.remove(); } }
let kissing = null;
function together() {
  if (kissing) return; const face = (who, cls) => { const src = who.v, v = h('video', {autoplay: true, playsinline: true}); v.muted = true; v.srcObject = src.srcObject; v.play?.().catch(() => {}); return h('div', {class: 'face ' + cls + (who.on ? '' : ' nocam'), style: {'--c': COLORS[who.seat]}}, v, h('span', {}, (who.name || '?')[0].toUpperCase())); };
  const s = mySeat(); kissing = h('div', {class: 'together'}, face({v: ui.self, on: media.cam, seat: s, name: me}, 'a'), face({v: ui.other, on: partner?.cam, seat: 1 - s, name: partner?.name}, 'b'), h('div', {class: 'lips', html: LIPS}), h('p', {}, 'At the very same time')); $('fx').append(kissing);
  setTimeout(() => { sound.kiss(); hearts(innerWidth / 2, innerHeight / 2, 34); }, calm() ? 100 : 900); setTimeout(() => { kissing?.remove(); kissing = null; }, 3300);
}
function padKiss() { const p = readPad(), on = !!p?.b[8]; if (on && !padWas) kiss(); padWas = on; }

// ---------- the other person's cursor ----------
let lastMice = null; const miceOn = () => sh?.mice !== 0;
// Mice hide when they are switched off, and while anybody is making a secret choice.
const quiet = () => { if (!miceOn()) return true; const g = sh?.game; if (!g || viewN !== g.n || !view?.mod?.hush) return false; try { return !!view.mod.hush(g.state, mySeat()); } catch { return false; } };
const cur = {k: null, x: 0, y: 0, px: null, py: null};
function trackMouse() {
  cur.el = h('div', {class: 'cursor', hidden: true}, h('i', {html: '<svg viewBox="0 0 24 24"><path d="M4 2L20 12L12.500 13.500L9 21Z"/></svg>'}), h('b')); $('fx').append(cur.el);
  let last = 0, timer = null, ev = null, still = false;
  const push = () => {
    timer = null; last = performance.now(); if (quiet()) { if (!still) { still = true; net?.send({t: 'c', k: null}); } return; } still = false; if (!ev) return net?.send({t: 'c', k: null});
    const t = ev.target instanceof Element ? ev.target : null;
    if (!t || t.closest('[data-secret]')) return net?.send({t: 'c', k: null});
    const e = t.closest('[data-cur]'); if (!e) return net?.send({t: 'c', k: null});
    const r = e.getBoundingClientRect(); net?.send({t: 'c', k: e.dataset.cur, x: +((ev.clientX - r.left) / r.width).toFixed(4), y: +((ev.clientY - r.top) / r.height).toFixed(4)});
  };
  const queue = e => { ev = e; timer ??= setTimeout(push, Math.max(0, 33 - (performance.now() - last))); };
  addEventListener('pointermove', queue, {passive: true, capture: true}); document.documentElement.addEventListener('pointerleave', () => queue(null));
  addEventListener('pointerdown', e => { if (e.target instanceof Element && !quiet() && !e.target.closest('[data-secret]')) { queue(e); net?.send({t: 'click'}); } }, {passive: true, capture: true});
}
let hot = null;
function drawCursor(dt) {
  const t = cur.k == null || !partner || quiet() ? null : [...document.querySelectorAll(`[data-cur="${CSS.escape(String(cur.k))}"]`)].find(e => e.offsetParent !== null || e.getClientRects().length);
  const card = t?.closest('.card') || null, game = card && !ui.lobby.hidden ? registry.get(card.dataset.cur.slice(2)) : null;
  if (hot !== card) { hot?.classList.remove('hot'); card?.classList.add('hot'); hot = card; }
  const look = game ? `${partner.name} is looking at ${game.title}` : partner && !ui.lobby.hidden ? `${partner.name} is here` : ''; if (ui.look.textContent !== look) ui.look.textContent = look;
  if (net?.online && net.rtt) { const p = net.rtt > 250 ? 'Slow connection' : ''; if (ui.ping.textContent !== p) ui.ping.textContent = p; }
  let show = false;
  if (t) {
    const r = t.getBoundingClientRect(), x = r.left + r.width * cur.x, y = r.top + r.height * cur.y, box = ui.lobby.getBoundingClientRect();
    show = ui.lobby.hidden || !ui.lobby.contains(t) || (y > box.top && y < box.bottom);
    if (show) { const e = cur.px == null ? 1 : Math.min(1, dt * 22); cur.px = (cur.px ?? x) + (x - (cur.px ?? x)) * e; cur.py = (cur.py ?? y) + (y - (cur.py ?? y)) * e; cur.el.style.transform = `translate(${cur.px}px,${cur.py}px)`; }
  }
  if (!show) cur.px = cur.py = null;
  if (cur.el.hidden === show) cur.el.hidden = !show; const nm = cur.el.lastChild; if (partner && nm.textContent !== partner.name) nm.textContent = partner.name;
}
function ripple() { if (cur.px == null) return; const e = h('div', {class: 'ripple', style: {left: cur.px + 'px', top: cur.py + 'px'}}); $('fx').append(e); setTimeout(() => e.remove(), 600); }
function react(e, mine) {
  if (!['❤️', '😂', '😮', '👏', '😘'].includes(e)) return; const r = (mine ? ui.tS : ui.tO).getBoundingClientRect();
  for (let i = 0; i < 5; i++) { const s = h('span', {class: 'float', style: {left: r.left + r.width * (.2 + Math.random() * .6) + 'px', top: r.bottom - 30 + 'px', animationDelay: i * 90 + 'ms'}}, e); $('fx').append(s); setTimeout(() => s.remove(), 2400); }
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  for (let i = 0; i < 60; i++) { const s = h('i', {class: 'conf', style: {left: Math.random() * 100 + 'vw', background: ['#ef7a5f', '#74c0dc', '#f2b35b', '#f6ead4'][i % 4], animationDelay: Math.random() * .7 + 's', '--dx': (Math.random() * 200 - 100) + 'px'}}); $('fx').append(s); setTimeout(() => s.remove(), 4200); }
}
addEventListener('hashchange', () => { const c = hashCode(); if (code ? c && c !== code : true) location.reload(); });
home();
