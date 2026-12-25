// How every run begins: over the edge, down the drop, deep into the soft snow at the bottom, and out of it at full speed.
import { clamp, damp, smooth } from "./util.js";
export const DIVE = [11, 55], SOFT = [55, 80], CLEAR = 115, STARS = 103; // metres down the hill
const r = () => Math.random() * 2 - 1, WAIT = 0.8;
export const soft = (s) => smooth(SOFT[0], SOFT[0] + 5, s) * (1 - smooth(SOFT[1] - 1, SOFT[1] + 3, s));
// Fine snow thrown up by a sled ploughing through it, off both sides of the nose.
export function plough(fx, p, yaw, v, k, real, left) {
  let n = left + real * k * 300; const sx = Math.sin(yaw), sz = -Math.cos(yaw); while (n > 1) { n--; const e = Math.random() < 0.5 ? -1 : 1, d = 1.25 - Math.random() * 1.3, w = 0.35 + Math.random() * 0.4, out = 1.4 + Math.random() * 4.2, on = v * (0.6 + Math.random() * 0.32); fx.shard(p.x + sx * d - sz * e * w, p.y + 0.25 + Math.random() * 0.2, p.z + sz * d + sx * e * w, sx * on - sz * e * out, 1.2 + Math.random() * 3.6, sz * on + sx * e * out, 0.016 + Math.random() ** 2 * 0.05, 0.5 + Math.random() * 0.5); } return n;
}
export class Start {
  constructor({ fx, sound, calm }) { Object.assign(this, { fx, sound, calm }); this.reset(); }
  reset() { this.on = true; this.jolt = this.punch = this.sink = this.rush = this.deep = this.fov = this.left = this.shed = this.t = 0; this.x = this.y = this.z = this.up = 0; this.edge = false; document.body.removeAttribute("data-start"); }
  begin() { this.reset(); document.body.setAttribute("data-start", ""); }
  over() { this.reset(); this.on = false; }
  // Speed: soft snow holds you back, and breaking out of it lets you go.
  ride(P, far, dt) {
    if (!this.on) return; if (!P.air) { const k = soft(P.s); if (k) P.v -= Math.max(0, P.v - 16.5) * 2.1 * k * dt; } if (this.punch > 0) { P.v += Math.max(0, 35 - P.v) * 3.4 * dt; this.punch -= dt; }
    if (!this.edge && far < DIVE[0] + 2 && P.s >= DIVE[0] + 2) { this.edge = true; this.sound.dive(); }
    const past = (s) => far < s && P.s >= s && P.s - far < 2;
    if (past(SOFT[0] + 2) && !P.air) { this.jolt = 0.8; P.v *= 0.86; this.sound.whump(0.8); this.left += 70; }
    if (past(SOFT[1])) { this.jolt = Math.max(this.jolt, 0.75); this.punch = WAIT; this.shed = 0.9; this.left += 60; this.sound.free(); document.body.removeAttribute("data-start"); }
    if (P.s > 150) this.over();
  }
  // Camera, wind and flying snow. Returns nothing; the camera reads x, y, z (turns), up, fov.
  step(P, p, real, time) {
    if (!this.on) { this.sink = damp(this.sink, 0, 8, real); this.rush = damp(this.rush, 0, 3, real); this.fov = damp(this.fov, 0, 4, real); return; } this.t += real;
    const dive = smooth(DIVE[0], DIVE[0] + 8, P.s) * (1 - smooth(DIVE[1] - 4, DIVE[1] + 4, P.s)) * smooth(10, 28, P.v), go = clamp(this.punch / WAIT, 0, 1), deep = P.air ? 0 : soft(P.s); this.deep = damp(this.deep, deep, 14, real); this.rush = damp(this.rush, Math.max(dive, go * 1.1), go ? 9 : 5, real); this.jolt = Math.max(0, this.jolt - real * 1.9); this.sink = damp(this.sink, deep * (0.4 + 0.07 * Math.sin(P.s * 0.9)), 11, real); this.shed -= real;
    this.fov = damp(this.fov, dive * 9 - this.deep * 9 + (this.punch > 0 ? 17 : 0), this.punch > 0 ? 8 : 5, real); if (deep > 0.05) this.left = plough(this.fx, p, P.yaw, P.v, deep, real, this.left);
    if (this.shed > 0 && Math.random() < real * 90) this.fx.shard(p.x + r() * 0.5, p.y + 0.25 + Math.random() * 0.5, p.z - 1.3 + Math.random() * 1.6, r() * 2.2, 0.6 + Math.random() * 2, -P.v * 0.72, 0.015 + Math.random() * 0.04, 0.6);
    const a = this.calm ? 0 : 0.0085 * dive * dive + 0.014 * this.deep + 0.05 * this.jolt * this.jolt + 0.008 * go, n = (f, o) => Math.sin(time * f + o) * 0.6 + Math.sin(time * f * 1.73 + o * 2.1) * 0.4; this.x = a * n(41, 0) - (this.calm ? 0 : 0.05 * this.jolt * smooth(0, 0.4, this.jolt)); this.y = a * 0.7 * n(33, 2); this.z = a * 1.3 * n(27, 4); this.up = a * 1.6 * n(47, 1) - this.deep * 0.24;
  }
}
