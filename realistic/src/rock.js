// Rocks as frost and time leave them: broken off along flat faces, rough all over, with rounded pillows of snow on top.
import * as THREE from "three";
import { sheet } from "./paint.js";
import { fbm, lerp, rng, smooth } from "./util.js";
// A rock that stands up. rings: [height, half width] from the bottom to the top. a, b: stretched across and along. cuts: how many flat faces.
export function stone({ rings, a = 1, b = 1, seed = 1, n = 36, m = 22, cuts = 9, deep = 0.16, rough = 0.07, snow = 0.62, layer = 1, scale = 0.36, lean = 0, top = true, hue = "#ffffff" }) {
  const R = rng(seed), y0 = rings[0][0], y1 = rings.at(-1)[0], C = Array.from({ length: cuts }, (_, i) => { const t = (i / cuts) * 6.283 + R.range(-0.3, 0.3), e = R.range(-0.35, 0.3); return [Math.cos(t) * Math.cos(e), Math.sin(e), Math.sin(t) * Math.cos(e), R.range(1 - deep * 1.7, 1 - deep * 0.15), R.range(-0.25, 0.25)]; });
  const wide = (y) => { let i = 0; while (i < rings.length - 2 && y > rings[i + 1][0]) i++; const [p, r] = rings[i], [q, s] = rings[i + 1]; return lerp(r, s, smooth(0, 1, (y - p) / Math.max(1e-6, q - p))); }, mid = (y1 - y0) / 2;
  return sheet(n, m + (top ? 5 : 0), (u, v) => {
    const w = v * (m + (top ? 5 : 0)), lid = Math.max(0, w - m) / 5, y = lerp(y0, y1, Math.min(1, w / m)), t = u * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = wide(y), Y = (y - y0 - mid) / Math.max(mid, 0.4); let k = 1; for (const [x, h, z, d, o] of C) { const q = x * c + z * s; if (q > 0.15) k = Math.min(k, (d - h * (Y + o) * 0.5) / q); } k = Math.max(0.62, k); let q = r * k; const g = fbm((c * q * a) / 0.9 + seed, y / 0.8, (s * q * b) / 0.9, 4); q += rough * r * g * 1.5 + rough * 0.6 * Math.sign(g) * Math.abs(fbm(y * 2.4 + seed, t * 0.6, 3, 2)); q *= 1 - lid;
    return [c * q * a + lean * (y - y0), y + (lid ? 0 : 0.06 * fbm(c * 3, s * 3, y * 2 + seed)) - lid * 0.02, s * q * b];
  }, { round: true, flip: true, hue, layer, scale, snow, shade: (x, y) => lerp(0.5, 1, smooth(y0, y0 + 0.9, y)) });
}
// A bed of snow with a soft rounded edge that hangs over a little. Its top is at y in the middle. a, b: half width and half length.
export function snowcap({ a, b, y, thick = 0.3, seed = 1, n = 36, wave = 0.05, dome = 0.0, edge }) {
  const P = [[0.90, -1], [0.985, -0.82], [1.035, -0.55], [1.03, -0.3], [0.99, -0.12], [0.92, -0.035], [0.8, 0], [0.5, 0.0], [0, 0]], e = Math.min(a, b);
  return sheet(n, P.length - 1, (u, v) => { const [r, h] = P[Math.round(v * (P.length - 1))], t = u * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), w = 1 + (wave * fbm(c * 1.6 + seed * 3, s * 1.6, 0, 3) + 0.02 * Math.sin(t * 7 + seed)) * (r > 0.3 ? 1 : 0), k = edge ? edge(t) : 1, low = h === -1 ? 0.3 * fbm(c * 3, s * 3, seed, 2) : 0, in_ = 1 - (1 - r) * Math.min(1, thick * 2.2 / e) * (r > 0.6 ? 1 : 0) - (r > 0.6 ? 0 : 1 - r); return [c * a * in_ * w * k, y + (h + low) * thick + dome * (1 - r * r) * thick, s * b * in_ * w * k]; }, { round: true, flip: true, hue: "snow", layer: 0, scale: 0.5, snow: 1, shade: (x, Y) => (Y < y - thick * 0.75 ? 0.62 : 1) });
}
export const lumpy = (r, seed, { squash = 1, rough = 0.05, n = 26, p = [0, 0, 0], ...o } = {}) => sheet(n, Math.round(n * 0.6), (u, v) => { const t = u * Math.PI * 2, f = v * Math.PI, c = Math.sin(f) * Math.cos(t), s = Math.sin(f) * Math.sin(t), y = -Math.cos(f), k = r * (1 + rough * fbm(c * 2 + seed, y * 2, s * 2, 4)); return [p[0] + c * k, p[1] + y * k * squash, p[2] + s * k]; }, { round: true, flip: true, hue: "snow", layer: 0, scale: 0.5, snow: 1, ...o });
export { THREE };
