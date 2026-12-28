// What the stretches of the worlds are built with.
import { WALL } from "./hill.js";
import { clamp, lerp, smooth } from "./util.js";
export const env = (t, L, i = 26, o = 34) => smooth(0, i, t) * (1 - smooth(L - o, L - 8, t)), free = (run, x, s, r) => !run.solid.some((o) => Math.abs(o.s - s) < 9 && Math.hypot(o.x - x, o.s - s) < (o.half || o.deck?.a || o.r) + r);
// Something that moves: f gets the time and says where it is; the obstacle moves along.
export function mover(run, kind, x, s, f, o = {}) { const n = run.solid.length, it = run.put(kind, x, s, { ry: 0, ...o }), solid = run.solid.length > n ? run.solid.at(-1) : { top: it.y }; const m = { it, o: solid, s, x, y: it.y, high: solid.top - it.y, t: run.R.range(0, 40), f }; run.movers.push(m); return m; }
// Something soft that throws you up when you come down on it or ride over it.
export function soft(run, kind, x, s, k = 1, toss = 1) { const it = run.put(kind, x, s, { k, ry: 0 }), o = run.solid.at(-1); o.toss = toss; o.it = it; run.lanes.push({ x, a: s - 16, b: s + 64, room: 2.4 }); return o; }
export const pads = (run, kind, a, b, n, toss) => { const R = run.R; for (let i = 0; i < n; i++) { const s = lerp(a + 22, b - 30, (i + 0.5) / n) + R.range(-4, 4), x = clamp(run.clear(s) + (i % 3 ? R.pick([-1, 1]) * R.range(4.5, 11) : 0), 5 - WALL, WALL - 5); if (free(run, x, s, 3.2)) soft(run, kind, x, s, R.range(0.9, 1.15), toss); } };
