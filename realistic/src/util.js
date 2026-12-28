export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + (hi - lo) * f(); f.pick = (l) => l[Math.floor(f() * l.length)]; f.chance = (p) => f() < p;
  return f;
}
// Smooth noise in space, -1 to 1, and layers of it.
const spin = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1440662683) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
export function noise(x, y, z = 0) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - X), v = f(y - Y), w = f(z - Z), m = (a, b, t) => a + (b - a) * t, q = (k) => m(m(spin(X, Y, Z + k), spin(X + 1, Y, Z + k), u), m(spin(X, Y + 1, Z + k), spin(X + 1, Y + 1, Z + k), u), v); return m(q(0), q(1), w); }
export function fbm(x, y, z = 0, n = 4) { let s = 0, a = 0.55; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); a *= 0.5; x = x * 2.03 + 11.3; y = y * 2.03 + 4.7; z = z * 2.03 + 7.9; } return s; }
