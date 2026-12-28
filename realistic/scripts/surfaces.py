# Packs the photographed surfaces (Poly Haven and ambientCG, all CC0) into the two pictures per layer the game uses.
# usage: surfaces.py <downloads> <branches> <out>. NN_a.webp: colour, and where it is solid. NN_n.webp: which way it faces (2), roughness (or snow, on the branches), shade.
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
src, bake, out = sys.argv[1:4]; N = 1024
pic = lambda p, m='RGB': np.asarray(Image.open(p).convert(m).resize((N, N), Image.LANCZOS)).astype(np.float32) / 255
def even(c, sd=90): return c / np.maximum(np.dstack([blur(c[..., i], sd, mode='wrap') for i in range(3)]), .02) * c.mean((0, 1)) # no big light and dark patches, which show when it repeats
def tone(c, sat, mean, gain=1): g = c.mean(2, keepdims=True); c = g + (c - g) * sat; c = c / c.mean(); return np.clip((1 + (c - 1) * gain) * np.asarray(mean, np.float32), 0, 1)
def bump(h, k): gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; l = np.sqrt(gx * gx + gy * gy + 1); return np.dstack([-gx / l * .5 + .5, gy / l * .5 + .5])
def noise(sd, seed): b = blur(np.random.default_rng(seed).random((N, N)), sd, mode='wrap'); return (b - b.mean()) / b.std()
def put(i, c, n, r, o, a=None):
    one = lambda v: np.broadcast_to(np.asarray(v, np.float32), (N, N)); A = np.dstack([c, one(1 if a is None else a)]); M = np.dstack([n, one(r), one(o)])
    for k, p in (('a', A), ('n', M)): Image.fromarray((np.clip(p, 0, 1) * 255 + .5).astype('uint8'), 'RGBA').save(f'{out}/{i:02d}_{k}.webp', quality=82 if k == 'a' else 70, method=6, exact=True, alpha_quality=80)
hav = lambda k: (pic(f'{src}/t/{k}/Diffuse.jpg'), pic(f'{src}/t/{k}/nor_gl.jpg')[..., :2], pic(f'{src}/t/{k}/arm.jpg'))
cg = lambda k, w: pic(f'{src}/a/{k}/{k}_1K-JPG_{w}.jpg')
# 0 snow: soft little drifts and grains
d = cg('Snow010A', 'NormalGL')[..., :2]; g = noise(1.1, 3) * .5 + noise(2.6, 4) * .6 + noise(24, 5) * 9; b = bump(g, .10); put(0, np.dstack([1 - .012 * np.abs(noise(6, 7))] * 3) * [.955, .965, .98], np.clip(.5 + (d - d.mean((0, 1))) * .8 + (b - .5) * .8, 0, 1), .62 + .05 * noise(3, 8), np.clip(1 + .05 * noise(9, 6), .8, 1))
c, n, r = hav('rock_face_03'); put(1, tone(even(c), .22, [.33, .34, .365], 1.25), n, r[..., 1], r[..., 0])
c, n, r = hav('cliff_side'); put(2, tone(even(c), .16, [.29, .30, .33], 1.15), n, r[..., 1], r[..., 0])
c, n, r = hav('pine_bark'); put(3, tone(even(c), .45, [.21, .165, .135], 1.1), n, r[..., 1], r[..., 0])
c, n, r = hav('rough_wood'); put(4, tone(even(c), .8, [.40, .315, .235], 1.1), n, r[..., 1], r[..., 0])
c, n, r = hav('fine_grained_wood'); put(5, tone(even(c), .9, [.50, .30, .165], 1.5), n, .42 + .3 * (r[..., 1] - .5), r[..., 0])
# 6 the end of a sawn log: rings and cracks
y, x = np.mgrid[0:N, 0:N] / N * 2 - 1; a = np.arctan2(y, x); q = np.hypot(x, y) + .02 * np.sin(a * 3 + 1) + .012 * np.sin(a * 5) + .006 * noise(18, 11); rings = .5 + .5 * np.sin(q * 88 + 3 * np.sin(q * 9)); crack = np.zeros((N, N))
for k, t in enumerate([.4, 1.7, 2.5, 3.9, 5.1]): dd = np.abs((a - t + .05 * noise(20, 30 + k) + np.pi) % (2 * np.pi) - np.pi) * q; crack = np.maximum(crack, np.clip(1 - dd / (.012 * np.clip(1.1 - q * .7, 0, 1)), 0, 1) * (q > .1))
c = (.66 + .16 * rings + .03 * noise(1.5, 12))[..., None] * [.80, .60, .40]; c = c * (1 - .75 * crack[..., None]) * np.where(q > .93, .45, 1)[..., None]; put(6, c, bump(blur(rings * .3 - crack * 2, 1), .8), .8, 1 - .5 * crack)
c = cg('Ice003', 'Color'); put(7, tone(c, .9, [.13, .23, .27], 1.35), cg('Ice003', 'NormalGL')[..., :2], .12 + .25 * cg('Ice003', 'Color').mean(2), 1)
A, M = [np.asarray(Image.open(f'{bake}/fir_{k}.png')).astype(np.float32) / 255 for k in 'an']; Image.fromarray((np.dstack([A[..., :3] * [1.0, 1.0, .95], A[..., 3:]]).clip(0, 1) * 255).astype('uint8'), 'RGBA').resize((N, N), Image.LANCZOS).save(f'{out}/08_a.webp', quality=88, method=6, exact=True, alpha_quality=95); Image.fromarray((M.clip(0, 1) * 255).astype('uint8'), 'RGBA').resize((N, N), Image.LANCZOS).save(f'{out}/08_n.webp', quality=86, method=6, exact=True)
f = noise(1.2, 21) * .5 + noise(5, 22); put(9, np.dstack([np.clip(.93 + .03 * noise(4, 23), 0, 1)] * 3), bump(f, .05), .6 + .06 * noise(5, 24), 1)
for i, k in ((10, 'tree_stump_01'), (11, 'wooden_lantern_01'), (12, 'wine_barrel_01')):
    import os; q = f'{src}/m/{k}/textures/{k}'; c = pic(q + '_diff_1k.jpg'); r = pic(q + '_arm_1k.jpg')
    put(i, c, pic(q + '_nor_gl_1k.jpg')[..., :2], r[..., 1], r[..., 0])
