"""Trees and bushes: clay trunks with thousands of leaf cards over many small puffs, so the crown reads as clumps."""
import math
import numpy as np
from sdf import *
from studio import *
from brush import *

BARK = dict(noise=.2, noise_scale=6, bump=.9, bump_scale=14, streak=(3, 3, .7))
GREENS = [
    ['#0f3524', '#1c5e30', '#3f9438', '#86c43e', '#dbe667'],
    ['#10382c', '#216a3c', '#4aa042', '#93c94c', '#e6e872'],
    ['#1a3a1e', '#3a7228', '#74a636', '#b8cc46', '#f2e07a'],
    ['#0e3230', '#1b5c44', '#35905a', '#74c06a', '#cfe68a'],
    ['#143a20', '#2c6c2c', '#5ca03a', '#a4cc46', '#f0e270'],
]


def ramp(cols, h):
    L = np.array([lin(rgb(x)) for x in cols])
    t = np.clip(h, 0, .999) * (len(L) - 1)
    i = t.astype(int)
    f = (t - i)[:, None]
    return L[i] * (1 - f) + L[np.minimum(i + 1, len(L) - 1)] * f


def crown(blobs, n, rng, cols, size, seed, shape='leaf', spread=.55, squash=.8, heart=True):
    """leaves over puffs (centre, radius): each puff is dark underneath and sunlit on top, and so is the whole crown"""
    P, N, H = [], [], []
    tot = sum(r ** 2 for _, r in blobs)
    zmin = min(c[2] - r for c, r in blobs)
    zmax = max(c[2] + r for c, r in blobs)
    for c, r in blobs:
        m = max(8, int(n * r * r / tot))
        d = rng.normal(size=(m, 3))
        d[:, 2] = np.where(rng.random(m) < .5, np.abs(d[:, 2]), d[:, 2])
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        p = np.array(c) + d * (r * rng.uniform(.78, 1.08, m)[:, None]) * np.array([1, 1, squash])
        P.append(p)
        N.append(d)
        sun = -d[:, 0] * .16 - d[:, 1] * .1
        H.append((p[:, 2] - zmin) / (zmax - zmin) * .5 + d[:, 2] * .34 + .12 + sun + rng.normal(size=m) * .09 + rng.normal() * .05)
    o = [leaves('leaves', np.vstack(P).astype(np.float32), np.vstack(N).astype(np.float32), size, ramp(cols, np.concatenate(H)), seed, shape, spread)]
    if heart:
        d = Clay()
        for c, r in blobs:
            d.ball(c, (r * .8, r * .8, r * .8 * squash), mix(cols[0], cols[1], .45), k=.05)
        o.append(add_clay('heart', d, 60))
    return o


def trunk(rng, h, bark, lean=0., r=(.13, .075, .05), roots=5):
    m = Clay()
    m.bend([(0, 0, -.02), (lean * .3, 0, h * .35), (lean, 0, h)], list(r), bark, k=.05)
    for a in rng.uniform(0, 6.28, roots):
        q = rng.uniform(.16, .25)
        m.limb((0, 0, .07), (math.cos(a) * q, math.sin(a) * q * .85, -.02), r[0] * .5, .02, bark, k=.08)
    return m


def oak(seed, cols=None, h=1.3, w=.78, bark='#6a4836', leafsize=.058, n=15000, shape='leaf', puffs=20):
    rng = np.random.default_rng(seed + 10)
    lean = rng.uniform(-.12, .12)
    m = trunk(rng, h, bark, lean)
    bl = [((lean, 0, h + .1), .42 * w)]
    for i in range(puffs):
        t = (i + .5) / puffs
        z = 1 - 1.55 * t                       # from the top down
        a = i * 2.39996 + seed
        q = math.sqrt(max(0, 1 - z * z))
        r = w * rng.uniform(.6, .78)
        c = (lean + math.cos(a) * q * r, math.sin(a) * q * r * .85, h + .12 + z * .62 * w)
        bl.append((c, w * rng.uniform(.27, .4)))
        if i % 3 == 0:
            m.limb((lean * .8, 0, h * .62), (c[0] * .75, c[1] * .75, c[2] - .05), .04, .015, bark, k=.05)
    return [add_clay('trunk', m, 90, clay_mat(**BARK))] + crown(bl, n, rng, cols or GREENS[seed % 5], leafsize, seed, shape)


def pine(seed, cols=None, h=2.5, w=.62, bark='#5a3c30', snow=False, n=9000, shape='leaf'):
    """tiers of drooping boughs: each tier is a star of fronds, dark in under the one above, light at the tips"""
    rng = np.random.default_rng(seed + 50)
    cols = cols or [['#08262a', '#10463e', '#2a7a4c', '#62ae52', '#c4dc74'], ['#0a2a26', '#165236', '#358a44', '#7ab848', '#d8e070'], ['#08222e', '#12484e', '#2a7a68', '#66b07a', '#c8e098']][seed % 3]
    m = trunk(rng, h * .8, bark, 0, (.1, .06, .03))
    P, N, H, SN = [], [], [], []
    tiers = 7
    core = Clay()
    for i in range(tiers):
        t = i / (tiers - 1)
        top = .74 + t * (h - .8)
        R = w * (1 - t) ** .9 + .07
        drop = .52 - .2 * t
        fr = 11 - int(5 * t)
        core.skirt(top - drop * .72, top, R * .72, .015, cols[0], k=.02, sy=.9, folds=fr, depth=.02)
        for f in range(fr):
            a0 = f / fr * 6.283 + i * .7 + rng.uniform(-.12, .12)
            L = R * rng.uniform(.86, 1.12)
            k = int(n / tiers / fr * (L / w + .25) * 1.5)
            q = rng.uniform(0.05, 1, k) ** .75
            half = (.16 * np.sin(np.pi * np.clip(q * .82 + .1, 0, 1)) + .012) * (R / w + .35)
            u = rng.uniform(-1, 1, k)
            z = top - drop * q ** 1.25 + .1 * q ** 3 - np.abs(u) * half * .55
            x = np.cos(a0) * L * q - np.sin(a0) * u * half
            y = np.sin(a0) * L * q + np.cos(a0) * u * half
            P.append(np.stack([x, y * .92, z], 1))
            d = np.stack([np.cos(a0) * .6 - np.sin(a0) * u * .5, np.sin(a0) * .6 + np.cos(a0) * u * .5, np.full(k, .8)], 1)
            N.append(d / np.linalg.norm(d, axis=1, keepdims=True))
            H.append(q ** 1.6 * .62 + t * .14 + .02 - np.cos(a0) * .1 - np.sin(a0) * .06 - np.abs(u) * .1 + rng.normal(size=k) * .06)
            SN.append((q > .22) & (np.abs(u) < .85) & (rng.random(k) < .88))
    P, N, H, SN = np.vstack(P), np.vstack(N), np.concatenate(H), np.concatenate(SN)
    C = ramp(cols, H)
    if snow:
        C[SN] = ramp(['#7e98d0', '#c4d8f6', '#ffffff', '#fffaf0'], H[SN] * 1.1 + .25)
    return [add_clay('trunk', m, 90, clay_mat(**BARK)), add_clay('core', core, 90), leaves('needles', P.astype(np.float32), N.astype(np.float32), .075, C, seed, shape, .3, squash=.6)]


def bush(seed, cols=None, berries=None, w=.36, n=5000, leafsize=.05):
    rng = np.random.default_rng(seed + 90)
    bl = [((0, 0, w * .75), w * .7)]
    for i in range(9):
        a = i * 2.4 + seed
        bl.append(((math.cos(a) * w * .72, math.sin(a) * w * .5, w * rng.uniform(.38, .85)), w * rng.uniform(.36, .5)))
    o = crown(bl, n, rng, cols or GREENS[(seed + 1) % 5], leafsize, seed)
    if berries:
        m = Clay()
        for i in range(16):
            c, r = bl[rng.integers(len(bl))]
            d = rng.normal(size=3); d[1] = -abs(d[1]); d[2] = abs(d[2]); d /= np.linalg.norm(d)
            m.ball(np.array(c) + d * r * 1.02 * np.array([1, 1, .85]), .03, berries, k=.002, rough=.3)
        o.append(add_clay('berries', m, 150))
    return o


def bare(seed, bark='#4a4048', h=1.7, spread=1.0, moss=None, r0=.12):
    """a leafless tree: recursive crooked limbs"""
    rng = np.random.default_rng(seed + 130)
    m = Clay()
    tips = []

    def grow(p, d, L, r, depth):
        pts = [p]
        for _ in range(3):
            d = d + rng.normal(size=3) * .2 * np.array([1, .6, .6]) + np.array([0, 0, .1])
            d /= np.linalg.norm(d)
            pts.append(pts[-1] + d * L / 3)
        m.bend(pts, [r, r * .8, r * .66, r * .5], bark, k=.03)
        if not depth:
            tips.append(pts[-1])
        else:
            k0 = rng.uniform(0, 6.28)
            for s in range(3):
                a = k0 + s * 2.1
                e = d * .75 + np.array([math.cos(a) * .85, math.sin(a) * .5, .25]) * spread
                grow(pts[-1 if s else 2], e / np.linalg.norm(e), L * rng.uniform(.6, .78), r * .52, depth - 1)
    grow(np.array([0., 0, -.02]), np.array([rng.uniform(-.25, .25), 0, 1]), h * .42, r0, 3)
    for a in rng.uniform(0, 6.28, 6):
        q = rng.uniform(.2, .34)
        m.limb((0, 0, .08), (math.cos(a) * q, math.sin(a) * q * .85, -.02), r0 * .5, .015, bark, k=.08)
    o = [add_clay('bare', m, 190, clay_mat(**BARK))]
    if moss:
        tips.sort(key=lambda p: -p[2])
        bl = [(tuple(p + np.array([0, 0, .03])), rng.uniform(.13, .21)) for p in tips[::2][:12]]
        o += crown(bl, 3500, rng, moss, .055, seed, heart=False)
    return o


def palm(seed):
    rng = np.random.default_rng(seed + 160)
    m = Clay()
    lean = .35 * (1 if seed % 2 else -1)
    top = np.array([lean, 0, 1.75])
    m.bend([(0, 0, -.02), (lean * .25, 0, .6), (lean * .7, 0, 1.25), top], [.1, .07, .06, .06], '#9a7850', k=.03)
    for i in range(14):
        t = i / 14
        m.torus((lean * t ** 1.6, 0, 1.7 * t + .04), .075 - .02 * t, .016, '#7a5a3c', k=.02)
    for i in range(3):
        m.ball(top + np.array([math.cos(i * 2.1) * .08, -.07 + math.sin(i * 2.1) * .05, -.06]), .055, '#6a4426', k=.01)
    P, N, C, D = [], [], [], []
    V, F, CC = [], [], []
    for f in range(11):
        a = f / 11 * 6.28 + rng.uniform(-.2, .2)
        L = rng.uniform(.75, .95)
        up = rng.uniform(.25, .55)
        d = np.array([math.cos(a), math.sin(a), 0])
        side = np.array([-d[1], d[0], 0])
        for j in range(26):
            t = (j + 1) / 26
            c = top + d * L * t + np.array([0, 0, up * t * 1.2 - 1.05 * t * t])
            w = .27 * math.sin(math.pi * min(1, t * .9 + .1)) ** .7 + .02
            for s in (-1, 1):
                b = c + side * s * w + d * .12 + np.array([0, 0, -.1 - .08 * t])
                n = len(V)
                V += [c, c + d * .035, b]
                F.append((n, n + 1, n + 2))
                col = ramp(['#1a5a34', '#4a9a3c', '#a8cc48', '#ecdf70'], np.array([.35 + t * .3 + s * -side[0] * .15 + rng.normal() * .08]))[0]
                CC += [col] * 3
    return [add_clay('trunk', m, 110, clay_mat(**BARK)), add_mesh('fronds', np.array(V), F, np.array(CC), .55, mat=leaf_mat(), smooth=False)]


if __name__ == '__main__':
    S = {}
    for k, f in {'tree_0': lambda: oak(0), 'pine_0': lambda: pine(0), 'bush_0': lambda: bush(0, berries='#e0403a'), 'snowpine': lambda: pine(1, snow=True), 'gnarl': lambda: bare(1, moss=['#2a2a2c', '#5a5a3c', '#8a8a4c']), 'palm': lambda: palm(1)}.items():
        reset(); light()
        S[k] = paint(render(f(), 'world', 128), seed=1)
    sheet(S, '/tmp/trees.png')
