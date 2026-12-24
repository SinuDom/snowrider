// Lays out the run ahead: forest walls, sections, obstacles, embers. A clear line always exists.
import { CHASM, ICE, KICK, MAXF, RAVINE, ROLL, centre, features, heading, height, width } from "./ground.js";
import { syncFeatures } from "./light.js";
import { at } from "./snow.js";
import { clamp, lerp, rng, smooth } from "./util.js";
export const speedAt = (s) => 25 + 22 * (1 - Math.exp(-s / 1500));
const AHEAD = 380;
const HIT = { firA: [0.42, 0.42, 9], firB: [0.36, 0.36, 9], firC: [0.5, 0.5, 9], young: [0.5, 0.5, 2], rockA: [0.9, 0.85, 0.85], rockB: [1.55, 1.45, 1.6], log: [3.1, 0.42, 0.72], cabin: [2.9, 3.7, 6], post: [0.14, 0.14, 3], fence: [1.7, 0.14, 0.95] };
export const NAME = { firA: "a fir", firB: "a fir", firC: "an old fir", young: "a young fir", rockA: "a rock", rockB: "a boulder", log: "a fallen log", cabin: "a cabin", post: "a lamp post", fence: "a fence" };
const PLAN = ["glade", "timber", "kickers", "logs", "timber", "ravine", "river", "village", "rollers", "timber"];
export class Course {
  constructor(scenery) { this.sc = scenery; this.reset(1); }
  reset(seed) {
    this.R = rng(seed); this.sc.clear(); features.length = 0; this.solid = []; this.embers = []; this.lamps = []; this.line = [{ s: -60, u: 0 }, { s: 60, u: 0 }]; this.end = 50; this.n = 0; this.wall = -30; this.sections = [{ kind: "start", a: -60, b: 50 }]; this.emberId = 0;
    this.update(0);
  }
  safe(s) { const l = this.line; let i = l.length - 1; while (i > 0 && l[i].s > s) i--; const a = l[i], b = l[i + 1]; return b ? lerp(a.u, b.u, smooth(a.s, b.s, s)) : a.u; }
  plan(to, wild) { let { s, u } = this.line[this.line.length - 1]; while (s < to + 50) { const d = this.R.range(24, 38); s += d; const m = Math.min(6.2, width(s) - 2.2); u = clamp(u + this.R.range(-1, 1) * d * 0.2 * wild, -m, m); this.line.push({ s, u }); } }
  hold(a, b) { const u = this.safe(a); this.line = this.line.filter((p) => p.s < a || p.s > b); this.line.push({ s: a, u }, { s: b, u }); this.line.sort((p, q) => p.s - q.s); return u; }
  put(kind, u, s, { ry, scale = 1, solid = true, sink = 0.12 } = {}) {
    const fir = kind.startsWith("fir") || kind === "young", it = this.sc.add(kind, at(u, s, -sink * scale), ry ?? (fir ? this.R() * 6.28 : -heading(s)), scale, s, fir ? this.R.range(-0.03, 0.03) : 0, fir ? this.R.range(-0.03, 0.03) : 0); if (!it) return null;
    if (solid) { const h = HIT[kind]; this.solid.push({ kind, u, s, w: h[0] * scale, d: h[1] * scale, h: h[2] * scale, y: height(u, s) }); } return it;
  }
  free(u, s, r, gap) { for (let d = -5; d <= 5; d += 2.5) if (Math.abs(u - this.safe(s + d)) < r + gap) return false; for (const o of this.solid) if (Math.abs(o.s - s) < o.d + r + 1.6 && Math.abs(o.u - u) < o.w + r + 0.9) return false; for (const f of features) { if (f.t === CHASM && s > f.a - 16 && s < f.b + 14) return false; if (f.t === KICK && s > f.a - 15 && s < f.a + 60 && Math.abs(u - f.b) < f.c + 2.4) return false; } return true; }
  scatter(kinds, a, b, step, { gap = 1.7, lo = 0.85, hi = 1.15, w = 0 } = {}) { for (let s = a; s < b; s += step * this.R.range(0.7, 1.3)) { const u = this.R.range(-1, 1) * (width(s) + w), k = this.R.pick(kinds), sc = this.R.range(lo, hi); if (this.free(u, s, HIT[k][0] * sc, gap)) this.put(k, u, s, { scale: sc }); } }
  ember(u, s, h) { const p = at(u, s, h); this.embers.push({ u, s, x: p.x, y: p.y, z: p.z, on: true, ph: this.emberId++ }); }
  trail(a, n, step = 4.5) { for (let i = 0; i < n; i++) { const s = a + i * step; this.ember(this.safe(s), s, 0.8); } }
  kicker(s, w, h) { const v = speedAt(s) * 1.02, end = s + v * 1.4, u = this.hold(s - 16, end); features.push({ t: KICK, a: s, b: u, c: w, d: h }); const vy = v * (2 * h / 11); for (let i = 1; i <= 7; i++) { const t = (i / 8) * (2 * vy / 32); const y0 = height(u, s - 0.05), sl = -0.22; this.ember(u, s + v * t, 0); const e = this.embers[this.embers.length - 1]; e.y = Math.max(e.y + 0.8, y0 + 0.8 + (vy + sl * v) * t - 16 * t * t); } return u; }

  section() {
    const R = this.R, kind = this.n < 1 ? "glade" : PLAN[this.n % PLAN.length], hard = clamp(this.n / 14, 0, 1), a = this.end, L = { glade: 130, timber: 230, kickers: 260, logs: 220, ravine: 250, river: 250, village: 230, rollers: 220 }[kind], b = a + L, dense = lerp(1.4, 0.7, hard);
    this.sections.push({ kind, a, b }); this.plan(b, { river: 0.8, kickers: 0.5, glade: 0.7 }[kind] ?? lerp(0.95, 1.25, hard));
    if (kind === "glade") { this.scatter(["firB", "young", "rockA"], a + 30, b, 15); this.trail(a + 24, 6); }
    if (kind === "timber") { this.scatter(["firA", "firB", "firC", "firA", "young"], a + 14, b - 10, 5.4 * dense, { w: 2, lo: 0.8, hi: 1.15, gap: lerp(1.75, 1.45, hard) }); this.trail(a + 40, 5); this.trail(a + 130, 6); }
    if (kind === "kickers") { for (const f of [0.2, 0.62]) this.kicker(a + L * f, 2.3, R.range(1.5, 1.9) + hard * 0.3); syncFeatures(); this.scatter(["rockA", "firB", "young", "rockB"], a + 10, b, 9 * dense); }
    if (kind === "logs") { for (let s = a + 34; s < b - 20; s += 46) { const u = clamp(this.safe(s) + R.range(-1, 1), -5, 5); this.put("log", u, s, { ry: -heading(s) + R.range(-0.12, 0.12), sink: 0.05 }); const o = this.solid[this.solid.length - 1]; if (o) o.hop = true; for (let i = -1; i <= 1; i++) this.ember(this.safe(s), s + i * 4.2, i ? 1.5 : 2.2); } this.scatter(["firA", "firB", "rockA"], a + 12, b, 9 * dense, { gap: 2 }); }
    if (kind === "ravine") { features.push({ t: RAVINE, a, b, d: 13 }); const k = this.kicker(a + 128, 2.2, 1.7); syncFeatures(); this.scatter(["rockA", "rockB", "rockA"], a + 34, b - 20, 9.5 * dense); this.trail(a + 40, 7); }
    if (kind === "river") { features.push({ t: ICE, a, b }); for (const f of [0.3, 0.55, 0.8]) { const s = a + L * f, w = R.range(6, 8) + hard * 3; this.hold(s - 12, s + w + 12); features.push({ t: CHASM, a: s, b: s + w, c: 0, d: 7 }); for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4; const p = at(this.safe(s), s + w * t, 1.6 + 1.2 * Math.sin(t * Math.PI), true); this.embers.push({ u: this.safe(s), s: s + w * t, x: p.x, y: p.y, z: p.z, on: true, ph: this.emberId++ }); } } syncFeatures(); this.scatter(["rockA", "rockB", "log"], a + 26, b - 14, 13 * dense, { gap: 1.9 }); }
    if (kind === "village") { for (let i = 0; i < 6; i++) { const s = a + 26 + i * 34, k = i % 2 ? 1 : -1, u = k * (width(s) + R.range(2.4, 5)); this.put("cabin", u, s, { ry: -heading(s) + k * R.range(-0.4, 0.4) + (R.chance(0.5) ? Math.PI : 0), sink: 0.5 }); } for (let s = a + 12; s < b - 6; s += 25) for (const k of [-1, 1]) { const u = this.safe(s) + k * R.range(2.5, 3.4); if (Math.abs(u) < width(s) + 1.5) { const it = this.put("post", u, s, { ry: -heading(s) + (k > 0 ? Math.PI : 0) }); if (it) this.lamps.push({ s, x: it.x - k * 0.55, y: it.y + 2.1, z: it.z }); } } this.scatter(["fence", "fence", "rockA", "young"], a + 20, b - 10, 11 * dense); this.trail(a + 60, 6); this.trail(a + 150, 6); }
    if (kind === "rollers") { features.push({ t: ROLL, a, b, d: 1.15 }); syncFeatures(); this.scatter(["firB", "young", "rockA", "firA"], a + 24, b - 16, 11 * dense, { gap: 2.1 }); this.trail(a + 50, 6); this.trail(a + 130, 6); }
    this.n++; this.end = b;
  }
  forest(s) { // walls of trees either side, thick at the edge
    const R = this.R, sec = this.sections.find((q) => s >= q.a && s < q.b), k = sec?.kind;
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const near = i === 0; let out = near ? R.range(1.6, 4.2) : i === 1 ? R.range(5, 14) : R.range(14, 42); if (k === "ravine") out = i ? out + 7 : R.range(8.5, 12); if (k === "river" && near) out += 1.5;
      const u = side * (width(s) + out), at2 = s + R.range(-1.4, 1.4); if (R.chance(near ? 0.7 : i === 1 ? 0.85 : 0.75) === false) continue;
      if (near && this.solid.some((o) => o.kind === "cabin" && Math.abs(o.s - at2) < 6 && Math.sign(o.u) === side)) continue; if (i === 1 && k === "village" && this.solid.some((o) => o.kind === "cabin" && Math.abs(o.s - at2) < 6 && Math.sign(o.u) === side && Math.abs(o.u - u) < 6)) continue;
      this.put(R.pick(near ? ["firA", "firB", "firB", "firA"] : ["firA", "firC", "firB", "firC"]), u, at2, { scale: R.range(0.8, 1.25), solid: out < 9 });
    }
  }
  update(s) {
    while (this.end < s + AHEAD + 30) this.section();
    let n = s < 1 ? 1e9 : 4; while (this.wall < s + AHEAD && n-- > 0) { this.forest(this.wall); this.wall += 3; }
    if (Math.floor(s / 20) !== this.swept) { this.swept = Math.floor(s / 20); const o = s - 22; this.sc.sweep(o); this.solid = this.solid.filter((q) => q.s + q.d > o); this.embers = this.embers.filter((e) => e.s > o); this.lamps = this.lamps.filter((e) => e.s > o); this.sections = this.sections.filter((e) => e.b > o); while (this.line.length > 3 && this.line[1].s < o) this.line.shift(); for (let i = features.length - 1; i >= 0; i--) { const f = features[i]; if ((f.t === KICK ? f.a + 4 : f.b) < o) features.splice(i, 1); } if (features.length > MAXF) console.warn("too many features", features.length); }
    syncFeatures();
  }
}
