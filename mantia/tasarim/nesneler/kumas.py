"""Masa örtüsü: kesintisiz döşenen keten dokusu (gündüz çağla, gece vişne). İplik iplik hesaplanır; ışık soldan üstten."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

N, IP = 432, 9  # kare, iplik eni (3 katı çizilir: ekranda 144 px)
r = np.random.default_rng(11)
y, x = np.mgrid[0:N, 0:N]
n = N // IP


def iplik(a, b, tohum):
    """a boyunca uzanan iplikler: her birinin kalınlığı, tonu ve kayması ayrı."""
    q = np.random.default_rng(tohum)
    kay = nd.gaussian_filter1d(q.standard_normal((n, N)), 22, axis=1, mode="wrap") * 7
    i = (b // IP) % n
    m = (b % IP) - IP / 2 + 0.5 - kay[i, a]
    en = 0.40 + 0.10 * q.random(n)[i]
    yuk = np.sqrt(np.clip(1 - (m / (IP * en)) ** 2, 0, 1))
    ton = (q.standard_normal(n) * 0.5)[i] + nd.gaussian_filter1d(q.standard_normal((n, N)), 7, axis=1, mode="wrap")[i, a] * 1.6
    return yuk, ton


yu, yt = iplik(x, y, 1)
du, dt = iplik(y, x, 2)
ust = ((x // IP + y // IP) % 2).astype(float)
dal = 0.5 + 0.5 * np.cos((x % IP - IP / 2 + 0.5) / IP * np.pi) * np.cos((y % IP - IP / 2 + 0.5) / IP * np.pi)
h = np.where(ust > 0, yu * (0.6 + 0.5 * dal), du * (0.6 + 0.5 * dal))
ton = np.where(ust > 0, yt, dt)
gx, gy = nd.sobel(h, 1, mode="wrap") / 8, nd.sobel(h, 0, mode="wrap") / 8
isik = -(gx + gy) * 0.9 + (h - h.mean()) * 0.38 + ton * 0.055
isik = nd.gaussian_filter(isik, 0.8, mode="wrap")
for ad, renk, guc in (("ortu-acik", (207, 218, 214), 34), ("ortu-koyu", (55, 26, 34), 17)):
    a = np.array(renk, float) + (isik - isik.mean())[..., None] * guc * np.array([1, 1, 1.02])
    Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(f"{sys.argv[1]}/{ad}.webp", quality=62, method=6)
