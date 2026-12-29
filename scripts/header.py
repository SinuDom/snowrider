# Finishes the header: blurs the edges outwards from the sled, as at speed, and makes it 1600 x 600. Usage: python3 scripts/header.py in.png out.png x y strength
import sys
import numpy as np
from PIL import Image
src, out, cx, cy, k = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:6])
im = Image.open(src).convert("RGB").resize((1600, 600), Image.LANCZOS); W, H = im.size; X, Y = cx * W, cy * H
acc = np.zeros((H, W, 3)); N = 28
for i in range(N):
    z = 1 + k * i / (N - 1); acc += np.asarray(im.transform((W, H), Image.AFFINE, (1 / z, 0, X - X / z, 0, 1 / z, Y - Y / z), Image.BICUBIC), float) ** 2.2
soft = (acc / N) ** (1 / 2.2); yy, xx = np.mgrid[0:H, 0:W]; d = np.hypot((xx - X) / (W * 0.5), (yy - Y) / (H * 0.95)); m = np.clip((d - 0.42) / 0.55, 0, 1)[..., None]; m = m * m * (3 - 2 * m)
Image.fromarray(np.clip(np.asarray(im, float) * (1 - m) + soft * m, 0, 255).astype("uint8")).save(out, optimize=True)
