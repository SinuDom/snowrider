// The shape of the hill. x = metres right of the middle, s = metres downhill (world z is -s).
import { clamp, lerp, smooth } from "./util.js";
export let WALL = 27; export const CELL = 2.5, WIDE = 27, valley = (w) => { WALL = w; }; // WALL: half the width of the valley, less in a race
export const sections = []; // { a, b, y, drop, run, void: [from, to], floes }
export const LEAN = 0.125;
// The speed the hill lets you reach, which grows the further you get.
export const pace = (s) => lerp(25, 36, smooth(0, 3500, s));
const noise = (s) => Math.sin(s * 0.131) + Math.sin(s * 0.057 + 2) * 0.8;
export const wallAt = (s, side) => WALL + noise(s + side * 40) * 1.1;
export const sectionAt = (s) => { for (let i = sections.length - 1; i > 0; i--) if (s >= sections[i].a) return sections[i]; return sections[0]; };
export function profile(s, q = sectionAt(s)) { const t = s - q.a; return q.y - LEAN * t - q.drop * smooth(q.at, q.at + q.run, t); }
// The snow as if there were no holes in it.
export function snow(x, s) { const a = Math.abs(x); return profile(s) + 2 * smooth(WALL - 11, WALL + 1.5, a) + 0.16 * Math.sin(x * 0.33 + s * 0.11) * Math.min(1, Math.max(0, s / 30)); }
// On top of the cliffs, along both sides, runs a shelf wide enough to ride on. It starts EDGE_IN metres past the wall and runs out into open snow, where a line of trees marks how far you can go.
export const EDGE_IN = 1, EDGE_OUT = 17;
export const rim = (s, k) => { const h = 7.6 + Math.sin(s * 0.043 + k * 2) * 2.2 + Math.sin(s * 0.13 + k) * 0.5, e = sectionAt(s).span; return e ? lerp(h, clamp(h, 7, 8.2), 1 - smooth(9, 26, Math.abs(s - e.s))) : h; }; // level with a bridge where one meets it
export const shelf = (x, s) => { const k = x < 0 ? -1 : 1; return profile(s) + rim(s, k) + 0.55 + 0.12 * (Math.abs(x) - wallAt(s, k) - 1.2); };
export const past = (x, s) => Math.abs(x) - wallAt(s, x < 0 ? -1 : 1); // how far outside the valley wall
// The way through up there that is always clear, in metres past the wall.
export const ledgeWay = (s, k) => 8.5 + 3 * Math.sin(s * 0.021 + k * 1.7) + 1.2 * Math.sin(s * 0.05 + k);
export const land = (x, s) => (past(x, s) > EDGE_IN ? shelf(x, s) : snow(x, s)); // snow, up there or down here
export function inside(f, x, s) { let c = false; const p = f.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > s !== p[j][1] > s && x < ((p[j][0] - p[i][0]) * (s - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
// What a sled would actually be standing on. Null over a hole.
export function ground(x, s) { if (past(x, s) > EDGE_IN) return shelf(x, s); const q = sectionAt(s); if (q.void && s > q.void[0] && s < q.void[1]) { let y = null; for (const f of q.floes) if (Math.abs(f.s - s) < f.long + 1 && Math.abs(f.x - x) < f.wide + 1 && inside(f, x, s)) y = Math.max(y ?? -1e9, profile(s, q) + f.up); return y; } return snow(x, s); }
