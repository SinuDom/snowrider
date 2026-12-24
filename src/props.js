// Every object in the game, modelled in code. Each prop is one geometry with painted vertex colours.
// Local axes: +y up, -z downhill (away from the player), origin on the snow.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { C } from "./look.js";
import { rng, noise } from "./util.js";

const PI = Math.PI, V = (x, y) => new THREE.Vector2(x, y);
export function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, flat = false, warp } = {}) {
  let g = geo.clone();
  if (warp) { const a = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); warp(v); a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
  const sc = Array.isArray(s) ? s : [s, s, s];
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...sc)));
  if (g.index) g = g.toNonIndexed();
  if (flat) g.computeVertexNormals();
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  if (typeof color === "function") { const a = g.attributes.position; for (let i = 0; i < n; i += 3) { const x = (a.getX(i) + a.getX(i + 1) + a.getX(i + 2)) / 3, y = (a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3, z = (a.getZ(i) + a.getZ(i + 1) + a.getZ(i + 2)) / 3, c = new THREE.Color(color(x, y, z)); for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3); } }
  else { const c = new THREE.Color(color); for (let i = 0; i < n; i++) c.toArray(col, i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}
export const join = (parts) => { const g = mergeGeometries(parts); g.computeBoundingSphere(); return g; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * 0.7)));
const pill = (r, h, n = 10) => new THREE.CapsuleGeometry(r, h, 5, n);
const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
const lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map((q) => V(...q)), n);
const ringG = (r, t, n = 24, arc = PI * 2) => new THREE.TorusGeometry(r, t, 8, n, arc);
const beam = (a, b, r, color, n = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q); return part(cyl(r, r, d.length(), n), color, { p: A.add(B).multiplyScalar(0.5).toArray(), r: [e.x, e.y, e.z] }); };
const wobble = (k, f, seed = 0) => (v) => { const m = 1 + k * noise(v.x * f + seed + v.y * 1.7, v.z * f + v.y * f); v.x *= m; v.z *= m; v.y *= 1 + k * 0.5 * noise(v.z * f + seed, v.x * f); };

/* ---------- trees and rocks ---------- */
// Teardrop firs: one fat drop on a stick, with snow poured over the top.
function drop(h, w, leaf, seed) {
  const k = 0.6, pts = [[0.01, k], [w * 0.62, k + 0.12], [w * 0.95, k + h * 0.12], [w, k + h * 0.24], [w * 0.86, k + h * 0.42], [w * 0.55, k + h * 0.66], [w * 0.24, k + h * 0.86], [0.01, k + h]];
  const cap = [[w * 0.76, k + h * 0.545], [w * 0.80, k + h * 0.52], [w * 0.72, k + h * 0.60], [w * 0.57, k + h * 0.71], [w * 0.29, k + h * 0.89], [0.01, k + h + 0.14]];
  const drip = (v) => { const a = Math.atan2(v.z, v.x), low = 1 - Math.min(1, Math.max(0, (v.y - k - h * 0.5) / (h * 0.2))); v.y -= low * h * 0.07 * (1 + Math.sin(a * 4 + seed) * 0.9); const t = 1 + low * 0.1; v.x *= t; v.z *= t; };
  return join([part(cyl(0.2, 0.34, 2.4, 6), C.brown, { p: [0, 0.15, 0] }), part(lathe(pts.reverse(), 9), leaf, { warp: wobble(0.05, 0.9, seed) }), part(lathe(cap, 9), C.snow, { warp: drip })
  ]);
}
// Stacked mushroom firs: scalloped domes that get smaller.
function domes(tiers, w, leaf, seed) {
  const list = [part(cyl(0.16, 0.38, tiers * 1.35 + 2, 9), C.brown, { p: [0, tiers * 0.68 - 0.3, 0] })];
  for (let i = 0; i < tiers; i++) {
    const r = w * (1 - i / (tiers + 0.7)), y = 0.65 + i * 1.3;
    const scal = (v) => { const a = Math.atan2(v.z, v.x), q = Math.hypot(v.x, v.z) / r; const m = 1 + 0.07 * Math.sin(a * 7 + i + seed) * q; v.x *= m; v.z *= m; };
    list.push(part(lathe([[0.01, 0.12], [r * 0.7, 0.06], [r, 0], [r * 0.98, 0.18], [r * 0.7, 0.72], [r * 0.3, 1.08], [0.01, 1.2]], 14), leaf, { p: [0, y, 0], warp: scal }));
    list.push(part(lathe([[r * 0.83, 0.56], [r * 0.8, 0.66], [r * 0.6, 0.93], [r * 0.3, 1.18], [0.01, 1.3]], 14), C.snow, { p: [0, y, 0], warp: (v) => { const a = Math.atan2(v.z, v.x); if (v.y < 0.7) v.y -= 0.1 + 0.12 * Math.sin(a * 7 + i + seed); } }));
  }
  return join(list);
}
function boulder(r, seed) {
  const g = new THREE.IcosahedronGeometry(r, 1), f = (v) => { const n = v.clone().normalize(), m = 1 + 0.32 * noise(n.x * 1.7 + seed, n.y * 1.7 + n.z * 1.9) + 0.1 * noise(n.x * 5 + seed, n.z * 5 + n.y * 4); v.multiplyScalar(m); v.y = v.y * 0.72 + r * 0.32; };
  const m = join([part(g, (x, y) => (y > r * 0.8 ? C.snow : y > r * 0.3 ? C.stone : C.stoneDark), { warp: f })]); return m;
}

/* ---------- characters ---------- */
export function yetiParts({ sun = false, cap = true } = {}) {
  const fur = (x, y, z) => (noise(x * 5, y * 4 + z * 5) > 0.1 ? C.fur : C.furDark), out = [], R = rng(4);
  out.push(part(lathe([[0.01, -0.02], [0.4, 0], [0.52, 0.2], [0.5, 0.5], [0.4, 0.8], [0.3, 0.98], [0.01, 1.05]], 20), fur));
  out.push(part(ball(0.46, 14), C.red, { p: [0, 0.06, 0], s: [1.02, 0.62, 1.02] }));
  out.push(part(ball(0.4, 18), fur, { p: [0, 1.17, 0], s: [1, 0.95, 0.95] }));
  const tuft = (p, d, l) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize()), e = new THREE.Euler().setFromQuaternion(q); out.push(part(cone(0.075, l, 6), R.chance(0.5) ? C.fur : C.furDark, { p, r: [e.x, e.y, e.z] })); };
  for (let k = 0; k < 6; k++) for (let i = 0; i < 13; i++) { const a = (i + (k % 2) / 2) / 13 * PI * 2, y = 0.12 + k * 0.15, r = [0.5, 0.52, 0.5, 0.45, 0.4, 0.34][k]; tuft([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * 0.55, -1, Math.sin(a) * 0.55], 0.26); }
  for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2; if (Math.sin(a) < 0.45) tuft([Math.cos(a) * 0.39, 1.08, Math.sin(a) * 0.37], [Math.cos(a), -0.8, Math.sin(a)], 0.24); }
  // Face looks along +z.
  out.push(part(ball(0.3, 18), C.skin, { p: [0, 1.15, 0.17], s: [1, 0.86, 0.85] }), part(ball(0.12, 12), "#b8573a", { p: [0, 1.17, 0.44], s: [1.25, 0.9, 0.8] }));
  out.push(part(pill(0.045, 0.2), C.brown, { p: [0, 1.01, 0.41], r: [0, 0, PI / 2], s: [0.55, 1, 0.5] }));
  for (const k of [-1, 1]) {
    if (sun) out.push(part(cyl(0.12, 0.12, 0.05, 18), C.dark, { p: [k * 0.135, 1.27, 0.41], r: [PI / 2, 0, 0] }), part(ringG(0.12, 0.022), C.orange, { p: [k * 0.135, 1.27, 0.43] }));
    else out.push(part(ball(0.085, 12), "#fff8e6", { p: [k * 0.13, 1.28, 0.37] }), part(ball(0.04, 8), C.dark, { p: [k * 0.12, 1.28, 0.445] }));
    out.push(part(pill(0.045, 0.15), C.furDark, { p: [k * 0.14, 1.395, 0.38], r: [0, 0, PI / 2 + k * (sun ? 0.1 : -0.3)] }));
    out.push(part(cone(0.03, 0.1, 8), C.cream, { p: [k * 0.1, 1.05, 0.42] }));
  }
  if (cap) {
    out.push(part(new THREE.SphereGeometry(0.42, 20, 10, 0, PI * 2, 0, PI * 0.5), C.gold, { p: [0, 1.42, -0.09], r: [-0.2, 0, 0], s: [1.06, 0.95, 1.06], warp: (v) => { const a = Math.atan2(v.z, v.x); const m = 1 + 0.045 * Math.sin(a * 10); v.x *= m; v.z *= m; } }), part(ringG(0.43, 0.055, 30), C.orange, { p: [0, 1.43, -0.09], r: [PI / 2 - 0.2, 0, 0] }));
    for (let i = 0; i < 11; i++) { const a = i * 2.4, e = 0.45 + (i % 3) * 0.35, q = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; out.push(part(ball(0.055, 8), C.cream, { p: [q[0] * 0.43, 1.43 + q[1] * 0.39 + q[2] * 0.08, -0.09 + q[2] * 0.42 - q[1] * 0.08] })); }
  }
  return out;
}
export const arm = () => join([part(pill(0.11, 0.42), C.fur, { p: [0, -0.24, 0] }), part(ball(0.13, 10), C.skin, { p: [0, -0.55, 0] }), ...[0, 1, 2, 3, 4, 5].map((i) => part(cone(0.07, 0.24, 6), i % 2 ? C.fur : C.furDark, { p: [Math.cos(i * 1.05) * 0.1, -0.36 + (i % 2) * 0.12, Math.sin(i * 1.05) * 0.1], r: [PI, 0, 0] }))]);
// A big hairy foot, sole towards +y? No: toes point up (+y), sole faces -z (the taps).
export const foot = () => {
  const l = [part(pill(0.13, 0.26, 14), C.fur, { p: [0, 0, 0], s: [1.12, 1, 0.8] }), part(ball(0.12, 12), C.skin, { p: [0, 0.03, -0.055], s: [1, 1.6, 0.6] })];
  const r = [0.062, 0.05, 0.047, 0.044, 0.038];
  r.forEach((q, i) => l.push(part(pill(q, 0.05, 10), C.skin, { p: [-0.115 + i * 0.058, 0.265 - i * i * 0.0065, -0.02], r: [0, 0, 0.16 - i * 0.09] })));
  for (let i = 0; i < 9; i++) l.push(part(cone(0.045, 0.16, 5), i % 2 ? C.fur : C.furDark, { p: [-0.13 + (i % 5) * 0.065, 0.12 - Math.floor(i / 5) * 0.14, 0.09], r: [2.5, 0, 0] }));
  return join(l);
};
export const duck = () => join([
  part(ball(0.13, 16), C.gold, { p: [0, 0.1, 0], s: [1, 0.8, 1.25] }), part(cone(0.07, 0.14, 10), C.gold, { p: [0, 0.16, 0.17], r: [0.9, 0, 0] }), part(ball(0.09, 14), C.gold, { p: [0, 0.25, -0.06] }),
  part(cone(0.045, 0.1, 10), C.orange, { p: [0, 0.235, -0.165], r: [-PI / 2, 0, 0], s: [1.2, 1, 0.55] }), ...[-1, 1].flatMap((k) => [part(ball(0.017, 8), C.dark, { p: [k * 0.05, 0.275, -0.125] }), part(ball(0.06, 10), "#d8942f", { p: [k * 0.12, 0.12, 0.02], s: [0.4, 0.8, 1.4] })])]);

/* ---------- the bathtub ---------- */
export const PIECES = 9;
export const TUBS = [
  { id: "avocado", name: "Avocado", cost: 0, a: "#8c9440", b: "#e6d9a2" },
  { id: "gold", name: "Harvest gold", cost: 40, a: "#dd9a2f", b: "#b93226" },
  { id: "rose", name: "Dusty rose", cost: 100, a: "#d9786f", b: "#f6e8c8" },
  { id: "teal", name: "Pool party", cost: 200, a: "#2f8f83", b: "#e6a63a" },
  { id: "disco", name: "Disco", cost: 400, a: "#c9c2c9", b: "#e79a8b" },
];
// An oval tub swept from a side profile and cut into slices, so it can come apart.
export function tubPiece(i, tub) {
  const prof = [[0.5, 0.03, 1], [0.74, 0.06, 1], [0.87, 0.2, 1], [0.93, 0.36, 2], [0.955, 0.42, 1], [0.99, 0.6, 1], [1.05, 0.655, 0], [1.1, 0.7, 0], [1.08, 0.75, 0], [1.0, 0.765, 0], [0.93, 0.73, 0], [0.9, 0.6, 0], [0.8, 0.22, 0], [0.6, 0.11, 0], [0.5, 0.03, 0]];
  const seg = 5, pos = [], col = [], a0 = (i / PIECES) * PI * 2 - PI / 2 - PI / PIECES, da = (PI * 2) / PIECES, A = new THREE.Color(tub.a), B = new THREE.Color(tub.b), W = new THREE.Color("#f8efda"), K = new THREE.Color();
  const at = (q, k) => { const a = a0 + da * k / seg, [r, y] = q, c = Math.cos(a), s = Math.sin(a), e = 0.82, end = s < 0 ? 1 : 1.0; const lift = 0.09 * Math.pow(Math.abs(s), 3) * Math.max(0, y - 0.35) * 2.2; return [Math.sign(c) * Math.pow(Math.abs(c), e) * r * 0.66, y + 0.2 + lift, Math.sign(s) * Math.pow(Math.abs(s), e) * r * 1.12 * end]; };
  const quad = (p, q, r, s, c) => { for (const v of [p, q, r, p, r, s]) { pos.push(...v); c.toArray(col, col.length); } };
  for (let k = 0; k < seg; k++) for (let j = 0; j < prof.length - 1; j++) {
    const t = prof[j][2]; let c = t === 0 ? W : t === 2 ? B : A;
    if (tub.id === "disco" && t === 1) c = K.copy(A).offsetHSL(noise(i * 5 + k, j * 3) * 0.12, 0.15, noise(i * 9 + k * 4, j * 7) * 0.2);
    quad(at(prof[j], k), at(prof[j + 1], k), at(prof[j + 1], k + 1), at(prof[j], k + 1), c);
  }
  // Broken edges.
  for (const k of [0, seg]) for (let j = 0; j < 6; j++) { const m = prof.length - 2 - j; quad(at(prof[j], k), at(prof[j + 1], k), at(prof[m], k), at(prof[Math.min(prof.length - 1, m + 1)], k), W); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); smoothNormals(g); return g;
}
function smoothNormals(g) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const k = key(i); (m.get(k) || m.set(k, []).get(k)).push(new THREE.Vector3().fromBufferAttribute(n, i)); }
  for (let i = 0; i < p.count; i++) { const own = new THREE.Vector3().fromBufferAttribute(n, i); v.set(0, 0, 0); for (const o of m.get(key(i))) if (o.dot(own) > 0.35) v.add(o); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
}
export const ski = () => {
  const l = [], N = 9; const path = [[0, 1.35], [0, 0.6], [0, -0.2], [0, -1], [0.02, -1.45], [0.09, -1.68], [0.2, -1.83], [0.35, -1.9], [0.46, -1.86]];
  for (let i = 0; i < N - 1; i++) { const [y0, z0] = path[i], [y1, z1] = path[i + 1], d = Math.hypot(y1 - y0, z1 - z0); l.push(part(box(0.2, 0.045, d + 0.03), i > 3 ? C.gold : i % 2 ? C.red : C.orange, { p: [0, (y0 + y1) / 2 + 0.03, (z0 + z1) / 2], r: [Math.atan2(y1 - y0, z0 - z1), 0, 0] })); }
  for (const z of [0.62, -0.62]) l.push(part(ball(0.09, 10), C.gold, { p: [0, 0.1, z] }), part(cyl(0.05, 0.1, 0.22, 10), C.gold, { p: [0, 0.2, z] }));
  return join(l);
};
export const taps = () => join([
  part(cyl(0.05, 0.065, 0.3, 14), C.gold, { p: [0, 0.13, 0] }), part(ringG(0.12, 0.042, 14, PI), C.gold, { p: [0, 0.27, 0.12], r: [0, PI / 2, 0] }), part(cyl(0.05, 0.045, 0.07, 14), C.gold, { p: [0, 0.24, 0.24] }), part(box(0.4, 0.05, 0.1), C.gold, { p: [0, 0.03, 0] }),
  ...[-1, 1].flatMap((k) => [part(cyl(0.035, 0.045, 0.13, 10), C.gold, { p: [k * 0.19, 0.08, 0] }), ...[0, 1].map((i) => part(pill(0.024, 0.13), C.gold, { p: [k * 0.19, 0.17, 0], r: [PI / 2, 0, i * PI / 2 + 0.5] })), part(ball(0.035, 10), k > 0 ? C.teal : C.red, { p: [k * 0.19, 0.195, 0] })])]);
export function foam(seed, n, w, d, h) {
  const R = rng(seed), l = [];
  for (let i = 0; i < n; i++) { const a = R() * PI * 2, q = Math.sqrt(R()), r = R.range(0.07, 0.16) * h; l.push(part(ball(r, 10), R.chance(0.2) ? "#dcefe8" : "#fffaf0", { p: [Math.cos(a) * q * w, R.range(-0.03, 0.04) * h, Math.sin(a) * q * d] })); }
  return join(l);
}

/* ---------- things on the piste ---------- */
const stripes = (n, a, b) => (x, y, z) => (Math.floor(((Math.atan2(z, x) + PI) / (PI * 2)) * n) % 2 ? a : b);
const slat = (w, d, n, a, b, y) => Array.from({ length: n }, (_, i) => part(box(w / n - 0.03, 0.08, d), i % 2 ? a : b, { p: [-w / 2 + (w / n) * (i + 0.5), y, 0] }));
function goat() {
  const wool = "#f1e3c6", l = [part(ball(0.5, 14), wool, { p: [0, 1, 0], s: [0.75, 0.75, 1.15] }), part(ball(0.26, 12), wool, { p: [0, 1.5, -0.62], s: [0.8, 1, 1.15] }), part(ball(0.15, 10), C.pink, { p: [0, 1.42, -0.88], s: [0.9, 0.8, 0.9] }), part(cone(0.09, 0.3, 8), C.cream, { p: [0, 1.2, -0.82], r: [PI, 0, 0] }), part(cyl(0.17, 0.26, 0.5, 10), wool, { p: [0, 1.25, -0.45], r: [-0.6, 0, 0] }), part(ringG(0.23, 0.05, 16), C.red, { p: [0, 1.22, -0.5], r: [0.9, 0, 0] }), part(ball(0.09, 10), C.gold, { p: [0, 1.0, -0.72] }), part(cone(0.07, 0.25, 8), wool, { p: [0, 1.3, 0.6], r: [0.7, 0, 0] })];
  for (const k of [-1, 1]) {
    l.push(part(ringG(0.24, 0.05, 12, 2.4), C.brown, { p: [k * 0.12, 1.66, -0.38], r: [0, PI / 2, 0] }), part(ball(0.035, 8), C.dark, { p: [k * 0.17, 1.55, -0.8] }), part(ball(0.1, 8), wool, { p: [k * 0.28, 1.52, -0.55], s: [1.4, 0.4, 0.7] }));
    for (const z of [-0.32, 0.34]) l.push(part(cyl(0.075, 0.06, 0.7, 8), wool, { p: [k * 0.2, 0.38, z] }), part(cyl(0.075, 0.085, 0.12, 8), C.dark, { p: [k * 0.2, 0.06, z] }));
  }
  return join(l);
}
function chalet(wall, roof, seed) {
  const l = [], w = 6, d = 7, h = 7.2, a = Math.atan2(w / 2 + 0.7, h);
  const tri = new THREE.Shape([V(-w / 2, 0), V(w / 2, 0), V(0, h * 0.94)]);
  l.push(part(new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false }), wall, { p: [0, 0, -d / 2] }));
  for (const k of [-1, 1]) { const L = Math.hypot(w / 2 + 0.7, h); l.push(part(box(0.22, L, d + 1.4), roof, { p: [k * (w / 4 + 0.2), h / 2, 0], r: [0, 0, k * a] }), part(box(0.34, L * 0.97, d + 1.5), C.snow, { p: [k * (w / 4 + 0.42), h / 2 + 0.16, 0], r: [0, 0, k * a] })); }
  for (const z of [-d / 2 - 0.03, d / 2 + 0.03]) { l.push(part(box(1.1, 1.9, 0.1), C.red, { p: [0, 0.95, z] }), part(cyl(0.62, 0.62, 0.1, 20), "#ffd879", { p: [0, 3.9, z], r: [PI / 2, 0, 0] }), part(ringG(0.64, 0.1), C.cream, { p: [0, 3.9, z] })); for (const k of [-1, 1]) l.push(part(box(0.9, 0.9, 0.1), "#ffd879", { p: [k * 1.55, 1.3, z] }), part(box(1.1, 0.14, 0.2), C.cream, { p: [k * 1.55, 0.8, z] })); }
  l.push(part(box(0.7, 2, 0.7), C.stone, { p: [1.3, 6, 1.4] }), part(box(0.9, 0.22, 0.9), C.snow, { p: [1.3, 7.05, 1.4] }));
  return join(l);
}
function pylon() {
  const l = [part(cyl(0.24, 0.4, 9.4, 12), (x, y) => (Math.floor((y + 5) / 0.95) % 2 && y < -0.8 ? C.orange : C.cream), { p: [0, 4.7, 0] }), part(box(5.6, 0.34, 0.4), C.teal, { p: [0, 9.2, 0] }), part(ball(1, 14), C.snow, { s: [1, 0.35, 1] }), part(ball(0.32, 10), C.snow, { p: [0, 9.5, 0], s: [1.6, 0.6, 1.2] })];
  for (const k of [-1, 1]) for (const z of [-0.3, 0.3]) l.push(part(cyl(0.22, 0.22, 0.14, 14), C.dark, { p: [k * 2.5, 9.02, z], r: [0, 0, PI / 2] }));
  // Two tall bands so the pole reads from far away.
  l.push(part(cyl(0.48, 0.5, 1.1, 14), C.red, { p: [0, 0.95, 0] }));
  return join(l);
}
function chair() {
  const l = [beam([0, 7.9, 0], [0, 2.3, 0], 0.06, C.steel), beam([-0.85, 2.3, 0], [0.85, 2.3, 0], 0.06, C.steel), ...[-1, 1].map((k) => beam([k * 0.85, 2.3, 0], [k * 0.85, 0.95, 0], 0.06, C.steel)), part(cyl(0.16, 0.16, 0.3, 12), C.dark, { p: [0, 7.9, 0], r: [PI / 2, 0, 0] })];
  for (let i = 0; i < 6; i++) l.push(part(box(0.25, 0.09, 0.62), i % 2 ? C.orange : C.cream, { p: [-0.75 + i * 0.3, 0.92, 0] }), part(box(0.25, 0.8, 0.09), i % 2 ? C.orange : C.cream, { p: [-0.75 + i * 0.3, 1.38, -0.3], r: [-0.12, 0, 0] }));
  return join(l);
}
function parasol(a, b) {
  const l = [part(cyl(0.05, 0.05, 2.9, 8), C.cream, { p: [0, 1.45, 0] }), part(cyl(0.85, 0.85, 0.08, 20), C.wood, { p: [0, 0.9, 0] }), part(cyl(0.35, 0.45, 0.12, 14), C.stoneDark, { p: [0, 0.08, 0] })];
  l.push(part(new THREE.ConeGeometry(1.75, 0.75, 32, 1, true), stripes(16, a, b), { p: [0, 2.85, 0] }), part(cyl(1.75, 1.72, 0.2, 32, 1), stripes(16, a, b), { p: [0, 2.42, 0] }), part(ball(0.7, 14), C.snow, { p: [0, 3.12, 0], s: [1, 0.3, 1] }));
  l.push(part(cyl(0.09, 0.08, 0.2, 10), C.red, { p: [0.4, 1.04, 0.2] }), part(cyl(0.09, 0.08, 0.2, 10), C.teal, { p: [-0.35, 1.04, -0.15] }), part(ball(0.09, 8), "#fff", { p: [0.4, 1.14, 0.2] }));
  for (const [x, z] of [[1.15, 0.4], [-1.1, -0.5]]) l.push(part(cyl(0.3, 0.3, 0.1, 14), C.orange, { p: [x, 0.55, z] }), part(cyl(0.05, 0.05, 0.55, 6), C.brown, { p: [x, 0.27, z] }));
  return join(l);
}
function lounger(a, b) {
  const l = [];
  for (let i = 0; i < 6; i++) l.push(part(box(0.2, 0.06, 1.35), i % 2 ? a : b, { p: [-0.5 + i * 0.2, 0.52, -0.35], r: [0.08, 0, 0] }), part(box(0.2, 0.06, 1.15), i % 2 ? a : b, { p: [-0.5 + i * 0.2, 0.95, 0.68], r: [-0.95, 0, 0] }));
  for (const k of [-0.65, 0.65]) l.push(beam([k, 0.02, -0.8], [k, 0.75, 0.45], 0.045, C.wood), beam([k, 0.02, 0.8], [k, 0.62, -1], 0.045, C.wood), beam([k, 0.45, 0.2], [k, 1.5, 1.05], 0.045, C.wood));
  const y = yetiParts({ sun: true, cap: false }).map((g) => { g.applyMatrix4(new THREE.Matrix4().makeRotationX(0.62).setPosition(0, 0.62, 0.05).multiply(new THREE.Matrix4().makeRotationY(PI)).multiply(new THREE.Matrix4().makeScale(0.95, 0.95, 0.95))); return g; });
  l.push(...y);
  for (const k of [-1, 1]) l.push(part(pill(0.12, 0.62), C.fur, { p: [k * 0.2, 0.72, -0.5], r: [PI / 2, 0, 0] }), part(ball(0.15, 10), C.skin, { p: [k * 0.2, 0.84, -0.95], s: [0.9, 1.4, 0.6] }), part(pill(0.09, 0.45), C.fur, { p: [k * 0.52, 0.95, 0.35], r: [1.0, 0, k * 0.3] }));
  return join(l);
}
function ramp() {
  const L = 7, W = 5, H = 1.9, l = [], n = 11, f = (t) => H * Math.pow(t, 1.35);
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, z0 = L / 2 - t0 * L, z1 = L / 2 - t1 * L, d = Math.hypot(z1 - z0, f(t1) - f(t0)); l.push(part(box(W, 0.12, d - 0.03), i % 3 === 0 ? C.orange : i % 3 === 1 ? C.gold : C.cream, { p: [0, (f(t0) + f(t1)) / 2 + 0.03, (z0 + z1) / 2], r: [Math.atan2(f(t1) - f(t0), z0 - z1), 0, 0] })); }
  for (const k of [-1, 0, 1]) l.push(beam([k * 2.2, -0.4, -L / 2 + 0.2], [k * 2.2, H - 0.05, -L / 2 + 0.2], 0.1, C.brown), beam([k * 2.2, -0.4, 0], [k * 2.2, f(0.5), 0], 0.1, C.brown));
  l.push(beam([-2.2, 0, -L / 2 + 0.2], [2.2, H - 0.1, -L / 2 + 0.2], 0.07, C.brown));
  for (const k of [-1, 1]) l.push(beam([k * 2.6, 0, -L / 2 + 0.3], [k * 2.6, H + 1.6, -L / 2 + 0.3], 0.05, C.cream), part(box(0.02, 0.45, 0.8), C.red, { p: [k * 2.6, H + 1.3, -L / 2 + 0.7] }));
  return join(l);
}
function hut(a, b) {
  const l = [], w = 2.6, d = 2.4, h = 2.2;
  for (let i = 0; i < 8; i++) for (const z of [-d / 2, d / 2]) l.push(part(box(w / 8 - 0.02, h, 0.09), i % 2 ? a : b, { p: [-w / 2 + (i + 0.5) * w / 8, h / 2 + 0.25, z] }));
  for (let i = 0; i < 7; i++) for (const k of [-1, 1]) l.push(part(box(0.09, h, d / 7 - 0.02), i % 2 ? a : b, { p: [k * w / 2, h / 2 + 0.25, -d / 2 + (i + 0.5) * d / 7] }));
  l.push(part(cyl(1.75, 1.9, 0.18, 4), C.brown, { p: [0, h + 0.33, 0], r: [0, PI / 4, 0] }), part(lathe([[2, 0], [1.9, 0.25], [1.2, 0.55], [0.01, 0.7]], 16), C.snow, { p: [0, h + 0.38, 0], s: [0.92, 1, 0.9] }), part(cyl(0.13, 0.13, 1.1, 10), C.stoneDark, { p: [0.7, h + 1.2, -0.4] }), part(cyl(0.38, 0.38, 0.12, 18), "#ffd879", { p: [0, 1.6, d / 2 + 0.03], r: [PI / 2, 0, 0] }), part(ringG(0.4, 0.06), C.cream, { p: [0, 1.6, d / 2 + 0.08] }));
  for (const k of [-0.8, 0.8]) l.push(part(box(0.24, 0.14, 3.1), C.gold, { p: [k, 0.1, 0] }));
  return join(l);
}
function angler() {
  const l = [...yetiParts({ cap: false }).map((g) => { g.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.45, 0)); return g; })];
  l.push(part(cyl(0.42, 0.42, 0.5, 14), C.wood, { p: [0, 0.27, 0] }), part(cyl(0.34, 0.4, 0.34, 16), C.red, { p: [0, 2.0, 0] }), part(ball(0.13, 10), C.cream, { p: [0, 2.22, 0] }), part(ringG(0.4, 0.07, 20), C.cream, { p: [0, 1.86, 0], r: [PI / 2, 0, 0] }), beam([0.42, 1.15, 0.35], [0.5, 1.95, 1.75], 0.03, C.brown), beam([0.5, 1.95, 1.75], [0.5, 0, 1.8], 0.012, C.cream, 4), part(cyl(0.55, 0.55, 0.04, 20), "#1f5b66", { p: [0.5, 0.03, 1.8] }), part(ringG(0.58, 0.1, 20), C.snow, { p: [0.5, 0.05, 1.8], r: [PI / 2, 0, 0] }));
  for (const k of [-1, 1]) l.push(part(pill(0.1, 0.42), C.fur, { p: [k * 0.42, 1.12, 0.25], r: [1.1, 0, -k * 0.2] }), part(pill(0.13, 0.4), C.fur, { p: [k * 0.22, 0.42, 0.42], r: [PI / 2 - 0.4, 0, 0] }), part(ball(0.14, 10), C.skin, { p: [k * 0.22, 0.18, 0.78], s: [0.9, 0.7, 1.4] }));
  return join(l);
}
function pool() {
  const l = [part(cyl(2, 2, 0.1, 28), C.water, { p: [0, 0.2, 0] }), part(cyl(1.3, 1.3, 0.1, 24), "#7fd0c0", { p: [0.2, 0.215, 0.1] })], R = rng(8);
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, r = R.range(0.36, 0.55); l.push(part(ball(r, 10), i % 3 ? C.stone : C.stoneDark, { p: [Math.cos(a) * 2.15, 0.16, Math.sin(a) * 2.15], s: [1.1, 0.75, 1] }), part(ball(r * 0.75, 8), C.snow, { p: [Math.cos(a) * 2.2, 0.38, Math.sin(a) * 2.2], s: [1, 0.4, 1] })); }
  l.push(...yetiParts({}).map((g) => { g.applyMatrix4(new THREE.Matrix4().makeTranslation(-0.5, -0.45, -0.3)); return g; }), ...yetiParts({ sun: true, cap: false }).map((g) => { g.applyMatrix4(new THREE.Matrix4().makeRotationY(0.6).setPosition(0.75, -0.55, -0.5)); return g; }));
  l.push(part(cyl(0.3, 0.3, 0.05, 14), C.red, { p: [0.2, 0.27, 0.8] }), part(cyl(0.05, 0.05, 0.2, 8), C.gold, { p: [0.2, 0.38, 0.8] }));
  return join(l);
}
const vent = () => join([part(lathe([[2.1, -0.1], [1.7, 0.12], [1.2, 0.22], [0.9, 0.2], [0.75, 0.05]], 24), (x, y, z) => (Math.hypot(x, z) < 1.35 ? C.orange : C.gold), { warp: wobble(0.08, 1.2) }), part(cyl(0.95, 0.95, 0.04, 22), C.water, { p: [0, 0.12, 0] })]);
function snowgun() {
  const l = [part(cyl(0.62, 0.5, 1.5, 20, 1, true), C.orange, { p: [0, 1.7, 0], r: [PI / 2 - 0.35, 0, 0] }), part(cyl(0.48, 0.48, 1.2, 20), C.dark, { p: [0, 1.7, 0], r: [PI / 2 - 0.35, 0, 0] }), part(ringG(0.62, 0.08, 24), C.cream, { p: [0, 1.96, 0.7], r: [-0.35, 0, 0] })];
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; l.push(beam([0, 1.4, 0], [Math.cos(a) * 1, 0, Math.sin(a) * 1], 0.07, C.teal)); }
  return join(l);
}
function radio() { // a pile of lost luggage, with a radio still playing on top
  return join([part(box(1.7, 0.75, 1), C.red, { p: [0, 0.38, 0], r: [0, 0.1, 0] }), part(box(1.4, 0.55, 0.85), C.gold, { p: [0.1, 1.02, 0], r: [0, -0.25, 0] }), part(box(0.95, 0.6, 0.38), C.brown, { p: [0, 1.6, 0], r: [0, 0.2, 0] }), part(cyl(0.2, 0.2, 0.06, 16), C.cream, { p: [-0.22, 1.6, 0.24], r: [PI / 2, 0, 0.2] }), part(box(0.35, 0.16, 0.05), C.cream, { p: [0.24, 1.7, 0.15], r: [0, 0.2, 0] }), part(ringG(0.2, 0.03, 12, PI), C.dark, { p: [0, 1.88, 0] }), ...[-0.5, 0.5].map((k) => part(box(0.12, 0.79, 1.04), C.brown, { p: [k, 0.38, 0], r: [0, 0.1, 0] })), part(ball(0.6, 10), C.snow, { p: [0.4, 0.02, 0.6], s: [1.4, 0.3, 1] })]);
}
function gate() {
  const l = [];
  for (const k of [-1, 1]) { l.push(part(cyl(0.26, 0.32, 6.4, 12), (x, y) => (Math.floor((y + 9) / 0.8) % 2 ? C.orange : C.cream), { p: [k * 9.6, 3, 0] }), part(ball(0.42, 12), C.gold, { p: [k * 9.6, 6.4, 0] }), part(ball(1.1, 12), C.snow, { p: [k * 9.6, 0, 0], s: [1, 0.35, 1] })); }
  l.push(part(box(19.4, 0.22, 0.24), C.brown, { p: [0, 5.9, 0] }), part(box(19.4, 0.22, 0.24), C.brown, { p: [0, 4.15, 0] }));
  for (let i = 0; i < 24; i++) l.push(part(cone(0.3, 0.6, 3), [C.red, C.gold, C.teal, C.cream][i % 4], { p: [-9.2 + i * 0.8, 3.75, 0], r: [PI, PI / 6, 0], s: [1, 1, 0.15] }));
  return join(l);
}
const flag = (c) => join([part(cyl(0.035, 0.035, 2.1, 6), C.cream, { p: [0, 1.05, 0] }), part(new THREE.ExtrudeGeometry(new THREE.Shape([V(0, 0), V(0.95, 0.28), V(0, 0.62)]), { depth: 0.03, bevelEnabled: false }), c, { p: [0, 1.42, 0] }), part(ball(0.2, 8), C.snow, { s: [1, 0.4, 1] })]);
const soap = () => join([part(new THREE.BoxGeometry(0.72, 0.4, 0.46, 6, 4, 4), C.pink, { warp: (v) => { const q = 0.09, m = new THREE.Vector3(Math.max(-0.36 + q, Math.min(0.36 - q, v.x)), Math.max(-0.2 + q, Math.min(0.2 - q, v.y)), Math.max(-0.23 + q, Math.min(0.23 - q, v.z))), d = v.clone().sub(m); if (d.length() > 0) v.copy(m.add(d.normalize().multiplyScalar(q))); } }), part(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), C.cream, { p: [0, 0, 0.23], r: [PI / 2, 0, 0], s: [1.25, 1, 0.7] }), part(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), C.cream, { p: [0, 0, -0.23], r: [PI / 2, 0, 0], s: [1.25, 1, 0.7] }), ...[[0.3, 0.28, 0.1, 0.09], [0.16, 0.33, -0.05, 0.065], [-0.33, -0.18, 0.2, 0.07], [0.4, 0.16, 0.16, 0.055]].map(([x, y, z, r]) => part(ball(r, 10), "#ffffff", { p: [x, y, z] }))]);
function stand() { // spectators on the banks of the big jump
  const l = [], R = rng(5);
  for (let i = 0; i < 4; i++) l.push(part(box(9, 0.3, 1.1), i % 2 ? C.wood : C.brown, { p: [0, 0.6 + i * 0.75, -i * 1.05] }));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) if (R.chance(0.8)) { const x = -3.9 + j * 1.3 + R.range(-0.2, 0.2), c = R.pick([C.red, C.teal, C.gold, C.orange, C.plum]); l.push(...[part(pill(0.36, 0.55), R.chance(0.5) ? C.fur : C.furDark, { p: [x, 1.35 + i * 0.75, -i * 1.05] }), part(ball(0.2, 10), C.skin, { p: [x, 1.72 + i * 0.75, 0.24 - i * 1.05] }), part(ringG(0.32, 0.1, 14), c, { p: [x, 1.4 + i * 0.75, -i * 1.05], r: [PI / 2, 0, 0] }), part(cone(0.3, 0.4, 10), c, { p: [x, 2.15 + i * 0.75, -i * 1.05] })]); }
  for (const k of [-4.2, 4.2]) l.push(beam([k, 0, 0], [k, 5, -3.2], 0.1, C.brown));
  return join(l);
}
const plank = () => join([...Array.from({ length: 9 }, (_, i) => part(box(4.6, 0.16, 1 / 9 - 0.012), i % 2 ? C.wood : "#a86c35", { p: [0, 0, -0.5 + (i + 0.5) / 9] })), ...[-1, 1].map((k) => part(box(0.14, 0.5, 1), C.red, { p: [k * 2.3, 0.2, 0] }))]);

const MAKE = {
  firA: () => drop(5.6, 1.75, C.deep, 1), firB: () => drop(4.4, 1.55, C.teal, 4), firC: () => domes(4, 1.9, C.deep, 0), firD: () => domes(3, 1.7, C.olive, 2), firE: () => drop(3.6, 1.35, C.gold, 7),
  rockA: () => boulder(1.15, 3), rockB: () => boulder(1.6, 12), flagR: () => flag(C.red), flagT: () => flag(C.teal), soap, goat, pylon, chair,
  parasolA: () => parasol(C.orange, C.cream), parasolB: () => parasol(C.teal, C.gold), loungerA: () => lounger(C.red, C.cream), loungerB: () => lounger(C.teal, C.gold), ramp,
  hutA: () => hut(C.red, C.cream), hutB: () => hut(C.teal, C.mint), angler, pool, vent, snowgun, radio, gate, stand, plank,
  chaletA: () => chalet(C.wood, C.brown, 1), chaletB: () => chalet(C.orange, C.deep, 2),
};
const cache = {};
export const geometry = (name) => (cache[name] ||= MAKE[name]());

// One instanced mesh per kind of prop, so a full mountain costs a couple of dozen draw calls.
export class Pools {
  constructor(scene, material) { this.scene = scene; this.material = material; this.map = new Map(); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); }
  pool(kind) {
    let o = this.map.get(kind);
    if (!o) { o = { items: [], dirty: true, mesh: null, cap: 0 }; this.map.set(kind, o); }
    return o;
  }
  add(kind, x, y, z, ry = 0, scale = 1, extra) { const it = { kind, x, y, z, rx: 0, ry, rz: 0, s: scale, sz: null, on: true, ...extra }; const o = this.pool(kind); o.items.push(it); o.dirty = true; return it; }
  touch(it) { this.pool(it.kind).dirty = true; }
  drop(set) { for (const o of this.map.values()) { const n = o.items.length; o.items = o.items.filter((i) => !set.has(i)); if (o.items.length !== n) o.dirty = true; } }
  clear() { for (const o of this.map.values()) { o.items = []; o.dirty = true; } }
  flush() {
    for (const [kind, o] of this.map) {
      if (!o.dirty) continue; o.dirty = false;
      if (o.items.length > o.cap) {
        if (o.mesh) { this.scene.remove(o.mesh); o.mesh.dispose(); }
        o.cap = Math.max(16, o.items.length * 2); o.mesh = new THREE.InstancedMesh(geometry(kind), this.material, o.cap);
        o.mesh.frustumCulled = false; o.mesh.castShadow = o.mesh.receiveShadow = true; o.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(o.mesh);
      }
      if (!o.mesh) continue;
      let n = 0;
      for (const i of o.items) { if (!i.on) continue; this.q.setFromEuler(this.e.set(i.rx, i.ry, i.rz)); this.m.compose(this.p.set(i.x, i.y, i.z), this.q, this.s.set(i.s, i.s, i.sz ?? i.s)); o.mesh.setMatrixAt(n++, this.m); }
      o.mesh.count = n; o.mesh.instanceMatrix.needsUpdate = true; o.mesh.visible = n > 0;
    }
  }
}
