"""Ay'ın görünen yüzü: NASA/GSFC LROC renk haritasından (kamu malı) dik izdüşüm. Evre uygulamada gölgelenir (AyEvresi.svelte)."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

h = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float)
n = 360
y, x = np.mgrid[0:n, 0:n]
u, v = (x + 0.5) / n * 2 - 1, 1 - (y + 0.5) / n * 2
r = np.hypot(u, v)
z = np.sqrt(np.clip(1 - r * r, 0, 1))
en, boy = np.arcsin(np.clip(v, -1, 1)), np.arctan2(u, z)
H, W = h.shape[:2]
o = np.stack([nd.map_coordinates(h[..., c], [(0.5 - en / np.pi) * H - 0.5, (0.5 + boy / (2 * np.pi)) * W - 0.5], order=1, mode="wrap") for c in range(3)], -1)
g = o.mean(-1, keepdims=True)
g = np.clip((g - 40) / (215 - 40), 0, 1) ** 0.85
renk = np.array([255, 247, 226.0]) * (0.28 + 0.78 * g)
a = np.clip((1 - r) * n / 2 + 0.5, 0, 1)
Image.fromarray(np.dstack([np.clip(renk, 0, 255), a * 255]).astype("uint8")).save(sys.argv[2], quality=86, method=6)
