// How every run begins: over the edge and down the drop, up to normal riding speed, then straight on into the ride at that same speed.
import { clamp, damp, smooth } from "./util.js";
export const DIVE = [11, 55], CLEAR = 85, STARS = 73, CRUISE = 25, FLAT = 62; // no jumping before FLAT: a sled in the air gets no push from the hill. Metres down the hill; and normal riding speed, which the drop builds up to and never passes
// Fine snow thrown off both sides of the nose where the drop meets the flat.
export const foot = (s) => smooth(DIVE[1] - 9, DIVE[1] - 3, s) * (1 - smooth(DIVE[1] + 1, DIVE[1] + 14, s));
export function spray(fx, p, yaw, v, k, real, left) {
  let n = left + real * k * 260; const sx = Math.sin(yaw), sz = -Math.cos(yaw); while (n > 1) { n--; const e = Math.random() < 0.5 ? -1 : 1, d = 1.1 - Math.random() * 1.6, w = 0.5 + Math.random() * 0.2, out = 1.2 + Math.random() * 3.6, on = v * (0.6 + Math.random() * 0.32); fx.shard(p.x + sx * d - sz * e * w, p.y + 0.08, p.z + sz * d + sx * e * w, sx * on - sz * e * out, 1 + Math.random() * 3, sz * on + sx * e * out, 0.016 + Math.random() ** 2 * 0.05, 0.45 + Math.random() * 0.45); } return n;
}
export class Start {
  constructor({ fx, sound, calm }) { Object.assign(this, { fx, sound, calm }); this.reset(); }
  reset() { this.on = true; this.v = 9; this.jolt = this.rush = this.left = this.x = this.y = this.z = this.up = 0; document.body.removeAttribute("data-start"); }
  begin() { this.reset(); document.body.setAttribute("data-start", ""); }
  over() { this.reset(); this.on = false; }
  ride(P, far) {
    if (!this.on) return; const more = P.v - this.v; if (more > 0 && P.s < CLEAR) P.v = this.v + more * clamp((CRUISE - this.v) / 5, 0, 1); this.v = P.v;
    const past = (s) => far < s && P.s >= s && P.s - far < 2; if (past(DIVE[0] + 2)) this.sound.dive();
    if (past(DIVE[1] - 5)) { this.jolt = 0.5; if (!P.air) this.sound.whump(0.6); document.body.removeAttribute("data-start"); } if (P.s > 130) this.over();
  }
  // Camera, wind and flying snow. The camera reads x, y, z (turns) and up.
  step(P, p, real, time) {
    if (!this.on) { this.rush = damp(this.rush, 0, 1.6, real); return; }
    const down = smooth(DIVE[0], DIVE[0] + 10, P.s) * smooth(10, 24, P.v), dive = down * (1 - smooth(DIVE[1] - 20, DIVE[1] - 5, P.s)); this.rush = damp(this.rush, dive, 5, real); this.jolt = Math.max(0, this.jolt - real * 1.5);
    const k = P.air ? 0 : foot(P.s); if (k > 0.02) this.left = spray(this.fx, p, P.yaw, P.v, k, real, this.left);
    const a = this.calm ? 0 : 0.0085 * dive * dive + 0.045 * this.jolt * this.jolt, n = (f, o) => Math.sin(time * f + o) * 0.6 + Math.sin(time * f * 1.73 + o * 2.1) * 0.4; this.x = a * n(41, 0); this.y = a * 0.7 * n(33, 2); this.z = a * 1.3 * n(27, 4); this.up = a * 1.6 * n(47, 1);
  }
}
