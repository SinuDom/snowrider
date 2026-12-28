// Day and night. The hour comes from the clock, so it is the same for everyone and two players always see the same sky.
import * as THREE from "three";
import { LAMPS, uni } from "./paint.js";
import { heavens } from "./air.js";
import { clamp, lerp, smooth } from "./util.js";
const LONG = 240, DUSK = 0.42, NIGHT = 0.54, DAWN = 0.88, FIRE = [9, 3.6, 0.9], WARM = [5.2, 2.7, 0.95], $ = new URLSearchParams(location.search); // one day in seconds, and when it gets dark, is dark and gets light again
export const inks = []; // pictures and writing that have to go dim too
const sun = { hold: $.has("hour") ? +$.get("hour") : $.has("debug") ? 0.2 : null, now: 0 }; export const clock = sun; // hold: stand still at this hour
const flick = (t, n) => 0.9 + 0.06 * Math.sin(t * 11.3 + n) + 0.05 * Math.sin(t * 17.9 + n * 3) + 0.04 * Math.sin(t * 29 + n * 7);
export const dark = (h) => smooth(DUSK, NIGHT, h) * (1 - smooth(DAWN, 1, h));
// The sun's way over the valley: up behind the trees on the right, never very high, and down ahead of you on the left. Degrees above the horizon and to the right of straight ahead.
const WAY = [[0, 7, 62], [0.1, 16, 50], [0.24, 24, 28], [0.36, 13, 2], [0.42, 7, -14], [0.48, 1.6, -24], [0.54, -5, -32], [0.7, -30, -90], [0.88, -6, 78], [0.94, 1.2, 70], [1, 7, 62]];
const spot = (h) => { let i = 1; while (i < WAY.length - 1 && WAY[i][0] < h) i++; const [a, b] = [WAY[i - 1], WAY[i]], t = (h - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
const aim = (v, [e, a]) => { e *= Math.PI / 180; a *= Math.PI / 180; return v.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); }, S = new THREE.Vector3(), M = aim(new THREE.Vector3(), [31, 34]);
export const moon = M, sunAt = S, look = { bright: 1 }; // bright: how far the camera opens up
// Called before each picture. who: the sled with the lamp in front. here: where the picture is taken.
export function shine(time, who, here, props, fires, R) {
  const h = (sun.now = sun.hold ?? ((Date.now() / 1000) % LONG) / LONG), n = dark(h), at = uni.uLamp.value, tint = uni.uTint.value; uni.uNight.value = n; uni.uTime.value = time; uni.uMid.value = here + 22; /* no lamp shines further than that */
  aim(S, spot(h)); heavens(R, S, M, 1 - smooth(0.9, 1, n), smooth(0.55, 1, n)); look.bright = lerp(lerp(0.57, 1.55, smooth(0.02, 0.6, n)), 3.1, smooth(0.6, 1, n)); uni.uHaze.value = lerp(0.0014, 0.0021, smooth(0, 0.5, n));
  for (const m of inks) m.color.setRGB(lerp(0.9, 0.2, n), lerp(0.88, 0.19, n), lerp(0.84, 0.2, n));
  uni.uHead.value.set(who.x, who.y + 0.9, -who.s, smooth(0.25, 0.8, n)); uni.uAim.value.set(Math.sin(who.yaw), -Math.cos(who.yaw)); props.dusk(n);
  const l = []; for (const f of fires) if (Math.abs(f.s - here) < 90) l.push([Math.abs(f.s - here - 20) * 0.5, f.x, f.y + 1.3, f.s, 15, FIRE, lerp(0.5, 0.34, n) * flick(time, f.s)]);
  if (n > 0) for (const q of props.lamps()) { const d = Math.abs(q.s - here - 22); if (d < 75) l.push([d, q.x, q.y, q.s, q.r, WARM, q.on]); }
  l.sort((a, b) => a[0] - b[0]); const far = l.length > LAMPS ? l[LAMPS][0] : 75, c = Math.min(l.length, LAMPS); uni.uLit.value = c;
  for (let i = 0; i < c; i++) { const [d, x, y, s, r, hue, k] = l[i]; at[i].set(x, y, -s, r); tint[i].set(...hue).multiplyScalar(k * (1 - smooth(far * 0.7, far, d))); } /* the furthest ones fade, so none of them ever goes out with a jump */
}
