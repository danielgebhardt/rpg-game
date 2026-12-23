"""Seamless painted ground, one 4x4-tile cell per kind. Plants are modelled blade by blade and rendered from above;
stone, wood and earth are height fields lit here. Everything wraps: positions, noise and brushwork.
  ground.py make <kind>...   (cached in $GROUND_TMP)      ground.py pack      ground.py sheet out.png"""
import sys, os, json, math
import numpy as np, cv2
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


def cells(n, seed=0, relax=2, warp=0., sq=1.):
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
        Q[:, 0] += (nz(14, seed + 5).ravel() + .5 * nz(34, seed + 7).ravel()) * warp
        Q[:, 1] += (nz(14, seed + 6).ravel() + .5 * nz(34, seed + 8).ravel()) * warp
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


# ------------------------------------------------------------------ height-field grounds
def path():
    t = fbm(5, 1)
    col = ramp(['#8a6440', '#b18757', '#cda672', '#dfc08e'], .5 + .22 * t + .06 * nz(60, 3))
    h = .03 * t + .006 * nz(90, 4)
    # worn flat stones, showing through in drifts, and small gravel
    i, e, _ = cells(150, 2, 3, .03)
    m = ss(.02, .07, e) * (pick(i, 3) < .30 + .28 * ss(-.2, .7, nz(3, 8)))
    sc = ramp(['#8f8074', '#b3a08a', '#cdbb9c', '#a89a98'], pick(i, 4))
    col = over(col, sc * (1 + .07 * nz(40, 5))[..., None], m * .92); h = h + m * .055
    i, e, _ = cells(1100, 12, 1, .02)
    g = ss(.012, .04, e) * (pick(i, 13) < .13) * (1 - m)
    col = over(col, ramp(['#7f6a58', '#c9b291', '#e4d2ae'], pick(i, 14)), g * .85); h += g * .03
    return lit(h, col, 1, .5)


def sand(a=('#c9a468', '#e0c088', '#f0d9a6', '#fbeac4'), seed=20):
    w = np.sin((Y * 5 + X * 1 + .9 * nz(4, seed) + .35 * nz(9, seed + 1)) * 2 * np.pi / 2 * 1.0)
    m = ss(-.3, .8, nz(3, seed + 2))
    h = .012 * w * m + .03 * fbm(4, seed + 3)
    col = ramp(a, .52 + .2 * fbm(4, seed + 4) + .08 * w * m + .05 * nz(120, seed + 5))
    i, e, _ = cells(900, seed + 6, 1, .02)
    g = ss(.01, .035, e) * (pick(i, seed + 7) < .035)
    col = over(col, ramp(['#b07a58', '#fff4e0', '#a89488'], pick(i, seed + 8)), g * .8); h += g * .025
    return lit(h, col, 1, .5)


def boards(cols, rows, wmin, wmax, seed, gap=.014, knots=True, relief=1.):
    i, e, al, row = slabs(rows, wmin, wmax, seed, .006)
    r = np.random.default_rng(seed)
    grain = nz(5, seed + 1, 1, 26) + .6 * nz(8, seed + 2, 1, 30) + .4 * np.sin((Y * 60 + 5 * nz(6, seed + 3) + pick(i, seed + 9) * 40))
    t = .5 + .34 * (pick(i, seed + 4) - .5) + .10 * grain + .1 * fbm(3, seed + 5)
    col = ramp(cols, t)
    b = ss(0, gap * 2.2, e)
    h = b * .035 + grain * .003 + pick(i, seed + 6) * .012
    col = over(col, shade3(cols[0], .42), 1 - ss(gap * .25, gap * 1.1, e))
    # nail heads by the board ends
    d = np.hypot((np.minimum(al, 1 - al) - .035) * 1.6, 0)
    return lit(h, col, relief, .5)


def shade3(c, f):
    return (rgb(c) * f).astype(np.float32)


def wood():
    return boards(['#5c3520', '#86532f', '#a86f42', '#c48d58'], 11, 1.2, 2.4, 40)


def dock():
    return boards(['#5a4a40', '#85705c', '#a89178', '#c6b294'], 9, 1.6, 2.6, 50, .028)


def parquet():
    # herringbone, in blocks of 4 boards
    s = 1 / 3; k = 4
    u, v = X / s, Y / s
    # 45-degree look isn't needed: blocks turned a quarter against each other
    bx, by = np.floor(u / 1.5 % 8).astype(int), np.floor(v / 1.5 % 8).astype(int)
    fu, fv = (u / 1.5) % 1, (v / 1.5) % 1
    turn = (bx + by) % 2 == 0
    a, b = np.where(turn, fu, fv), np.where(turn, fv, fu)
    j = np.floor(b * k).astype(int)
    i = (by * 8 + bx) * k + j
    e = np.minimum(np.minimum(b * k % 1, 1 - b * k % 1) / k, np.minimum(a, 1 - a)) * s * 1.5
    g = np.where(turn, nz(5, 61, 1, 26), nz(5, 61, 26, 1))
    col = ramp(['#4c2018', '#7a3626', '#9c5034', '#ba7048'], .5 + .4 * (pick(i, 62) - .5) + .1 * g + .1 * fbm(3, 63))
    col = over(col, shade3('#4c2018', .5), 1 - ss(.002, .009, e))
    return lit(ss(0, .02, e).astype(np.float32) * .012 + g * .002, col, 1, .45)


def flags(cols, seed, rows=6, wmin=.5, wmax=1.0, moss=None, crack=.5, joint='#4a4650', mossk=.6):
    i, e, al, row = slabs(rows, wmin, wmax, seed, .016)
    t = .5 + .5 * (pick(i, seed + 1) - .5) + .14 * fbm(6, seed + 2) + .05 * nz(70, seed + 3)
    col = ramp(cols, t)
    b = ss(.004, .036, e + .007 * nz(26, seed + 4))
    h = b * .034 + .012 * fbm(8, seed + 5) + pick(i, seed + 6) * .02
    ci, ce, _ = cells(26, seed + 7, 0, .06)
    ck = (1 - ss(.0, .016, ce)) * (pick(i, seed + 8) < crack)
    h = h - ck * .03; col = col * (1 - .45 * ck)[..., None]
    col = over(col, joint, (1 - b) * .8)
    if moss:
        m = ss(.15, .8, nz(4, seed + 9) + .5 * nz(14, seed + 10) + (1 - b) * .8 - .35) * mossk
        col = over(col, ramp(moss, .5 + .3 * nz(40, seed + 11)), m); h += m * .02 * (1 + nz(50, seed + 12) * .5)
    return lit(h, col, 1, .55)


def rough(cols, seed, n=34, moss=None, mossk=.8, stones=.12, deep=.06, edge=.06, warp=.085, joint=.68, peb=('#6c6470', '#a59ca0')):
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
    return lit(h, col, .9, .55)


def snow(a, seed, tufts=0.):
    f = fbm(3, seed, 4, .45)
    h = .10 * f + .004 * nz(110, seed + 1)
    col = ramp(a, .62 + .3 * f + .04 * nz(60, seed + 2))
    if tufts:
        m = ss(.6, 1.2, nz(6, seed + 4) + .5 * nz(20, seed + 5)) * tufts
        col = over(col, '#8a98a8', m); h -= m * .03
    c = lit(h, col, 1, .5)
    sp = (nz(200, seed + 6) > 1.45)
    return np.clip(c[0] + sp[..., None] * .16, 0, 1).astype(np.float32), c[1], c[2]


def ice(a=('#4f8fc0', '#86c0e0', '#b8e2f2', '#e6f8ff'), seed=90):
    i, e, _ = cells(16, seed, 1, .2); j, e2, _ = cells(50, seed + 1, 0, .16)
    f = fbm(3, seed + 2)
    col = ramp(a, .45 + .22 * f + .12 * nz(8, seed + 3, 1, 3))
    ck = np.maximum(1 - ss(0, .02, e), .5 * (1 - ss(0, .012, e2)) * (nz(3, seed + 4) > 0))
    col = over(col, '#f4fdff', ck * .75)
    fr = ss(.5, 1.3, nz(5, seed + 5) + .4 * nz(30, seed + 6)); col = over(col, '#eef8ff', fr * .6)
    return lit(.012 * f + fr * .02 - ck * .01, col, 1, .4)


def carpet():
    # crimson with a gold lattice and small roses at the crossings
    p = .5
    u, v = (X / p) % 1 - .5, (Y / p) % 1 - .5
    d = np.abs(np.abs(u) + np.abs(v) - .5)
    r1 = np.hypot(u, v); a = np.arctan2(v, u)
    r2 = np.hypot(np.abs(u) - .5, np.abs(v) - .5)
    gold = np.maximum.reduce([1 - ss(.018, .04, d), 1 - ss(.0, .03, np.abs(r1 - .13 - .035 * np.cos(4 * a))), 1 - ss(.06, .085, r2)])
    w = nz(120, 101, 1, .5) * .5 + nz(120, 102, .5, 1) * .5
    col = ramp(['#5a1020', '#8c1c2c', '#b02a36', '#cc4a48'], .5 + .13 * fbm(3, 100) + .10 * w)
    col = over(col, ramp(['#a87830', '#dcb050', '#f4d888'], .5 + .2 * w), gold * .85)
    return lit(gold * .008 + w * .002, col, 1, .45)


def slag():
    c, n, h = rough(['#241c20', '#3c3032', '#584644', '#75605a'], 110, 30, stones=.2, peb=('#2c2426', '#8a7068'))
    i, e, _ = cells(30, 110, 1, .14)
    g = (1 - ss(.0, .03, e)) * ss(-.1, .7, nz(3, 111)); g2 = wblur(g.astype(np.float32), 6)
    c = c + g[..., None] * np.array([.75, .25, .05]) + g2[..., None] * np.array([.35, .09, .02])
    return np.clip(c, 0, 1).astype(np.float32), n, h


def glass():
    c, n, h = flags(['#5a80a8', '#88b0d0', '#a8d0e6', '#d4eefa'], 120, 5, .7, 1.0, crack=.25, joint='#38506c')
    s = ss(.7, 1., np.sin((X + Y) * np.pi * 1.5 + .5 * nz(3, 121)))
    return np.clip(c + s[..., None] * .07, 0, 1).astype(np.float32), n, h


def bog():
    c, n, h = rough(['#2c3424', '#46502e', '#5e6a38', '#7c8248'], 130, 26, ['#3c5024', '#6c8a34', '#98a848'], 1., .06, .03, .2)
    m = ss(.1, .5, nz(4, 131) + .3 * nz(10, 132))
    c = over(c, ramp(['#1c2c2c', '#34504a', '#5c7c6c'], .4 + .3 * nz(9, 133, 1, 4)), m * .8)
    n = n * (1 - m[..., None] * .9) + np.array([0, 0, 1]) * m[..., None] * .9
    return c.astype(np.float32), n.astype(np.float32), h - m * .05


HF = {
    'path': path, 'sand': sand, 'sand2': lambda: sand(('#b0885a', '#cfa874', '#e2c496', '#f0dcb8'), 28), 'wood': wood, 'dock': dock, 'parquet': parquet,
    'cave': lambda: rough(['#3c3a4c', '#56525f', '#746c74', '#94898a'], 70, 34, ['#2c4a34', '#4a7a44', '#84a850']),
    'stone': lambda: flags(['#6e6c7c', '#8e8a92', '#aaa4a0', '#c6beb0'], 80, moss=['#4c6440', '#7c9450'], mossk=.45),
    'stoneDark': lambda: flags(['#34304a', '#4a445c', '#625a6e', '#7c7280'], 85, joint='#1e1a2c'),
    'ash': lambda: rough(['#4a3e40', '#685858', '#84706c', '#a48e84'], 95, 24, stones=.18, deep=.04, edge=.12, joint=.75, peb=('#3a3034', '#a08a80')),
    'snow': lambda: snow(['#a8bce0', '#ccdcf2', '#eaf3fc', '#ffffff'], 60), 'snow2': lambda: snow(['#96acd4', '#bccfea', '#dfeaf8', '#fafcff'], 66, .8),
    'ice': ice, 'sunken': lambda: flags(['#23504e', '#3a6e66', '#558c7c', '#86b098'], 140, moss=['#1f6a50', '#4ca878', '#a0d090'], joint='#123230', mossk=.8),
    'kiln': lambda: rough(['#8c6450', '#ac8468', '#cca488', '#e4c4a4'], 150, 22, stones=.12, deep=.03, edge=.1, joint=.72, peb=('#6ab0b0', '#e8a070')),
    'kiln2': lambda: rough(['#74504a', '#946c5c', '#b48c78', '#d0ac94'], 155, 40, stones=.24, deep=.05, edge=.08, joint=.65, peb=('#50989c', '#f0c090')),
    'slag': slag, 'forgeFloor': lambda: flags(['#3c2c2c', '#5c4440', '#7c5c50', '#a07c64'], 160, 5, .7, 1.1, joint='#1c1214'),
    'glassFloor': glass, 'crypt': lambda: flags(['#3c465c', '#566078', '#727c92', '#98a0ae'], 170, 6, moss=['#3a4c4c', '#64807a'], joint='#202838', crack=.7, mossk=.4),
    'dusk': lambda: flags(['#2c263c', '#423a54', '#5a5070', '#7c7290'], 180, 5, .7, 1.1, joint='#120c20', crack=.4),
    'carpet': carpet, 'bog': bog, 'lamplit': lambda: flags(['#a88850', '#c8a868', '#e4c888', '#fae6ac'], 80, joint='#6c4c30'),
}


# ------------------------------------------------------------------ plants, blade by blade
def plants(blades, seed, soil, blooms=(), extra=None):
    """blades: [(count, length, colours low->high, lean)], blooms: [(count, size, petal colours, heart)]"""
    import bpy
    import studio as st
    st.reset(); st._mats.clear(); st.light(key=2.1, sky=.95, az=-math.pi / 2, rim=0)
    r = np.random.default_rng(seed)
    objs = []
    # wrapped mounds under it all
    G = 97
    gx = np.linspace(-.6, U + .6, G)
    f = nz(3, seed) * .05 + nz(6, seed + 1) * .025
    at = lambda F, x, y: F[(np.floor(-y % U * N / U)).astype(int) % N, (np.floor(x % U * N / U)).astype(int) % N]
    vx, vy = np.meshgrid(gx, gx, indexing='ij')
    vz = at(f, vx, vy)
    V = np.stack([vx, vy, vz], -1).reshape(-1, 3)
    F = [(a * G + b, (a + 1) * G + b, (a + 1) * G + b + 1, a * G + b + 1) for a in range(G - 1) for b in range(G - 1)]
    objs.append(st.add_mesh('soil', V, F, lin(rgb(soil)), .9, mat=st.clay_mat(noise=0, bump=0)))
    drift = nz(3, seed + 2) * .5 + nz(7, seed + 3) * .35

    def wrap(P, *A):
        out = [[P] + list(A)]
        for dx in (-U, 0, U):
            for dy in (-U, 0, U):
                if dx or dy:
                    Q = P + np.array([dx, dy, 0])
                    m = (Q[:, :2] > -.5).all(1) & (Q[:, :2] < U + .5).all(1)
                    out.append([Q[m]] + [a[m] for a in A])
        return [np.concatenate(z) for z in zip(*out)]

    for b, (n, L, cols, lean) in enumerate(blades):
        x, y = r.uniform(0, U, n), r.uniform(0, U, n)
        d = at(drift, x, y)
        z = at(f, x, y)
        ln = L * r.uniform(.6, 1.35, n) * (1 + .3 * d)
        # blades grow up the screen, falling to either side, in combed drifts
        ang = np.pi / 2 + r.normal(size=n) * .55 + at(nz(4, seed + 5), x, y) * .7
        t = np.clip(.45 + .3 * d + r.normal(size=n) * .17, 0, 1)
        C = lin(ramp(cols, t))
        P, ln, ang, C, bend = wrap(np.stack([x, y, z], -1), ln, ang, C, r.uniform(.5, 1, n))
        k = len(P)
        dirv = np.stack([np.cos(ang), np.sin(ang), np.zeros(k)], -1); sd = np.stack([-np.sin(ang), np.cos(ang), np.zeros(k)], -1)
        w = ln * .12
        up = np.array([0, 0, 1.])
        V = np.stack([P - sd * w[:, None] * .7, P + sd * w[:, None] * .7,
                      P + dirv * ln[:, None] * .55 + sd * w[:, None] + up * ln[:, None] * lean, P + dirv * ln[:, None] * .55 - sd * w[:, None] + up * ln[:, None] * lean,
                      P + dirv * ln[:, None] * bend[:, None] * 1.1 + up * ln[:, None] * lean * 1.05], 1).reshape(-1, 3)
        idx = np.arange(k) * 5
        F = np.concatenate([np.stack([idx, idx + 1, idx + 2, idx + 3], 1)]).tolist() + np.stack([idx + 3, idx + 2, idx + 4], 1).tolist()
        cc = np.repeat(C, 5, 0).reshape(k, 5, 3); cc[:, :2] *= .45; cc[:, 4] = np.clip(cc[:, 4] * 1.35 + .01, 0, 1)
        objs.append(st.add_mesh(f'b{b}', V, F, cc.reshape(-1, 3), .7, mat=st.leaf_mat(), smooth=False))
    for b, (n, size, cols, heart) in enumerate(blooms):
        # drifts of blossom, with each flower a ring of petals
        c = r.uniform(0, U, (max(3, n // 9), 2)); w = r.integers(0, len(c), n)
        p = c[w] + r.normal(size=(n, 2)) * .28
        P, S, C, A = wrap(np.stack([p[:, 0] % U, p[:, 1] % U, r.uniform(.10, .16, n)], -1), size * r.uniform(.7, 1.25, n), lin(np.array([rgb(cols[i]) for i in r.integers(0, len(cols), n)])), r.uniform(0, 6, n))
        k, pt = len(P), 5
        V, F, CC = [], [], []
        for q in range(pt):
            a = A + q * 2 * np.pi / pt
            d = np.stack([np.cos(a), np.sin(a), np.full(k, .15)], -1); s = np.stack([-np.sin(a), np.cos(a), np.zeros(k)], -1)
            i0 = len(V) and sum(map(len, V))
            V.append(np.stack([P, P + (d * .6 + s * .36) * S[:, None], P + d * S[:, None], P + (d * .6 - s * .36) * S[:, None]], 1).reshape(-1, 3))
            F += (np.arange(k * 4).reshape(k, 4) + i0).tolist(); CC.append(np.repeat(C, 4, 0))
        objs.append(st.add_mesh(f'f{b}', np.vstack(V), F, np.vstack(CC), .6, mat=st.leaf_mat(), smooth=False))
        a = np.linspace(0, 2 * np.pi, 7)[:-1]
        disc = np.stack([np.cos(a), np.sin(a), np.zeros(6)], -1) * .3
        objs.append(st.add_mesh(f'h{b}', (P[:, None] + np.array([0, 0, .02]) + disc[None] * S[:, None, None]).reshape(-1, 3), np.arange(k * 6).reshape(k, 6), lin(rgb(heart)), .6, mat=st.leaf_mat(), smooth=False))
    return top(objs)


def top(objs):
    import bpy, studio as st
    from mathutils import Matrix
    sc = bpy.context.scene
    cd = bpy.data.cameras.new('t'); cd.type = 'ORTHO'; cd.ortho_scale = U; cd.clip_end = 50
    cam = bpy.data.objects.new('t', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.matrix_world = Matrix.Translation((U / 2, U / 2, 10))
    sc.view_layers[0].use_pass_z = True
    sc.render.resolution_x = sc.render.resolution_y = N; sc.cycles.samples = 24
    im = sc.render.image_settings
    im.media_type = 'MULTI_LAYER_IMAGE'; im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '32'
    sc.render.filepath = f'{st.TMP}/g.exr'
    bpy.ops.render.render(write_still=True)
    ch = st._exr(sc.render.filepath)
    g = lambda s: next(v for k, v in ch.items() if k.endswith(s))
    c = np.clip(np.stack([g(f'Combined.{k}') for k in 'RGB'], -1), 0, 1)
    c = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
    n = np.stack([g(f'Normal.{k}') for k in 'XYZ'], -1); n[n[..., 2] < 0] *= -1
    # the brush keeps only the broad lie of the blades
    n = np.dstack([wblur(n[..., k].astype(np.float32), 1.6) for k in range(3)]); n[..., 2] += .5
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    z = next(v for k, v in ch.items() if 'Depth' in k)
    return c.astype(np.float32), n.astype(np.float32), wblur((10 - z).astype(np.float32), 1.2)


GR = ['#2c6a34', '#4a9a3c', '#7cbc48', '#b4d85c']
GW = ['#205a38', '#348040', '#62a444', '#a4c854']
VA = ['#7a5a20', '#a88428', '#d0a838', '#ecd068']
MO = ['#3a3c34', '#565840', '#7a7450', '#a09468']
PL = {
    'grass': lambda: plants([(15000, .13, GR, .45), (4500, .19, ['#4a9a3c', '#84c04a', '#c4e068'], .55)], 1, '#2c6434', [(26, .035, ['#fff6e0', '#f8e070'], '#e8a030')]),
    'grass2': lambda: plants([(12000, .20, GW, .5), (4000, .30, ['#348040', '#78b048', '#c4d45c'], .6)], 2, '#1a4028', [(20, .04, ['#d8c8f8'], '#f0d060')]),
    'flowers': lambda: plants([(13000, .13, GR, .45), (3500, .19, ['#4a9a3c', '#84c04a', '#c4e068'], .5)], 3, '#2c6434',
                              [(150, .062, ['#fffaf0', '#ffe8f0'], '#f0b030'), (120, .058, ['#f0607c', '#f88ca0', '#e8486c'], '#ffe080'), (100, .055, ['#8c7cf0', '#b0a0ff'], '#fff0a0'), (90, .05, ['#ffd040', '#ffe880'], '#d08020')]),
    'moor': lambda: plants([(13000, .13, MO, .4), (3500, .2, ['#565840', '#8c8058', '#b8a878'], .5)], 4, '#34342c', [(260, .03, ['#9a6aa8', '#b888c0', '#7c5490'], '#d0a0d0')]),
    'moor2': lambda: plants([(10000, .2, ['#34382f', '#50503c', '#746a4c', '#988a64'], .5), (3500, .3, ['#4c4c3a', '#807450', '#b0a070'], .6)], 5, '#2c2c28', [(520, .034, ['#8c5ca0', '#a878b4', '#c89cd0'], '#dcb0dc')]),
    'vale': lambda: plants([(14000, .13, VA, .45), (4000, .2, ['#a07c28', '#d4ac40', '#f4dc80'], .5)], 6, '#6a4a20', [(60, .055, ['#d0602c', '#e8883c', '#b84428'], '#8c3820')]),
    'vale2': lambda: plants([(11000, .2, ['#6c4c20', '#987028', '#c49838', '#e4c468'], .5), (3500, .3, ['#946c28', '#cc9c3c', '#f0d070'], .6)], 7, '#584020', [(110, .06, ['#d0602c', '#e8883c', '#b84428', '#a83c30'], '#8c3820')]),
    'valeflowers': lambda: plants([(13000, .13, VA, .45), (3000, .2, ['#a07c28', '#d4ac40', '#f4dc80'], .5)], 8, '#6a4a20', [(170, .06, ['#fff4e0', '#ffe4c0'], '#c07028'), (150, .056, ['#c04060', '#e06078'], '#ffe080'), (90, .052, ['#7c5ca8', '#a080c8'], '#ffe8a0')]),
}
SOFT = {'grass': .9, 'grass2': .9, 'wood': .9}


def make(k):
    c, n, h = (PL.get(k) or HF[k])()
    pad = lambda a: np.pad(a, ((PAD, PAD), (PAD, PAD)) + ((0, 0),) * (a.ndim - 2), mode='wrap')
    brush.noise = lambda H, W, cell, seed=0, wrap=False: pad(nz(max(2, round(N / cell)), seed + 900) / .75)[:H, :W]

    class P: pass
    p = P(); p.c = np.dstack([pad(c), np.ones((N + 2 * PAD,) * 2)]).astype(np.float32); p.n = pad(n).astype(np.float32)
    plant = k in PL
    paint(p, stroke=2.4 if plant else 2.8, edge=0, broken=.035, detail=.45 if plant else .4, sat=1.08, contrast=.98 if plant else 1.04, temp=.07)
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
