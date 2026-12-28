// The worlds. While you are in one, everything is different: the ground, the cliffs, the sky, what is in the air, the pull of gravity and every single obstacle (their shapes are in skins.js). Each also has stretches nobody else has.
import { EDGE_OUT, WALL, lakeAt, land, past, profile, sectionAt, snow, worldOf, worlds } from "./hill.js";
import { rgb } from "./paint.js";
import { clamp, lerp, smooth } from "./util.js";
import { WILDS, WILD_OWN } from "./wilds.js";
import { env, free, mover, pads } from "./movers.js";
export const FULL = 900, MELT = 30; // metres; MELT: how long it takes for one ground to break up into the next
// sky: at the horizon, just over it, higher up, overhead. fog: its colour and where it starts and ends. wash: the colour of the light. ground: five colours for snow, snow, ice, ice, ice. rock: two. air: what floats about. pull and leap: gravity and how hard you jump, against 1 on the hill. glow: the portal.
const plainLook = { sky: ["#ccd6c9", "#7894b3", "#566f95", "#37496b"], fog: "#a9b9c4", far: [150, 285], wash: [1, 1, 1], air: { hue: "#ffffff", fall: 1, blow: 0, size: 1, kind: 0 }, sea: 0, stars: 0, earth: 0, sun: 0, bow: 0, ear: 20000 };
export const WORLDS = {
  desert: { name: "Desert", glow: "#ffb347", ground: ["#f3d28f", "#f7daa0", "#edc77e", "#f0cd88", "#e6bc72"], rock: ["#c0693f", "#aa5a35"], pit: "#8a5a34", spray: ["#f3d28f", "#e6bc72", "#fff0c9"], look: { sky: ["#ffe6b0", "#bfdcea", "#6fb4e4", "#3f8fd4"], fog: "#f2d6a2", far: [130, 285], wash: [1.05, 0.97, 0.86], air: { hue: "#f6dca4", fall: 0.12, blow: 9, size: 0.55, kind: 0 }, sun: 1 } },
  jungle: { name: "Rainforest", glow: "#7dff6a", ground: ["#5f9f45", "#6bab4c", "#54913f", "#76b552", "#4c8639"], rock: ["#6b6a55", "#5a5c48"], pit: "#2b6d74", spray: ["#6bab4c", "#4c8639", "#8a6a43"], look: { sky: ["#cfe8b4", "#8fc4a0", "#5d9c86", "#35705f"], fog: "#9cc79a", far: [95, 235], wash: [0.92, 1.02, 0.86], air: { hue: "#d9f2ff", fall: 9, blow: 0, size: 1, kind: 2 } } },
  moon: { name: "Moon", glow: "#b7a6ff", ground: ["#c3c6d1", "#cdd0da", "#b5b9c6", "#bec2cd", "#a9adbc"], rock: ["#858a9b", "#737889"], pit: "#14141f", spray: ["#cdd0da", "#b5b9c6", "#e6e8ee"], pull: 0.35, leap: 0.6, look: { sky: ["#11131f", "#0b0d18", "#070811", "#04050c"], fog: "#1b1e2e", far: [190, 330], wash: [1.04, 1.03, 1.08], air: { hue: "#9fa6c4", fall: 0.03, blow: 0.2, size: 0.35, kind: 0 }, stars: 1, earth: 1, ear: 1500 } },
  sea: { name: "Under the sea", glow: "#5ff0ff", ground: ["#efdfc0", "#f7e9cd", "#e5d2ae", "#ebdab8", "#dcc79f"], rock: ["#6d7fa8", "#5c6c95"], pit: "#0b3558", spray: ["#d9f6ff", "#aeeaff", "#f3e5b4"], pull: 0.45, leap: 0.72, look: { sky: ["#1f86b4", "#2a9cc6", "#54c3dd", "#b9f3f4"], fog: "#1d7fad", far: [45, 190], wash: [0.8, 0.95, 1.02], air: { hue: "#e4fbff", fall: -1.6, blow: 0, size: 1.5, kind: 1 }, sea: 1, ear: 620 } },
  candy: { name: "Candy land", glow: "#ff6fb5", ground: ["#ffd3e6", "#ffdeed", "#ffc6df", "#ffcfe4", "#fbb9d6"], rock: ["#8a5236", "#76432b"], pit: "#6b3a22", spray: ["#ffffff", "#ffc6df", "#fff2a8"], look: { sky: ["#fff0d8", "#ffc9e2", "#c9b6f2", "#8fc7f5"], fog: "#ffd9e6", far: [150, 290], wash: [1.03, 0.98, 1.0], air: { hue: "#ffffff", fall: 0.7, blow: 0.6, size: 1.1, kind: 3 }, bow: 1 } },
  cave: { name: "Crystal cave", glow: "#b48cff", ground: ["#dff3ff", "#cfe9fb", "#c3e2f8", "#eaf8ff", "#b5d6f1"], rock: ["#6f86b8", "#5f75a6"], pit: "#1c2550", spray: ["#d9f8fc", "#c9a4ff", "#aee2ee"], look: {} },
  ...WILDS,
};
const parsed = (l) => ({ ...l, sky: l.sky.map(rgb), fog: rgb(l.fog), air: { ...l.air, hue: rgb(l.air.hue) } }), PLAIN = parsed(plainLook); PLAIN.k = 0;
for (const w of Object.values(WORLDS)) { w.look = parsed({ ...plainLook, ...w.look }); w.cloud = w.spray.map(rgb); w.shine = ["lit:" + w.glow, w.glow, "lit:#ffffff"].map(rgb); }
// Time in the air compared with the ordinary hill, for whatever is laid out by the time a jump takes.
const HERE = { pull: 1, leap: 1, air: 1 }; export const force = (s) => { const w = worlds.find((w) => s > w.a + MELT / 2 && s < w.b + MELT / 2), q = w && WORLDS[w.kind]; return q?.pull ? (q.force ??= { pull: q.pull, leap: q.leap, air: q.leap / q.pull }) : HERE; };
// ---- colours of the ground: every triangle decides for itself on the way from one world to the next.
const PLACE = { snow: 0, "#f1feff": 1, ice: 2, "#d7f6ff": 3, ice2: 4 };
export function paintGround(hue, x, s) { const k = worldOf(x, s); if (!k) return hue; hue = hue.tag || hue; if (typeof hue !== "string") return hue; const w = WORLDS[k]; if (hue === "rock") return w.rock[0]; if (hue === "rock2") return w.rock[1]; if (hue === "#3a4058") return w.pit; const i = PLACE[hue]; return i === undefined ? hue : w.top && past(x, s) > 0.6 ? w.top[i] : w.pave?.(x, s, i) || w.ground[i]; }
// ---- the look: sky, fog and light, blended as you come through a portal.
const BLEND = ["sea", "stars", "earth", "sun", "bow"]; export function mixLook(s) {
  let w = null, k = 0; for (const q of worlds) { const t = smooth(q.a - 45, q.a + 26, s) * (1 - smooth(q.b - 6, q.b + 60, s)); if (t > k) { k = t; w = q; } } if (!w) return PLAIN;
  const A = PLAIN, B = WORLDS[w.kind].look, m = (a, b) => a.map((v, i) => lerp(v, b[i], k)), o = { k, kind: w.kind, sky: A.sky.map((c, i) => m(c, B.sky[i])), fog: m(A.fog, B.fog), far: m(A.far, B.far), wash: m(A.wash, B.wash), ear: A.ear * (B.ear / A.ear) ** k, air: { hue: m(A.air.hue, B.air.hue), fall: lerp(A.air.fall, B.air.fall, k), blow: lerp(A.air.blow, B.air.blow, k), size: lerp(A.air.size, B.air.size, k), kind: k > 0.5 ? B.air.kind : A.air.kind } }; for (const n of BLEND) o[n] = B[n] * k; return o;
}
// What flies up from under the sled.
const DROPS = ["#dff8ff", "#a9e6f0", "#7fd0dd"].map(rgb), MUD = ["#6f3f27", "#824c30", "#9a5f3e"].map(rgb); export function spill(x, s) { const k = worldOf(x, s); return !k ? null : wet(x, s) ? DROPS : sectionAt(s).lava && lakeAt(x, s) ? MUD : WORLDS[k].cloud; }

// ---- stretches of their own. q: this part of the hill, a to b, R: chance, hard: 0 to 1, g: gaps that get tighter
export const OWN = {
  ...WILD_OWN,
  desert: [
    { name: "dunes", long: 180, lay(run, q, a, b, R, hard, g) { const L = b - a; q.shape = (x, s) => { const t = s - a; return 1.55 * env(t, L) * (1 - Math.cos((t * 6.283) / 44 + 0.5 * Math.sin(x * 0.09 + a))) * (1 - smooth(WALL - 9, WALL - 1, Math.abs(x))); }; run.field(["pineA", "pineB", "stumpA", "pineC", "stumpB", "manA"], a + 14, b, g(8.6), { room: 2.6, lo: 0.8, hi: 1.2 }); } },
    { name: "ruins", long: 150, lay(run, q, a, b, R, hard, g) { for (let i = 0; i < 3; i++) { const s = a + 34 + i * 38, x = run.clear(s) + R.range(-1, 1); run.bar("fallen", x, s, 2.3, 1.05, { ry: 0, hop: true }); for (const k of [-1, 1]) { const X = x + k * R.range(6, 9); if (Math.abs(X) < WALL - 3 && free(run, X, s, 2)) run.put("pillarC", X, s, { ry: 0 }); } } run.field(["pillarC", "manB", "barrel", "stumpB", "rockA", "pineB"], a + 14, b, g(7.4), { room: 2.4 }); } },
  ],
  jungle: [
    { name: "river", long: 180, lay(run, q, a, b, R, hard, g) { q.river = [a + 12, b - 12]; const half = 6.4, line = run.line.filter((p) => p.s > a - 60 && p.s < b + 60).map((p) => ({ ...p })); q.mid = (s) => { let i = line.length - 1; while (i > 0 && line[i].s > s) i--; const p = line[i], n = line[i + 1]; return n ? lerp(p.x, n.x, smooth(p.s, n.s, s)) : p.x; }; q.half = half; q.shape = (x, s) => { const e = env(s - a, b - a, 22, 30); return e ? -0.75 * e * (1 - smooth(half - 1.6, half + 0.6, Math.abs(x - q.mid(s)))) : 0; };
      for (let s = a + 34, i = 0; s < b - 22; s += lerp(27, 19, hard), i++) { const k = i % 2 ? 1 : -1, x = run.clear(s) + k * R.range(3.2, 4.6); if (i % 3 === 1) run.put("rockB", x + k * 1.2, s, { k: 0.85 }); else mover(run, "croc", x, s, (m, t) => { m.x = x + Math.sin(t * 0.8) * 0.9; m.ry = k * 1.2 + Math.sin(t * 0.8) * 0.3; }, { ry: k }); }
      run.field(["pineA", "pineB", "bareA", "pineC", "manA", "stumpB"], a + 12, b, g(6.6), { room: 5.4, only: (x, s) => Math.abs(x - q.mid(s)) > half + 1 }); } },
    { name: "toadstools", long: 150, lay(run, q, a, b, R, hard, g) { pads(run, "toad", a, b, 7, 0.55); run.field(["pineA", "pineC", "bareB", "stumpA", "stumpB", "manB"], a + 14, b, g(7), { room: 2.2 }); } },
  ],
  moon: [
    { name: "craters", long: 200, lay(run, q, a, b, R, hard, g) { const list = []; for (let i = 0; i < 60 && list.length < 9; i++) { const c = { x: R.range(-19, 19), s: R.range(a + 32, b - 55), r: R.range(6.5, 10.5) }; if (list.every((o) => Math.hypot(o.x - c.x, o.s - c.s) > o.r + c.r + 2)) list.push(c); } q.craters = list; q.shape = (x, s) => { let h = 0; for (const c of list) { const d = Math.hypot(x - c.x, s - c.s) / c.r; if (d < 1.35) h += d < 1 ? lerp(-0.95, 0.45, d * d) : 0.45 * (1 - smooth(1, 1.35, d)); } return h; }; run.field(["rockA", "stumpA", "stumpB", "bareA", "pineB", "manA", "manB"], a + 14, b, g(9), { room: 2.6, only: (x, s) => list.every((c) => Math.hypot(x - c.x, s - c.s) > c.r + 1.6) }); } },
    { name: "saucers", long: 170, lay(run, q, a, b, R, hard, g) { for (let i = 0; i < 3; i++) { const s = a + 42 + i * 48, k = R.pick([-1, 1]); mover(run, "ufo", 0, s, (m, t) => { m.x = k * Math.sin(t * 0.75) * 15; m.up = 0.2 + 0.1 * Math.sin(t * 1.7); m.ry = t * 1.5; m.rz = Math.cos(t * 0.75) * -k * 0.22; }, { k: 0.8 }); } run.field(["bareB", "pineC", "stumpA", "rockA", "manB", "pineA"], a + 14, b, g(8.4), { room: 2.6 }); } },
  ],
  sea: [
    { name: "shoals", long: 210, lay(run, q, a, b, R, hard, g) { const n = Math.round(lerp(6, 7, hard)); for (let i = 0; i < n; i++) { const s = lerp(a + 36, b - 16, i / (n - 1)), k = i % 2 ? 1 : -1, kind = i % 4 === 3 ? "shark" : i % 2 ? "fishA" : "fishB", v = kind === "shark" ? 5 : R.range(5.5, 8), wide = WALL * 2 - 6, off = R.range(0, 9), school = kind === "shark" ? 1 : 3; for (let j = 0; j < school; j++) mover(run, kind, 0, s + (j ? R.range(-1.8, 1.8) : 0), (m, t) => { const u = ((time(t, off) * v - j * 2.6) % (wide * 2) + wide * 2) % (wide * 2), there = u < wide; m.x = (there ? u - wide / 2 : wide * 1.5 - u) * k; m.up = kind === "shark" ? 0.12 + 0.1 * Math.sin(t * 2) : 0.2 + 0.15 * Math.sin(t * 2.3 + j) + (j % 2) * 0.1; m.ry = there === k > 0 ? 1.57 : -1.57; m.rz = 0; m.wag = Math.sin(t * 9 + j) * 0.16; }, { k: kind === "shark" ? 1 : R.range(0.8, 1) }); } run.field(["stumpA", "stumpB", "bareA", "pineB", "rockA"], a + 14, b, g(9.4), { room: 2.6 }); } },
    { name: "jellies", long: 170, lay(run, q, a, b, R, hard, g) { for (let i = 0; i < 9; i++) { const s = lerp(a + 26, b - 14, i / 8), x = clamp(run.clear(s) + R.pick([-1, 1]) * R.range(i % 3 ? 5 : 3.4, i % 3 ? 12 : 4.6), 4 - WALL, WALL - 4); mover(run, "jelly", x, s, (m, t) => { m.up = 2.4 + 2.2 * Math.sin(t * 0.9); m.k = 1 + 0.08 * Math.sin(t * 3.6); }); } pads(run, "vent", a, b, 5, 0.8); run.field(["pineA", "pineC", "stumpA", "manA", "bareB"], a + 14, b, g(7.8), { room: 2.4 }); } },
  ],
  candy: [
    { name: "jelly", long: 170, lay(run, q, a, b, R, hard, g) { pads(run, "wobble", a, b, 9, 0.7); run.field(["pineA", "pineB", "stumpA", "manA", "manB", "pineC"], a + 14, b, g(7.4), { room: 2.2 }); } },
    { name: "chocolate", long: 180, lay(run, q, a, b, R, hard, g) { q.lake = [a + 10, b - 8]; q.lava = true; run.field(["biscuit", "stumpB", "biscuit"], a + 26, b - 12, g(8), { room: 2.6, lo: 0.85, hi: 1.2 }); run.field(["pineA", "pineC", "stumpA"], a + 6, b, 6.4, { only: (x, s) => Math.abs(x) > WALL - 6 }); } },
  ],
  cave: [
    { name: "crystals", long: 180, lay(run, q, a, b, R, hard, g) { run.field(["column"], a + 24, b - 20, g(15), { room: 3, lo: 0.8, hi: 1.1, tilt: 0 }); run.field(["crystalA", "crystalB", "crystalB", "rockA"], a + 14, b - 4, g(8.2), { room: 2.4, lo: 0.85, hi: 1.4 }); } },
  ],
};
const time = (t, off) => t + off;
// What the ground is made of in those stretches, where it isn't just the ground.
const CHOC = ["#6f3f27", "#7a462c", "#653722", "#824c30", "#744229"].map(rgb), WATER = ["#3aa6b5", "#45b3bf", "#329aac", "#58c1c8"].map(rgb), DUST = ["#9da1b1", "#a6aab9", "#9296a7"].map(rgb);
export function ownTone(x, s, h) { const q = sectionAt(s); if (q.river && s > q.river[0] && s < q.river[1] && Math.abs(x - q.mid(s)) < q.half) return WATER[Math.floor(h * 4)]; if (q.hot) { for (const [p, r] of q.hot) if (s > p && s < r) return LAVA[Math.floor(h * 4)]; } if (q.pond && s > q.pond[0] && s < q.pond[1] && Math.abs(x) < shore(s)) return LAGOON[Math.floor(h * 4)]; if (q.road && s > q.a + 12 && s < q.b - 4 && Math.abs(x - q.line(s)) < q.road) return ROAD[Math.floor(h * 4)]; if (q.craters && q.craters.some((c) => Math.hypot(x - c.x, s - c.s) < c.r * 0.62)) return DUST[Math.floor(h * 3)]; return null; }
const LAVA = ["lit:#ff7a1f", "lit:#ff5f14", "lit:#ff9a35", "lit:#ffb84d"].map(rgb), LAGOON = ["#3fc3dc", "#4fcfe4", "#35b4d0", "#63d9ea"].map(rgb), ROAD = ["#5d6578", "#646c80", "#565e70", "#606879"].map(rgb), shore = (s) => WALL - 6.5 + Math.sin(s * 0.13) * 1.2;
// Lava: only from the air.
export const hot = (x, s) => past(x, s) < 1 && !!sectionAt(s).hot?.some(([p, r]) => s > p + 1 && s < r - 1);
export const chocolate = (h) => CHOC[Math.floor(h * 5)];
export const wet = (x, s) => { const q = sectionAt(s); return (!!q.pond && s > q.pond[0] && s < q.pond[1] && Math.abs(x) < shore(s) - 0.6) || !!q.river && s > q.river[0] && s < q.river[1] && Math.abs(x - q.mid(s)) < q.half - 0.6; };
// Everything that moves, a moment later.
export function move(run, s, dt) { for (const m of run.movers) { if (m.far ? s < m.far[0] || s > m.far[1] : m.s > s + 170 || m.s < s - 30) continue; m.t += dt; const x = m.x; m.f(m, m.t, m.s - s, s); m.v = dt ? (m.x - x) / dt : 0; const { it, o } = m; it.x = m.x; if (!m.keep) o.x = m.x; it.s = o.s = m.s; it.y = m.abs ?? (m.low ? snow : land)(m.x, m.s) + (m.up || 0); if (m.rx !== undefined) it.rx = m.rx; if (m.ry !== undefined) it.ry = m.ry + (m.wag || 0); if (m.rz !== undefined) it.rz = m.rz; if (m.k) it.k = m.k; o.top = m.off ? -1e9 : m.top ?? it.y + m.high; if (!m.keep) o.low = m.up > 0.9 || m.abs !== undefined ? it.y - 0.9 : undefined; run.props.touch(it); } }
// The portal: a ring of rock from cliff to cliff, glowing on the inside.
export function portal(t, w, at, H) {
  const y = profile(at) - 2, N = 34, W = WALL + EDGE_OUT + 2, high = 30, glow = "lit:" + WORLDS[w.kind].glow, [r1, r2] = WORLDS[w.kind].rock, ring = (i) => { const a = Math.PI * (i / N), c = Math.cos(a), e = Math.sin(a), cx = -c * W, cy = y + e * high, R = 2.6 + H(i, at | 0, 90) * 1.2, nx = -c * 0.8, ny = e; const at4 = (o, z) => [cx + nx * o, cy + ny * o, -at + z]; return [at4(-0.9, 1.5), at4(-0.9, -1.5), at4(R * 0.6, -R), at4(R * 1.25, H(i, 3, 91) * 0.5), at4(R * 0.6, R)]; };
  for (let i = 0; i < N; i++) { const A = ring(i), B = ring(i + 1); for (let k = 0; k < 5; k++) { const j = (k + 1) % 5; t.quad(A[k], A[j], B[j], B[k], k === 0 ? glow : H(i, k, 92) > 0 ? r1 : r2, k === 0 ? glow : H(i, k, 93) > 0 ? r1 : r2); } }
}
export const gates = () => worlds.filter((w) => w.kind !== "cave").flatMap((w) => [w.a + MELT / 2, w.b + MELT / 2].filter((s) => s < 1e8).map((s) => ({ s, w })));
