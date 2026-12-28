// Day and night. The hour comes from the clock, so it is the same for everyone and two players always see the same sky.
import * as THREE from "three";
import { LAMPS, uni } from "./paint.js";
import { clamp, lerp, smooth } from "./util.js";
const LONG = 150, DUSK = 0.42, NIGHT = 0.54, DAWN = 0.88, FIRE = [1.6, 0.8, 0.3], WARM = [1.1, 0.8, 0.36], $ = new URLSearchParams(location.search); // one day in seconds, and when it gets dark, is dark and gets light again
export const inks = []; // pictures and writing that have to go dim too
const sun = { hold: $.has("hour") ? +$.get("hour") : $.has("debug") ? 0.2 : null, now: 0 }; export const clock = sun; // hold: stand still at this hour
const flick = (t, n) => 0.9 + 0.06 * Math.sin(t * 11.3 + n) + 0.05 * Math.sin(t * 17.9 + n * 3) + 0.04 * Math.sin(t * 29 + n * 7);
export const dark = (h) => smooth(DUSK, NIGHT, h) * (1 - smooth(DAWN, 1, h));
// Called before each picture. who: the sled with the lamp in front. here: where the picture is taken.
export function shine(time, who, here, props, fires, { night = 0, cave = null, lamps = [], k: other = 0 } = {}) { // night: how dark it is here at any hour (the village and the market). other: how far into a world, which has a light of its own
  const h = (sun.now = sun.hold ?? ((Date.now() / 1000) % LONG) / LONG), c0 = dark(h) * (1 - other), n = Math.max(c0, night), at = uni.uLamp.value, tint = uni.uTint.value; uni.uNight.value = n; uni.uDusk.value = clamp(4 * c0 * (1 - c0), 0, 1) * (1 - night) * (1 - other); uni.uTime.value = time; uni.uMid.value = here + 22; /* no lamp shines further than that */
  const inside = cave ? smooth(cave.a - 30, cave.a, here) * (1 - smooth(cave.b - 12, cave.b + 2, here)) : 0;
  for (const m of inks) m.color.setRGB(lerp(1, 0.62, n), lerp(1, 0.64, n), lerp(1, 0.78, n));
  uni.uHead.value.set(who.x, who.y + 0.9, -who.s, Math.max(smooth(0.25, 0.8, n), inside * 0.7)); uni.uCave.value.set(cave ? cave.a : -1e6, cave ? cave.b : -1e6); uni.uAim.value.set(Math.sin(who.yaw), -Math.cos(who.yaw)); props.dusk(n);
  const l = []; for (const f of fires) if (Math.abs(f.s - here) < 90) l.push([Math.abs(f.s - here - 20) * 0.5, f.x, f.y + 1.3, f.s, 15, FIRE, lerp(0.5, 1, n) * flick(time, f.s)]);
  if (n > 0) for (const q of props.lamps()) { const d = Math.abs(q.s - here - 22); if (d < 75) l.push([d, q.x, q.y, q.s, q.r, WARM, q.on]); }
  for (const q of lamps) { const d = Math.abs(q.s - here - 22), on = Math.max(n, cave && q.s > cave.a - 5 ? 1 : 0); if (d < 75 && on > 0) l.push([d, q.x, q.y, q.s, q.r, q.c, on * flick(time * 0.4, q.s)]); }
  l.sort((a, b) => a[0] - b[0]); const far = l.length > LAMPS ? l[LAMPS][0] : 75, c = Math.min(l.length, LAMPS); uni.uLit.value = c;
  for (let i = 0; i < c; i++) { const [d, x, y, s, r, hue, k] = l[i]; at[i].set(x, y, -s, r); tint[i].set(...hue).multiplyScalar(k * (1 - smooth(far * 0.7, far, d))); } /* the furthest ones fade, so none of them ever goes out with a jump */
}
