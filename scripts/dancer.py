"""Turns cut-out video frames into one steady, looping sheet. Usage: python3 scripts/dancer.py cutout-pngs out.webp original-frames"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src, out, raw = sys.argv[1:4]; FPS, H, W, PAD, EDGE = 15, 420, 400, 12, 9
frames, bad = [], []
for f in sorted(Path(src).glob("*.png")):
    a = np.asarray(Image.open(f).convert("RGBA")).astype(np.float32); a = np.dstack([np.asarray(Image.open(Path(raw) / f"{f.stem}.jpg").convert("RGB")).astype(np.float32), a[..., 3]]); full = a[..., 3] > 150; core = nd.binary_opening(full, iterations=4); lab, n = nd.label(core)
    size = nd.sum(core, lab, range(1, n + 1)); m = full & nd.binary_dilation(lab == int(np.argmax(size)) + 1, iterations=6)  # him, without loose bits
    ys, xs = np.nonzero(m); lo, hi = np.percentile(ys, [0.05, 99.95]); tall_ = hi - lo; Y, X = np.mgrid[:m.shape[0], :m.shape[1]]; mid = np.median(xs[(ys > lo + tall_ * 0.3) & (ys < lo + tall_ * 0.45)]); leg = np.median(xs[ys > lo + tall_ * 0.6])
    dark = nd.gaussian_filter(a[..., :3].mean(-1), 2) < 72; side = (np.abs(X - mid) > tall_ * 0.13) & (Y < lo + tall_ * 0.5); head = (Y < lo + tall_ * 0.2) & (np.abs(X - mid) < tall_ * 0.13); junk = (dark & side & ~head) | ((Y > lo + tall_ * 0.62) & (np.abs(X - leg) > tall_ * 0.17)) | ((X < leg - tall_ * 0.125) & (Y > lo + tall_ * 0.66) & (Y < lo + tall_ * 0.88)); m = m & ~nd.binary_dilation(junk & m, iterations=3)
    core = nd.binary_opening(m, iterations=3); lab, n = nd.label(core); size = nd.sum(core, lab, range(1, n + 1)); m = nd.binary_fill_holes(m & nd.binary_dilation(lab == int(np.argmax(size)) + 1, iterations=5)); bad.append(float((junk & core).sum()))
    # hands and feet that moved too fast come out faint: take them back if they are skin, or where a foot should be
    lo_foot = lo + tall_ * 0.86; faint = nd.binary_opening((a[..., 3] > 22) & ~m, iterations=3); lab, n = nd.label(faint); near = nd.binary_dilation(m, iterations=14); ch = nd.uniform_filter(a[..., :3], (5, 5, 1)); skin = (ch[..., 0] - ch[..., 2] > 38) & (ch[..., 0] > 105)
    for i, sl in enumerate(nd.find_objects(lab)):
        q = lab[sl] == i + 1; k = q.sum(); cy = sl[0].start + np.nonzero(q)[0].mean(); cx = sl[1].start + np.nonzero(q)[1].mean()
        if k > 500 and near[sl][q].any() and ((skin[sl][q].mean() > 0.6 and cy < lo + tall_ * 0.55) or (cy > lo_foot - tall_ * 0.02 and abs(cx - leg) < tall_ * 0.17)): m[sl] |= nd.binary_dilation(q, iterations=2)
    m = nd.binary_closing(m, iterations=4); ys, xs = np.nonzero(m); hi = np.percentile(ys, 99.95); foot = ys > hi - (hi - lo) * 0.13; frames.append((a, m, (xs[foot].min() + xs[foot].max()) / 2, hi, hi - lo))
T = np.array([f[2:] for f in frames]); soft = nd.gaussian_filter1d(T, 3.5, axis=0, mode="nearest"); soft[:, 1] = nd.gaussian_filter1d(T[:, 1], 1.2, mode="nearest"); tall = nd.gaussian_filter1d(T[:, 2], 9, mode="nearest"); print("height", T[:, 2].min(), T[:, 2].max())
def place(i, h=H, w=W, pad=PAD):
    a, m, *_ = frames[i]; fx, fy, _ = soft[i]; k = tall[i] / ((h - pad * 2) * 0.93); box = (k, 0, fx - k * w / 2, 0, k, fy - k * (h - pad)); rgba = np.dstack([a[..., :3], m * 255]).astype(np.uint8)
    im = Image.fromarray(rgba); rgb = im.convert("RGB").resize(im.size); q = lambda x, r: np.asarray(x.transform((w, h), Image.AFFINE, box, resample=r)).astype(np.float32)
    al = q(Image.fromarray((nd.gaussian_filter(m.astype(np.float32), 1.6) * 255).astype(np.uint8)), Image.BICUBIC) / 255; return q(rgb, Image.BICUBIC), al
low = np.stack([nd.gaussian_filter(place(i, 105, 90, 3)[1], 1) for i in range(len(frames))]); best = []
for a in range(2, len(low) - 32):
    for b in range(a + 28, min(a + 76, len(low) - 2)): best.append((sum(np.abs(low[a + d] - low[b + d]).mean() for d in (-2, -1, 0, 1, 2)) / 5 - (b - a) * 0.00004 + np.mean(np.array(bad[a:b]) > 400) * 0.03, a, b))
best.sort(); print("loops", [(round(float(s), 4), a, b) for s, a, b in best[:5]], "typical", np.abs(low[1:] - low[:-1]).mean()); _, A, B = best[0]; n = B - A; cols = 4096 // W; rows = -(-n // cols)
sheet = np.zeros((rows * H, cols * W, 4), np.uint8)
for i in range(n):
    rgb, al = place(A + i)
    ins = al > 0.5; d = np.where(ins, nd.distance_transform_edt(ins) - 0.5, 0.5 - nd.distance_transform_edt(~ins)); alpha = np.clip(0.5 + d * 0.3 / EDGE, 0, 1)
    near = nd.distance_transform_edt(~(nd.binary_erosion(ins, iterations=3)), return_indices=True)[1]; rgb = np.where((d < 3)[..., None], rgb[near[0], near[1]], rgb)
    x = rgb / 255; x = np.clip((x - 0.03) * 1.32, 0, 1) ** 0.82; g = x.mean(-1, keepdims=True); x = np.clip(g + (x - g) * 1.12, 0, 1) * np.array([0.97, 1.0, 1.07]); rgb = np.clip(x, 0, 1) * 255
    r, c = divmod(i, cols); sheet[r * H:(r + 1) * H, c * W:(c + 1) * W] = np.dstack([rgb, alpha * 255]).round().astype(np.uint8)
edge = max(sheet[..., 3].reshape(rows, H, cols, W)[:, :, :, [0, -1]].max(), sheet[..., 3].reshape(rows, H, cols, W)[:, [0, -1]].max()); print("alpha at cell border (must stay under 40):", edge)
Image.fromarray(sheet).save(out, quality=82, alpha_quality=90, method=6, exact=True); Path(out).with_suffix(".txt").write_text(f"{cols},{rows},{n},{FPS}"); print(out, cols, rows, n, Path(out).stat().st_size)
