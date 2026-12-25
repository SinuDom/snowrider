// The shape of the hill. x = metres right of the middle, s = metres downhill (world z is -s).
import { lerp, smooth } from "./util.js";
export const WALL = 27, CELL = 2.5;
export const sections = []; // { a, b, y, drop, run, void: [from, to], floes }
export const LEAN = 0.125;
// The speed the hill lets you reach, which grows the further you get.
export const pace = (s) => lerp(25, 36, smooth(0, 3500, s));
const noise = (s) => Math.sin(s * 0.131) + Math.sin(s * 0.057 + 2) * 0.8;
export const wallAt = (s, side) => WALL + noise(s + side * 40) * 1.1;
export const sectionAt = (s) => { for (let i = sections.length - 1; i > 0; i--) if (s >= sections[i].a) return sections[i]; return sections[0]; };
export function profile(s, q = sectionAt(s)) { const t = s - q.a; return q.y - LEAN * t - q.drop * smooth(q.at, q.at + q.run, t); }
// The snow as if there were no holes in it.
export function snow(x, s) { const a = Math.abs(x); return profile(s) + 2 * smooth(16, 28.5, a) + 0.16 * Math.sin(x * 0.33 + s * 0.11) * Math.min(1, Math.max(0, s / 30)); }
export function inside(f, x, s) { let c = false; const p = f.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > s !== p[j][1] > s && x < ((p[j][0] - p[i][0]) * (s - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
// What a sled would actually be standing on. Null over a hole.
export function ground(x, s) { const q = sectionAt(s); if (q.void && s > q.void[0] && s < q.void[1]) { for (const f of q.floes) if (Math.abs(f.s - s) < f.long + 1 && Math.abs(f.x - x) < f.wide + 1 && inside(f, x, s)) return profile(s, q) + f.up; return null; } return snow(x, s); }
