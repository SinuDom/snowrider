// The frozen lake: ice from shore to shore, full of spikes, and the sled slides on where it was going.
import { WALL, lakeAt, snow } from "./hill.js";
import { rgb } from "./paint.js";
export const ICE = ["#9fd4ee", "#93cae9", "#a9dcf2", "#8bc1e4", "#b4e3f5"].map(rgb);
export const tone = (x, s, h) => (lakeAt(x, s) ? ICE[Math.floor(h * 5)] : null);
// What stands on it and round it.
export function lake(run, a, b, g) {
  const R = run.R; for (let i = 0; i < 2; i++) { const s = a + 48 + i * 48, x = R.pick([-1, 1]) * R.range(8, 17), kind = i ? "hut" : "rockB"; if ([-6, 0, 6].some((d) => Math.abs(x - run.clear(s + d)) < 5.5) || !run.open(x, s, 3.2, 2)) continue; run.put(kind, x, s, i ? { ry: 0, k: 0.8 } : { k: R.range(0.95, 1.1) }); run.lanes.push({ x, a: s - 14, b: s + 12, room: 2 }); }
  run.field(["shardA", "shardB"], a + 20, b - 10, g(8.2), { room: 2.7, lo: 0.8, hi: 1.25 }); run.field(["pineA", "pineB", "rockA", "stumpA"], a + 4, b, 6, { only: (x, s) => !lakeAt(x, s, -1.5) });
}
// Cracks in the ice.
export function cracks(t, q, a, b, H, half = WALL - 9, on = lakeAt) {
  for (let i = 0; i < 40; i++) {
    const h = (n) => H(i, q.a | 0, n) + 0.5; let s = q.lake[0] + 8 + h(1) * (q.b - q.a - 34), x = (h(2) * 2 - 1) * half, way = h(3) * 6.28; if (s < a || s >= b) continue; for (let n = 0; n < 5; n++) { const l = 1 + h(10 + n) * 2.6, x2 = x + Math.sin(way) * l, s2 = s + Math.cos(way) * l, w = 0.065 * (1 - n / 6), c = Math.cos(way) * w, e = Math.sin(way) * w; if (!on(x2, s2, 0.5) || !on(x, s, 0.5)) break; t.quad([x - c, snow(x, s) + 0.09, -s - e], [x2 - c, snow(x2, s2) + 0.09, -s2 - e], [x2 + c, snow(x2, s2) + 0.09, -s2 + e], [x + c, snow(x, s) + 0.09, -s + e], "#e9f9ff"); x = x2; s = s2; way += (h(20 + n) - 0.5) * 1.9; }
  }
}
