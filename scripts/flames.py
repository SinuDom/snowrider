"""Films a burning gas for the campfire (B403). A small fluid simulation: gas comes off the wood in uneven puffs, burns out as it rises, is pushed up by its own heat and curls. Each picture is what a camera would see of the glowing soot.
Usage: python3 scripts/flames.py out.webp [scale] [frames]   needs numpy, scipy, numba, pillow"""
import sys, numpy as np, time
from numba import njit, prange
from scipy import fft
from PIL import Image
out = sys.argv[1]; scale = float(sys.argv[2]) if len(sys.argv) > 2 else 1; FR = int(sys.argv[3]) if len(sys.argv) > 3 else 48
NX, NZ = int(88 * scale) // 2 * 2, int(176 * scale) // 2 * 2; H = 2.7; dx = H / NZ; dt = 1 / 48; SUB, WARM, FADE = 2, 40, 14
R = np.random.default_rng(4); f4 = np.float32
@njit(parallel=True, fastmath=True, cache=True)
def carry(q, u, v, w, k):  # follow the flow back and look up what was there; twice, to keep detail
    X, Y, Z = q.shape; r = np.empty_like(q)
    for i in prange(X):
        for j in range(Y):
            for l in range(Z):
                x = i - u[i, j, l] * k; y = j - v[i, j, l] * k; z = min(max(l - w[i, j, l] * k, 0.0), Z - 1.001); a = int(np.floor(x)); b = int(np.floor(y)); c = int(z); fx = x - a; fy = y - b; fz = z - c; a0 = a % X; a1 = (a + 1) % X; b0 = b % Y; b1 = (b + 1) % Y
                r[i, j, l] = ((q[a0, b0, c] * (1 - fx) + q[a1, b0, c] * fx) * (1 - fy) + (q[a0, b1, c] * (1 - fx) + q[a1, b1, c] * fx) * fy) * (1 - fz) + ((q[a0, b0, c + 1] * (1 - fx) + q[a1, b0, c + 1] * fx) * (1 - fy) + (q[a0, b1, c + 1] * (1 - fx) + q[a1, b1, c + 1] * fx) * fy) * fz
    return r
def sharp(q, u, v, w, k):
    a = carry(q, u, v, w, k); b = carry(a, u, v, w, -k); c = a + 0.5 * (q - b); lo = np.minimum(np.roll(a, 1, 0), np.minimum(np.roll(a, -1, 0), np.minimum(np.roll(a, 1, 1), np.minimum(np.roll(a, -1, 1), np.minimum(np.roll(a, 1, 2), np.minimum(np.roll(a, -1, 2), a)))))); hi = np.maximum(np.roll(a, 1, 0), np.maximum(np.roll(a, -1, 0), np.maximum(np.roll(a, 1, 1), np.maximum(np.roll(a, -1, 1), np.maximum(np.roll(a, 1, 2), np.maximum(np.roll(a, -1, 2), a)))))); return np.clip(c, lo, hi)
kx = 2 * np.pi * fft.fftfreq(NX).astype(f4)[:, None, None]; ky = 2 * np.pi * fft.fftfreq(NX).astype(f4)[None, :, None]; kz = 2 * np.pi * fft.rfftfreq(NZ).astype(f4)[None, None, :]; k2 = kx * kx + ky * ky + kz * kz; k2[0, 0, 0] = 1
def project(u, v, w):  # gas can't be squeezed
    A, B, C = (fft.rfftn(q, workers=4) for q in (u, v, w)); d = (kx * A + ky * B + kz * C) / k2; return [fft.irfftn(q - k * d, s=u.shape, workers=4).astype(f4) for q, k in ((A, kx), (B, ky), (C, kz))]
D = lambda q, a: (np.roll(q, -1, a) - np.roll(q, 1, a)) * 0.5
x = (np.arange(NX) - NX / 2 + 0.5) * dx; X, Y = np.meshgrid(x, x, indexing="ij"); z = np.arange(NZ) * dx
u, v, w = (np.zeros((NX, NX, NZ), f4) for _ in range(3)); burn = np.zeros_like(u)
# where the gas comes out: a big spot in the middle and smaller ones round it, each breathing in its own time
SPOT = [(0, 0, 0.17, 0.95)] + [(np.cos(a) * r, np.sin(a) * r, s, p) for a, r, s, p in ((0.4, 0.31, 0.13, 0.95), (1.8, 0.33, 0.12, 0.9), (3.1, 0.3, 0.14, 0.95), (4.2, 0.34, 0.12, 0.85), (5.4, 0.31, 0.13, 0.95))]; ph = R.uniform(0, 9, (6, 3)); low = np.clip((0.13 - z) / 0.08, 0, 1).astype(f4)[None, None, :]; grain = lambda s: (lambda q: q / q.std())(np.stack([__import__("scipy.ndimage").ndimage.gaussian_filter(R.standard_normal((NX, NX)), s / dx, mode="wrap") for _ in range(24)])); SPECK = grain(0.045).astype(f4)
sponge = np.clip((z - H * 0.86) / (H * 0.14), 0, 1)[None, None, :] ** 2; side = np.clip((np.hypot(X, Y) - 0.52) / 0.15, 0, 1)[:, :, None]
def view():  # look through the gas from the front, near layers covering far ones
    y = burn; T = np.where(y > 0, np.clip((1.3 - y) * 9, 0, 1) * np.clip(y * 1.55, 0, 1) ** 0.8, 0); d = np.clip(y * 6, 0, 1) * T; soot = d * dx * 15; img = np.zeros((NX, NZ, 3), f4); clear = np.ones((NX, NZ), f4)
    for j in range(NX):
        t = T[:, j]; a = 1 - np.exp(-soot[:, j]); e = np.stack([t ** 1.4 * 5.0, t ** 2.8 * 2.3, t ** 6.5 * 0.85], -1); img += (clear * a)[..., None] * e; clear *= 1 - a
    return img, 1 - clear
shots = []; t0 = time.time()
for n in range((WARM + FR + FADE) * SUB):
    t = n * dt; src = np.zeros((NX, NX), f4)
    for (a, b, s, p), h in zip(SPOT, ph): src = np.maximum(src, p * np.clip(1.25 - np.hypot(X - a - 0.05 * np.sin(t * 5.1 + h[0]), Y - b - 0.05 * np.sin(t * 4.3 + h[1])) / s, 0, 1) * (0.72 + 0.28 * np.sin(t * 7.3 + h[2]) * np.sin(t * 3.1 + h[0])))
    q = t * 9; a = SPECK[int(q) % 24] * (1 - q % 1) + SPECK[(int(q) + 1) % 24] * (q % 1); src = np.clip(src * (0.92 + 0.42 * a), 0, 1.15).astype(f4); burn = np.maximum(burn, src[:, :, None] * low).astype(f4); heat = np.clip(burn * 1.6, 0, 1); w += dt * (19 * heat + 2.2 * np.exp(-(np.hypot(X, Y) / 0.3) ** 2)[:, :, None].astype(f4) * (z < 1.6)); pull = dt * 0.5 * np.clip(1 - z / 1.4, 0, 1)[None, None, :]; u -= (pull * X[:, :, None]).astype(f4); v -= (pull * Y[:, :, None]).astype(f4)
    a, b, c = D(w, 1) - D(v, 2), D(u, 2) - D(w, 0), D(v, 0) - D(u, 1); m = np.sqrt(a * a + b * b + c * c); p, q, r = D(m, 0), D(m, 1), D(m, 2); l = np.sqrt(p * p + q * q + r * r) + 1e-5; p, q, r = p / l, q / l, r / l; e = 0.36 * scale; u += e * (q * c - r * b); v += e * (r * a - p * c); w += e * (p * b - q * a)
    calm = (1 - 0.35 * sponge) * (1 - 0.12 * side); u *= calm; v *= calm; w *= calm; w[:, :, :2] = np.maximum(w[:, :, :2], 0); u, v, w = project(u, v, w); k = dt / dx; u, v, w = (carry(q, u, v, w, k) for q in (u, v, w)); burn = sharp(burn, u, v, w, k); burn = np.maximum(burn - dt * (0.62 + 0.9 * np.exp(-((burn - 0.16) / 0.14) ** 2)), 0) * (1 - 0.6 * sponge) * (1 - 0.4 * side); burn = burn.astype(f4)
    if n >= WARM * SUB and n % SUB == 0: shots.append(view())
    if n % 40 == 0: print(n, round(time.time() - t0), "fastest", round(float(w.max()), 2), flush=True)
for i in range(FADE): s = (i + 1) / (FADE + 1); shots[i] = tuple(a * s + b * (1 - s) for a, b in zip(shots[i], shots[FR + i]))  # the end runs into the beginning
COL = 8; W, HH = 256, 512; sheet = Image.new("RGBA", (COL * W, -(-FR // COL) * HH))
for i, (img, al) in enumerate(shots[:FR]):
    g = 1 - np.exp(-img * 1.35); g = np.clip(g, 0, 1) ** (1 / 1.7); a = np.clip(np.maximum(al ** 0.75 * 1.1, 0), 0, 1); a = np.maximum(a, 0); g = np.where(a[..., None] > 0.003, g / np.maximum(np.clip(g.max(-1), a, 1), 1e-3)[..., None], 0); a = np.maximum(a, (1 - np.exp(-img * 1.35)).max(-1) ** (1 / 1.7)); a = a * (np.clip((z - 0.02) / 0.22, 0, 1) ** 1.2 * np.clip((H - z) / 0.25 - 0.1, 0, 1))[None, :]; im = np.dstack([g, a]).transpose(1, 0, 2)[::-1]; sheet.paste(Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8), "RGBA").resize((W, HH), Image.BICUBIC), (i % COL * W, i // COL * HH))
sheet.save(out, quality=68, method=6, alpha_quality=70); print("done", sheet.size, round(time.time() - t0))
