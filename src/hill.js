// The shape of the hill. x = metres right of the middle, s = metres downhill (world z is -s).
import { clamp, lerp, smooth } from "./util.js";
export let WALL = 27; export const CELL = 2.5, WIDE = 27, valley = (w) => { WALL = w; }; // WALL: half the width of the valley, less in a race
export const sections = []; // { a, b, y, drop, run, void: [from, to], floes }
export const LEAN = 0.125;
// The worlds: { a, b, kind }. On the first metres after either end the old and the new are mixed; which of the two something belongs to depends only on where it is.
export const worlds = []; export function worldOf(x, s) { for (const w of worlds) if (s > w.a && s < w.b + 30) { const h = Math.sin(x * 12.9898 + s * 78.233) * 43758.5453, r = h - Math.floor(h); if (s < w.a + 30) return r < (s - w.a) / 30 ? w.kind : null; if (s > w.b) return r > (s - w.b) / 30 ? w.kind : null; return w.kind; } return null; }
// The speed the hill lets you reach, which grows the further you get.
export const pace = (s) => lerp(25, 36, smooth(0, 3500, s));
const noise = (s) => Math.sin(s * 0.131) + Math.sin(s * 0.057 + 2) * 0.8;
export const wallAt = (s, side) => WALL + noise(s + side * 40) * 1.1;
export const sectionAt = (s) => { for (let i = sections.length - 1; i > 0; i--) if (s >= sections[i].a) return sections[i]; return sections[0]; };
let even = false; export const level = (v) => { even = v; }; // level: no slope and no bumps, for the model room
export function profile(s, q = sectionAt(s)) { if (even) return q.y; const t = s - q.a; return q.y - LEAN * t - q.drop * smooth(q.at, q.at + q.run, t); }
// The snow as if there were no holes in it.
export function snow(x, s) { if (even) return profile(s); const a = Math.abs(x); return profile(s) + 2 * smooth(WALL - 11, WALL + 1.5, a) + 0.16 * Math.sin(x * 0.33 + s * 0.11) * Math.min(1, Math.max(0, s / 30)) + (sectionAt(s).shape?.(x, s) || 0); }
// On top of the cliffs, along both sides, runs a shelf wide enough to ride on. It starts EDGE_IN metres past the wall and runs out into open snow, where a line of trees marks how far you can go.
export const EDGE_IN = 1, EDGE_OUT = 17;
export const rim = (s, k) => { const h = 7.6 + Math.sin(s * 0.043 + k * 2) * 2.2 + Math.sin(s * 0.13 + k) * 0.5, { span: e, cave: c } = sectionAt(s); return e ? lerp(h, clamp(h, 7, 8.2), 1 - smooth(9, 26, Math.abs(s - e.s))) : c ? lerp(h, clamp(h, 6.8, 8), smooth(c[0] - 14, c[0] - 2, s) * (1 - smooth(c[1] + 2, c[1] + 14, s))) : h; }; // level with a bridge where one meets it, and low enough in the cave
export const shelf = (x, s) => { const k = x < 0 ? -1 : 1; return profile(s) + rim(s, k) + 0.55 + 0.12 * (Math.abs(x) - wallAt(s, k) - 1.2); };
export const past = (x, s) => Math.abs(x) - wallAt(s, x < 0 ? -1 : 1); // how far outside the valley wall
// The frozen lake: ice from shore to shore, in the middle of its part of the valley. more: how far inside it must be.
export function lakeAt(x, s, more = 0) { const q = sectionAt(s).lake; if (!q || s < q[0] || s > q[1]) return false; const e = Math.min(s - q[0], q[1] - s), k = x < 0 ? -1 : 1; return Math.abs(x) < (WALL - 4.8 + 1.5 * Math.sin(s * 0.11 + k) + Math.sin(s * 0.27 + k * 2)) * Math.sqrt(clamp(e / 22, 0, 1)) - more; }
// The roof of the ice cave, high enough over the cliff tops to ride along them.
export const roof = (x, s) => profile(s) + (sectionAt(s).high || 19.5) + 1.2 * Math.sin(s * 0.09 + x * 0.05) + 0.8 * Math.sin(x * 0.21 + s * 0.04) - 3.6 * smooth(WALL - 4, WALL + EDGE_OUT + 3, Math.abs(x));
export const under = (s) => { const c = sectionAt(s).cave; return !!c && s > c[0] && s < c[1]; };
// The way through up there that is always clear, in metres past the wall.
export const ledgeWay = (s, k) => 8.5 + 3 * Math.sin(s * 0.021 + k * 1.7) + 1.2 * Math.sin(s * 0.05 + k);
export const land = (x, s) => (past(x, s) > EDGE_IN ? shelf(x, s) : snow(x, s)); // snow, up there or down here
export function inside(f, x, s) { let c = false; const p = f.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > s !== p[j][1] > s && x < ((p[j][0] - p[i][0]) * (s - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
// What a sled would actually be standing on. Null over a hole.
export function ground(x, s) { if (past(x, s) > EDGE_IN) return shelf(x, s); const q = sectionAt(s); if (q.void && s > q.void[0] && s < q.void[1]) { let y = null; for (const f of q.floes) if (Math.abs(f.s - s) < f.long + 1 && Math.abs(f.x - x) < f.wide + 1 && inside(f, x, s)) y = Math.max(y ?? -1e9, profile(s, q) + f.up); return y; } return snow(x, s); }

// Bends. Everything is worked out as if the valley ran straight on (x across, s along); a race then bends the whole valley as it is drawn, and turns you the other way as you ride (see ride). The middle line in steps of STEP metres: where it is (X, Z), which way it heads, and how sharply it turns to the right.
export const STEP = 15, FROM = -60, KNOTS = 140, bend = { on: false, at: new Float32Array(KNOTS * 4) };
export function curve(list) { // list: { a, b, turn } with turn in radians, right is positive
  const at = bend.at; let X = 0, Z = -FROM, way = 0; bend.on = !!list; for (let i = 0; i < KNOTS; i++) { const s = FROM + (i + 0.5) * STEP; let k = 0; for (const q of list || []) if (q.turn && s > q.a && s < q.b) { const L = q.b - q.a, r = Math.min(30, L / 3); k += (q.turn / (L - r)) * Math.min(1, (s - q.a) / r, (q.b - s) / r); } at.set([X, Z, way, k], i * 4); const m = way + (k * STEP) / 2, c = STEP * (1 - (k * k * STEP * STEP) / 24); X += Math.sin(m) * c; Z -= Math.cos(m) * c; way += k * STEP; }
}
export const curl = (s) => (bend.on ? bend.at[clamp(Math.floor((s - FROM) / STEP), 0, KNOTS - 1) * 4 + 3] : 0);
export function middle(s) { const i = clamp(Math.floor((s - FROM) / STEP), 0, KNOTS - 1), [X, Z, a, k] = bend.at.subarray(i * 4, i * 4 + 4), t = s - FROM - i * STEP, m = a + (k * t) / 2, c = t * (1 - (k * k * t * t) / 24); return [X + Math.sin(m) * c, Z - Math.cos(m) * c, a + k * t, k]; }
// Where a point is really seen from a camera at s0.
export function warp(p, s0) { if (!bend.on) return p; const [X0, Z0, a0] = middle(s0), [X, Z, a, k] = middle(-p.z), x = k * p.x > 0.8 ? 0.8 / k : p.x, u = X + Math.cos(a) * x - X0, v = Z + Math.sin(a) * x - Z0, c = Math.cos(a0), s = Math.sin(a0); p.x = c * u + s * v; p.z = c * v - s * u - s0; return p; }
