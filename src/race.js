// The race: a track, not a scatter. A narrower valley, two thousand metres, five big bends, and between them one thing at a time to deal with, seen from far away and with open snow after it. Each has an easy way past and a quicker one that takes skill. Beside them the snow is full of trees, rocks and snowmen, but never on either of those two ways. Nothing moves and nothing is left to luck.
import { CELL, STEP, WALL, curl, curve, middle, ground, pace, profile, sectionAt, sections, shelf, snow, wallAt } from "./hill.js";
import { CLEAR } from "./start.js";
import { clamp, lerp, rng, smooth } from "./util.js";
export const FINISH = 2000, NARROW = 16, BLINK = 0.8, GHOST = 1.8, RUSH = 0.7; // metres, half the width of the valley, how many seconds you blink on the spot after a crash, how long nothing can hit you after that, and how long a strip pushes you
// How fast you go is up to how you ride. The hill gives everyone the same speed; more comes from holding into a bend close to its inside (let go and it pushes you out, the longer and tighter you held it the harder), from riding right behind the other one, and a little from a strip.
export const tempo = (s) => lerp(28, 33, smooth(0, FINISH, s)), STRIP = 0.12, TOW = 0.15, SHARP = 0.011;
export const grip = (x) => lerp(0.05, 0.36, smooth(2, 11, x)), out = (c) => ({ rush: 0.3 + 0.8 * c, power: 0.05 + 0.25 * c }); // how quickly the push builds up x metres towards the inside, and what you get for it
// What there is, and how long each is. The first thing in the way comes about 34 metres in, and behind the last one there is room.
//   slalom: three walls of trees from alternate sides; the tighter you pass their ends, the shorter your way
//   gate: a wide way through, or a narrow one with a strip behind it
//   logs: go round them, or jump them and come down in front of a strip
//   island: rocks in the middle; one side is the shorter
//   crack: jump it   fences: jump them, or smash through and lose speed   village: a street between houses
const LONG = { slalom: 162.5, gate: 80, logs: 95, island: 62.5, crack: 95, fences: 52.5, village: 95 }, ALL = ["slalom", "slalom", "gate", "gate", "gate", "gate", "logs", "logs", "island", "island", "crack", "fences", "fences", "village"]; // with the bends, that is 1985 metres down
const BENDS = [[115, 0.55, 0.66], [125, 0.7, 0.8], [125, 0.7, 0.8], [140, 1.03, 1.1], [140, 1.02, 1.08]];
const mixed = (l, R) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
export function plan(run) {
  const R = run.R; let best = null; for (let n = 0; n < 4000; n++) { // two legs of the valley must never run into each other
    const kinds = mixed(ALL, R); if (kinds.some((k, i) => k === kinds[i + 1])) continue;
    const after = new Set(mixed(kinds.slice(1).map((_, i) => i), R).slice(0, 5)), bends = mixed(BENDS, R), list = []; for (const [i, kind] of kinds.entries()) { list.push({ kind, L: LONG[kind], turn: 0, k: R.chance(0.5) ? 1 : -1 }); if (after.has(i)) { const [L, lo, hi] = bends.pop(), k = R.chance(0.5) ? 1 : -1; list.push({ kind: "bend", L, turn: k * Math.PI * R.range(lo, hi), k, big: true }); } } let s = CLEAR; for (const q of list) { q.a = s; q.b = s += q.L; }
    curve(list); const at = [], far = Math.ceil(120 / (2 * STEP)); for (let s = -40; s < FINISH + 240; s += 2 * STEP) at.push(middle(s)); let near = 1e9; for (let i = 0; i < at.length; i++) for (let j = i + far; j < at.length; j++) near = Math.min(near, Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1])); if (!best || near > best.near) best = { near, list }; if (near > 64) break;
  } if (best.near <= 64) curve(best.list); return best.list;
}
// Looks at the course of another track for a moment, from the start screen.
export function layout(seed, look) { plan({ R: rng(seed) }); look(); curve(null); }
// Two lines down the track, worked out beforehand: the easy one, where you always come through, and the quick one over the strips.
const WALLS = [30, 80, 130], END = 0, NARROWEST = 7.6, HALF = 4, WIDEST = 8;
export function route(run) {
  const easy = [{ s: -40, x: 0 }, { s: CLEAR + 4, x: 0 }], quick = [...easy], at = (l, s, x, hold = 4) => l.push({ s: s - hold, x }, { s: s + hold, x });
  for (const q of run.plan) { const { a, b, k, kind } = q, both = (s, x, hold) => { at(easy, s, x, hold); at(quick, s, x, hold); };
    if (kind === "slalom") WALLS.forEach((d, i) => { const e = i % 2 ? k : -k; at(easy, a + d, e * (END + 5.5), 9); at(quick, a + d, e * (END + 3.8), 8); });
    if (kind === "gate") { at(easy, a + 34, k * WIDEST); at(quick, a + 34, -k * NARROWEST, 6); quick.push({ s: a + 56, x: -k * NARROWEST }); }
    if (kind === "logs") { at(easy, a + 34, k * 11.5, 5); at(quick, a + 34, -k * 3); quick.push({ s: a + 82, x: -k * 3 }); }
    if (kind === "island") both(a + 34, k * 8, 6); if (kind === "crack") both(a + 44, 0, 20); if (kind === "fences") both(a + 30, 0); if (kind === "village") { both(a + 54, 0, 28); }
    if (kind === "bend") { at(easy, (a + b) / 2, k * 2, 15); quick.push({ s: a + 30, x: k * 10 }, { s: b - 28, x: k * 10.5 }); }
  } for (const l of [easy, quick]) l.push({ s: FINISH, x: 0 }, { s: FINISH + 400, x: 0 }); run.line = easy; run.quick = quick;
}
export function risky(run, s) { const l = run.quick; if (!run.race || !l) return null; let i = l.length - 2; while (i > 0 && l[i].s > s) i--; return lerp(l[i].x, l[i + 1].x, smooth(l[i].s, l[i + 1].s, s)); }
export function section(run) {
  const R = run.R, next = run.plan.shift(), kind = next?.kind || "home", k = next?.k || 1, a = run.end, L = next?.L || 120, b = a + L, prev = sections[sections.length - 1], q = { kind, a, b, y: profile(a, prev), drop: 0, at: 3, run: 8, stops: [], turn: next?.turn || 0 }; sections.push(q);
  // A wall from x0 to x1, with no way between its parts.
  const wall = (s, x0, x1, kinds, step = 2.5) => { const n = Math.max(1, Math.round(Math.abs(x1 - x0) / step)); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), e = R.pick(kinds); if (Math.abs(x) > WALL + 0.5) continue; run.put(e, x, s + (i % 2 ? 0.5 : -0.5), { k: R.range(0.95, 1.08), ...(e.startsWith("man") ? { ry: R.range(-0.5, 0.5) } : {}) }); } }, strip = (x, s) => run.pads.push({ x, s, k: 0, on: true }), look = R.pick([["pineA", "pineB"], ["manA", "manB", "manC"], ["pineA", "bareA", "bareB"]]);
  if (kind === "slalom") WALLS.forEach((d, i) => { const e = i % 2 ? k : -k; wall(a + d, -e * WALL, e * END, look); });
  if (kind === "gate") { const s = a + 34; wall(s, -k * WALL, -k * (NARROWEST + HALF), ["pillar"], 3.3); wall(s, -k * (NARROWEST - HALF), k * (WIDEST - 5.4), look); wall(s, k * WALL, k * (WIDEST + 5.4), look); strip(-k * NARROWEST, s + 17); }
  if (kind === "logs") { const s = a + 34; for (let i = 0; i < 5; i++) run.bar("fallen", -k * (WALL - 2.2 - i * 4.75), s, 2.36, 1.05, { hop: true }); strip(-k * 3, s + 46); }
  if (kind === "island") { const s = a + 34; run.put("pillar", -k * 1.5, s, { k: 1 }); run.put("rockB", -k * 4.6, s - 1, { k: 0.95 }); run.put("rockB", k * 1.6, s - 1.4, { k: 0.95 }); }
  if (kind === "crack") { q.void = [a + 35, a + 50]; q.floes = []; for (const e of [-1, 1]) for (const x of [WALL - 1.6, WALL - 4.4]) run.put("warning", e * x, a + 29, { ry: e * -0.15 }); }
  if (kind === "fences") for (let i = 0, n = Math.round((2 * WALL) / 3.1); i < n; i++) run.bar("fence", -WALL + 1.55 + (i * (2 * WALL - 3.1)) / (n - 1), a + 30, 1.55, 1.05, { hop: true });
  if (kind === "village") for (const [i, d] of [30, 47, 64, 81].entries()) for (const e of [-1, 1]) run.put("hut", e * (i % 2 ? 10.2 : 9.4), a + d + e * 2, { ry: 0, k: 0.85 });
  if (next) dress(run, a + 3, b - 2, q, kind);
  for (const g of run.gifts) run.props.drop(g); run.gifts = []; // a race has no presents
  for (const k of [-1, 1]) for (let s = a; s < b; s += R.range(3.5, 7)) { const e = R.range(2.6, 11.5), x = k * (wallAt(s, k) + e); if (curl(s) * x < 0.7) run.props.add(R.pick(["pineA", "pineB", "pineC", "bareA", "manA"]), x, shelf(x, s) - 0.2, s, { ry: R() * 6, k: R.range(0.75, 1.1) }); } // only to look at
  run.n++; run.end = b;
}
// What stands beside the way: as much as fits without touching the easy line, the quick one, the room to land behind a jump, or the ends of a wall.
const NEAR = { trees: ["pineA", "pineB", "pineC", "bareA", "bareB", "stumpA"], men: ["manA", "manB", "manC", "rockA", "pineB"], rocks: ["rockA", "rockB", "stumpA", "stumpB", "bareB", "barrel"] };
function dress(run, a, b, q, kind) {
  const R = run.R, set = NEAR[R.pick(["trees", "trees", "men", "rocks"])], mine = [], rows = run.solid.filter((o) => o.s > a - 25 && o.s < b + 5), free = (x, s, r) => [-9, -5, 0, 5].every((d) => Math.abs(x - run.clear(s + d)) > r + (kind === "bend" ? 4.4 : 3.8) && Math.abs(x - risky(run, s + d)) > r + 3.2);
  for (let i = 0; i < (b - a) * 7; i++) { const s = R.range(a, b), x = R.range(-1, 1) * (WALL - 1.2), e = R.pick(set), k = R.range(0.75, 1.1), r = 0.9 * k; if (!free(x, s, r) || (q.void && s > q.void[0] - 26 && s < q.void[1] + 30 && Math.abs(x) < 11) || (q.void && s > q.void[0] - 3 && s < q.void[1] + 3) || rows.some((o) => (o.half ? Math.abs(o.s - s) < 7 : Math.hypot(o.x - x, o.s - s) < o.r + 5)) || (kind === "fences" && s > a + 24 && s < a + 48 && Math.abs(x) < 9) || mine.some((m) => Math.hypot(m[0] - x, (m[1] - s) * 0.75) < 8)) continue; mine.push([x, s]); run.put(e, x, s, { k, ...(e.startsWith("man") ? { ry: R.range(-1, 1) } : {}) }); }
}
// Where you go on after a crash. In a race: on the easy line, facing along it, on the far side of a crack if you fell in, and well before it if you never got there. Otherwise as near as possible to where you hit, with nothing right in front of you.
export function spot(run, x, s) {
  if (run.race) { const { void: v } = sectionAt(s), at = !v || s < v[0] - 34 || s > v[1] + 3 ? s : s > v[0] - 1 ? v[1] + 3 : v[0] - 34; /* room to get going before you have to jump */ return { x: run.clear(at), s: at, yaw: Math.atan((run.clear(at + 3) - run.clear(at - 3)) / 6) }; }
  const b = run.solid.find((o) => o.span && s > o.s - o.deck.b - 13 && s < o.s + o.deck.b + 2); if (b) { const at = b.s - b.deck.b - 13, X = (g, d) => g.x + g.k * d, open = (g) => [-22, -18, -14, -9].every((d) => Math.abs(X(g, d)) < wallAt(b.s + d, Math.sign(X(g, d))) - 1.6) && !run.solid.some((o) => o !== b && o.kind !== "fence" && !o.low && o.s > at - 2.5 && o.s < b.s && Math.abs(o.x - X(g, o.s - b.s)) < (o.half || o.r) + 0.9), near = (g) => Math.abs(g.x - x), g = [...b.gates].sort((p, q) => near(p) - near(q)).find(open) || [...b.gates].sort((p, q) => Math.abs(p.x - run.clear(b.s)) - Math.abs(q.x - run.clear(b.s)))[0]; return { x: g.x + g.k * (at - b.s), s: at, yaw: Math.atan(g.k) }; }
  let at = s - 1.5, from = x, long = [26, 19, 13]; const side = (x) => wallAt(at, Math.sign(x)) - 1.7, free = (x, L) => Math.abs(x) < side(x) && [4, 8, 12].every((d) => ground(x, at + d) !== null) && [0, L / 2, L].every((d) => Math.abs(x) < wallAt(at + d, Math.sign(x)) - 1.2) && !run.solid.some((o) => o.kind !== "fence" && !o.span && o.s + (o.deck?.b || o.r || 0.6) > at - 1.6 && o.s - (o.deck?.b || o.r || 0.6) < at + L && Math.abs(o.x - x) < (o.half || o.deck?.a || o.r) + 1);
  const q = sectionAt(s); if (q.void && s > q.void[0] - 20 && s < q.void[1] + 1.5) { const f = q.floes.filter((f) => f.main && f.s - f.long + 1.2 < s).at(-1); if (f) return { x: f.x, s: f.s - f.long + 1.3 }; from = q.floes.find((f) => f.main).x; at = Math.min(at, q.void[0] - 22); long = [19, 13]; } // before a gap, with room to jump
  for (const L of long) for (let d = 0; d < 2 * WALL; d += 0.4) for (const k of [-1, 1]) { const t = clamp(from, -WALL + 2, WALL - 2) + k * d; if (free(t, L)) return { x: t, s: at }; } return { x: run.clear(at), s: at };
}
// A little flag on a pole. Nothing you can hit.
function flag(t, x, s, hue, side = 1, h = 2.1) { const y = snow(x, s) - 0.2, v = (dx, dy, dz) => [x + dx, y + dy, -s + dz], r = 0.06; for (const [a, b, c, d] of [[-r, r, r, r], [r, r, r, -r], [r, -r, -r, -r], [-r, -r, -r, r]]) t.quad(v(a, 0, b), v(c, 0, d), v(c, h, d), v(a, h, b), "#7d5247"); const A = v(side * r, h, 0), B = v(side * r, h - 0.85, 0), C = v(side * 1.15, h - 0.42, 0); t.tri(A, B, C, hue); t.tri(A, C, B, hue); }
// Big arrows on the outer cliff of a bend, turned towards you as you come up to it: you see from far away which way it goes, on any track.
export const ARROWS = [24, 38, 52, 66];
export function arrow(t, q, d) {
  const k = Math.sign(q.turn); { const s = q.a + d, th = Math.min(1, Math.abs(middle(s)[2] - middle(q.a - 5)[2]) * 0.8), W = 2.6, x = -k * (wallAt(s, -k) - 2.4), y = profile(s) + 3.2, v = (u, h, f) => [x + (u * Math.cos(th) - f * -k * Math.sin(th)), y + h, -(s + k * u * Math.sin(th) - f * Math.cos(th))], both = (a, b, c, e, hue) => { t.quad(a, b, c, e, hue); t.quad(b, a, e, c, hue); }; both(v(-W, 0, 0), v(W, 0, 0), v(W, 2.5, 0), v(-W, 2.5, 0), "#d8433c");
    for (const c of [-1.25, 0.95]) for (const e of [-1, 1]) both(v(k * (c - 0.65), 1.25 + e * 1.05, 0.06), v(k * (c + 0.15), 1.25 + e * 1.05, 0.06), v(k * (c + 0.95), 1.25, 0.06), v(k * (c + 0.15), 1.25, 0.06), "#ffffff"); for (const u of [-W + 0.4, W - 0.4]) both(v(u - 0.12, -4, -0.05), v(u + 0.12, -4, -0.05), v(u + 0.12, 0.2, -0.05), v(u - 0.12, 0.2, -0.05), "#7d5247"); }
}
// Red flags along the edge of a crack.
export const rail = (t, s) => { for (let x = -12; x <= 12; x += 4) flag(t, x, s - 0.8, "#e8453c", x < 0 ? -1 : 1, 1.7); };
// A strip that makes you faster: a row of broad arrows on the snow, wide enough to aim for from far away.
export const PAD = [2.9, 5.5]; // half its width, half its length
export function pad(t, q) { const v = (x, d) => [q.x + x + q.k * d, snow(q.x + x + q.k * d, q.s + d) + 0.1, -(q.s + d)]; for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const d = -PAD[1] + i * 2.6, a = v(0, d + 2), b = v(e * PAD[0], d), c = v(e * PAD[0], d + 1.5), f = v(0, d + 3.5), hue = i % 2 ? "#ffc93c" : "#ff9d1e"; e < 0 ? t.quad(b, a, f, c, hue) : t.quad(a, b, c, f, hue); } for (const e of [-1, 1]) for (const d of [-PAD[1], PAD[1] - 0.6]) flag(t, q.x + e * (PAD[0] + 0.5), q.s + d, "#ff9d1e", e, 2.4); }
// A chequered line across the snow, and at the finish an arch over it.
export function line(t, s, arch) {
  const w = (k) => wallAt(s, k) - 0.4, up = (x, z) => [x, snow(x, z) + 0.07, -z], N = Math.round(WALL * 2), X = (i) => -w(-1) + ((w(1) + w(-1)) * i) / N, W = "#ffffff", B = "#22252f"; for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) t.quad(up(X(i), s + j), up(X(i + 1), s + j), up(X(i + 1), s + j + 1), up(X(i), s + j + 1), (i + j) % 2 ? W : B);
  if (!arch) return; const box = (x0, x1, y0, y1, z0, z1, hue) => { const v = (x, y, z) => [x, y, -z]; t.quad(v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z0), v(x0, y1, z0), hue); t.quad(v(x1, y0, z1), v(x0, y0, z1), v(x0, y1, z1), v(x1, y1, z1), hue); t.quad(v(x0, y0, z1), v(x0, y0, z0), v(x0, y1, z0), v(x0, y1, z1), hue); t.quad(v(x1, y0, z0), v(x1, y0, z1), v(x1, y1, z1), v(x1, y1, z0), hue); t.quad(v(x0, y1, z0), v(x1, y1, z0), v(x1, y1, z1), v(x0, y1, z1), hue); t.quad(v(x0, y0, z1), v(x1, y0, z1), v(x1, y0, z0), v(x0, y0, z0), hue); };
  const y = snow(0, s), P = WALL - 3.2, z = s + 0.7; for (const k of [-1, 1]) for (let i = 0; i < 7; i++) box(k * P - 0.3, k * P + 0.3, y - 0.6 + i, y + 0.4 + i, z, z + 0.6, i % 2 ? W : "#d8433c"); const n = 24, d = (2 * P + 0.6) / n; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) box(-P - 0.3 + i * d, -P - 0.3 + (i + 1) * d, y + 5 + j * d, y + 5 + (j + 1) * d, z - 0.05, z + 0.25, (i + j) % 2 ? W : B); for (const h of [4.8, 5 + 2 * d]) box(-P - 0.35, P + 0.35, y + h, y + h + 0.2, z - 0.1, z + 0.35, "#d8433c");
}
