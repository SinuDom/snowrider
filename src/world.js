// Streams the mountain: terrain chunks, zones, obstacles, soap and moving things.
import * as THREE from "three";
import { Track, HALF, GEYSER, GRAVITY, RAMP, centre, heading, place, speedAt } from "./track.js";
import { Pools } from "./props.js";
import { C, painted, snowMaterial } from "./look.js";
import { clamp, lerp, noise, rng, smooth } from "./util.js";

const CHUNK = 50, AHEAD = 340, BEHIND = 45, ROW = 2.5;
const COLS = [-96, -76, -60, -48, -39, -32, -27.5, -25, -23.6, -22.9, -22.2, -21.4, -20.4, -18.2, -15.8, -13.4, -11, -8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.4, 11, 13.4, 15.8, 18.2, 20.4, 21.4, 22.2, 22.9, 23.6, 25, 27.5, 32, 39, 48, 60, 76, 96];
const jig = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return (h - Math.floor(h)) * 2 - 1; };

// size = half width, half length, height of the thing you can hit.
const SIZE = { firA: [0.62, 0.6, 5], firB: [0.6, 0.6, 4], firC: [0.75, 0.7, 5], firD: [0.7, 0.6, 4], firE: [0.55, 0.5, 3.4], rockA: [1.05, 0.95, 1.05], rockB: [1.5, 1.35, 1.6], goat: [0.55, 0.9, 1.45], pylon: [0.45, 0.45, 9], chair: [0.95, 0.4, 2.2], parasolA: [0.95, 0.8, 2.6], parasolB: [0.95, 0.8, 2.6], loungerA: [0.7, 1.1, 1.35], loungerB: [0.7, 1.1, 1.35], hutA: [1.45, 1.5, 3.2], hutB: [1.45, 1.5, 3.2], angler: [0.6, 0.6, 2], pool: [2.3, 2.2, 0.75], snowgun: [0.8, 0.8, 2], radio: [0.9, 0.6, 1.5] };
export const NAMES = { firA: "a fir tree", firB: "a fir tree", firC: "a fir tree", firD: "a fir tree", firE: "a small tree", rockA: "a rock", rockB: "a big rock", goat: "a goat", pylon: "a lift pylon", chair: "a chairlift", parasolA: "someone's lunch", parasolB: "someone's lunch", loungerA: "a sunbather", loungerB: "a sunbather", hutA: "a fishing hut", hutB: "a fishing hut", angler: "an angler", pool: "a hot tub", snowgun: "a snow cannon", radio: "lost luggage" };

export const ZONES = {
  nursery: { name: "Nursery Slope", len: 330 }, terrace: { name: "Sun Terrace", len: 360 }, lift: { name: "Lift Line", len: 380 }, lake: { name: "Thin Ice", len: 400, ice: true },
  springs: { name: "Hot Springs", len: 380 }, goats: { name: "Goat Pass", len: 400 }, jump: { name: "The Big One", len: 330 }, woods: { name: "Old Pines", len: 340 },
};
const ORDER = ["nursery", "terrace", "lift", "jump", "goats", "springs", "lake", "woods"];

export class World {
  constructor(scene) {
    this.scene = scene; this.snowMat = snowMaterial();
    this.paint = painted({ grain: 0.07, scale: 3 });
    this.pools = new Pools(scene, this.paint);
    this.waterMat = new THREE.MeshLambertMaterial({ color: "#1f7f9c", emissive: "#0b3a55", emissiveIntensity: 0.6 });
    this.bannerGeo = new THREE.PlaneGeometry(19, 1.5); this.banners = [];
    this.reset(1);
  }
  reset(seed) {
    for (const c of this.chunks?.values() || []) this.freeChunk(c);
    for (const b of this.banners) { this.scene.remove(b); b.material.map.dispose(); b.material.dispose(); }
    this.banners = []; this.chunks = new Map(); this.pools.clear();
    this.track = new Track(); this.R = rng(seed); this.seed = seed;
    this.solid = []; this.soaps = []; this.movers = []; this.vents = []; this.guns = []; this.gates = []; this.decor = []; this.steam = []; this.line = [];
    this.lane = 0; this.laneTo = 0; this.end = 0; this.count = 0; this.bag = []; this.time = 0;
    this.track.zones.push({ kind: "start", name: "", from: -400, to: 45 }); this.end = 45;
    this.trees(-60, 45);
    this.update(0, 0);
  }

  /* ---------- the safe line: every obstacle keeps clear of it ---------- */
  safe(s) {
    const l = this.line; if (!l.length) return 0;
    let i = l.length - 1; while (i > 0 && l[i].s > s) i--;
    const a = l[i], b = l[i + 1]; if (!b) return a.u; return lerp(a.u, b.u, smooth(a.s, b.s, s));
  }
  plan(from, to, wild) {
    if (!this.line.length) this.line.push({ s: from - 20, u: 0 });
    let s = this.line[this.line.length - 1].s, u = this.line[this.line.length - 1].u;
    while (s < to + 40) { const d = this.R.range(30, 46); s += d; u = clamp(u + this.R.range(-1, 1) * d * 0.2 * wild, -8, 8); this.line.push({ s, u }); }
  }

  /* ---------- placing things ---------- */
  put(kind, u, s, { ry = 0, scale = 1, solid = true, lift = 0, ...extra } = {}) {
    const p = place(this.track, u, s, lift), it = this.pools.add(kind, p.x, p.y, p.z, ry - heading(s), scale, { s0: s, u0: u });
    it.u = u; it.at = s; it.lift = lift;
    if (solid && SIZE[kind]) { const [w, d, h] = SIZE[kind]; const o = { kind, u, s, w: w * scale, d: d * scale, h: h * scale, item: it, lift, ...extra }; this.solid.push(o); it.solid = o; return o; }
    this.decor.push(it); return it;
  }
  free(u, s, r, gap = 1.9) {
    for (let d = -3; d <= 3; d += 1.5) if (Math.abs(u - this.safe(s + d)) < r + gap) return false;
    for (const o of this.solid) if (Math.abs(o.s - s) < o.d + r + 0.8 && Math.abs(o.u - u) < o.w + r + 0.6) return false;
    for (const g of this.track.gaps) if (s > g.from - 14 && s < g.to + 12) return false;
    for (const r2 of this.track.ramps) if (s > r2.s0 - 8 && s < r2.s1 + 42 && Math.abs(u - r2.u) < r2.w + r + 0.8) return false;
    return true;
  }
  scatter(kinds, from, to, step, per, opt = {}) {
    for (let s = from; s < to; s += step * this.R.range(0.75, 1.25)) for (let i = 0; i < per; i++) {
      if (per % 1 && i > per - 1 && !this.R.chance(per % 1)) break;
      const kind = this.R.pick(kinds), sc = this.R.range(opt.lo ?? 0.9, opt.hi ?? 1.2), at = s + this.R.range(-3, 3), u = this.R.range(-1, 1) * (opt.width ?? HALF + 2);
      if (at > to || !this.free(u, at, SIZE[kind][0] * sc, opt.gap)) continue;
      this.put(kind, u, at, { ry: opt.face ? this.R.range(-0.5, 0.5) : this.R() * 6.28, scale: sc });
    }
  }
  trail(from, n, { step = 3, arc = 0, u, side = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const s = from + i * step, t = n > 1 ? i / (n - 1) : 0, uu = (u ?? this.safe(s)) + side * Math.sin(t * Math.PI);
      const g = this.track.gapAt(s); const h = 0.75 + arc * 4 * t * (1 - t);
      const p = place(this.track, uu, s, h), it = this.pools.add("soap", p.x, p.y, p.z, i * 0.5);
      this.soaps.push({ u: uu, s, h, item: it, y: p.y, gap: !!g });
    }
  }
  // Soap hung exactly where a tub launched at vy (relative to the slope) will fly.
  airTrail(u, from, vy, n, from0 = 0) {
    const v = speedAt(from), T = (2 * vy) / GRAVITY;
    for (let i = 0; i < n; i++) { const t = T * (0.12 + 0.76 * (i / (n - 1))), s = from + v * t, h = 0.9 + from0 * (1 - t / T) + vy * t - (GRAVITY / 2) * t * t, p = place(this.track, u, s, h); this.soaps.push({ u, s, h, y: p.y, item: this.pools.add("soap", p.x, p.y, p.z, i * 0.5) }); }
  }
  bankTrail(from, dir) { // soap up on the bank, for people who ride the walls
    for (let i = 0; i < 9; i++) { const t = i / 8, s = from + i * 3.4, u = dir * (7 + 9.5 * Math.sin(t * Math.PI)); const p = place(this.track, u, s, 0.75); this.soaps.push({ u, s, h: 0.75, y: p.y, item: this.pools.add("soap", p.x, p.y, p.z, i * 0.5) }); }
  }
  trees(from, to, kinds = ["firA", "firB", "firC", "firD", "firA", "firB"], dense = 1) {
    for (let s = from; s < to; s += 4.2 / dense) for (const k of [-1, 1]) if (this.R.chance(0.72)) {
      const a = 25.5 + Math.pow(this.R(), 1.5) * 34; this.put(this.R.pick(kinds), k * a, s + this.R.range(-2, 2), { solid: false, scale: this.R.range(1.1, 2), ry: this.R() * 6, lift: -0.4 });
    }
  }
  rampAt(u, s) { const r = { u, s0: s, s1: s + RAMP.len, w: RAMP.half, rise: RAMP.rise }; this.track.ramps.push(r); const it = this.put("ramp", u, s + 3.5, { solid: false }); it.rx = this.track.slope(s + 3.5); return r; }
  gap(from, len, depth, bridges = []) { const g = { from, to: from + len, depth, bridges }; this.track.gaps.push(g); return g; }

  addZone() {
    const R = this.R;
    let kind;
    if (this.count < ORDER.length) kind = ORDER[this.count];
    else { if (!this.bag.length) { this.bag = [...ORDER].sort(() => R() - 0.5); if (this.bag[0] === this.lastKind) this.bag.push(this.bag.shift()); } kind = this.bag.shift(); }
    this.lastKind = kind;
    const def = ZONES[kind], from = this.end, to = from + def.len, hard = clamp(this.count / 10, 0, 1), z = { kind, ...def, from, to, n: this.count };
    this.track.zones.push(z);
    if (kind === "jump") z.shape = jumpShape;
    if (kind === "lake") z.shape = (t) => 0.13 * smooth(0, 40, t) * Math.min(t, 360);
    this.plan(from, to, kind === "jump" ? 0.4 : lerp(0.8, 1.15, hard));
    const a = from + 26, b = to - 16, tight = lerp(1, 0.7, hard);
    this[kind](a, b, tight, hard, z);
    if (kind !== "woods") this.trees(from, to, undefined, kind === "nursery" ? 1.5 : 1.05);
    // The gate that names the zone.
    const g = place(this.track, 0, from + 4); const it = this.put("gate", 0, from + 4, { solid: false }); this.gates.push({ s: from + 4, z, item: it });
    const banner = this.banner(def.name); banner.position.set(g.x, g.y + 5.03, g.z + 0.16); banner.rotation.y = -heading(from + 4); this.scene.add(banner); banner.userData.s = from; this.banners.push(banner);
    this.count++; this.end = to;
  }
  banner(text) {
    const c = document.createElement("canvas"); c.width = 1216; c.height = 96; const x = c.getContext("2d");
    x.fillStyle = "#2a1210"; x.fillRect(0, 0, 1216, 96); [["#b93226", 6], ["#e2632a", 12], ["#e6a63a", 18]].forEach(([f, i]) => { x.strokeStyle = f; x.lineWidth = 5; x.strokeRect(i, i, 1216 - i * 2, 96 - i * 2); });
    x.fillStyle = "#f6e8c8"; x.font = "58px Righteous, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.letterSpacing = "6px"; x.fillText(text, 608, 51);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.Mesh(this.bannerGeo, new THREE.MeshLambertMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.25, side: THREE.DoubleSide }));
  }

  /* ---------- zones ---------- */
  nursery(a, b, tight, hard) {
    const R = this.R;
    for (let s = a, i = 0; s < b - 10; s += 27, i++) { const u = this.safe(s); for (const k of [-1, 1]) this.put(i % 2 ? "flagT" : "flagR", u + k * 2.5, s, { solid: false }); this.gates.push({ s, u, w: 2.5, slalom: true }); if (i % 2 === 0) this.trail(s + 5, 5); }
    this.scatter(["firA", "firB", "firE", "rockA", "firD"], a + 10, b, 11 * tight, 2.5);
    for (let i = 0; i < 3; i++) { const s = a + 50 + i * 90, k = R.chance(0.5) ? 1 : -1; const o = this.put("snowgun", k * R.range(12, 14), s, { ry: k * -0.9 }); this.guns.push({ o, k }); }
  }
  terrace(a, b, tight) {
    const R = this.R;
    for (const f of [0.14, 0.5, 0.82]) { const s = lerp(a, b, f), u = this.safe(s); this.rampAt(u, s); this.airTrail(u, s + RAMP.len, speedAt(s) * RAMP.rise * 1.35 / RAMP.len, 7, RAMP.rise * 0.6); }
    this.scatter(["parasolA", "parasolB", "loungerA", "loungerB", "parasolA", "loungerB", "radio"], a, b, 11 * tight, 3, { face: true, lo: 1, hi: 1.1 });
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) this.put(R.pick(["chaletA", "chaletB"]), k * R.range(29, 35), a + 20 + i * 62 + R.range(-8, 8), { solid: false, ry: k * -1.2, scale: R.range(1, 1.35), lift: -0.6 });
    this.bankTrail(lerp(a, b, 0.32), R.chance(0.5) ? 1 : -1);
  }
  lift(a, b, tight, hard) {
    const R = this.R;
    for (let s = a + 12, i = 0; s < b; s += 44, i++) for (const k of [-1, 1]) { const u = k * 5.6; if (this.free(u, s, 0.5, 1.4)) this.put("pylon", u, s); }
    for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const o = this.put("chair", k * 5.6 + (k > 0 ? -2.5 : 2.5), a + i * 38 + (k > 0 ? 18 : 0)); this.movers.push({ type: "chair", o, from: a - 10, to: b + 12, v: k > 0 ? -5 - 4 * hard : 4, ph: i }); }
    this.scatter(["rockA", "firE", "firB"], a, b, 13 * tight, 2.5);
    for (let i = 0; i < 4; i++) this.trail(a + 26 + i * 84, 6);
    this.bankTrail(lerp(a, b, 0.55), R.chance(0.5) ? 1 : -1);
  }
  lake(a, b, tight, hard, z) {
    const R = this.R; z.ice = true;
    for (let s = a + 34, i = 0; s < b - 40; s += 64, i++) { const len = lerp(6, 10, hard) + R.range(0, 2.5); this.gap(s, len, 2.6); this.trail(s - 4, 6, { arc: 0.75, step: (len + 8) / 5 }); }
    this.scatter(["hutA", "hutB", "angler", "angler", "rockA", "hutA"], a, b, 12 * tight, 2.4, { face: true, lo: 1, hi: 1.1 });
  }
  springs(a, b, tight) {
    const R = this.R;
    for (let s = a + 18, i = 0; s < b - 40; s += 52, i++) { const u = this.safe(s), it = this.put("vent", u, s, { solid: false, scale: 1.15 }); this.vents.push({ u, s, r: 2.3, item: it, ph: i * 0.8 }); this.airTrail(u, s, GEYSER, 9); }
    this.scatter(["pool", "rockB", "rockA", "pool", "firE"], a, b, 12 * tight, 2.6, { lo: 0.95, hi: 1.1, gap: 2.2 });
    for (const o of this.solid) if (o.kind === "pool" && o.s > a) this.steam.push({ u: o.u, s: o.s });
    this.bankTrail(lerp(a, b, 0.45), R.chance(0.5) ? 1 : -1);
  }
  goats(a, b, tight, hard) {
    const R = this.R;
    for (const f of [0.22, 0.55, 0.86]) { const s = lerp(a, b, f), len = R.range(10, 13) + hard * 3, u = this.safe(s + len / 2); const g = this.gap(s, len, 26, [{ u, w: 2.1 }]); g.deck = true; const p0 = this.track.base(s), p1 = this.track.base(s + len), it = this.pools.add("plank", centre(s + len / 2) + u, (p0 + p1) / 2 + 0.06, -(s + len / 2), -heading(s + len / 2), 1, { sz: Math.hypot(len + 1.6, p1 - p0), rx: Math.atan2(p1 - p0, len), at: s + len }); this.decor.push(it); this.trail(s - 3, 5, { step: (len + 6) / 4, u }); }
    this.scatter(["rockA", "rockB", "rockA"], a, b, 11 * tight, 2.6);
    for (let i = 0; i < 9 + hard * 5; i++) { const s = R.range(a + 5, b - 5); if (this.track.gaps.some((g) => s > g.from - 9 && s < g.to + 7)) continue; const o = this.put("goat", R.range(-9, 9), s, { ry: Math.PI / 2 }); this.movers.push({ type: "goat", o, v: R.range(1.3, 2.6) * (R.chance(0.5) ? 1 : -1), ph: R() * 6, min: -12, max: 12 }); }
  }
  jump(a, b, tight, hard, z) {
    z.lip = z.from + 165;
    for (let s = a; s < z.lip - 6; s += 13) for (const k of [-1, 1]) this.put(Math.round(s / 13) % 2 ? "flagR" : "flagT", k * 8.5, s, { solid: false });
    this.trail(a + 8, 8); this.trail(a + 70, 8);
    const v = speedAt(z.lip), up = this.track.slope(z.lip - 1.5) * v, y0 = this.track.base(z.lip - 0.2), u = this.safe(z.lip);
    for (let i = 0; i < 16; i++) { const t = 0.12 + i * 0.1, s = z.lip + v * t, y = y0 + 1 + up * t - (GRAVITY / 2) * t * t, p = place(this.track, u, s); if (y < p.y + 0.6) break; this.soaps.push({ u, s, h: y - p.y, y, item: this.pools.add("soap", p.x, y, p.z, i * 0.5) }); }
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) this.put("stand", k * 28, z.lip + 28 + i * 22, { solid: false, ry: k * -Math.PI / 2 });
    this.scatter(["rockA", "firE"], a, z.lip - 50, 24, 2);
  }
  woods(a, b, tight) {
    this.scatter(["firA", "firB", "firC", "firD", "firA", "firE"], a, b, 8.5 * tight, 3, { lo: 0.95, hi: 1.35, width: HALF + 5 });
    for (let i = 0; i < 4; i++) this.trail(a + 12 + i * 78, 7);
    this.trees(a - 26, b + 16, ["firA", "firC", "firA", "firB"], 1.9);
  }

  /* ---------- terrain ---------- */
  makeChunk(i) {
    const s0 = i * CHUNK, s1 = s0 + CHUNK, t = this.track, rows = [];
    for (let s = s0; s <= s1 + 0.01; s += ROW) rows.push(s);
    const cut = (v) => { if (v > s0 && v < s1) rows.push(v - 0.004, v + 0.004); };
    for (const g of t.gaps) { cut(g.from); cut(g.to); }
    for (const z of t.zones) if (z.lip) cut(z.lip);
    rows.sort((p, q) => p - q);
    // Loose triangles, each with its own shade, so the snow reads as cut facets.
    const nR = rows.length, nC = COLS.length, V = [], pos = [], col = [], lane = [], c = new THREE.Color();
    for (let r = 0; r < nR; r++) for (let k = 0; k < nC; k++) {
      const flat = rows[r], edge = Math.abs(flat / ROW - Math.round(flat / ROW)) > 1e-6, sj = edge ? 0 : jig(Math.round(flat / ROW), k + 50) * 0.95, seam = edge || r === 0 || r === nR - 1, s = flat + (seam ? 0 : sj), gapNear = t.gaps.some((g) => flat > g.from - 4 && flat < g.to + 4) || t.zones.some((z) => z.lip && Math.abs(flat - z.lip) < 4), q = Math.round(flat / ROW);
      const w = Math.min(COLS[k + 1] - COLS[k] || 9, COLS[k] - COLS[k - 1] || 9), u = COLS[k] + (edge ? 0 : jig(k, q) * w * 0.3), at = gapNear ? flat : s, a = Math.abs(u);
      const y = t.snow(u, at) + (edge ? 0 : jig(k + 9, q + 5) * (a < 12 ? 0.07 : a < 20 ? 0.22 : a < 21 ? 0.1 : a < 24 ? 0.4 : 0.7));
      V.push([centre(at) + u, y, -at, u, at, y - t.base(at)]);
    }
    const tri = (A, B, D, id, wall) => {
      const u = (A[3] + B[3] + D[3]) / 3, s = (A[4] + B[4] + D[4]) / 3, z = t.zoneAt(s), g = t.gapAt(s), a = Math.abs(u), n = jig(id, i * 3 + 1);
      const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], bx = D[0] - A[0], by = D[1] - A[1], bz = D[2] - A[2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, up = Math.abs(ny) / Math.hypot(nx, ny, nz);
      const ice = z.ice && a < 14 && s > z.from + 12 && s < z.to - 8, rock = !ice && (g ? up < 0.8 || a < 60 : wall);
      if (rock) c.set("#ffffff").multiplyScalar(0.94 + n * 0.1); else if (ice) c.set(n > 0.35 ? "#dff8fb" : n > -0.3 ? "#a5e2ec" : "#7fd0e0"); else c.set(n > 0.3 ? "#ffffff" : n > -0.35 ? "#f3f8ff" : "#e0edfc");
      for (const P of [A, B, D]) { pos.push(P[0], P[1], P[2]); col.push(c.r, c.g, c.b); lane.push(P[3], rock ? 1 : 0, P[5]); }
    };
    for (let r = 0; r < nR - 1; r++) for (let k = 0; k < nC - 1; k++) { const j = r * nC + k, m = Math.abs((COLS[k] + COLS[k + 1]) / 2), wall = m > 20.4 && m < 23.6, a = V[j], b = V[j + 1], d = V[j + nC], e = V[j + nC + 1]; if (jig(r + i * 20, k) > 0) { tri(a, b, d, j * 2, wall); tri(b, e, d, j * 2 + 1, wall); } else { tri(a, b, e, j * 2, wall); tri(a, e, d, j * 2 + 1, wall); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute("lane", new THREE.Float32BufferAttribute(lane, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, this.snowMat); mesh.castShadow = true; mesh.receiveShadow = true; this.scene.add(mesh);
    const extra = [];
    for (const g of t.gaps) if (!g.deck && g.from >= s0 && g.from < s1) { const w = new THREE.Mesh(new THREE.PlaneGeometry(70, g.to - g.from + 1), this.waterMat), m = (g.from + g.to) / 2; w.rotation.x = -Math.PI / 2 + t.slope(m) * 0; w.position.set(centre(m), Math.min(t.base(g.from), t.base(g.to)) - 0.75, -m); w.receiveShadow = true; this.scene.add(w); extra.push(w); }
    return { mesh, extra };
  }
  freeChunk(c) { this.scene.remove(c.mesh); c.mesh.geometry.dispose(); for (const e of c.extra) { this.scene.remove(e); e.geometry.dispose(); } }

  update(s, dt) {
    this.time += dt;
    while (this.end < s + AHEAD + 60) this.addZone();
    const i0 = Math.floor((s - BEHIND) / CHUNK), i1 = Math.floor((s + AHEAD) / CHUNK);
    let made = 0;
    for (let i = i0; i <= i1; i++) if (!this.chunks.has(i) && (dt === 0 || made < 1)) { this.chunks.set(i, this.makeChunk(i)); made++; }
    for (const [i, c] of this.chunks) if (i < i0) { this.freeChunk(c); this.chunks.delete(i); }
    if (Math.floor(s / 50) !== this.swept) { this.swept = Math.floor(s / 50); this.sweep(s - BEHIND); }
    this.move(dt, s);
    this.pools.flush();
  }
  sweep(s) {
    const gone = new Set(), old = (list, at) => list.filter((o) => at(o) > s || (gone.add(o.item || o), false));
    this.solid = old(this.solid, (o) => o.s); this.soaps = old(this.soaps, (o) => o.s); this.decor = old(this.decor, (o) => o.at); this.vents = this.vents.filter((v) => v.s > s); this.steam = this.steam.filter((v) => v.s > s);
    this.movers = this.movers.filter((m) => (m.type === "chair" ? m.to > s && (m.o.s > s || !gone.has(m.o.item)) : m.o.s > s)); this.guns = this.guns.filter((g) => g.o.s > s); this.gates = this.gates.filter((g) => g.s > s);
    while (this.line.length > 2 && this.line[1].s < s) this.line.shift();
    this.pools.drop(gone);
    this.banners = this.banners.filter((b) => { if (b.userData.s > s) return true; this.scene.remove(b); b.material.map.dispose(); b.material.dispose(); return false; });
    // Zones with a lasting height change fold it into the base so they can be forgotten.
    for (const z of this.track.zones) if (z.to <= s && z.shape) { this.track.settled = (this.track.settled || 0) + z.shape(z.to - z.from); z.shape = null; }
    this.track.forget(s);
  }
  move(dt, s) {
    const t = this.track;
    for (const m of this.movers) {
      const o = m.o, it = o.item; if (o.gone) continue;
      if (m.type === "chair") { o.s += m.v * dt; if (o.s < m.from) o.s = m.to; if (o.s > m.to) o.s = m.from; it.rz = Math.sin(this.time * 1.4 + m.ph) * 0.05; it.at = o.s; }
      else { if (Math.abs(o.s - s) > 170) continue; let u = o.u + m.v * dt; if (u > m.max || u < m.min) { m.v *= -1; u = clamp(u, m.min, m.max); } for (const q of this.solid) if (q !== o && Math.abs(q.s - o.s) < q.d + 0.9 && Math.abs(q.u - u) < q.w + 1 && Math.abs(q.u - u) < Math.abs(q.u - o.u)) { m.v *= -1; u = o.u; break; } o.u = u; it.ry = (m.v > 0 ? -Math.PI / 2 : Math.PI / 2) - heading(o.s); it.rz = 0; it.hop = Math.abs(Math.sin(this.time * 7 + m.ph)) * 0.13; }
      const p = place(t, o.u, o.s); it.x = p.x; it.y = p.y + (it.hop || 0); it.z = p.z; this.pools.touch(it);
    }
    for (const b of this.soaps) if (b.item.on && b.s < s + 130) { b.item.ry += dt * 2.4; b.item.y = b.y + Math.sin(this.time * 3 + b.s) * 0.08; this.pools.touch(b.item); }
  }
}
function jumpShape(t) { // a long run-in, a curling lip, then a big drop on to a steep landing
  return t < 165 ? 0.0035 * Math.max(0, t - 110) ** 2 : -8 - 7 * smooth(165, 250, t);
}
