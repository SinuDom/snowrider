// The shape of the mountain. Everything is measured in s (metres down the hill)
// and u (metres right of the middle of the piste). World space: x = centre(s) + u, z = -s.
import { clamp, noise, smooth } from "./util.js";

export const HALF = 11;      // half width of the groomed piste
export const EDGE = 20;      // the furthest a tub can climb a bank

export const centre = (s) => { const k = smooth(0, 160, s); return k * (38 * Math.sin(s / 190) + 15 * Math.sin(s / 83 + 1)); };
export const heading = (s) => (centre(s + 1) - centre(s - 1)) / 2;
export const bend = (s) => (centre(s + 6) - 2 * centre(s) + centre(s - 6)) / 36;

export const speedAt = (s) => 23 + 27 * (1 - Math.exp(-Math.max(0, s) / 2800)); // metres a second
export const GRAVITY = 24, RAMP = { len: 7, rise: 1.9, half: 2.5 }, GEYSER = 17;

export class Track {
  constructor() { this.zones = []; this.gaps = []; this.ramps = []; this.steps = []; }

  forget(s) {
    const keep = (o) => (o.to ?? o.s1) > s;
    this.zones = this.zones.filter(keep); this.gaps = this.gaps.filter(keep); this.ramps = this.ramps.filter(keep);
    this.steps = this.steps.filter((v) => v > s);
  }
  zoneAt(s) { for (const z of this.zones) if (s >= z.from && s < z.to) return z; return this.zones[this.zones.length - 1]; }

  // Height of the middle of the piste.
  base(s) {
    let y = -0.2 * s + smooth(20, 120, s) * (2 * Math.sin(s / 31) + 5 * Math.sin(s / 97));
    for (const z of this.zones) if (z.shape) { const t = s - z.from; if (t > 0) y += z.shape(Math.min(t, z.to - z.from)); }
    return y + (this.settled || 0);
  }
  bank(u, s) {
    const a = Math.abs(u) - HALF, side = Math.sign(u) * 7;
    if (a <= 0) return 0;
    if (a < 9.4) return 0.05 * a * a;
    const wall = 8.5 + 3.5 * noise(s / 41 + 9, side) + 1.6 * noise(s / 9, side + 3), k = smooth(9.4, 12.6, a);
    return 4.4 + wall * k + Math.max(0, a - 12.6) * 0.16 + smooth(13, 24, a) * 2.6 * noise(u / 11, s / 17);
  }
  gapAt(s) { for (const g of this.gaps) if (s > g.from && s < g.to) return g; return null; }
  bridgeAt(g, u) { for (const b of g.bridges) if (Math.abs(u - b.u) < b.w) return b; return null; }

  // Snow only: what the terrain mesh shows.
  snow(u, s) {
    const g = this.gapAt(s);
    if (g && Math.abs(u) < 60) return this.base(s) + this.bank(u, s) * 0.55 - g.depth;
    return this.base(s) + this.bank(u, s);
  }
  // What a tub at (u, s) stands on, or null above a hole.
  ground(u, s) {
    const g = this.gapAt(s);
    let y;
    if (g) {
      if (!this.bridgeAt(g, u)) return null;
      const a = this.base(g.from), b = this.base(g.to), t = (s - g.from) / (g.to - g.from);
      y = a + (b - a) * t + 0.12;
    } else y = this.base(s) + this.bank(u, s);
    for (const r of this.ramps) {
      if (s > r.s0 && s < r.s1 && Math.abs(u - r.u) < r.w) y += r.rise * Math.pow((s - r.s0) / (r.s1 - r.s0), 1.35);
    }
    return y;
  }
  slope(s) { return (this.base(s + 1) - this.base(s - 1)) / 2; }
}
export const place = (track, u, s, lift = 0) => ({ x: centre(s) + u, y: track.base(s) + track.bank(u, s) + lift, z: -s });
export const clampU = (u) => clamp(u, -EDGE, EDGE);
