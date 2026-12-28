// The shapes every animal on the Christmas sled is made of. Feet at the origin, looking along +z, about 0.6 high.
import * as THREE from "three";
import { CLOTH, FUR, GLOSS, facet } from "./paint.js"; 
// A box with every edge and face gently blown up, like something stuffed. Flat things turn into little cushions.
export function soft(w, h, d) { const [a, , c] = [w, h, d].sort((x, y) => y - x), flat = c < 0.036 && a > c * 1.3, big = Math.max(w, h, d), n = big < 0.03 ? 2 : big < 0.08 ? 4 : 7, p = flat ? 3.2 : 4.2, g = new THREE.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, grow = flat ? 1.7 : 1; for (let i = 0; i < P.count; i++) { let [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.tan(v * 0.7854)); const k = 1 / (Math.abs(x) ** p + Math.abs(y) ** p + Math.abs(z) ** p) ** (1 / p); x *= k; y *= k; z *= k; P.setXYZ(i, (x * w * (w === c ? grow : 1)) / 2, (y * h * (h === c ? grow : 1)) / 2, (z * d * (d === c ? grow : 1)) / 2); } return g; }
// Fur and feathers, felt for clothes, and wet shiny eyes. Tiny things are smooth.
export const coat = (h) => (h === INK || h === "#ffffff" || h === GOLD ? GLOSS : h === RED || h === GREEN || h === SNOW || h === "#2f6fb4" || h === "#7a4fb0" ? CLOTH : FUR);
export const SNOW = "#f3f1fb", INK = "#23232e", RED = "#d8323a", GREEN = "#2f8a55", GOLD = "#f2c14a", PINK = "#f09aa6";
export const box = (w, h, d, hue, p, r = [0, 0, 0], o = {}) => facet(soft(w, h, d), hue, { p, r, ...o });
// A box that narrows towards the top.
export const block = (w, h, d, TOP, hue, p, r = [0, 0, 0]) => { const g = soft(w, h, d), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > -1e9) { const top = 1 + (TOP - 1) * (P.getY(i) / h + 0.5); P.setX(i, P.getX(i) * top); P.setZ(i, P.getZ(i) * top); } return facet(g, hue, { p, r }); };
export const ball = (r, hue, p, s = [1, 1, 1]) => facet(new THREE.IcosahedronGeometry(r, r < 0.03 ? 2 : 5), hue, { p, s });
export const both = (f) => [-1, 1].flatMap(f);
export const eyes = (dx, y, z) => both((e) => [box(0.036, 0.052, 0.014, INK, [e * dx, y, z]), box(0.013, 0.016, 0.008, "#ffffff", [e * dx + 0.008, y + 0.013, z + 0.007])]);
// Two stripes of colour round the neck and an end hanging down in front.
export const scarf = (w, d, y, a, b) => [...Array.from({ length: 6 }, (_, i) => box(w / 6 + 0.001, 0.056, d, i % 2 ? a : b, [-w / 2 + (w * (i + 0.5)) / 6, y, 0])), ...[0, 1, 2, 3].map((i) => box(0.066, 0.036, 0.026, i % 2 ? a : b, [0.07, y - 0.044 - i * 0.034, d / 2 + 0.004]))];
export const ear = (e, x, y, r, h, hue, inner, lean = 0.16) => [facet(new THREE.ConeGeometry(r, h, 16, 3), hue, { p: [e * x, y, 0], r: [0, 0.785, -e * lean], s: [1, 1, 0.62] }), facet(new THREE.ConeGeometry(r * 0.56, h * 0.66, 16, 3), inner, { p: [e * x, y - h * 0.08, r * 0.36], r: [0, 0.785, -e * lean], s: [1, 1, 0.5] })];
export const hat = (y, hue, trim, w = 0.2) => [box(w, 0.045, w * 0.9, trim, [0, y, 0]), block(w * 0.86, 0.09, w * 0.78, 0.62, hue, [0.004, y + 0.062, 0]), block(w * 0.5, 0.07, w * 0.45, 0.45, hue, [w * 0.17, y + 0.122, 0], [0, 0, -0.75]), ball(0.034, trim, [w * 0.44, y + 0.126, 0])];

export const cone = (r, h, hue, p, rot = [0, 0, 0], s = [1, 1, 1], n = 4) => facet(new THREE.ConeGeometry(r, h, 12, 3), hue, { p, r: rot, s });
// A box that narrows towards the front: snouts and beaks. w across, h high, d long.
export const wedge = (w, h, d, TIP, hue, p, r = [0, 0, 0]) => { const g = soft(w, h, d), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) > -1e9) { const tip = 1 + (TIP - 1) * (P.getZ(i) / d + 0.5); P.setX(i, P.getX(i) * tip); P.setY(i, P.getY(i) * tip); } return facet(g, hue, { p, r }); };
// A ring of colour round a block (same numbers as the block, whose middle is at height cy), from height y0 to y1.
export const ring = (w, h, d, top, cy, y0, y1, hue, more = 0.005) => { const k = (y) => 1 + (top - 1) * ((y - cy + h / 2) / h), a = w * k(y0) + 2 * more, b = w * k(y1) + 2 * more; return block(a, y1 - y0, d * k(y0) + 2 * more, b / a, hue, [0, (y0 + y1) / 2, 0]); };
export const feet = (hue, x = 0.068, w = 0.085, d = 0.125, h = 0.045, z = 0.045) => both((e) => box(w, h, d, hue, [e * x, h / 2, z]));
export const arms = (hue, x = 0.12, y = 0.165, z = 0.065, s = [0.052, 0.135, 0.06], r = [-0.35, 0.12]) => both((e) => box(...s, hue, [e * x, y, z], [r[0], 0, e * r[1]]));
// Eyes on dark fur need some white round them.
export const bright = (x, y, z, w = 0.05, h = 0.056, white = "#ffffff") => both((e) => [box(w, h, 0.012, white, [e * x, y, z]), box(w * 0.66, h * 0.74, 0.01, INK, [e * x - e * 0.003, y, z + 0.005]), box(w * 0.24, h * 0.24, 0.008, "#ffffff", [e * x + w * 0.1, y + h * 0.13, z + 0.01])]);
export const bow = (y, z, hue, knot = GOLD) => [...both((e) => block(0.08, 0.078, 0.032, 0.5, hue, [e * 0.047, y, z], [0, 0, e * 1.57])), box(0.032, 0.036, 0.038, knot, [0, y, z + 0.003])];
export const collar = (w, d, y, hue) => box(w, 0.045, d, hue, [0, y, 0]);
export const bell = (y, z) => [ball(0.04, GOLD, [0, y, z]), box(0.034, 0.008, 0.01, "#8f6a1c", [0, y - 0.006, z + 0.036])];
// Every animal looks about a little, rocks with the sled and leans into the bends. Returns how far it is off the ground.
export const sway = (o, t, rate, a = 0.035, f = 5) => { o.rotation.set(0, Math.sin(t * 1.3) * 0.12 - rate * 0.25, Math.sin(t * f) * a + rate * 0.12); return Math.abs(Math.sin(t * f)) * 0.012; };
