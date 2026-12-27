// The shared world of a room and its rules. No DOM and no network, so Node can test it.
export const newShared = () => ({rev: 0, seats: {}, names: ['', ''], score: {w: [0, 0], team: 0}, peek: null, game: null, saves: {}, round: 0, recent: [], mice: 1, kisses: 0});

export class Session {
  constructor(shared, registry, rand = Math.random) { this.sh = shared; this.reg = registry; this.rand = rand; this.mod = null; this.modId = null; this.busy = false; this.solo = null; }
  // A person keeps their seat for good; a newcomer takes the one that isn't the host's.
  seat(uid, name, hostUid) {
    const s = this.sh.seats;
    if (s[uid] == null) {
      const used = Object.values(s);
      if (used.length >= 2) for (const k in s) if (k !== hostUid) delete s[k];
      s[uid] = Object.values(s).includes(0) ? 1 : 0;
    }
    this.sh.names[s[uid]] = String(name || 'Player').slice(0, 16);
    return s[uid];
  }
  // `solo` is the seat being played by someone on their own, or null when two people are here.
  ctx() { return {solo: this.solo, rand: this.rand, names: this.sh.names, first: this.sh.round % 2}; }
  async ready() {
    const id = this.sh.game?.id;
    if (id && this.modId !== id) { this.mod = await this.reg.load(id); this.modId = id; const g = this.sh.game; if (g?.id === id && this.mod.fits && !this.mod.fits(g.state)) g.state = this.mod.create(this.ctx()); } // a game left over from an older version starts again
  }
  stash() { const g = this.sh.game; if (g && this.reg.get(g.id)?.persistent) { this.sh.saves[g.id] = g.state; this.touch(); } }
  // Saves can be large: `_v` tells Differ when they really changed.
  touch() { this.sh.saves._v = (this.sh.saves._v || 0) + 1; }
  async start(id, fresh = false) {
    if (!this.reg.get(id) || this.busy) return;
    this.busy = true;
    try {
      const mod = await this.reg.load(id);
      this.stash();
      this.mod = mod; this.modId = id; this.sh.round++;
      const old = this.sh.saves[id], save = fresh || (old && mod.fits && !mod.fits(old)) ? null : old; if (this.sh.saves[id]) { delete this.sh.saves[id]; this.touch(); } // a running game is its own save
      const state = save || mod.create(this.ctx());
      if (save) mod.resume?.(state, this.ctx());
      this.sh.game = {id, n: this.sh.round, state, scored: false};
      this.sh.peek = null;
      this.sh.recent = [id, ...this.sh.recent.filter(x => x !== id)].slice(0, 8);
    } finally { this.busy = false; }
  }
  async cmd(c, seat) {
    if (!c || typeof c !== 'object') return;
    const g = this.sh.game;
    if (c.c === 'act') {
      if (!g || g.n !== c.n || g.state.over || !this.mod || this.modId !== g.id) return;
      if (!c.a || typeof c.a !== 'object') return;
      this.mod.act(g.state, c.a, seat, this.ctx()); this.settle();
    }
    else if (c.c === 'peek' && !g) this.sh.peek = this.reg.get(c.id) ? c.id : null;
    else if (c.c === 'start') await this.start(c.id);
    else if (c.c === 'again' && g) await this.start(g.id, true);
    else if (c.c === 'lobby' && g) { this.stash(); this.sh.game = null; }
    else if (c.c === 'mice') this.sh.mice = c.v ? 1 : 0;
    else if (c.c === 'kiss') this.sh.kisses = (this.sh.kisses || 0) + 1;
    else if (c.c === 'zero') this.sh.score = {w: [0, 0], team: 0};
    else return;
    this.sh.rev++;
  }
  step(dt) {
    const g = this.sh.game;
    if (!g || g.state.over || this.modId !== g.id || !this.mod?.tick) return false;
    this.mod.tick(g.state, dt, this.ctx()); this.settle(); return true;
  }
  settle() {
    const g = this.sh.game, o = g?.state.over;
    if (!o || g.scored) return;
    g.scored = true; if (this.solo !== null) return; // practice doesn't touch the score
    if (o.winner === 0 || o.winner === 1) this.sh.score.w[o.winner]++;
    else if (o.winner === 'team') this.sh.score.team++;
  }
}

// Sends only the top-level keys that changed since last time.
export class Differ {
  constructor() { this.a = {}; this.b = {}; this.n = undefined; }
  static part(last, obj, skip) {
    const set = {}, del = []; let any = false;
    for (const k of Object.keys(obj)) { if (k === skip) continue; const o = obj[k], j = o && o._v !== undefined ? 'v' + o._v : JSON.stringify(o); if (j !== last[k]) { last[k] = j; set[k] = obj[k]; any = true; } }
    for (const k of Object.keys(last)) if (!(k in obj)) { delete last[k]; del.push(k); any = true; }
    return any ? {set, del} : null;
  }
  make(sh) {
    const g = sh.game, n = g ? g.n : null, out = {t: 's', n};
    if (n !== this.n) { this.n = n; this.b = {}; out.game = g; if (g) Differ.part(this.b, g.state); }
    else if (g) { const p = Differ.part(this.b, g.state); if (p) out.g = {...p, scored: g.scored}; }
    const p = Differ.part(this.a, sh, 'game'); if (p) out.sh = p;
    return out.game !== undefined || out.g || out.sh ? out : null;
  }
}
export function applyDiff(sh, m) {
  if (m.sh) { Object.assign(sh, m.sh.set); m.sh.del.forEach(k => delete sh[k]); }
  if (m.game !== undefined) sh.game = m.game;
  else if (m.g && sh.game?.n === m.n) { Object.assign(sh.game.state, m.g.set); m.g.del.forEach(k => delete sh.game.state[k]); sh.game.scored = !!m.g.scored; }
}
