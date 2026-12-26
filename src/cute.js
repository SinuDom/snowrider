// Two sleds with a face on the nose, looking back at whoever rides them.
import { LONG, ball, box, bulk, assemble, at, cheeks, cone, disc, eyes, lay, limb, lump, paint, piece, ring, rod, slab, smile, stand } from "./craft.js";
import { Tris } from "./paint.js";
import { rng } from "./util.js";
const SIDES = [-1, 1], two = (f) => SIDES.map(f), flatly = (z) => () => z, spread = (a, b, step) => { const n = Math.round((b - a) / step); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };

// ---- Gingerbread: cookies piped with icing, gumdrops, candy-cane rails and a gingerbread man.
export function ginger() {
  const DO = "#c07b3c", DO2 = "#b87236", EDGE = "#8f5426", ICE = "#fffaf2", GUM = ["#e8404a", "#4fb95a", "#ffc93c", "#9a6be0", "#ff8a3c"], out = [], gum = (s, x, i) => lay([ball(0.082, GUM[i % 5], [0, 0.03, 0], { s: [1, 1.05, 1] }), disc(0.084, 0.04, GUM[i % 5], [0, 0.005, 0], [0, 0, 0], 10)], s, x, 0.085);
  const cuts = [0, 0.5, 1.0, 1.52, 2.08, LONG]; for (let i = 0; i < 5; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]], m = (a + b) / 2, l = [slab(a, b, -0.5, 0.5, -0.02, 0.085, i % 2 ? DO2 : DO, EDGE, EDGE, 0.008)];
    for (const s of spread(a + 0.06, b - 0.06, 0.115)) two((k) => l.push(ball(0.047, ICE, at(s, k * 0.44, 0.092), { s: [1, 0.62, 1.1] })));
    if (i === 0) l.push(gum(m, -0.25, 0), gum(m, 0, 1), gum(m, 0.25, 2)); if (i === 2) l.push(gum(m, -0.25, 3), gum(m, 0, 4), gum(m, 0.25, 0));
    if (i === 1 || i === 3) { const p = Array.from({ length: 9 }, (_, n) => at(m + (n % 2 ? 0.085 : -0.085), -0.34 + n * 0.085, 0.092)); for (let n = 1; n < 9; n++) l.push(rod(p[n - 1], p[n], 0.036, ICE, 0.03)); for (const q of p) l.push(ball(0.024, ICE, q, { d: 0 })); }
    out.push(piece(l, bulk(a, b, -0.5, 0.5, -0.02, 0.1)));
  }
  two((k) => { for (const [a, b] of [[0, 1.4], [1.4, LONG]]) { const l = []; const n = Math.round((b - a) / 0.14); for (let i = 0; i < n; i++) l.push(slab(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, k > 0 ? 0.5 : -0.585, k > 0 ? 0.585 : -0.5, -0.05, 0.12, i % 2 ? "#e2333f" : "#fff6f0", i % 2 ? "#c52a36" : "#f1e2dd", undefined, 0)); out.push(piece(l, bulk(a, b, k > 0 ? 0.5 : -0.585, k > 0 ? 0.585 : -0.5, -0.05, 0.12))); } });
  // The gingerbread man, flat like a cookie, leaning on the nose.
  const T = 0.1, F = T / 2, z = flatly(F), MAN = "#cf8a45", RIM = "#a9682f", back = (g) => paint(g, (x, y, q) => (q < F - 0.012 ? RIM : null)), body = [disc(0.225, T, MAN, [0, 0.33, 0], [Math.PI / 2, 0, 0], 16), disc(0.19, T, MAN, [0, 0, 0], [Math.PI / 2, 0, 0], 14), limb(0.05, 0.06, 0.33, 0.13, 0.085, T, MAN), limb(-0.05, 0.06, -0.33, 0.13, 0.085, T, MAN), limb(0.07, -0.08, 0.16, -0.31, 0.095, T, MAN), limb(-0.07, -0.08, -0.16, -0.31, 0.095, T, MAN)].flat().map(back);
  const pipe = (pts) => pts.slice(1).map((q, i) => rod([...pts[i], F + 0.008], [...q, F + 0.008], 0.026, ICE)), wave = (x0, y0, x1, y1, w) => Array.from({ length: 6 }, (_, i) => { const t = i / 5, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), o = i % 2 ? w : -w; return [x0 + dx * t - (dy / l) * o, y0 + dy * t + (dx / l) * o]; });
  const man = [body, eyes(z, 0.085, 0.365, 0.034), cheeks(z, 0.145, 0.3, 0.036, "#f59a8c"), smile(z, 0.295, 0.17, 0.05, 0.024, ICE), pipe(wave(0.3, 0.05, 0.27, 0.21, 0.014)), pipe(wave(-0.3, 0.05, -0.27, 0.21, 0.014)), pipe(wave(0.06, -0.255, 0.22, -0.215, 0.014)), pipe(wave(-0.06, -0.255, -0.22, -0.215, 0.014)), pipe(wave(-0.12, 0.49, 0.12, 0.49, 0.016)),
    two((k) => [cone(0.062, 0.11, "#e2333f", [k * 0.06, 0.125, F + 0.02], [0, 0, k * 1.57], 4)]), ball(0.034, "#ffc93c", [0, 0.125, F + 0.035]), ball(0.034, "#4fb95a", [0, 0.02, F + 0.008], { s: [1, 1, 0.6] }), ball(0.034, "#e2333f", [0, -0.08, F + 0.008], { s: [1, 1, 0.6] })];
  out.push(piece(stand(man, [0, 0.58, -1.2], -0.24), lump([0, 0.62, -1.21], [0.24, 0.42, 0.05], -0.24))); return assemble(out);
}

// ---- Donut: dough, pink frosting running down the sides, sprinkles, and a donut that smiles.
export function donut() {
  const R = rng(12), DOUGH = "#e0a35c", DOUGH2 = "#c98a45", PINK = "#ff93bd", PINK2 = "#ef7bab", SP = ["#fff27a", "#7ed3f7", "#ffffff", "#93e08a", "#b993f2"], out = [], cuts = [0, 0.6, 1.2, 1.75, LONG];
  const bit = (i) => [box(0.034, 0.03, 0.1, SP[i % 5]), ball(0.017, SP[i % 5], [0, 0, 0.05], { d: 0 }), ball(0.017, SP[i % 5], [0, 0, -0.05], { d: 0 })]; let n = 0;
  for (let i = 0; i < 4; i++) { const [a, b] = [cuts[i], cuts[i + 1]], l = [slab(a, b, -0.52, 0.52, -0.04, 0.06, DOUGH, DOUGH2, DOUGH2, 0), slab(a, b, -0.485, 0.485, 0.055, 0.115, PINK, PINK2, PINK2, 0)], put = [];
    const run = (s, k) => 0.052 - 0.036 * Math.sin(s * 9.3 + k * 1.7) - 0.03 * Math.sin(s * 15.1 + k) - 0.018 * Math.sin(s * 24 - k); two((k) => { const t = new Tris(), n = Math.round((b - a) / 0.045); for (let j = 0; j < n; j++) { const p = a + ((b - a) * j) / n, q = a + ((b - a) * (j + 1)) / n, X = k * 0.545, I = k * 0.47, c = (s, x, u) => at(s, x, u), lp = Math.min(0.09, run(p, k)), lq = Math.min(0.09, run(q, k)); t.quad(c(p, X, lp), c(q, X, lq), c(q, X, 0.095), c(p, X, 0.095), PINK2); t.quad(c(p, X, 0.095), c(q, X, 0.095), c(q, I, 0.118), c(p, I, 0.118), PINK); t.quad(c(p, X, lp), c(q, X, lq), c(q, I, lq + 0.005), c(p, I, lp + 0.005), "#d9668f"); } l.push(t.build()); });
    for (let tries = 0; tries < 200 && put.length < (b - a) * 15; tries++) { const s = R.range(a + 0.08, b - 0.08), x = R.range(-0.4, 0.4); if (i === 0 && s < 0.34 && Math.abs(x) > 0.1) continue; if (i === 3 && s > 2.15) continue; if (put.every((q) => Math.hypot(q[0] - s, q[1] - x) > 0.15)) { put.push([s, x]); l.push(lay(bit(n++), s, x, 0.125, R.range(0, 3))); } }
    out.push(piece(l, bulk(a, b, -0.52, 0.52, -0.04, 0.115))); }
  const make = (big, tube, seg, m, top, topDark) => { const g = ring(big, tube, DOUGH, [0, 0, 0], [0, 0, 0], seg, m); return paint(g, (x, y, z) => { const a = Math.atan2(y, x), w = 0.02 * Math.sin(a * 7) * (tube / 0.15), side = Math.hypot(x, y) - big; return z > tube * 0.12 + w ? (z > tube * 0.6 ? top : topDark) : side > 0 ? DOUGH2 : DOUGH; }); };
  two((k) => out.push(piece(lay([make(0.095, 0.058, 14, 8, k > 0 ? "#8fd8f8" : "#8a5638", k > 0 ? "#79c6ea" : "#7a4a30").rotateX(-Math.PI / 2), [0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.05 + 0.3; return box(0.02, 0.016, 0.055, SP[(i + 1) % 5], [Math.cos(a) * 0.095, 0.057, Math.sin(a) * 0.095], [0, a * 2.3, 0]); })], 0.19, k * 0.3, 0.165), lump([k * 0.3, 0.265, 0.86], [0.13, 0.05, 0.13]))));
  // The big one on the nose.
  const B = 0.295, t = 0.155, z = (x, y) => { const q = Math.hypot(x, y) - B; return Math.sqrt(Math.max(0, t * t - q * q)); }, face = [make(B, t, 26, 12, PINK, PINK2), eyes(z, 0.275, 0.05, 0.05), cheeks(z, 0.275, -0.1, 0.055, "#ff5f93"), smile(z, -0.25, 0.2, 0.06, 0.03)]; for (let i = 0; i < 15; i++) { const a = 0.3 + (i / 14) * (Math.PI - 0.6) + R.range(-0.04, 0.04), r = B + (i % 2 ? 0.075 : -0.06), x = Math.cos(a) * r, y = Math.sin(a) * r; if (y < 0.15) continue; face.push(box(0.03, 0.085, 0.024, SP[i % 5], [x, y, z(x, y) + 0.008], [0, 0, R.range(0, 3)])); }
  out.push(piece(stand(face, [0, 0.62, -1.19], -0.2), [lump([-0.27, 0.62, -1.19], [0.15, 0.3, 0.12], -0.2), lump([0.27, 0.62, -1.19], [0.15, 0.3, 0.12], -0.2), lump([0, 0.9, -1.25], [0.15, 0.13, 0.12], -0.2), lump([0, 0.34, -1.13], [0.15, 0.13, 0.12], -0.2)])); return assemble(out);
}
