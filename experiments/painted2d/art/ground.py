"""Seamless painted ground, one 4x4-tile cell per kind. Meadows, sand, snow and earth are laid down stroke by stroke in broad
soft patches (Gouache); stone and wood are height fields lit here. Everything wraps: positions, noise and brushwork.
  ground.py make <kind>...   (cached in $GROUND_TMP)      ground.py pack      ground.py sheet out.png"""
import sys, os, json, math
import numpy as np, cv2
from numba import njit
from scipy.spatial import cKDTree
import brush
from brush import paint, write, OUT
from sdf import rgb, lin

N, U, PAD, CELL = 496, 4.0, 48, 512
TMP = os.environ.get('GROUND_TMP', '/tmp/ground')
ORDER = ('grass grass2 flowers path sand wood cave stone stoneDark ash moor moor2 bog snow snow2 ice sand2 sunken kiln kiln2 '
         'slag forgeFloor glassFloor vale vale2 valeflowers parquet crypt dusk carpet dock lamplit').split()
_noise = brush.noise
Y, X = np.meshgrid((np.arange(N) + .5) / N * U, (np.arange(N) + .5) / N * U, indexing='ij')
X, Y = X.astype(np.float32), Y.astype(np.float32)


def nz(cells, seed=0, sx=1, sy=1):
    """smooth wrapped noise, about -1..1, `cells` across (sx, sy stretch it: more cells that way)"""
    r = np.random.default_rng(seed)
    g = r.normal(size=(max(2, int(cells * sy)), max(2, int(cells * sx)))).astype(np.float32)
    k = 4
    g = np.pad(g, k, mode='wrap')
    H, W = g.shape
    fy, fx = N / (H - 2 * k), N / (W - 2 * k)
    mx = (np.arange(N, dtype=np.float32) + .5) / fx - .5 + k
    my = (np.arange(N, dtype=np.float32) + .5) / fy - .5 + k
    a, b = np.meshgrid(mx, my)
    return cv2.remap(g, a, b, cv2.INTER_CUBIC) * .75


def fbm(cells, seed=0, o=4, gain=.5, **k):
    s, a, t = 0, 1, 0
    for i in range(o):
        s = s + a * nz(cells * 2 ** i, seed * 31 + i, **k); t += a * a; a *= gain
    return s / math.sqrt(t)


def wblur(a, s):
    p = int(s * 3) + 2
    q = np.pad(a, ((p, p), (p, p)) + ((0, 0),) * (a.ndim - 2), mode='wrap')
    return cv2.GaussianBlur(q, (0, 0), s)[p:-p, p:-p]


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def cells(n, seed=0, relax=2, warp=0., fine=1.):
    """relaxed stones: id, distance to the edge between stones (units), distance to centre"""
    r = np.random.default_rng(seed)
    P = r.uniform(0, U, (n, 2))
    G = np.stack([X, Y], -1).reshape(-1, 2)
    for _ in range(relax):
        i = cKDTree(P % U, boxsize=U).query(G[::7])[1]
        d = (G[::7] - P[i] + U / 2) % U - U / 2
        for a in (0, 1):
            P[:, a] += np.bincount(i, d[:, a], n) / np.maximum(1, np.bincount(i, minlength=n))
        P %= U
    Q = G.copy()
    if warp:
        Q[:, 0] += ((nz(14, seed + 5) if fine > .5 else nz(5, seed + 5)).ravel() + .5 * fine * nz(34, seed + 7).ravel()) * warp
        Q[:, 1] += ((nz(14, seed + 6) if fine > .5 else nz(5, seed + 6)).ravel() + .5 * fine * nz(34, seed + 8).ravel()) * warp
    d, i = cKDTree(P % U, boxsize=U).query(Q % U, k=3)
    va = (P[i[:, 1]] - P[i[:, 0]] + U / 2) % U - U / 2
    e = (d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * np.linalg.norm(va, axis=1) + 1e-6)
    s = lambda a: a.reshape(N, N).astype(np.float32)
    return i[:, 0].reshape(N, N), s(e), s(d[:, 0])


def slabs(rows, wmin, wmax, seed=0, warp=.02, axis=0):
    """courses of stones or boards: id, distance to the edge, along (0..1), course number"""
    r = np.random.default_rng(seed)
    A, B = (X, Y) if axis == 0 else (Y, X)
    A = (A + nz(12, seed + 3) * warp) % U
    B = (B + nz(12, seed + 4) * warp) % U
    hs = r.uniform(.8, 1.2, rows); hs = np.concatenate([[0], np.cumsum(hs) / hs.sum() * U])
    row = np.clip(np.searchsorted(hs, B, 'right') - 1, 0, rows - 1)
    eb = np.minimum(B - hs[row], hs[row + 1] - B)
    idn, ea, al = np.zeros((N, N), int), np.zeros((N, N)), np.zeros((N, N))
    k = 0
    for j in range(rows):
        ws = []
        while sum(ws) < U - wmin * .6:
            ws.append(r.uniform(wmin, wmax))
        c = np.concatenate([[0], np.cumsum(ws) / sum(ws) * U]); off = r.uniform(0, U)
        m = row == j
        a = (A[m] - off) % U
        i = np.clip(np.searchsorted(c, a, 'right') - 1, 0, len(ws) - 1)
        idn[m] = k + i; ea[m] = np.minimum(a - c[i], c[i + 1] - a); al[m] = (a - c[i]) / (c[i + 1] - c[i]); k += len(ws)
    return idn, np.minimum(ea, eb).astype(np.float32), al.astype(np.float32), row


def pick(idn, seed, lo=0, hi=1):
    return np.random.default_rng(seed).uniform(lo, hi, idn.max() + 1).astype(np.float32)[idn]


def ramp(cols, t):
    C = np.array([rgb(c) for c in cols]); t = np.clip(t, 0, .9999) * (len(C) - 1)
    i = t.astype(int); f = (t - i)[..., None]
    return (C[i] * (1 - f) + C[i + 1] * f).astype(np.float32)


def over(a, b, m):
    return a * (1 - m[..., None]) + (rgb(b) if isinstance(b, str) else b) * m[..., None]


def lit(h, col, relief=1., sun=.55, ao=1.):
    """height in units -> a lit picture: sun from the upper left, shade in the hollows"""
    p = N / U
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * p / 2 * relief
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * p / 2 * relief
    n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array([-.5, .55, .67])
    d = np.clip(n @ L, 0, 1)
    occ = np.clip((wblur(h, 5) - h) * 9, 0, .5) + np.clip((wblur(h, 14) - h) * 5, 0, .35)
    k = (1 - sun * .67) + sun * d
    c = col * k[..., None] * (1 - np.clip(occ * ao, 0, .75)[..., None] * np.array([1, .95, .78]))
    c = c + np.clip(d - .82, 0, 1)[..., None] * np.array([.5, .45, .3]) * sun
    return np.clip(c, 0, 1).astype(np.float32), n.astype(np.float32), h


# ------------------------------------------------------------------ the gouache brush: strokes that wrap round the cell
@njit(cache=True)
def _strokes(img, hgt, S):
    """each row: x0 y0 xc yc x1 y1 (px, a bent line), w0 w1 (half widths), r g b, alpha, height, softness (px)"""
    N = img.shape[0]
    K = 9
    for q in range(S.shape[0]):
        x0, y0, xc, yc, x1, y1, w0, w1, r, g, b, al, hh, sf = S[q]
        w = max(w0, w1) + sf + 1
        lx, hx = min(x0, xc, x1) - w, max(x0, xc, x1) + w
        ly, hy = min(y0, yc, y1) - w, max(y0, yc, y1) + w
        for yy in range(int(np.floor(ly)), int(np.ceil(hy)) + 1):
            for xx in range(int(np.floor(lx)), int(np.ceil(hx)) + 1):
                best = 1e9
                px, py = x0, y0
                for k in range(1, K):
                    t = k / (K - 1)
                    qx = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * xc + t * t * x1
                    qy = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * yc + t * t * y1
                    dx, dy = qx - px, qy - py
                    u = ((xx - px) * dx + (yy - py) * dy) / (dx * dx + dy * dy + 1e-6)
                    u = min(1., max(0., u))
                    tt = (k - 1 + u) / (K - 1)
                    d = np.sqrt((xx - px - u * dx) ** 2 + (yy - py - u * dy) ** 2) - (w0 + (w1 - w0) * tt)
                    if d < best: best = d
                    px, py = qx, qy
                m = min(1., max(0., .5 - best / sf))
                if m <= 0: continue
                m = m * m * (3 - 2 * m) * al
                i, j = yy % N, xx % N
                img[i, j, 0] += (r - img[i, j, 0]) * m; img[i, j, 1] += (g - img[i, j, 1]) * m; img[i, j, 2] += (b - img[i, j, 2]) * m
                hgt[i, j] += (hh - hgt[i, j]) * m if hh >= 0 else 0.


def at(F, x, y):
    return F[np.floor(y).astype(int) % N, np.floor(x).astype(int) % N]


class Gouache:
    """a colour field laid down as dabs, then clumps of blades, leaves, petals and pebbles over it"""
    def __init__(self, seed, field):
        self.r = np.random.default_rng(seed); self.seed = seed
        self.f = field.astype(np.float32); self.c = field.astype(np.float32).copy(); self.h = np.zeros((N, N), np.float32) + .1

    def lay(self, x0, y0, xc, yc, x1, y1, w0, w1, col, al, hh=-1., sf=1.6):
        n = len(x0); f = lambda v: np.broadcast_to(np.asarray(v, np.float64), (n,))
        S = np.column_stack([f(x0), f(y0), f(xc), f(yc), f(x1), f(y1), f(w0), f(w1), np.broadcast_to(col, (n, 3)), f(al), f(hh), f(sf)])
        _strokes(self.c, self.h, S)

    def dabs(self, n, size, var=.05, al=.5, ang=0., spread=.7, sf=5., long=1.6):
        """broad brush marks that pick up the colour of the field under them, a little off"""
        r = self.r
        x, y = r.uniform(0, N, (2, n)); L = size * r.uniform(.6, 1.4, n)
        t = ang + r.normal(size=n) * spread
        col = at(self.f, x, y) * (1 + r.normal(size=(n, 1)) * var) + r.normal(size=(n, 3)) * var * .22
        dx, dy = np.cos(t) * L * long / 2, np.sin(t) * L * long / 2
        k = r.normal(size=n) * L * .25
        self.lay(x - dx, y - dy, x - dy * .3 + k, y + dx * .3, x + dx, y + dy, L * .34, L * .2, np.clip(col, 0, 1), al, -1, sf)
        return self

    def where(self, n, seed, thr=.2, cells_=4):
        """n places gathered in drifts"""
        m = nz(cells_, seed); r = self.r; out = []
        while len(out) < n:
            x, y = r.uniform(0, N, 2)
            if m[int(y), int(x)] + r.normal() * .25 > thr: out.append((x, y))
        return np.array(out)

    def clumps(self, P, blades=(5, 9), L=17., w=1.5, light_=1.16, dark=.80, warm=(1.06, 1.02, .8), al=.75, under=.22, cols=None):
        """little fans of blades: a soft shadow at the foot, a few darker strokes behind, lighter ones in front"""
        r = self.r
        for x, y in P[np.argsort(P[:, 1])]:
            k = r.integers(*blades); s = r.uniform(.7, 1.3)
            base = at(self.f, np.array([x]), np.array([y]))[0] if cols is None else rgb(cols[r.integers(len(cols))])
            self.lay([x - L * .4 * s], [y + 1], [x], [y + 2.5], [x + L * .45 * s], [y + 1], L * .20 * s, L * .16 * s, base * np.array([.62, .74, .78]), under, -1, L * .32)
            a = np.sort(r.uniform(-.85, .85, k)); a = a[np.argsort(-np.abs(a))]
            q = np.linspace(0, 1, k); ln = L * s * r.uniform(.7, 1.2, k) * (1 - .3 * np.abs(a))
            x0 = x + a * L * .32 * s + r.normal(size=k); y0 = y + r.uniform(-1, 2, k)
            col = base * (dark + (light_ - dark) * q)[:, None] * (1 + (np.array(warm) - 1) * q[:, None])
            self.lay(x0, y0, x0 + a * ln * .25, y0 - ln * .75, x0 + a * ln * .95, y0 - ln * 1.12, w * s, .25, np.clip(col, 0, 1), al, .45 + .4 * q, 1.5)
        return self

    def clover(self, P, size=3.2, tint=(.84, 1.03, .92), al=.7):
        r = self.r
        for x, y in P:
            for _ in range(r.integers(3, 7)):
                cx, cy = x + r.normal() * 11, y + r.normal() * 8; a0 = r.uniform(0, 6.28); s = size * r.uniform(.7, 1.2)
                b = at(self.f, np.array([cx]), np.array([cy]))[0] * np.array(tint)
                self.lay([cx - 1], [cy + s], [cx], [cy + s], [cx + 1], [cy + s], s * 1.7, s * 1.7, b * .72, .28, -1, s * 1.6)
                for k in range(3):
                    a = a0 + k * 2.094; ex, ey = cx + np.cos(a) * s * 1.1, cy + np.sin(a) * s * .95
                    self.lay([cx], [cy], [ex], [ey], [ex], [ey], .4, s * .82, np.clip(b * (1.1 - .1 * k), 0, 1), al, .4, 1.4)
        return self

    def specks(self, n, size, f=1.2, al=.6, seed=0, thr=-.5, col=None, ang=-1.3):
        P = self.where(n, self.seed * 7 + seed, thr, 5); r = self.r; x, y = P.T
        c = np.clip(at(self.f, x, y) * f, 0, 1) if col is None else np.array([rgb(q) for q in col])[r.integers(0, len(col), n)]
        t = ang + r.normal(size=n) * .5; L = size * r.uniform(.6, 1.4, n)
        self.lay(x, y, x + np.cos(t) * L * .6, y + np.sin(t) * L * .5, x + np.cos(t) * L, y + np.sin(t) * L, size * .16, size * .05, c, al, .4, 1.4)
        return self

    def blooms(self, groups, per, size, cols, heart, seed=0, spread=26, petals=5):
        """drifts of small flowers seen from above, each with a leaf of shade below it"""
        r = self.r
        G = self.where(groups, self.seed * 11 + seed, 0., 3)
        P = np.vstack([g + r.normal(size=(max(1, r.poisson(per)), 2)) * spread * np.array([1.2, .8]) for g in G])
        for x, y in P[np.argsort(P[:, 1])]:
            s = size * r.uniform(.7, 1.2); c = rgb(cols[r.integers(len(cols))]) * r.uniform(.92, 1.03)
            b = at(self.f, np.array([x]), np.array([y]))[0]
            self.lay([x], [y + s * .9], [x + 1], [y + s], [x + s * .6], [y + s * 1.1], s * .9, s * .6, b * np.array([.6, .72, .75]), .45, -1, s)
            a0 = r.uniform(0, 6.28); sq = r.uniform(.75, 1)
            a = a0 + np.arange(petals) * 6.283 / petals
            ex, ey = x + np.cos(a) * s * .72, y + np.sin(a) * s * .72 * sq
            self.lay(np.full(petals, x), np.full(petals, y), ex, ey, ex, ey, .5, s * .40, np.clip(c * (1.0 - .1 * np.sin(a))[:, None], 0, 1), .95, .9, 1.3)
            self.lay([x], [y], [x], [y], [x + .3], [y], s * .22, s * .22, rgb(heart), .95, .95, 1.2)
        return self

    def stones(self, P, size, cols, al=.9):
        r = self.r
        for x, y in P:
            s = size * r.uniform(.5, 1.4); c = rgb(cols[r.integers(len(cols))]) * r.uniform(.9, 1.08); d = r.uniform(.3, 1.2) * s; t = r.uniform(-.5, .5)
            dx, dy = np.cos(t) * d / 2, np.sin(t) * d / 2
            b = at(self.f, np.array([x]), np.array([y]))[0]
            self.lay([x - dx + s * .3], [y - dy + s * .45], [x], [y + s * .5], [x + dx + s * .4], [y + dy + s * .5], s * .95, s * .8, b * np.array([.62, .62, .74]), .5, -1, s * .7)
            self.lay([x - dx], [y - dy], [x], [y], [x + dx], [y + dy], s * .8, s * .6, c * np.array([.84, .84, .92]), al, .7, 1.8)
            self.lay([x - dx - s * .12], [y - dy - s * .2], [x - s * .1], [y - s * .2], [x + dx - s * .12], [y + dy - s * .2], s * .5, s * .36, np.clip(c * 1.08, 0, 1), al * .8, .9, s * .5 + 1)
        return self

    def done(self, broad=None, bump=.05, k=.35):
        """-> colour, normals, height. The normals stay shallow, so lamps glide over it"""
        h = wblur(self.h, 1.2) * bump + (0 if broad is None else broad)
        p = N / U
        dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * p / 2 * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * p / 2 * k
        n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        return np.clip(self.c, 0, 1).astype(np.float32), n.astype(np.float32), (wblur(self.h, 1.5) + .25 * fbm(6, self.seed + 60)).astype(np.float32)


def field(cols, seed, cells_=3, spread=.26, cool=None, warmc=None, k=.5):
    """broad soft patches: a value ramp, with drifts leaning to a cool and a warm neighbour colour"""
    even = lambda n, s, o: (lambda q: np.tanh((q - wblur(q, 70)) * 1.1))(fbm(n, s, o, .5))      # soft limits, nothing broader than a tile and a half
    t = even(cells_ + 2, seed, 3)
    c = ramp(cols, .5 + spread * t + .05 * nz(16, seed + 9))
    if cool: c = over(c, cool, ss(-.1, 1.1, even(5, seed + 21, 2)) * k)
    if warmc: c = over(c, warmc, ss(-.1, 1.1, even(6, seed + 22, 2)) * k)
    return c


def meadow(seed, cols, cool, warmc, n=95, L=17., clover=16, tall=0, specks=150, blooms=(), litter=(), cl={}, f=1.18):
    g = Gouache(seed, field(cols, seed, 3, .24, cool, warmc))
    g.dabs(700, 34, .045, .55, 0, 1.2, 9).dabs(1500, 15, .045, .42, -1.45, .5, 3.5, 1.9)
    if clover: g.clover(g.where(clover, seed + 31, .2, 4))
    g.specks(specks, 9, .86, .38, 1).specks(specks, 8, f, .5, 2)
    g.clumps(g.where(n, seed + 33, .0, 4), L=L, **cl)
    if tall: g.clumps(g.where(tall, seed + 34, .2, 3), (6, 11), L * 1.5, 1.7, **cl)
    for i, l in enumerate(litter): g.specks(l[0], l[1], 1, .8, 5 + i, 0., l[2], r_(seed + i))
    for i, b in enumerate(blooms): g.blooms(*b, seed=i)
    return g.done(.03 * fbm(3, seed))


def r_(s):
    return float(np.random.default_rng(s).uniform(-1, 1))


# ------------------------------------------------------------------ height-field grounds
def path():
    t = fbm(4, 1, 3)
    f = field(['#8a6a48', '#a88560', '#bd9b72', '#ceb088'], 1, 3, .22, '#8f7a68', '#c89a62', .4)
    g = Gouache(1, f).dabs(600, 34, .04, .5, 0, .5, 9).dabs(900, 14, .045, .4, 0, .6, 4, 2.2)
    col = g.c; h = .03 * t + .003 * nz(90, 4)
    # worn flat stones sunk in the earth, in drifts, and small gravel
    i, e, _ = cells(120, 2, 3, .035)
    keep = pick(i, 3) < .26 + .22 * ss(-.2, .7, nz(3, 8))
    m = ss(.03, .085, e) * keep
    sc = ramp(['#a08c74', '#b49e80', '#c4ae8c', '#ac9c8a'], pick(i, 4)) * (1 + .05 * fbm(10, 5))[..., None]
    sh = ss(.0, .05, e) * keep; sh = np.roll(np.roll(wblur(sh.astype(np.float32), 3), 3, 0), 2, 1)
    col = col * (1 - .17 * np.clip(sh - m, 0, 1))[..., None]
    col = over(col, sc * .75 + col * .25, m * .9); h = h + wblur(m, 2.2) * .026
    i, e, _ = cells(1000, 12, 1, .02)
    p = ss(.015, .045, e) * (pick(i, 13) < .09) * (1 - m)
    col = over(col, ramp(['#84705c', '#b8a284', '#cdb994'], pick(i, 14)), p * .7); h += p * .018
    return lit(h, col, .9, .42, .7)


def sand(a=('#bc9a68', '#d2b382', '#dfc597', '#ead6ae'), seed=20, warmc='#d8b078', cool='#b8a48c', rip=.8):
    f = field(a, seed, 3, .22, cool, warmc, .45)
    w = np.sin((Y * 4 + X * 1 + .9 * nz(4, seed) + .3 * nz(9, seed + 1)) * np.pi)
    m = ss(-.1, .9, nz(3, seed + 2)) * rip
    f = f * (1 + .035 * w * m)[..., None]
    g = Gouache(seed, f).dabs(500, 36, .025, .5, .1, .3, 10, 2).dabs(800, 13, .028, .4, .15, .35, 4, 2.6)
    g.stones(g.where(16, seed + 5, .1, 4), 3.4, ['#b08a70', '#d8c8b0', '#9c9088', '#c8a088'])
    g.specks(160, 4, .86, .45, 3)
    c, n, h = g.done()
    return lit(.010 * w * m + .03 * fbm(4, seed + 3, 3) + .012 * g.h, c, 1, .4, .8)


def boards(cols, rows, wmin, wmax, seed, gap=.014, relief=.8, gapcol=.5, grey=None):
    i, e, al, row = slabs(rows, wmin, wmax, seed, .008)
    grain = nz(4, seed + 1, 1, 22) + .5 * nz(8, seed + 2, 1, 26)
    t = .5 + .30 * (pick(i, seed + 4) - .5) + .07 * grain + .13 * fbm(3, seed + 5, 3)
    col = ramp(cols, t)
    if grey: col = over(col, grey, .35 * ss(.5, 1, pick(i, seed + 7)) + .28 * ss(.2, 1.2, fbm(4, seed + 8, 3)))
    # wear: pale along the middle where feet go, dark at the edges
    col = col * (.93 + .1 * ss(0, .1, e) + .03 * nz(9, seed + 11))[..., None]
    b = ss(0, gap * 2.4, e)
    h = b * .02 + grain * .0015 + pick(i, seed + 6) * .008
    col = over(col, shade3(cols[0], gapcol) * np.array([1, .92, 1.05], np.float32), (1 - ss(gap * .1, gap * 1.3, e)) * .8)
    # a knot here and there, and nail heads
    r = np.random.default_rng(seed + 12)
    for x, y in r.uniform(0, U, (9, 2)):
        d = np.hypot((X - x + U / 2) % U - U / 2, ((Y - y + U / 2) % U - U / 2) * 2.2)
        k = np.exp(-(d / .06) ** 2) * (e > gap * 1.5); col = col * (1 - .3 * k)[..., None]
    return lit(h, col, relief, .4, .7)


def shade3(c, f):
    return (rgb(c) * f).astype(np.float32)


def wood():
    return boards(['#6a4630', '#8c603e', '#a67850', '#bc9066'], 10, 1.2, 2.4, 40, grey='#9a7c66')


def dock():
    return boards(['#685a50', '#87766a', '#a08e7c', '#b8a68e'], 9, 1.6, 2.6, 50, .022, grey='#7c8478')


def parquet():
    # herringbone, in blocks of 4 boards
    s = 1 / 3; k = 4
    bx, by = np.floor(X / s / 1.5 % 8).astype(int), np.floor(Y / s / 1.5 % 8).astype(int)
    fu, fv = (X / s / 1.5) % 1, (Y / s / 1.5) % 1
    turn = (bx + by) % 2 == 0
    a, b = np.where(turn, fu, fv), np.where(turn, fv, fu)
    j = np.floor(b * k).astype(int)
    i = (by * 8 + bx) * k + j
    e = np.minimum(np.minimum(b * k % 1, 1 - b * k % 1) / k, np.minimum(a, 1 - a)) * s * 1.5
    g = np.where(turn, nz(5, 61, 1, 22), nz(5, 61, 22, 1))
    w = fbm(3, 63, 3)
    col = ramp(['#5a3024', '#784434', '#935a42', '#a87054'], .5 + .26 * (pick(i, 62) - .5) + .07 * g + .16 * w)
    col = over(col, '#8a6a5c', .3 * ss(.2, 1.2, fbm(4, 64, 3)))
    col = over(col, shade3('#5a3024', .62), (1 - ss(.0, .010, e)) * .7)
    return lit(ss(0, .02, e).astype(np.float32) * .006 + g * .001, col, 1, .35, .7)


def flags(cols, seed, rows=6, wmin=.5, wmax=1.0, moss=None, crack=.18, joint=None, mossk=.6, tones=(), gapk=.62, chip=.25):
    """worn paving: every slab its own shade, soft rounded edges, shallow earthy joints"""
    i, e, al, row = slabs(rows, wmin, wmax, seed, .016)
    broad = fbm(3, seed + 2, 3)
    t = .5 + .34 * (pick(i, seed + 1) - .5) + .13 * broad + .09 * fbm(9, seed + 3, 3)
    col = ramp(cols, t)
    for q, c in enumerate(tones): col = over(col, c, ((pick(i, seed + 20 + q) < .3) * (.22 + .2 * pick(i, seed + 30 + q))).astype(np.float32))
    e2 = e + .010 * nz(22, seed + 4) - .03 * ss(.9, 1.5, nz(9, seed + 13)) * chip * 2
    b = ss(.0, .05, e2)
    # worn pale rims and darker, dirtier hollows
    col = col * (.95 + .08 * np.exp(-((e2 - .055) / .035) ** 2) + .04 * nz(5, seed + 14))[..., None]
    h = b * .022 + .012 * fbm(6, seed + 5, 3) + pick(i, seed + 6) * .012
    ci, ce, _ = cells(20, seed + 7, 0, .06, .5)
    ck = (1 - ss(.0, .014, ce)) * (pick(i, seed + 8) < crack) * ss(.02, .06, e)
    h = h - ck * .010; col = col * (1 - .24 * ck)[..., None]
    jc = rgb(joint) if joint else (rgb(cols[0]) * .6 + rgb(cols[1]) * .4) * gapk
    col = over(col, (jc * (1 + .1 * nz(30, seed + 15))[..., None]).astype(np.float32), (1 - ss(-.004, .030, e2)) * .85)
    if moss:
        m = ss(.2, .95, nz(4, seed + 9) + .4 * nz(12, seed + 10) + (1 - b) * .9 - .4) * mossk
        col = over(col, ramp(moss, .5 + .22 * nz(26, seed + 11)), m); h += m * .010 * (1 + nz(40, seed + 12) * .4)
    g = Gouache(seed, col).dabs(900, 15, .03, .22, 0, 1.4, 5)
    return lit(h, g.c, .85, .42, .7)


def rough(cols, seed, n=34, moss=None, mossk=.8, stones=.12, deep=.06, edge=.06, warp=.085, joint=.68, peb=('#6c6470', '#a59ca0'), relief=.9, crackk=0.):
    """natural rock floor: worn plates with ragged seams, rubble and moss"""
    i, e, _ = cells(n, seed, 1, warp)
    f = fbm(5, seed + 1, 5)
    b = ss(.0, edge, e)
    h = b * deep + .035 * f + pick(i, seed + 2) * .05
    col = ramp(cols, .5 + .28 * (pick(i, seed + 3) - .5) + .2 * f + .04 * nz(80, seed + 4))
    col = col * (joint + (1 - joint) * b)[..., None]
    j, ee, _ = cells(700, seed + 5, 1, .03)
    g = ss(.01, .045, ee) * (pick(j, seed + 6) < stones + .1 * nz(4, seed + 7))
    col = over(col, ramp(list(peb), pick(j, seed + 8)), g * .85); h += g * .045
    if moss:
        m = ss(.2, .9, nz(4, seed + 9) + .45 * nz(12, seed + 10) + (1 - b) * .5 - .1) * mossk
        col = over(col, ramp(moss, .5 + .3 * nz(46, seed + 11)), m); h += m * .03 * (1 + .6 * nz(60, seed + 12))
    return lit(h, col, relief, .55)


def earth(cols, seed, cool, warmc, stones=14, peb=('#9a8a84', '#c0aca0'), crack=.5, glints=0, gcol=('#7cc0bc', '#e8b088'), size=5):
    """dry open ground in broad soft patches: a few drifts of fine cracks, half buried stones, dust"""
    f = field(cols, seed, 3, .24, cool, warmc, .5)
    i, e, _ = cells(22, seed, 0, .13, .35)
    m = ss(.1, .9, nz(4, seed + 1)) * crack
    ck = (1 - ss(.0, .022, e)) * m
    f = f * (1 + .10 * (pick(i, seed + 3) - .5) * m)[..., None]
    g = Gouache(seed, f).dabs(700, 34, .035, .5, .2, .6, 9).dabs(1100, 14, .04, .4, .2, .8, 4, 2)
    c0 = g.c; g.c = (c0 * (1 - .30 * ck[..., None] * np.array([.9, 1, .95]))).astype(np.float32)
    g.stones(g.where(stones, seed + 5, .1, 4), size, peb); g.stones(g.where(stones * 3, seed + 6, 0, 4), size * .4, peb)
    if glints: g.specks(glints, 6, 1, .8, 4, .3, gcol, -.6)
    return lit(.02 * fbm(4, seed + 3, 3) + .016 * g.h - ck * .012, g.c, 1, .42, .8)


def snow(a, seed, cool, tufts=0):
    f = fbm(5, seed, 3, .45)
    w = np.sin((Y * 3 + X * 1 + 1.1 * nz(3, seed + 1) + .25 * nz(8, seed + 2)) * np.pi) * ss(-.2, .8, nz(3, seed + 3))
    f2 = np.tanh((f - wblur(f, 70)) * 1.1)
    fd = over(ramp(a, .57 + .11 * f2 + .08 * w), cool, ss(-.1, 1.4, -f2 + .5 * nz(7, seed + 5)) * .26)
    g = Gouache(seed, fd).dabs(500, 40, .018, .55, .3, .4, 12, 2).dabs(700, 15, .02, .35, .3, .5, 6, 2.4)
    if tufts:
        # little cushions of snow, and the odd dry stem through them
        for x, y in g.where(tufts, seed + 6, .2, 4):
            s = g.r.uniform(6, 13); b = at(g.f, np.array([x]), np.array([y]))[0]
            g.lay([x - s * .5], [y + s * .55], [x], [y + s * .75], [x + s], [y + s * .5], s * .7, s * .5, b * np.array([.84, .89, .97]), .6, -1, s * .8)
            g.lay([x - s * .5], [y], [x], [y - s * .2], [x + s * .5], [y], s * .6, s * .5, np.clip(b * 1.05, 0, .86), .8, .8, s * .6)
        g.clumps(g.where(tufts, seed + 7, .3, 4), (3, 6), 13, 1.1, 1.1, .9, (1, 1, 1), .7, .10, ['#8a8878', '#9a9484', '#7c8488'])
    c, n, h = lit(.035 * f + .007 * w + .025 * g.h, g.c, .8, .4, .5)
    sp = np.clip((nz(170, seed + 8) - 1.55) * 3, 0, 1)
    c = c + sp[..., None] * .08
    c = np.where(c > .78, .78 + (c - .78) * .45, c)
    return np.clip(c, 0, .87).astype(np.float32), n, h


def ice(a=('#3f7ba6', '#5d9cc2', '#7fb8d4', '#a4d0e0'), seed=90):
    """clear ice: dark deeps, planes of cracks that fade as they go down, trapped bubbles, a dusting of frost"""
    f = field(a, seed, 3, .26, '#3a6e9e', '#86c4cc', .5)
    g = Gouache(seed, f).dabs(400, 46, .03, .5, .6, .4, 14, 2.4)
    col = g.c
    for q, (n, wp, k) in enumerate(((8, .10, 1.), (17, .06, .55))):
        i, e, _ = cells(n, seed + q, 1, wp, .12)
        on = ss(-.3, .5, nz(3, seed + 10 + q) + .3)
        side = ss(.0, .5, pick(i, seed + 12 + q))
        col = over(col, '#c4e4ee', np.exp(-e / .10) * .30 * k * on * side)      # the plane going down
        col = over(col, '#2f6690', np.exp(-e / .16) * .22 * k * on * (1 - side))
        col = over(col, '#dcf0f4', (1 - ss(.0, .013, e)) * .55 * k * on * (.6 + .4 * nz(9, seed + 20 + q)))
    g.c = col.astype(np.float32); g.f = g.c.copy()
    for x, y in g.where(46, seed + 14, .3, 4):
        s = g.r.uniform(1.4, 4); g.lay([x], [y], [x], [y], [x + .2], [y], s, s, np.clip(at(g.f, np.array([x]), np.array([y]))[0] * 1.2 + .03, 0, 1), .5, -1, 1.6)
    col = g.c
    fr = ss(.5, 1.6, nz(4, seed + 5) + .3 * nz(24, seed + 6)); col = over(col, '#c8dfe8', fr * .55)
    sh = ss(.86, 1., np.sin((X - Y) * np.pi / 2 + .7 * nz(3, seed + 7))) * .07
    return lit(.008 * fbm(3, seed + 2, 3) + fr * .008, np.clip(col + sh[..., None], 0, .9), 1, .3, .4)


def carpet():
    # old crimson: a broad trellis in dull gold, with a faint damask of roses woven into the ground
    p = 1.
    u, v = (X / p) % 1 - .5, (Y / p) % 1 - .5
    d = np.abs(np.abs(u) + np.abs(v) - .5)
    a = np.arctan2(v, u); r1 = np.hypot(u, v); r2 = np.hypot(np.abs(u) - .5, np.abs(v) - .5); a2 = np.arctan2(np.abs(v) - .5, np.abs(u) - .5)
    rose = lambda r, a, R: ss(.0, .02, R * (1 + .16 * np.cos(8 * a)) - r) * (.55 + .45 * ss(-.2, .4, np.sin(r / R * 13 + np.cos(4 * a) * 1.4)))
    dam = np.maximum(rose(r1, a, .26), rose(r2, a2, .20)) * ss(.02, .05, d)
    gold = np.maximum(1 - ss(.006, .022, d), .9 * (1 - ss(.022, .04, np.abs(r2 - .03))) * (r2 < .06)) * (.75 + .25 * nz(30, 103))
    w = nz(120, 101, 1, .5) * .5 + nz(120, 102, .5, 1) * .5
    col = ramp(['#4a1622', '#6c2230', '#84303a', '#984248'], .45 + .16 * fbm(3, 100, 3) + .05 * w - .30 * dam * .8 + .1)
    col = over(col, ramp(['#8a6838', '#ac8848', '#c8a868'], .5 + .15 * w), np.clip(gold, 0, 1) * .62)
    col = over(col, '#7a4a4a', .3 * ss(.3, 1.3, fbm(3, 104, 3)))
    return lit(gold * .003 + w * .001, col, 1, .35)


def slag():
    c, n, h = rough(['#2c2428', '#40363a', '#56484a', '#6c5c5a'], 110, 26, stones=.12, peb=('#342c2e', '#7a665e'), deep=.04, edge=.09, relief=.7)
    i, e, _ = cells(26, 110, 1, .085)
    g = (1 - ss(.0, .026, e)) * ss(.0, .8, nz(3, 111)); g2 = wblur(g.astype(np.float32), 6)
    c = c + g[..., None] * np.array([.66, .24, .05]) + g2[..., None] * np.array([.30, .08, .02])
    return np.clip(c, 0, 1).astype(np.float32), n, h


def glassy(cols, seed, rows, wmin, wmax, tones, joint, vein, veink=.4, sheen=.07, step=0.):
    """polished slabs of glass: a slow gradient in each, thin veins, a soft slanting sheen"""
    i, e, al, row = slabs(rows, wmin, wmax, seed, .012)
    f = fbm(3, seed + 1, 3)
    col = ramp(cols, .48 + .32 * (pick(i, seed + 2) - .5) + .16 * f + .16 * (al - .5) * np.sign(pick(i, seed + 3) - .5))
    for q, c in enumerate(tones): col = over(col, c, ((pick(i, seed + 20 + q) < .4) * .35 * (.5 + .5 * al)).astype(np.float32))
    vn = np.abs(np.sin((X * 1 - Y * 1) * np.pi / 2 * 2 + 1.1 * nz(3, seed + 5) + .35 * nz(9, seed + 6) + .12 * nz(24, seed + 7) + pick(i, seed + 8) * 6)) * 1.6
    vm = (np.exp(-(vn / .035) ** 2) + .35 * np.exp(-(vn / .14) ** 2)) * ss(-.3, .9, nz(3, seed + 9)) * ss(.01, .06, e)
    col = over(col, vein, vm * veink)
    b = ss(.0, .035, e)
    col = col * (1 + .10 * np.exp(-((e - .035) / .018) ** 2))[..., None]
    col = over(col, joint, (1 - ss(.002, .024, e)) * .8)
    s = ss(.55, 1., np.sin((X + Y) * np.pi / 2 * 1 + .6 * nz(3, seed + 10) + (pick(i, seed + 11) - .5) * 1.2)) * b
    col = col + s[..., None] * sheen * np.array([.9, .95, 1.1])
    return lit(b * .014 + pick(i, seed + 6) * .006, np.clip(col, 0, 1).astype(np.float32), 1, .32, .6)


def bog():
    c, n, h = rough(['#3a4430', '#50603a', '#68784a', '#849058'], 130, 26, ['#465e30', '#6c8642', '#90a058'], .9, .05, .03, .22, relief=.7)
    m = ss(.1, .55, nz(4, 131) + .3 * nz(10, 132))
    c = over(c, ramp(['#263a3c', '#3e5c58', '#5c7c70'], .4 + .22 * nz(9, 133, 1, 4)), m * .85)
    n = n * (1 - m[..., None] * .9) + np.array([0, 0, 1]) * m[..., None] * .9
    return c.astype(np.float32), n.astype(np.float32), h - m * .05


HF = {
    'path': path, 'sand': sand, 'sand2': lambda: sand(('#a98a64', '#c2a27a', '#d2b68e', '#dec8a4'), 28, '#c89c70', '#a89a8c', 1.), 'wood': wood, 'dock': dock, 'parquet': parquet,
    'cave': lambda: rough(['#45434f', '#5a5661', '#736d76', '#8c858a'], 70, 30, ['#3a5440', '#54784c', '#7c9a58'], .7, .10, .045, .09, joint=.74, relief=.75),
    'stone': lambda: flags(['#77747e', '#908c92', '#a6a09e', '#bab2a8'], 80, moss=['#5c7050', '#7e9058'], mossk=.42, tones=['#a08c80', '#8890a4', '#b0a88c']),
    'stoneDark': lambda: flags(['#3e3a50', '#504a60', '#645c70', '#787082'], 85, tones=['#5c4c5c', '#48506c'], gapk=.66),
    'ash': lambda: earth(['#5c5050', '#706260', '#84746e', '#968680'], 95, '#66606c', '#8c7468', 18, ['#544a4c', '#988880'], .7),
    'snow': lambda: snow(['#98aed2', '#b4c8e2', '#c9d8ea', '#d8e2ee'], 60, '#9cb2da'), 'snow2': lambda: snow(['#8ea4ca', '#aabfdc', '#c0d0e6', '#d0dcea'], 66, '#92a8d2', 22),
    'ice': ice, 'sunken': lambda: flags(['#3a625e', '#4c7870', '#628e82', '#7ea496'], 140, moss=['#3a7a62', '#58a080', '#84b894'], mossk=.6, tones=['#4c7c8c', '#8a9c84'], gapk=.68),
    'kiln': lambda: earth(['#a07c68', '#b89480', '#caa894', '#d8bca8'], 150, '#a890a0', '#d09c78', 12, ['#b8a098', '#d8c0b0', '#a88478'], .6, 22),
    'kiln2': lambda: earth(['#8a6860', '#a07c70', '#b49084', '#c4a498'], 155, '#907890', '#b8846c', 26, ['#a08880', '#c4aca0', '#8c6c68'], .8, 46),
    'slag': slag, 'forgeFloor': lambda: flags(['#4c3c3a', '#64504a', '#7c645a', '#92786a'], 160, 5, .7, 1.1, tones=['#6c5c60', '#8a5c48'], gapk=.6),
    'glassFloor': lambda: glassy(['#6c8aa4', '#84a2b8', '#9cb8c8', '#b2cad4'], 120, 5, .7, 1.1, ['#8c94b8', '#8cb4b4'], '#54708a', '#d8e8ee', .35, .06),
    'crypt': lambda: flags(['#4a5464', '#5c6678', '#727c8a', '#8a929c'], 170, 6, moss=['#4c6260', '#6c8480'], mossk=.36, tones=['#6c6878', '#5c7078'], crack=.3),
    'dusk': lambda: glassy(['#28222e', '#362c40', '#463950', '#584a64'], 180, 5, .75, 1.2, ['#42304e', '#30304a'], '#1a1520', '#a48cc4', .26, .035),
    'carpet': carpet, 'bog': bog, 'lamplit': lambda: flags(['#a48c60', '#bca274', '#d0b88a', '#e0cca0'], 80, tones=['#c89c70', '#b8b094']),
}

# ------------------------------------------------------------------ meadows, painted
G1 = ['#4c8650', '#679a50', '#84ae56', '#a2be62']
G2 = ['#3c764c', '#538a4c', '#6e9e50', '#8cb05a']
V1 = ['#9c7c40', '#b49450', '#c8aa60', '#d8be76']
V2 = ['#86683a', '#a08046', '#b89654', '#caac66']
M1 = ['#566250', '#6b7858', '#838a64', '#9c9a72']
M2 = ['#4c584a', '#5f6c50', '#767c5a', '#908e6a']
LEAF = ['#c87840', '#d8944c', '#a85c3c', '#c8a850']
PL = {
    'grass': lambda: meadow(1, G1, '#4e9070', '#b4c464', 80, blooms=[(5, 3, 4.2, ['#f4f0e0'], '#e8c050')]),
    'grass2': lambda: meadow(2, G2, '#3e8068', '#98b458', 150, 20, 22, 34, cl=dict(under=.28)),
    'flowers': lambda: meadow(3, G1, '#4e9070', '#b4c464', 90, blooms=[(9, 7, 5.4, ['#f6f2e6', '#f0e4e8'], '#e8b84c'), (6, 6, 5.2, ['#dc7888', '#e8a0a8'], '#f4dc90'), (6, 6, 4.8, ['#9088d4', '#b0a8e4'], '#f4e8a8'), (5, 5, 4.6, ['#ecc860', '#f0dc8c'], '#c88838')]),
    'moor': lambda: meadow(4, M1, '#6c6078', '#9c8c60', 90, clover=0, blooms=[(7, 6, 3.6, ['#9c80a8', '#b098b8', '#8c709c'], '#c8b0cc')], f=1.14),
    'moor2': lambda: meadow(5, M2, '#66567a', '#8c7c56', 140, 20, 0, 40, blooms=[(13, 9, 4, ['#8c6c9c', '#a084b0', '#b8a0c4'], '#ccb4d0')], f=1.14),
    'vale': lambda: meadow(6, V1, '#94904e', '#d0a058', 85, clover=0, litter=[(46, 7, LEAF)], cl=dict(warm=(1.05, 1.0, .86)), f=1.12),
    'vale2': lambda: meadow(7, V2, '#86884e', '#bc8848', 150, 20, 0, 34, litter=[(80, 7, LEAF)], cl=dict(warm=(1.05, 1.0, .86)), f=1.12),
    'valeflowers': lambda: meadow(8, V1, '#94904e', '#d0a058', 85, clover=0, litter=[(30, 7, LEAF)], blooms=[(9, 7, 5.2, ['#f4e8d4', '#ecd8bc'], '#b87838'), (7, 6, 5, ['#b85868', '#d08088'], '#f0d890'), (5, 5, 4.8, ['#9078ac', '#a894c0'], '#f0dca0')], cl=dict(warm=(1.05, 1.0, .86)), f=1.12),
}


def make(k):
    c, n, h = (PL.get(k) or HF[k])()
    pad = lambda a: np.pad(a, ((PAD, PAD), (PAD, PAD)) + ((0, 0),) * (a.ndim - 2), mode='wrap')
    brush.noise = lambda H, W, cell, seed=0, wrap=False: pad(nz(max(2, round(N / cell)), seed + 900) / .75)[:H, :W]

    class P: pass
    p = P(); p.c = np.dstack([pad(c), np.ones((N + 2 * PAD,) * 2)]).astype(np.float32); p.n = pad(n).astype(np.float32)
    plant = k in PL
    paint(p, stroke=2.2 if plant else 2.6, edge=0, broken=.012 if plant else .02, detail=.6 if plant else .45, sat=1.02, contrast=1., temp=.03)
    lo, hi = np.percentile(h, [1, 99])
    out = np.dstack([p.c[PAD:-PAD, PAD:-PAD, :3], n[..., :2] * .5 + .5, np.clip((h - lo) / (hi - lo + 1e-6), 0, 1)]).astype(np.float32)
    # even out the broad light, so the repeat doesn't show from afar
    m = wblur(out[..., :3], 60); out[..., :3] = np.clip(out[..., :3] * (1 + .6 * (m.mean((0, 1)) / m - 1)), 0, 1)
    os.makedirs(TMP, exist_ok=True); np.save(f'{TMP}/{k}.npy', out)
    print(k, flush=True)


def pack():
    ks = [k for k in ORDER if os.path.exists(f'{TMP}/{k}.npy')]
    cols = 8; rows = -(-len(ks) // cols)
    C = np.zeros((rows * CELL, cols * CELL, 3), np.float32); M = C.copy()
    for i, k in enumerate(ks):
        a = np.pad(np.load(f'{TMP}/{k}.npy'), ((8, 8), (8, 8), (0, 0)), mode='wrap')
        y, x = i // cols * CELL, i % cols * CELL
        C[y:y + CELL, x:x + CELL] = a[..., :3]; M[y:y + CELL, x:x + CELL] = a[..., 3:]
    write(C, f'{OUT}/ground-0.webp', 90); write(M, f'{OUT}/ground-0n.webp', 85)
    json.dump({'cell': CELL, 'cols': cols, 'units': 4, 'page': {'c': 'ground-0.webp', 'n': 'ground-0n.webp', 'w': C.shape[1], 'h': C.shape[0]}, 'slots': {k: i for i, k in enumerate(ks)}},
              open(f'{OUT}/ground.json', 'w'), separators=(',', ':'))
    print('ground', len(ks))


def sheet(path, ks=None, rep=1):
    ks = ks or [k for k in ORDER if os.path.exists(f'{TMP}/{k}.npy')]
    im = [cv2.resize(np.tile(np.load(f'{TMP}/{k}.npy')[..., :3], (rep, rep, 1)), (400, 300), interpolation=cv2.INTER_AREA) for k in ks]
    while len(im) % 4: im.append(im[0] * 0)
    cv2.imwrite(path, (np.vstack([np.hstack(im[i:i + 4]) for i in range(0, len(im), 4)])[..., ::-1] * 255).astype(np.uint8))


if __name__ == '__main__':
    a = sys.argv[1]
    if a == 'make':
        for k in sys.argv[2:] or ORDER: make(k)
    elif a == 'pack': pack()
    else: sheet(sys.argv[2], sys.argv[3].split(',') if len(sys.argv) > 3 else None, int(sys.argv[4]) if len(sys.argv) > 4 else 1)
