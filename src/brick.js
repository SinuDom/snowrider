// The brick sled: red, white and green toy bricks with studs, a wreath and a bow on the inside of the nose. Every brick is its own piece, so that is how it breaks.
import * as THREE from "three";
import { Tris, facet, join, material } from "./paint.js";
import { LONG, PATH, along } from "./plank.js";
const RED = "#d2212b", DARK = "#a3161f", DEEP = "#8a141c", GREEN = "#2f8040", MOSS = "#1d5a2c", WHITE = "#f3f0ea", GREY = "#cfcbd2", GOLD = "#f3b022", AMBER = "#c98512";
const LOW = 0.004, knots = PATH.slice(1).reduce((l, p, i) => [...l, l[i] + Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1])], [0]);
const at = (s, x, up) => (s < 0 ? [x, 0.1 + up, 1.05 - s] : along(s, x, up)); // behind the tail it just goes straight on
// A brick from s to e along the sled, following the curl. Its box is what the physics sees.
function brick(s, e, x0, x1, lo, hi, hue, side = hue) {
  const t = new Tris(), cut = [s + LOW, ...knots.filter((k) => k > s + 0.03 && k < e - 0.03), e - LOW], X = [x0 + LOW, x1 - LOW]; for (let i = 0; i < cut.length - 1; i++) { const [a, b] = [cut[i], cut[i + 1]], q = (n, k, u) => at(n, X[k], u); t.quad(q(a, 0, hi), q(a, 1, hi), q(b, 1, hi), q(b, 0, hi), hue); t.quad(q(a, 0, lo), q(b, 0, lo), q(b, 1, lo), q(a, 1, lo), DEEP); for (const k of [0, 1]) t.quad(q(a, k, lo), q(a, k, hi), q(b, k, hi), q(b, k, lo), side); }
  for (const c of [cut[0], cut.at(-1)]) t.quad(at(c, X[0], lo), at(c, X[1], lo), at(c, X[1], hi), at(c, X[0], hi), side); return t.build();
}
const body = (s, e, x0, x1, lo, hi) => { const m = (lo + hi) / 2, p = at(s, 0, m), q = at(e, 0, m), dz = q[2] - p[2], dy = q[1] - p[1]; return { c: [(x0 + x1) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], h: [(x1 - x0) / 2 - 0.006, (hi - lo) / 2, Math.hypot(dz, dy) / 2 - 0.006], tilt: Math.atan2(dy, -dz) }; };
const stud = (x, y, z, hue, r = 0.046) => facet(new THREE.CylinderGeometry(r, r, 0.032, 10), hue, { p: [x, y + 0.014, z] }), box = (w, h, d, hue, p, r = [0, 0, 0]) => facet(new THREE.BoxGeometry(w, h, d), hue, { p, r });
const studs = (s, xs, up, hue) => xs.map((x) => { const p = at(s, x, up); return stud(...p, hue); });
export function pieces() {
  const out = [], add = (geos, ...boxes) => out.push({ geo: join(geos.flat(Infinity)), boxes });
  const IN = 0.42, OUT = 0.57, row = (s, e, hues, sides, bumps) => hues.forEach((h, i) => { const w = (IN * 2) / 3, a = -IN + i * w, b = a + w; add([brick(s, e, a - LOW, b + LOW, -0.04, 0.045, DEEP), brick(s + 0.004, e - 0.004, a + 0.004, b - 0.004, 0.02, 0.075, h, sides[i]), bumps ? studs((s + e) / 2, [a + w * 0.26, a + w * 0.74], 0.075, h) : []], body(s, e, a, b, -0.04, 0.075)); });
  const six = [-0.45, -0.27, -0.09, 0.09, 0.27, 0.45], plate = (s, e, W, gold, more = []) => { const mid = (s + e) / 2; add([brick(s, e, -W, W, 0.02, 0.135, WHITE, GREY), studs(mid, six.map((x) => (x * W) / 0.57).filter((_, i) => !gold.includes(i)), 0.135, WHITE), gold.map((i) => { const p = at(mid, (six[i] * W) / 0.57, 0.155); return [box(0.15, 0.05, 0.13, GOLD, p), stud(p[0], p[1] + 0.025, p[2], GOLD, 0.04)]; }), more], body(s, e, -W, W, 0.02, 0.135)); };
  // From the tail to the nose.
  plate(0, 0.24, OUT, [1, 4], [-1, 0, 1].map((k) => [box(0.33, 0.11, 0.09, RED, [k * 0.345, 0.125, 1.095]), box(0.33, 0.05, 0.075, DARK, [k * 0.345, 0.05, 1.085])]));
  row(0.24, 0.52, [RED, RED, RED], [DARK, DARK, DARK], true); row(0.52, 0.76, [GREEN, GREEN, GREEN], [MOSS, MOSS, MOSS], true); plate(0.76, 1.0, OUT, [3]);
  row(1.0, 1.32, [RED, RED, RED], [DARK, DARK, DARK], true); plate(1.32, 1.5, IN, []); row(1.5, 1.74, [GREEN, RED, GREEN], [MOSS, DARK, MOSS]);
  add([brick(1.74, 2.2, -IN, IN, -0.03, 0.06, WHITE, GREY)], body(1.74, 2.2, -IN, IN, -0.03, 0.06)); add([brick(2.2, LONG - 0.06, -IN, IN, -0.03, 0.06, WHITE, GREY)], body(2.2, LONG - 0.06, -IN, IN, -0.03, 0.06));
  for (const k of [-1, 1]) {
    const x = (a, b) => (k > 0 ? [a, b] : [-b, -a]), rail = (s, e, hue, side, lid = 0.1, w = OUT) => brick(s, e, ...x(IN, w), -0.05, lid, hue, side), run = (s, e) => brick(s, e, ...x(IN + 0.02, OUT - 0.01), -0.095, -0.05, DARK), on = (s, hue) => studs(s, [k * 0.495], 0.1, hue), B = (s, e) => body(s, e, ...x(IN, OUT), -0.095, 0.1), panel = (s, e) => brick(s, e, ...x(OUT - 0.01, OUT + 0.018), -0.02, 0.07, WHITE);
    add([box(0.17, 0.2, 0.17, WHITE, [k * 0.53, 0.115, 1.15]), stud(k * 0.53, 0.215, 1.15, WHITE, 0.055)], { c: [k * 0.53, 0.115, 1.15], h: [0.085, 0.1, 0.085], tilt: 0 });
    add([rail(0.24, 0.52, RED, DARK), rail(0.52, 0.76, GREEN, MOSS, 0.1, OUT + 0.012), run(0, 0.76), on(0.31, RED), on(0.45, RED), on(0.64, GREEN)], B(0, 0.76));
    add([rail(1.0, 1.34, RED, DARK), panel(1.0, 1.3), run(0.76, 1.34), on(1.09, RED), on(1.25, RED)], B(0.76, 1.34));
    add([rail(1.34, 1.48, GOLD, AMBER, 0.15, OUT + 0.03), run(1.34, 1.74), rail(1.48, 1.62, GREEN, MOSS), rail(1.62, 1.74, GOLD, AMBER, 0.12, OUT + 0.02), studs(1.41, [k * 0.5], 0.15, GOLD)], B(1.34, 1.74));
    add([rail(1.74, 2.2, RED, DARK), panel(1.86, 2.1), run(1.74, 2.2)], B(1.74, 2.2)); add([rail(2.2, LONG - 0.05, RED, DARK), run(2.2, LONG - 0.05)], B(2.2, LONG - 0.05));
    add([box(0.2, 0.2, 0.2, WHITE, [k * 0.51, 0.74, -1.38]), box(0.14, 0.055, 0.14, GOLD, [k * 0.51, 0.865, -1.38]), stud(k * 0.51, 0.89, -1.38, GOLD, 0.045)], { c: [k * 0.51, 0.76, -1.38], h: [0.1, 0.12, 0.1], tilt: 0 });
  }
  add([box(0.82, 0.16, 0.16, RED, [0, 0.74, -1.38]), [-0.34, -0.22, 0.22, 0.34].map((x) => stud(x, 0.82, -1.38, RED))], { c: [0, 0.74, -1.38], h: [0.405, 0.08, 0.08], tilt: 0 });
  // The wreath, square like everything else, leaning on the curl; and the bow over it.
  const C = 0.073, lean = -0.4, M = new THREE.Matrix4().makeRotationX(lean).setPosition(0, 0.44, -1.165), hang = (g) => g.applyMatrix4(M);
  for (const k of [-1, 1]) { const l = []; for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { const far = Math.hypot(c + 0.5, r - 3); if ((c === 0 && (r === 2 || r === 3)) || far > 3.75) continue; l.push(box(C + 0.0005, C + 0.0005, 0.1, (r + c) % 2 ? GREEN : "#2a7539", [k * (c + 0.5) * C, (3 - r) * C, 0])); } l.push(box(0.085, 0.085, 0.05, GOLD, [k * 0.17, 0.02, 0.065])); if (k > 0) l.push(box(0.085, 0.085, 0.05, GOLD, [0, -0.15, 0.065])); add([hang(join(l))], { c: [k * 0.146, 0.44, -1.165], h: [0.135, 0.24, 0.05], tilt: lean }); }
  const BOW = "#ec3a43", bow = [box(0.12, 0.1, 0.1, DARK, [0, 0.72, -1.22]), box(0.12, 0.07, 0.13, BOW, [0, 0.805, -1.215]), box(0.15, 0.17, 0.08, BOW, [0, 0.595, -1.14], [-0.25, 0, 0]), box(0.11, 0.07, 0.07, BOW, [0, 0.49, -1.1], [-0.25, 0, 0])]; for (const k of [-1, 1]) bow.push(box(0.14, 0.2, 0.14, BOW, [k * 0.13, 0.735, -1.21]), box(0.07, 0.14, 0.12, BOW, [k * 0.23, 0.735, -1.21])); add([bow], { c: [0, 0.71, -1.2], h: [0.26, 0.11, 0.07], tilt: 0 });
  return out;
}
export function brickSled() { const all = pieces(); return { plastic: true, kit: { planks: [], bars: [], loose: [], bricks: all }, parts: [new THREE.Mesh(join(all.map((b) => b.geo)), material(THREE.DoubleSide))] }; }
