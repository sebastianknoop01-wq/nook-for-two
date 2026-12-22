// Two slots per room. Slot 0 hosts; slot 1 dials slot 0. The public PeerJS broker only introduces them.
const PREFIX = 'nook42-';
export class Net extends EventTarget {
  constructor(code) { super(); this.code = code; this.slot = null; this.conn = null; this.stream = null; this.call = null; this.last = 0; this.tries = 0; this.dead = false; this.rtt = 0; }
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, {detail})); }
  get online() { return !!this.conn?.open; }
  start(stream) { this.stream = stream; this.claim(0); this.beat = setInterval(() => this.pulse(), 2000); }
  claim(slot) {
    if (this.dead) return;
    const p = this.peer = new Peer(PREFIX + this.code + '-' + slot, {debug: 0});
    let opened = false;
    p.on('open', () => {
      if (opened) return; opened = true;
      this.slot = slot; this.tries = 0; this.emit('slot', slot);
      if (slot === 1) this.dial();
    });
    p.on('error', e => {
      if (e.type === 'unavailable-id' && !opened) {
        p.destroy();
        if (slot === 0) return this.claim(1);
        // Both slots taken: either really full, or our own tab just reloaded and the broker hasn't noticed yet.
        if (++this.tries >= 4) this.emit('full');
        return this.later(() => this.claim(0), 3000);
      }
      if (e.type === 'peer-unavailable') return; // the other person isn't here yet
      if (!opened) { p.destroy(); this.emit('trouble', e.type); return this.later(() => this.claim(slot), 4000); }
    });
    p.on('disconnected', () => { if (!p.destroyed) this.later(() => { if (!p.destroyed && p.disconnected) { try { p.reconnect(); } catch {} } }, 1500); });
    p.on('connection', c => {
      if (this.slot !== 0 || c.peer !== PREFIX + this.code + '-1') return c.close();
      this.adopt(c);
    });
    p.on('call', c => { if (c.peer !== PREFIX + this.code + (this.slot ? '-0' : '-1')) return c.close(); c.answer(this.stream); this.media(c); });
  }
  later(f, ms) { setTimeout(() => this.dead || f(), ms); }
  dial() {
    if (this.dead || this.slot !== 1 || this.online) return;
    if (!this.dialing && !this.peer.disconnected) {
      this.dialing = true;
      const c = this.peer.connect(PREFIX + this.code + '-0', {reliable: true});
      if (c) { this.pending = c; this.adopt(c); }
      this.later(() => { this.dialing = false; if (!c?.open) { c?.close(); } }, 9000);
    }
    this.later(() => this.dial(), 3000);
  }
  adopt(c) {
    c.on('open', () => {
      if (this.conn && this.conn !== c) { const o = this.conn; this.conn = null; o.close(); }
      this.conn = c; this.dialing = false; this.last = Date.now();
      this.emit('up');
      if (this.slot === 1) this.media(this.peer.call(c.peer, this.stream));
    });
    c.on('data', d => {
      if (c !== this.conn) return;
      this.last = Date.now();
      let m; try { m = JSON.parse(d); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'ping') return this.send({t: 'pong', at: m.at});
      if (m.t === 'pong') { this.rtt = Date.now() - m.at; return; }
      this.emit('msg', m);
    });
    c.on('close', () => this.drop(c)); c.on('error', () => this.drop(c));
  }
  drop(c) {
    if (c !== this.conn) return;
    this.conn = null; this.dialing = false; this.call?.close(); this.call = null;
    this.emit('down');
    if (this.slot === 1) this.dial();
  }
  media(call) {
    if (!call) return;
    const old = this.call; this.call = call; if (old && old !== call) old.close();
    call.on('stream', s => this.call === call && this.emit('stream', s));
  }
  // Swap a live track without renegotiating.
  swap(kind, track) {
    for (const s of this.call?.peerConnection?.getSenders() || []) if (s.track?.kind === kind) s.replaceTrack(track).catch(() => {});
  }
  send(m) { if (this.online) { try { this.conn.send(JSON.stringify(m)); } catch {} } }
  pulse() {
    if (!this.conn) return;
    this.send({t: 'ping', at: Date.now()});
    if (Date.now() - this.last > 9000) { const c = this.conn; this.drop(c); try { c.close(); } catch {} }
  }
  stop() { this.dead = true; clearInterval(this.beat); this.peer?.destroy(); }
}
