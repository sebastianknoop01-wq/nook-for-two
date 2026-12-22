// Light and geometry for one chunk. 16 bytes a corner: x y z (1/16 block), u v layer flag, sky torch shade.
import {BLOCKS} from './data.js'; import {H, at} from './world.js';
const W = 48, I = (x, y, z) => (y * W + z + 16) * W + x + 16;
const OP = new Uint8Array(256), ATT = new Uint8Array(256); BLOCKS.forEach((b, i) => { if (b) { OP[i] = b.opaque ? 1 : 0; ATT[i] = b.opaque ? 15 : b.att || 0; } });
// normal, u axis, v axis, brightness
const FACES = [[[1, 0, 0], 2, 1, .8, 'side'], [[-1, 0, 0], 2, 1, .8, 'side'], [[0, 1, 0], 0, 2, 1, 'top'], [[0, -1, 0], 0, 2, .55, 'bottom'], [[0, 0, 1], 0, 1, .9, 'side'], [[0, 0, -1], 0, 1, .9, 'side']];
class Out { constructor() { this.n = 0; this.cap = 4096; this.buf = new ArrayBuffer(this.cap * 16); this.view(); } view() { this.s = new Int16Array(this.buf); this.b = new Uint8Array(this.buf); }
  v(x, y, z, u, v, l, f, sky, blk, sh) { if (this.n === this.cap) { const o = this.b; this.cap *= 2; this.buf = new ArrayBuffer(this.cap * 16); this.view(); this.b.set(o); } const i = this.n++ * 16, s = i >> 1, b = this.b; this.s[s] = x; this.s[s + 1] = y; this.s[s + 2] = z; b[i + 8] = u; b[i + 9] = v; b[i + 10] = l; b[i + 11] = f; b[i + 12] = sky; b[i + 13] = blk; b[i + 14] = sh; }
  done() { return this.buf.slice(0, this.n * 16); } }
export function mesh(world, cx, cz) {
  const blk = new Uint8Array(W * W * H), sky = new Uint8Array(W * W * H), lit = new Uint8Array(W * W * H); let maxY = 1;
  for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const d = world.chunk(cx + a, cz + c); for (let y = 0; y < H; y++) for (let z = 0; z < 16; z++) { const s = y << 8 | z << 4; let any = 0; for (let x = 0; x < 16; x++) any |= d[s + x]; if (any) { blk.set(d.subarray(s, s + 16), I(a * 16, y, c * 16 + z)); if (y > maxY) maxY = y; } } }
  const top = Math.min(H - 1, maxY + 1), LAY = W * W, end = (top + 1) * LAY; sky.fill(15, end);
  for (let c = 0; c < LAY; c++) { let l = 15; for (let i = top * LAY + c; i >= 0 && l > 0; i -= LAY) { l = Math.max(0, l - ATT[blk[i]]); sky[i] = l; } }
  const flood = (L, q) => { for (let h = 0; h < q.length; h++) { const i = q[h], l = L[i]; if (l < 2) continue; const x = i % W, z = (i / W | 0) % W; const go = j => { const b = blk[j]; if (OP[b]) return; const v = l - 1 - ATT[b]; if (v > L[j]) { L[j] = v; q.push(j); } }; if (x > 0) go(i - 1); if (x < W - 1) go(i + 1); if (z > 0) go(i - W); if (z < W - 1) go(i + W); if (i >= LAY) go(i - LAY); if (i + LAY < end) go(i + LAY); } };
  let q = []; for (let i = 0; i < end; i++) { const l = sky[i]; if (l < 2) continue; const x = i % W, z = (i / W | 0) % W; if (x > 0 && sky[i - 1] < l - 1 && !OP[blk[i - 1]] || x < W - 1 && sky[i + 1] < l - 1 && !OP[blk[i + 1]] || z > 0 && sky[i - W] < l - 1 && !OP[blk[i - W]] || z < W - 1 && sky[i + W] < l - 1 && !OP[blk[i + W]]) q.push(i); } flood(sky, q);
  q = []; for (let i = 0; i < end; i++) { const b = blk[i]; if (b && BLOCKS[b].light) { lit[i] = BLOCKS[b].light; q.push(i); } } flood(lit, q);
  const S = new Out(), T = new Out(), light = new Uint8Array(256 * H), G = (x, y, z) => y < 0 ? 14 : y >= H ? 0 : blk[I(x, y, z)], SK = (x, y, z) => y < 0 ? 0 : y >= H ? 15 : sky[I(x, y, z)], BL = (x, y, z) => y < 0 || y >= H ? 0 : lit[I(x, y, z)];
  for (let y = 0; y < H; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const i = I(x, y, z); light[at(x, y, z)] = sky[i] << 4 | lit[i]; const id = blk[i]; if (!id) continue; const B = BLOCKS[id];
    if (B.shape === 'cross') { const s = sky[i] * 17, l = Math.max(lit[i], B.light) * 17; for (const [a, b, c, d] of [[2, 2, 14, 14], [2, 14, 14, 2]]) { S.v(x * 16 + a, y * 16, z * 16 + b, 0, 16, B.side, 0, s, l, 235); S.v(x * 16 + c, y * 16, z * 16 + d, 16, 16, B.side, 0, s, l, 235); S.v(x * 16 + c, y * 16 + 16, z * 16 + d, 16, 0, B.side, 1, s, l, 255); S.v(x * 16 + a, y * 16 + 16, z * 16 + b, 0, 0, B.side, 1, s, l, 255); } continue; }
    const O = B.liquid ? T : S, bx = B.box, full = !bx, wet = B.liquid, up = wet && G(x, y + 1, z) !== id;
    for (const [n, ua, va, br, side] of FACES) {
      const nx = x + n[0], ny = y + n[1], nz = z + n[2], o = G(nx, ny, nz); if (full && (OP[o] || o === id && !B.leaf || B.leaf && BLOCKS[o]?.leaf && (x + y + z + n[0] + n[1] + n[2]) % 2)) continue; if (wet && (OP[o] || n[1] < 0)) continue;
      const ax = n[0] ? 0 : n[1] ? 1 : 2, pos = n[ax] > 0, C = [], P = [x, y, z], layer = B[side];
      for (const [cu, cv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const c = [0, 0, 0]; c[ax] = pos ? 1 : 0; c[ua] = cu; c[va] = cv; const p = c.map((v, k) => bx ? bx[v ? k + 3 : k] : v * 16); if (up && c[1]) p[1] = 14; let sk, bl, ao = 3;
        if (full && !wet) { const e = [...n], f = [...n], g = [...n]; e[ua] += cu ? 1 : -1; f[va] += cv ? 1 : -1; g[ua] = e[ua]; g[va] = f[va]; const oe = OP[G(x + e[0], y + e[1], z + e[2])], of = OP[G(x + f[0], y + f[1], z + f[2])], og = OP[G(x + g[0], y + g[1], z + g[2])]; ao = oe && of ? 0 : 3 - oe - of - og; let a = SK(nx, ny, nz), b = BL(nx, ny, nz), k = 1; if (!oe) { a += SK(x + e[0], y + e[1], z + e[2]); b += BL(x + e[0], y + e[1], z + e[2]); k++; } if (!of) { a += SK(x + f[0], y + f[1], z + f[2]); b += BL(x + f[0], y + f[1], z + f[2]); k++; } if (!og && !(oe && of)) { a += SK(x + g[0], y + g[1], z + g[2]); b += BL(x + g[0], y + g[1], z + g[2]); k++; } sk = a / k; bl = b / k; }
        else { sk = Math.max(sky[i], OP[o] ? 0 : SK(nx, ny, nz)); bl = Math.max(lit[i], OP[o] ? 0 : BL(nx, ny, nz)); }
        bl = Math.max(bl, B.light); const u = ax === 0 ? p[2] : p[0], v = ax === 1 ? p[2] : 16 - p[1];
        C.push([P[0] * 16 + p[0], P[1] * 16 + p[1], P[2] * 16 + p[2], u, v, layer, wet ? (up && c[1] ? 2 : 0) : B.leaf ? 3 : 0, sk * 17, bl * 17, 255 * br * [.5, .68, .85, 1][ao], ao]);
      }
      const r = C[0][10] + C[2][10] >= C[1][10] + C[3][10] ? 0 : 1; for (let k = 0; k < 4; k++) { const v = C[(k + r) % 4]; O.v(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], v[9]); }
    }
  }
  return {solid: S.done(), water: T.done(), light};
}
