// Who rides along on the Christmas sled: a different one each run. Everyone stands with their feet at the origin and looks at the rider.
import * as THREE from "three";
import { facet, join } from "./paint.js";
const SNOW = "#f3f1fb", INK = "#23232e", RED = "#d8323a", GREEN = "#2f8a55", GOLD = "#f2c14a", PINK = "#f09aa6";
const box = (w, h, d, hue, p, r = [0, 0, 0], o = {}) => facet(new THREE.BoxGeometry(w, h, d), hue, { p, r, ...o });
// A box that narrows towards the top.
const block = (w, h, d, top, hue, p, r = [0, 0, 0]) => { const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * top); P.setZ(i, P.getZ(i) * top); } return facet(g, hue, { p, r }); };
const ball = (r, hue, p, s = [1, 1, 1]) => facet(new THREE.IcosahedronGeometry(r, 0), hue, { p, s });
const both = (f) => [-1, 1].flatMap(f);
const eyes = (dx, y, z) => both((e) => [box(0.036, 0.052, 0.014, INK, [e * dx, y, z]), box(0.013, 0.016, 0.008, "#ffffff", [e * dx + 0.008, y + 0.013, z + 0.007])]);
// Two stripes of colour round the neck and an end hanging down in front.
const scarf = (w, d, y, a, b) => [...Array.from({ length: 6 }, (_, i) => box(w / 6 + 0.001, 0.056, d, i % 2 ? a : b, [-w / 2 + (w * (i + 0.5)) / 6, y, 0])), ...[0, 1, 2, 3].map((i) => box(0.066, 0.036, 0.026, i % 2 ? a : b, [0.07, y - 0.044 - i * 0.034, d / 2 + 0.004]))];
const ear = (e, x, y, r, h, hue, inner, lean = 0.16) => [facet(new THREE.ConeGeometry(r, h, 4), hue, { p: [e * x, y, 0], r: [0, 0.785, -e * lean], s: [1, 1, 0.62] }), facet(new THREE.ConeGeometry(r * 0.56, h * 0.66, 4), inner, { p: [e * x, y - h * 0.08, r * 0.36], r: [0, 0.785, -e * lean], s: [1, 1, 0.5] })];
const hat = (y, hue, trim, w = 0.2) => [box(w, 0.045, w * 0.9, trim, [0, y, 0]), block(w * 0.86, 0.09, w * 0.78, 0.62, hue, [0.004, y + 0.062, 0]), block(w * 0.5, 0.07, w * 0.45, 0.45, hue, [w * 0.17, y + 0.122, 0], [0, 0, -0.75]), ball(0.034, trim, [w * 0.44, y + 0.126, 0])];

function penguin() {
  const out = [block(0.27, 0.27, 0.22, 0.86, INK, [0, 0.16, 0]), block(0.19, 0.21, 0.02, 0.88, "#f4f4fa", [0, 0.145, 0.108], [-0.05, 0, 0]), block(0.235, 0.17, 0.205, 0.94, INK, [0, 0.375, 0]), box(0.175, 0.105, 0.02, "#f4f4fa", [0, 0.365, 0.1])];
  for (const e of [-1, 1]) out.push(box(0.032, 0.046, 0.014, INK, [e * 0.052, 0.374, 0.108]), box(0.012, 0.014, 0.008, "#ffffff", [e * 0.052 + 0.007, 0.386, 0.115]), box(0.095, 0.034, 0.13, "#f0962a", [e * 0.07, 0.017, 0.06]), box(0.036, 0.19, 0.12, "#2c2c39", [e * 0.152, 0.185, 0], [0, 0, e * 0.24]));
  out.push(facet(new THREE.ConeGeometry(0.036, 0.062, 4), "#f0962a", { p: [0, 0.337, 0.132], r: [Math.PI / 2, 0.785, 0], s: [1.15, 1, 0.8] }));
  for (let i = 0; i < 8; i++) out.push(box(0.0345, 0.052, 0.252, i % 2 ? SNOW : RED, [-0.121 + i * 0.0345, 0.29, 0])); for (let i = 0; i < 4; i++) out.push(box(0.062, 0.035, 0.024, i % 2 ? SNOW : RED, [0.07, 0.25 - i * 0.034, 0.128]));
  out.push(box(0.268, 0.052, 0.238, SNOW, [0, 0.468, 0], [0, 0, 0], { jit: 0.004 }), block(0.225, 0.1, 0.2, 0.62, RED, [0.004, 0.538, 0]), block(0.135, 0.075, 0.12, 0.45, "#c9303a", [0.042, 0.605, 0], [0, 0, -0.75]), facet(new THREE.IcosahedronGeometry(0.038, 0), SNOW, { p: [0.105, 0.612, 0.005] })); return { body: join(out) };
}
function bunny() {
  const F = "#c9a07c", L = "#f7ece0", body = [block(0.25, 0.23, 0.21, 0.8, F, [0, 0.14, 0]), block(0.165, 0.17, 0.02, 0.86, L, [0, 0.125, 0.104], [-0.06, 0, 0]), block(0.265, 0.2, 0.22, 0.9, F, [0, 0.37, 0]), box(0.13, 0.075, 0.03, L, [0, 0.322, 0.115]), box(0.036, 0.024, 0.016, PINK, [0, 0.35, 0.134]), box(0.034, 0.03, 0.01, "#ffffff", [0, 0.276, 0.126]), ball(0.062, L, [0, 0.11, -0.125]), ...eyes(0.076, 0.392, 0.11), ...scarf(0.236, 0.235, 0.262, GREEN, SNOW), ...both((e) => [box(0.09, 0.04, 0.16, L, [e * 0.072, 0.02, 0.055]), box(0.05, 0.1, 0.05, F, [e * 0.1, 0.17, 0.1], [-0.5, 0, 0])])];
  const more = both((e) => [block(0.078, 0.25, 0.045, 0.7, F, [e * 0.066, 0.12, 0], [0, 0, -e * 0.13]), block(0.042, 0.18, 0.012, 0.7, PINK, [e * 0.066, 0.115, 0.022], [0, 0, -e * 0.13])]); return { body: join(body), more: join(more), at: [0, 0.455, -0.01] };
}
function fox() {
  const F = "#e8792f", D = "#3a2a2c", L = "#fbf3ea", body = [block(0.235, 0.24, 0.2, 0.8, F, [0, 0.15, 0]), block(0.155, 0.2, 0.02, 0.9, L, [0, 0.14, 0.1], [-0.06, 0, 0]), block(0.285, 0.19, 0.215, 0.82, F, [0, 0.375, 0]), ...both((e) => [box(0.095, 0.085, 0.022, L, [e * 0.085, 0.322, 0.104]), ...ear(e, 0.09, 0.52, 0.078, 0.16, F, D), box(0.075, 0.045, 0.11, D, [e * 0.066, 0.022, 0.04]), box(0.05, 0.13, 0.055, D, [e * 0.118, 0.165, 0.07], [-0.35, 0, e * 0.12])]), block(0.1, 0.075, 0.09, 0.7, L, [0, 0.322, 0.14]), box(0.038, 0.03, 0.022, INK, [0, 0.353, 0.184]), ...eyes(0.07, 0.4, 0.106), ...scarf(0.225, 0.225, 0.268, "#2f6fb4", SNOW)];
  const more = [block(0.1, 0.13, 0.1, 1.35, F, [0, 0.05, 0]), block(0.135, 0.14, 0.13, 1.05, F, [0, 0.175, -0.01]), block(0.14, 0.12, 0.135, 0.25, L, [0, 0.3, -0.01])]; return { body: join(body), more: join(more), at: [-0.12, 0.06, -0.12], rest: 0.55 };
}
function bear() {
  const F = "#f7f6fc", S = "#dcdfee", body = [block(0.31, 0.27, 0.25, 0.84, F, [0, 0.16, 0]), block(0.19, 0.18, 0.02, 0.9, S, [0, 0.145, 0.124], [-0.07, 0, 0]), block(0.3, 0.205, 0.235, 0.88, F, [0, 0.385, 0]), box(0.135, 0.095, 0.06, S, [0, 0.337, 0.13]), box(0.056, 0.038, 0.022, INK, [0, 0.366, 0.162]), ...eyes(0.076, 0.412, 0.116), ...both((e) => [block(0.092, 0.085, 0.06, 0.7, F, [e * 0.112, 0.515, -0.01], [0, 0, -e * 0.3]), block(0.046, 0.044, 0.012, 0.7, PINK, [e * 0.112, 0.512, 0.024], [0, 0, -e * 0.3]), box(0.11, 0.05, 0.15, S, [e * 0.085, 0.025, 0.055]), box(0.07, 0.17, 0.09, F, [e * 0.162, 0.19, 0.045], [-0.3, 0, e * 0.22])]), ...scarf(0.27, 0.26, 0.275, RED, GREEN), box(0.125, 0.045, 0.15, SNOW, [0, 0.507, 0]), block(0.11, 0.085, 0.13, 0.6, GREEN, [0, 0.567, 0]), ball(0.042, SNOW, [0, 0.63, 0])]; return { body: join(body) };
}
function deer() {
  const F = "#9b6845", L = "#e8cda8", H = "#4a3029", A = "#e9cd9f", body = [block(0.235, 0.24, 0.2, 0.8, F, [0, 0.17, 0]), block(0.15, 0.18, 0.02, 0.86, L, [0, 0.16, 0.1], [-0.06, 0, 0]), block(0.235, 0.2, 0.205, 0.86, F, [0, 0.4, 0]), block(0.155, 0.1, 0.1, 0.84, L, [0, 0.345, 0.125]), ball(0.042, "#ee2f33", [0, 0.378, 0.182]), ...eyes(0.072, 0.43, 0.1), ...both((e) => [facet(new THREE.ConeGeometry(0.045, 0.13, 4), F, { p: [e * 0.155, 0.452, -0.01], r: [0, 0, -e * 1.25], s: [1, 1, 0.6] }), box(0.075, 0.055, 0.085, H, [e * 0.066, 0.027, 0.025]), box(0.05, 0.13, 0.055, F, [e * 0.118, 0.18, 0.065], [-0.35, 0, e * 0.12]), box(0.03, 0.16, 0.03, A, [e * 0.085, 0.57, -0.02], [0, 0, -e * 0.32]), box(0.028, 0.1, 0.028, A, [e * 0.145, 0.62, -0.02], [0, 0, -e * 1.05]), box(0.026, 0.085, 0.026, A, [e * 0.095, 0.675, -0.02], [0, 0, e * 0.3])]), box(0.225, 0.05, 0.225, RED, [0, 0.288, 0]), ball(0.04, GOLD, [0, 0.262, 0.125])]; return { body: join(body) };
}
function kitten() {
  const F = "#868ca6", D = "#646a86", L = "#f1f1f8", body = [block(0.225, 0.23, 0.195, 0.8, F, [0, 0.145, 0]), block(0.15, 0.18, 0.02, 0.86, L, [0, 0.13, 0.097], [-0.06, 0, 0]), block(0.285, 0.195, 0.22, 0.9, F, [0, 0.365, 0]), box(0.12, 0.065, 0.028, L, [0, 0.318, 0.115]), box(0.03, 0.022, 0.016, PINK, [0, 0.346, 0.13]), ...both((e) => [box(0.054, 0.066, 0.014, "#8fe0a4", [e * 0.076, 0.384, 0.11]), box(0.03, 0.056, 0.01, INK, [e * 0.076, 0.384, 0.117]), box(0.013, 0.016, 0.008, "#ffffff", [e * 0.076 + 0.008, 0.4, 0.122]), ...ear(e, 0.1, 0.495, 0.066, 0.12, F, PINK), box(0.012, 0.02, 0.13, D, [e * 0.141, 0.385, 0]), box(0.08, 0.042, 0.125, L, [e * 0.064, 0.021, 0.05]), box(0.05, 0.12, 0.055, F, [e * 0.112, 0.16, 0.075], [-0.4, 0, e * 0.12])]), box(0.215, 0.045, 0.215, RED, [0, 0.262, 0]), ...both((e) => block(0.075, 0.075, 0.03, 0.55, RED, [e * 0.045, 0.255, 0.122], [0, 0, e * 1.57])), box(0.032, 0.036, 0.036, GOLD, [0, 0.255, 0.125]), ...hat(0.475, GREEN, SNOW, 0.135)];
  const more = [box(0.05, 0.14, 0.05, F, [0, 0.06, 0]), box(0.048, 0.11, 0.048, D, [0.014, 0.175, 0], [0, 0, -0.25]), box(0.046, 0.09, 0.046, F, [0.05, 0.265, 0], [0, 0, -0.6])]; return { body: join(body), more: join(more), at: [-0.1, 0.06, -0.1], rest: 0.5 };
}
export const PETS = { penguin, bunny, fox, bear, deer, kitten };
// How each of them moves: o is the animal, m the part of it that moves by itself (ears or a tail).
const sway = (o, t, rate, a = 0.035, f = 5) => { o.rotation.set(0, Math.sin(t * 1.3) * 0.12 - rate * 0.25, Math.sin(t * f) * a + rate * 0.12); return Math.abs(Math.sin(t * f)) * 0.012; };
export const MOVE = {
  penguin: (o, m, t, rate) => sway(o, t, rate),
  bunny: (o, m, t, rate, air) => { sway(o, t, rate, 0.02, 3.2); const h = Math.max(0, Math.sin(t * 6.4)); m.rotation.set(air ? -0.55 : 0.12 - h * 0.4, 0, Math.sin(t * 3.2) * 0.06 + rate * 0.3); return h * 0.05; },
  fox: (o, m, t, rate) => { m.rotation.set(-0.15, 0, 0.55 + Math.sin(t * 3.4) * 0.28 + rate * 0.3); return sway(o, t, rate, 0.025, 3.4); },
  bear: (o, m, t, rate) => sway(o, t, rate, 0.075, 2.6),
  deer: (o, m, t, rate) => { const y = sway(o, t, rate, 0.02, 4); o.rotation.x = Math.sin(t * 4) * 0.06; return y; },
  kitten: (o, m, t, rate) => { m.rotation.set(-0.1, 0, 0.5 + Math.sin(t * 2.7) * 0.4 - rate * 0.3); return sway(o, t, rate * 1.6, 0.02, 2.7); },
};
