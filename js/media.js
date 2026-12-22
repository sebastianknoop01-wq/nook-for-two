// The outgoing stream always has one audio and one video track. Placeholders stand in while a device is off,
// so turning the camera off really releases it (the light goes out).
export class Media {
  constructor(onswap) {
    this.onswap = onswap; this.cam = false; this.mic = false; this.busy = {};
    const cv = Object.assign(document.createElement('canvas'), {width: 32, height: 24});
    const g = cv.getContext('2d'); let i = 0;
    this.paint = setInterval(() => { g.fillStyle = i++ % 2 ? '#0c1a15' : '#0d1b16'; g.fillRect(0, 0, 32, 24); }, 1000); g.fillRect(0, 0, 32, 24);
    this.blackV = cv.captureStream(2).getVideoTracks()[0];
    this.ac = new AudioContext();
    this.quiet = this.ac.createMediaStreamDestination().stream.getAudioTracks()[0];
    this.stream = new MediaStream([this.blackV, this.quiet]);
  }
  put(kind, track) {
    for (const t of this.stream.getTracks()) if (t.kind === kind) { this.stream.removeTrack(t); if (t !== this.blackV && t !== this.quiet) t.stop(); }
    this.stream.addTrack(track); this.onswap(kind, track);
  }
  async set(what, on) {
    if (this.busy[what] || this[what] === on) return;
    this.busy[what] = true;
    const kind = what === 'cam' ? 'video' : 'audio';
    try {
      if (on) {
        const s = await navigator.mediaDevices.getUserMedia(what === 'cam' ? {video: {width: {ideal: 640}, height: {ideal: 480}, frameRate: {ideal: 24}}} : {audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}});
        const t = s.getTracks()[0];
        t.onended = () => { this[what] = false; this.put(kind, what === 'cam' ? this.blackV : this.quiet); this.onchange?.(); };
        this.put(kind, t);
      } else this.put(kind, what === 'cam' ? this.blackV : this.quiet);
      this[what] = on;
    } finally { this.busy[what] = false; this.onchange?.(); }
  }
}
// Little sounds, made on the spot.
const TONES = {tap: [[520, .05]], pop: [[380, .05], [620, .06]], good: [[523, .09], [659, .09], [784, .14]], bad: [[300, .12], [220, .18]], win: [[523, .1], [659, .1], [784, .1], [1047, .3]], tick: [[900, .02]]};
export const sound = {on: localStorage.getItem('nook:sound') !== '0', ac: null,
  play(n) {
    if (!this.on || !TONES[n]) return;
    this.ac ??= new AudioContext(); let t = this.ac.currentTime;
    for (const [f, d] of TONES[n]) {
      const o = this.ac.createOscillator(), g = this.ac.createGain();
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + d + .06);
      o.connect(g).connect(this.ac.destination); o.start(t); o.stop(t + d + .08); t += d;
    }
  }
};
