# Makes four full, snow-laden fir branches, seen from above, out of photographed twigs (Poly Haven, fir_sapling_medium, CC0).
# usage: branches.py <twigs diff 4k> <twigs normal 4k> <out folder>. fir_a.png: needles, and where they are. fir_n.png: which way they face, where snow lies, shade.
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, distance_transform_edt as far, label, map_coordinates as at
dif, nor, out = sys.argv[1:4]; T = np.asarray(Image.open(dif).convert('RGB').resize((2048, 2048), Image.BOX)).astype(np.float32) / 255; V = np.asarray(Image.open(nor).convert('RGB').resize((2048, 2048), Image.BOX)).astype(np.float32) / 255 * 2 - 1
q = T.shape[0] / 800; cut = lambda x0, y0, x1, y1: np.s_[int(y0 * q):int(y1 * q), int(x0 * q):int(x1 * q)]
twigs = []
for box, root in [((150, 32, 344, 252), (245, 249)), ((520, 30, 754, 297), (647, 294)), ((242, 318, 518, 622), (386, 619)), ((507, 358, 768, 666), (631, 663))]: # in the picture at 800 px, and where the stem starts
    c = T[cut(*box)]; a = np.clip((c.max(2) - 0.045) / 0.05, 0, 1); a[blur(a, 3) < .05] = 0; idx = far(a < .6, return_distances=False, return_indices=True); twigs.append((np.dstack([c[idx[0], idx[1]], a, V[cut(*box)][..., :2]]), ((root[0] - box[0]) * q, (root[1] - box[1]) * q)))
S = 2048; cell = 1024
def stamp(F, H, tw, x, y, way, size, up, flip, dim): # way: which way it grows, 0 = to the right. size: its length in px
    t, (rx, ry) = tw; long = ry; k = size / long; R = int(size * 1.35); x0, x1, y0, y1 = max(0, int(x - R)), min(S, int(x + R)), max(0, int(y - R)), min(S, int(y + R))
    if x1 <= x0 or y1 <= y0: return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32); dx, dy = xx - x, yy - y; c, s = np.cos(way), np.sin(way); u = (dx * c + dy * s) / k; v = (-dx * s + dy * c) / k * flip; sy, sx = ry - u, rx + v; inn = (sx > 1) & (sy > 1) & (sx < t.shape[1] - 2) & (sy < t.shape[0] - 2)
    if not inn.any(): return
    g = np.stack([at(t[..., i], [sy, sx], order=1) for i in range(6)], 2); a = g[..., 3] * inn; sl = np.s_[y0:y1, x0:x1]; m = a > .4; F[sl][..., :3][m] = g[..., :3][m] * dim; F[sl][..., 3] = np.maximum(F[sl][..., 3], a)
    nx, ny = g[..., 4] * flip, g[..., 5]; F[sl][..., 4][m] = (nx * -s + ny * c)[m]; F[sl][..., 5][m] = (nx * c + ny * s)[m]; H[sl][m] = up
def branch(w):
    R = np.random.default_rng(40 + w); F = np.zeros((S, S, 6), np.float32); H = np.zeros((S, S), np.float32); mid = lambda t: S / 2 + 46 * np.sin(t * 3 + w) * t; L = []
    n = 30
    for i in range(n): # from the trunk outwards, the short ones at the tip last
        t = 0.02 + 0.93 * i / n; wide = np.interp(t, [0, .12, .4, .75, 1], [420, 720, 900, 640, 260]) * R.uniform(.85, 1.12)
        for e in (-1, 1): L.append((t + R.uniform(-.012, .012), e * np.interp(t, [0, .5, 1], [1.12, .86, .5]) * R.uniform(.9, 1.1), wide))
    L += [(t, R.uniform(-.25, .25), 560) for t in np.linspace(.05, .7, 9)] + [(.72, 0.05, 560)]
    order = R.permutation(len(L) - 1).tolist() + [len(L) - 1]
    for z, i in enumerate(order): t, way, wide = L[i]; stamp(F, H, twigs[R.integers(4)], t * S, mid(t), way, wide, z / len(L), R.choice([-1, 1]), 0.55 + 0.45 * z / len(L))
    for x in range(0, int(S * .8)): h = 13 * (1 - x / S); y = int(mid(x / S)); c = max(1, int(h)); m = np.s_[y - c:y + c, x]; F[m][..., :3] = (.16, .115, .085); F[m][..., 3] = 1
    f = F[..., 3]; dens = blur(f, 30); noise = lambda sd, k: (lambda b: (b - b.mean()) / b.std())(blur(np.random.default_rng(k).random((S, S)), sd)); heap = blur(f * (.25 + .75 * H), 10) + .1 * dens + .05 * noise(34, w) + .035 * noise(11, w + 9) + .015 * noise(4, w + 20); edge = heap - np.quantile(heap[f > .4], .45); snow = np.clip(edge / .07, 0, 1)
    top = blur(np.clip(edge, 0, .5) ** .5, 6) * 42; gy, gx = np.gradient(top); sn = np.dstack([-gx, -gy, np.ones_like(gx)]); sn /= np.linalg.norm(sn, axis=2, keepdims=True)
    ao = np.clip(.35 + .5 * H + .35 * (1 - dens), .3, 1); s = snow[..., None]; nn = F[..., 4:6] * (1 - s) + sn[..., :2] * s; al = np.maximum(np.clip(f * 1.5, 0, 1), snow > .5); print('covered', round(float((al > .5).mean()), 2), 'snow', round(float((snow > .5).mean() / (al > .5).mean()), 2))
    idx = far(f < .4, return_distances=False, return_indices=True); C = F[..., :3][idx[0], idx[1]]; small = lambda a: a.reshape(cell, 2, cell, 2, -1).mean((1, 3)); return np.concatenate([small(C), small(al)], 2), np.concatenate([small(nn) * .5 + .5, small(snow), small(ao * (1 - snow) + snow)], 2)
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as p: L = p.map(branch, range(4))
    for k, n in enumerate(('fir_a', 'fir_n')): G = np.concatenate([np.concatenate([L[0][k], L[1][k]], 1), np.concatenate([L[2][k], L[3][k]], 1)], 0); Image.fromarray((np.clip(G, 0, 1) * 255 + .5).astype('uint8'), 'RGBA').save(f'{out}/{n}.png')
