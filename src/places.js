// Places you come through on the way down: a frozen lake where the sled slides, an ice cave lit by crystals, a village at night, and a Christmas market at night, full of people. They come in another order on every hill, with ordinary hill in between.
import { EDGE_OUT, WALL, lakeAt, profile, roof, sectionAt, sections, shelf, snow } from "./hill.js";
import { rgb, uni } from "./paint.js";
import { GATE } from "./models.js";
import { clamp, lerp, smooth } from "./util.js";
export const LONG = { lake: 180, cave: 180, night: 240, market: 380 }, DUSK = 110; // metres; DUSK: how long it takes to get dark
const WARM = [1.35, 0.72, 0.16], BLUE = [0.3, 1.25, 1.5], VIOLET = [1.1, 0.6, 1.5], OWN = [0.62, 0.62, 0.58];
// Room to come down after a big jump from just before.
const busy = (run, x, s, r) => run.lanes.some((l) => s > l.a && s < l.b && Math.abs(x - l.x) < r + (l.room || 3.5));
export function place(run, kind) {
  const R = run.R, a = run.end, L = LONG[kind], b = a + L, q = { kind, a, b, y: profile(a, sections.at(-1)), drop: 0, at: 3, run: 8, stops: [] }, hard = clamp(run.n / 16, 0, 1), g = (x) => x * lerp(1.2, 1.02, hard); if (kind === "lake") q.lake = [a + 10, b - 8]; if (kind === "cave") q.cave = [a + 15, b - 15]; sections.push(q); run.way(b); run.lanes = run.lanes.filter((l) => l.b > a);
  if (kind === "lake") {
    for (let i = 0; i < 3; i++) { const s = a + 45 + i * 45, k = R.pick([-1, 1]), x = k * R.range(8, 17); if (!busy(run, x, s, 3.2) && [-6, 0, 6].every((d) => Math.abs(x - run.clear(s + d)) > 5.5)) { run.put(i === 1 ? "hut" : "rockB", x, s, i === 1 ? { ry: 0, k: 0.8 } : { k: R.range(0.95, 1.1) }); run.lanes.push({ x, a: s - 14, b: s + 12, room: 2 }); } }
    run.field(["shardA", "shardB"], a + 24, b - 10, g(8.2), { room: 2.7, lo: 0.8, hi: 1.25 }); run.field(["pineA", "pineB", "rockA", "stumpA"], a + 4, b, 6, { only: (x, s) => !lakeAt(x, s, -1.5) });
  }
  if (kind === "cave") {
    run.caves.push({ a: q.cave[0], b: q.cave[1] }); const lit = []; run.field(["column"], a + 30, b - 26, g(15), { room: 3, lo: 0.8, hi: 1.15, tilt: 0 }); const from = run.solid.length; run.field(["crystalA", "crystalB", "crystalA", "crystalB", "rockA"], a + 24, b - 8, g(8.4), { room: 2.4, lo: 0.8, hi: 1.35 });
    for (const o of run.solid.slice(from).sort((m, n) => m.s - n.s)) if (o.kind.startsWith("crystal") && (!lit.length || o.s - lit.at(-1) > 11)) { lit.push(o.s); run.lamps.push({ x: o.x, y: o.it.y + 1.6, s: o.s, r: 13, c: o.kind === "crystalA" ? BLUE : VIOLET }); }
    for (let s = q.cave[0] + 3; s < q.cave[1] - 2; s += R.range(2, 4)) { const x = R.range(-1, 1) * (WALL + 8); run.props.add("icicle", x, roof(x, s) + 0.5, s, { k: R.range(0.7, 1.9), ry: R() * 6 }); }
  }
  if (kind === "night") {
    run.nights.push({ a, b }); const ends = [];
    for (let s = a + 20, i = 0; s < b - 14; s += 22, i++) { const mid = run.clear(s), at = [-1, 1].map((k) => clamp(mid + k * 6.6, 2.2 - WALL, WALL - 2.2)); if (at.some((x) => busy(run, x, s, 0.4)) || [-3, 3].some((d) => at.some((x) => Math.abs(x - run.clear(s + d)) < 3.4))) continue; const y = at.map((x, n) => { const it = run.put("lamp", x, s, { ry: n ? Math.PI : 0 }); run.lamps.push({ x, y: it.y + 4.2, s, r: 12, c: WARM }); return it.y + 4.95; }); ends.push({ s, at, y }); }
    q.strings = ends; for (let s = a + 30, i = 0; s < b - 18; s += 17, i++) { const k = i % 2 ? 1 : -1; for (const e of [k, -k]) { const x = clamp(run.clear(s) + e * R.range(12, 15), 4.4 - WALL, WALL - 4.4); if (e !== k && R.chance(0.45)) continue; if (busy(run, x, s, 3.2) || [-6, 0, 6].some((d) => Math.abs(x - run.clear(s + d)) < 6.4) || run.solid.some((o) => o.s > s - 9 && o.s < s + 9 && Math.abs(o.x - x) < o.r + 3.4)) continue; run.put("hut", x, s, { ry: 0, k: 0.9 }); run.lanes.push({ x, a: s - 12, b: s + 12, room: 1.6 }); if (R.chance(0.4)) run.gifts.push(run.props.add("gift", x, run.solid.at(-1).top, s + 1, { k: 1.1 })); } }
    for (const d of [75, 178]) { const s = a + d; for (let x = -24; x <= 24; x += 3) if (!run.solid.some((o) => Math.abs(o.s - s) < o.r + 1.5 && Math.abs(o.x - x) < o.r + 1.7)) run.bar("fence", x, s, 1.55, 1.05); } { const s = a + 120, x = run.clear(s) + R.pick([-1, 1]) * 5.4; if (!busy(run, x, s, 1.2) && !run.solid.some((o) => Math.hypot(o.x - x, o.s - s) < o.r + 2.4)) { const f = run.put("fire", x, s); run.fires.push(run.props.add("flames", f.x, f.y, s)); run.lamps.push({ x, y: f.y + 1.6, s, r: 13, c: [1.8, 0.85, 0.28] }); } }
    run.field(["manA", "manB", "manC", "pineB", "barrel", "stumpA"], a + 16, b - 4, g(7.4), { room: 2.3 });
  }
  if (kind === "market") market(run, q, a, b, hard);
  for (let s = a + 20; s < b - 6; s += R.range(26, 38)) run.gift(run.clear(s) + R.range(-1, 1), s);
  run.tops(q); run.last = kind; run.since++; run.n++; run.end = b;
}
// The Christmas market: a street of stalls from a gate with the name in lights, with a big tree and a pyramid on the way. People drink, chat, buy, sell and stroll. A sled sends them flying, but never stops for them.
function market(run, q, a, b, hard) {
  const R = run.R, ppl = run.people, mid = (s) => run.clear(s), fits = (x, s, r) => !busy(run, x, s, r) && !run.solid.some((o) => Math.abs(o.s - s) < 12 && Math.hypot(o.x - x, o.s - s) < (o.deck ? 2.6 : o.half || o.r) + r + 0.5); run.nights.push({ a, b }); q.strings = [];
  for (let i = 1; i < run.line.length; i++) if (run.line[i - 1].s >= a) run.line[i].x = clamp(run.line[i].x, -6, 6) * 0.8; // the street winds only gently
  { const s = a + 14, x = mid(s), it = run.put("gate", x, s, { ry: 0 }); for (const k of [-1, 1]) run.solid.push({ kind: "gate", x: x + k * GATE, s, r: 0.36, top: it.y + 7.4, it }); run.lamps.push({ x, y: it.y + 6, s: s - 3, r: 16, c: WARM }); }
  // The big things stand beside the way, one side and then the other.
  for (const [kind, d, k] of [["pyramid", 96, 1], ["xtree", 196, -1], ["pyramid", 296, -1], ["xtree", 352, 1]]) { const s = a + d, r = kind === "xtree" ? 3 : 2.5; for (const e of [k, -k]) { const x = clamp(mid(s) + e * 8.2, -20, 20); if (!fits(x, s, r)) continue; const it = run.put(kind, x, s, { ry: kind === "xtree" ? R() * 6 : 0.2 }); if (kind === "pyramid") run.fans.push(run.props.add("fan", x, it.y + 6.4, s, {})); run.lamps.push({ x, y: it.y + 3.2, s, r: 13, c: WARM }); run.lanes.push({ x, a: s - r - 1.5, b: s + r + 1.5, room: r + 1 }); break; } }
  // Stalls on both sides, looking at the street: somebody selling, now and then somebody buying.
  for (const k of [-1, 1]) for (let s = a + (k < 0 ? 34 : 46), i = k < 0 ? 0 : 1; s < b - 16; s += R.range(23, 28), i++) { const x = mid(s) + k * R.range(10, 11.2), kind = ["stallA", "stallB", "stallC"][i % 3]; if ([-2.4, 0, 2.4].some((d) => !fits(x, s + d, 2))) continue; { const ry = -k * 1.12, fx = Math.sin(ry), fs = -Math.cos(ry); /* turned a little up the hill, so you see what they sell as you come */ run.put(kind, x, s, { ry }); ppl.add("sell", x - fx * 0.15, s - fs * 0.15, ry, R); if (R.chance(0.3)) run.gifts.push(run.props.add("gift", x, run.solid.at(-1).top, s, { k: 1.1 })); const n = R.chance(0.7) ? (R.chance(0.35) ? 2 : 1) : 0; for (let j = 0; j < n; j++) { const e = n > 1 ? (j ? 0.65 : -0.65) : R.range(-0.7, 0.7); ppl.add("buy", x + fx * 2.05 - fs * e, s + fs * 2.05 + fx * e, ry + Math.PI, R); } } }
  // Lamp posts with lights strung over the street.
  for (let s = a + 38, i = 0; s < b - 12; s += 30, i++) { const at = [-1, 1].map((k) => mid(s) + k * 8.1); if (at.some((x) => !fits(x, s, 0.5))) continue; const y = at.map((x, n) => run.put("lamp", x, s, { ry: n ? Math.PI : 0 }).y + 4.95); q.strings.push({ s, at, y }); run.lamps.push({ x: mid(s), y: y[0] - 0.8, s, r: 16, c: WARM }); }
  // Tables with people drinking round them, people talking, and people walking up and down between the stalls.
  for (let s = a + 30, i = 0; s < b - 12; s += R.range(19, 27), i++) { const k = i % 2 ? 1 : -1, x = mid(s) + k * R.range(3.2, 6.4); if (!fits(x, s, 1.2) || ppl.all.some((p) => Math.hypot(p.x - x, p.s - s) < 2)) continue; const n = R.chance(0.5) ? 3 : 2, off = R() * 6, table = i % 3 !== 2; if (table) ppl.table(x, s); for (let j = 0; j < n; j++) { const t = off + (j / n) * 6.283, d = table ? 0.92 : 0.72; /* they look at each other */ ppl.add(table ? "drink" : "talk", x + Math.sin(t) * d, s + Math.cos(t) * d, -t, R); } }
  for (let s = a + 24; s < b - 30; s += R.range(24, 36)) { const k = R.pick([-1, 1]), x = mid(s) + k * R.range(1, 5), far = R.range(9, 16); if ([0, 0.33, 0.66, 1].every((u) => fits(x, s + far * u, 1.1)) && !ppl.all.some((p) => Math.abs(p.x - x) < 1.6 && p.s > s - 1.5 && p.s < s + far + 1.5)) { ppl.add("walk", x, s, 0, R, { far }); if (R.chance(0.4)) ppl.add("walk", x + 0.75, s + 0.1, 0, R, { far }); } }
  // Behind the stalls it goes on as forest, with huts up on the cliffs.
  run.field(["pineA", "pineB", "pineC", "manA", "barrel", "manB"], a + 20, b - 4, 7.5 * lerp(1.15, 1, hard), { room: 2, only: (x, s) => Math.abs(x - mid(s)) > 14 });
}
// What a piece of the hill is made of there: a colour, or nothing if it is ordinary.
const ICE = ["#9fd4ee", "#93cae9", "#a9dcf2", "#8bc1e4", "#b4e3f5"].map(rgb), FLOOR = ["#dff3ff", "#cfe9fb", "#c3e2f8", "#eaf8ff"].map(rgb);
export const tone = (x, s, h) => (lakeAt(x, s) ? ICE[Math.floor(h * 5)] : sectionAt(s).cave && s > sectionAt(s).cave[0] ? FLOOR[Math.floor(h * 4)] : null);
// The parts of a place that are neither snow nor things standing on it.
export function furnish(t, q, a, b, H) {
  if (q.lake) for (let i = 0; i < 40; i++) { // cracks in the ice
    const h = (n) => H(i, q.a | 0, n) + 0.5; let s = q.lake[0] + 8 + h(1) * (q.b - q.a - 34), x = (h(2) * 2 - 1) * (WALL - 9), way = h(3) * 6.28; if (s < a || s >= b) continue; for (let n = 0; n < 5; n++) { const l = 1 + h(10 + n) * 2.6, x2 = x + Math.sin(way) * l, s2 = s + Math.cos(way) * l, w = 0.065 * (1 - n / 6), c = Math.cos(way) * w, e = Math.sin(way) * w; if (!lakeAt(x2, s2, 0.5) || !lakeAt(x, s, 0.5)) break; t.quad([x - c, snow(x, s) + 0.09, -s - e], [x2 - c, snow(x2, s2) + 0.09, -s2 - e], [x2 + c, snow(x2, s2) + 0.09, -s2 + e], [x + c, snow(x, s) + 0.09, -s + e], "#e9f9ff"); x = x2; s = s2; way += (h(20 + n) - 0.5) * 1.9; }
  }
  if (q.cave) { // a roof from one side to the other, and a mountain in front of it and behind
    const [c0, c1] = q.cave, X = [-1, -0.82, -0.62, -0.42, -0.21, 0, 0.21, 0.42, 0.62, 0.82, 1].map((u) => u * (WALL + EDGE_OUT + 3)), hue = (i, j, n) => ["#7f9cc4", "#7390ba", "#8caad0", "#6a86b0"][Math.floor((H(i, j, n) + 0.5) * 4)], up = (i, j) => { const s = c0 + j * 5, x = X[i] + H(i, j, 60) * 2.4 * (i % 10 ? 1 : 0); return [x, roof(x, s) + H(i, j, 61) * 1.6, -s - (j && s < c1 ? H(i, j, 62) * 1.6 : 0)]; }, foot = (k, j) => { const s = c0 + j * 5, x = k * (WALL + EDGE_OUT + 4 + H(k, j, 63) * 1.5); return [x, shelf(x, s) - 1, -s]; };
    const N = Math.round((c1 - c0) / 5); for (let j = 0; j < N; j++) { const s = c0 + j * 5; if (s < a || s >= b) continue; for (let i = 0; i < 10; i++) t.quad(up(i, j), up(i + 1, j), up(i + 1, j + 1), up(i, j + 1), hue(i, j, 64), hue(i, j, 65)); for (const [k, i] of [[-1, 0], [1, 10]]) t.quad(foot(k, j), up(i, j), up(i, j + 1), foot(k, j + 1), hue(i, j, 66), hue(i, j, 67)); }
    for (const [c, j, e] of [[c0, 0, -1], [c1, N, 1]]) if (c >= a && c < b) { // the face: round the opening, rock up to a jagged ridge with snow on it, and out to both sides
      const rock = (n, m) => (H(n, m, 70) > 0 ? "rock" : "rock2"), y = profile(c), rows = X.map((x, i) => { const u = up(i, j), d = (n, z) => -(c + e * z) + H(i, n + e, 71) * 1.4, top = 27 + H(i, e, 72) * 7 - Math.abs(x) * 0.06; return [u, [x + H(i, e, 73) * 2, lerp(u[1], y + top, 0.45), d(1, 1.6)], [x + H(i, e, 74) * 2, y + top - 1.2, d(2, 0.4)], [x, y + top, d(2, -1.5)]]; }), out = (k) => [0, 1, 2, 3].map((n) => { const x = k * (WALL + EDGE_OUT + 34), h = [-6, 5, 13, 14][n]; return [x, shelf(x, c) + h - 4, -c]; }), side = (k) => { const x = k * (WALL + EDGE_OUT + 3), f = shelf(x, c) - 1.5; return [[x, f, -c], [x + k * 2, f + 4, -(c + e * 1.6)], rows[k < 0 ? 0 : 10][2], rows[k < 0 ? 0 : 10][3]]; };
      const all = [out(-1), side(-1)], end = [side(1), out(1)]; const join = (A, B, n) => { for (let m = 0; m < 3; m++) t.quad(A[m], B[m], B[m + 1], A[m + 1], m === 2 ? "snow" : rock(n, m), m === 2 ? "#f1feff" : rock(n, m + 5)); }; join(all[0], all[1], 20); join(end[0], end[1], 21); for (let i = 0; i < 10; i++) join(rows[i], rows[i + 1], i); for (const [S, r] of [[all[1], rows[0]], [end[0], rows[10]]]) { t.quad(S[0], r[0], r[1], S[1], "rock", "rock2"); t.quad(S[1], r[1], r[2], S[2], "rock2", "rock"); }
    }
  }
  if (q.strings) for (const { s, at, y } of q.strings) if (s >= a && s < b) { const N = 11, P = (i) => { const u = i / N; return [lerp(at[0], at[1], u), lerp(y[0], y[1], u) - 2.6 * u * (1 - u), -s]; }, C = ["lit:#ffd45e", "lit:#ff7a5c", "lit:#7fe08a", "lit:#79c4ff"]; for (let i = 0; i < N; i++) { const [p, r] = [P(i), P(i + 1)], up = (v, d) => [v[0], v[1] + d, v[2]]; t.quad(up(p, -0.025), up(r, -0.025), up(r, 0.025), up(p, 0.025), "coal"); if (i) { const z = 0.15, [x, h, w] = up(p, -0.17), c = C[(i + Math.round(s)) % 4], T = [x, h + z, w], B = [x, h - z * 1.4, w], ring = [[x - z, h, w], [x, h, w + z], [x + z, h, w], [x, h, w - z]]; for (let n = 0; n < 4; n++) { t.tri(T, ring[n], ring[(n + 1) % 4], c); t.tri(B, ring[(n + 1) % 4], ring[n], c); } } } }
}
// How dark it is where you are, which cave is near, and the lights round you.
export const nightAt = (run, s) => run.nights.reduce((m, n) => Math.max(m, smooth(n.a - DUSK, n.a + 10, s) * (1 - smooth(n.b - 10, n.b + DUSK, s))), 0);
export const caveAt = (run, s) => run.caves.reduce((m, c) => Math.max(m, smooth(c.a - 2, c.a + 12, s) * (1 - smooth(c.b - 12, c.b + 2, s))), 0);
export function lights(run, s, time, x, y) {
  const night = (uni.uNight.value = nightAt(run, s)), c = run.caves.find((c) => c.b > s - 40); uni.uCave.value.set(c ? c.a : -1e6, c ? c.b : -1e6); let n = 0; const dim = Math.max(night, c ? smooth(c.a - 30, c.a, s) : 0);
  if (dim > 0) { uni.uLamp.value[0].set(x, y + 2.4, -s - 7, 19); uni.uTint.value[n++].set(...OWN).multiplyScalar(dim * lerp(1, 0.5, night)); } // a little light goes ahead of you, so you see what is coming
  if (run.lamps.length) { const off = (l) => Math.abs(l.s - s - 20), near = run.lamps.filter((l) => off(l) < 60).sort((p, q) => off(p) - off(q)).slice(0, uni.uLamp.value.length - 1); for (const l of near) { const k = (1 - smooth(36, 60, off(l))) * (0.95 + 0.05 * Math.sin(time * 5 + l.s)); uni.uLamp.value[n].set(l.x, l.y, -l.s, l.r); uni.uTint.value[n++].set(...l.c).multiplyScalar(k); } }
  uni.uLit.value = n; return night;
}
