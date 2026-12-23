"""Trees and bushes: clay trunks with thousands of leaf cards over many small puffs, so the crown reads as clumps."""
import math
import numpy as np
from sdf import *
from studio import *
from brush import *

BARK = dict(noise=.2, noise_scale=6, bump=.9, bump_scale=14, streak=(3, 3, .7))
GREENS = [
    ['#1d4a4a', '#2c6e4c', '#4f9650', '#83ba5c', '#cbd98a'],
    ['#1a4650', '#286850', '#458c54', '#76b062', '#bcd48c'],
    ['#264a40', '#3e7044', '#6a964c', '#9cb85c', '#dcd98c'],
    ['#18444e', '#246454', '#3c865c', '#68aa6c', '#aed092'],
    ['#214a42', '#356e46', '#5c944a', '#90b858', '#d4da88'],
]
SUN = np.array([-.46, -.41, .79])       # where light() has its key


def ramp(cols, h):
    L = np.array([lin(rgb(x)) for x in cols])
    t = np.clip(h, 0, .999) * (len(L) - 1)
    i = t.astype(int)
    f = (t - i)[:, None]
    return L[i] * (1 - f) + L[np.minimum(i + 1, len(L) - 1)] * f


def crown(blobs, n, rng, cols, size, seed, shape='leaf', spread=.55, squash=.8, heart=True):
    """leaves over puffs (centre, radius): each puff is dark underneath and sunlit on top, and so is the whole crown (small things)"""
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
        H.append((p[:, 2] - zmin) / (zmax - zmin) * .42 + (d @ SUN) * .32 + .16 + rng.normal(size=m) * .07 + rng.normal() * .04)
    o = [leaves('leaves', np.vstack(P).astype(np.float32), np.vstack(N).astype(np.float32), size, ramp(cols, np.concatenate(H)), seed, shape, spread)]
    if heart:
        d = Clay()
        for c, r in blobs:
            d.ball(c, (r * .8, r * .8, r * .8 * squash), mix(cols[0], cols[1], .45), k=.05)
        o.append(add_clay('heart', d, 60))
    return o


def dab_mat():
    m = clay_mat('dab', noise=.035, noise_scale=8, bump=0, spec=.12)
    return m


def dabs(name, P, Nrm, D, size, cols, seed, mat=None, aspect=.62, lift=.05):
    """brush marks: a rounded card per point, lying along D on the form and shaded as the form is (its normal is Nrm), so
    a clump reads as one soft volume with painted marks and not as a heap of leaves"""
    rng = np.random.default_rng(seed)
    M = len(P)
    size = np.broadcast_to(size, (M,)) * rng.uniform(.65, 1.35, M)
    card = Nrm + rng.normal(size=(M, 3)) * .25
    card /= np.linalg.norm(card, axis=1, keepdims=True)
    t = D - (D * card).sum(1, keepdims=True) * card
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    b = np.cross(card, t)
    q = np.array([[-.5, 0, 0], [-.3, -.42, 0], [.1, -.5, 0], [.42, -.3, 0], [.62, 0, 0], [.42, .3, 0], [.1, .5, 0], [-.3, .42, 0]])
    K = len(q)
    V = P[:, None] + size[:, None, None] * (q[None, :, :1] * t[:, None] + q[None, :, 1:2] * b[:, None] * aspect + card[:, None] * (lift * (q[None, :, :1] + .5)))
    F = np.arange(M * K).reshape(M, K)
    c = np.repeat(np.asarray(cols, np.float32), K, 0).reshape(M, K, 3)
    c = c * (1 + .16 * q[None, :, :1])
    o = add_mesh(name, V.reshape(-1, 3), F, c.reshape(-1, 3), .8, 0, 0, mat or dab_mat())
    o.visible_shadow = False         # the body underneath casts the shadows; the marks only carry colour
    o.data.normals_split_custom_set_from_vertices(np.repeat(Nrm, K, 0).astype(float).tolist())
    return o


def foliage(blobs, n, rng, cols, size, seed, squash=.86, tone=0., mix_=None, mat=None, contrast=1.):
    """a crown of clear round clumps: cool in the shade, warm and light toward the sun, laid in with dabs"""
    P, N, D, H, W = [], [], [], [], []
    tot = sum(r ** 2 for _, r in blobs)
    zmin = min(c[2] - r for c, r in blobs); zmax = max(c[2] + r for c, r in blobs)
    mid = np.mean([c for c, _ in blobs], 0)
    sq = np.array([1, 1, squash])
    for bi, (c, r) in enumerate(blobs):
        m = max(20, int(n * r * r / tot)); c = np.array(c)
        d = rng.normal(size=(m, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
        # a lumpy outline: smaller knobs on every clump
        kn = rng.normal(size=(9, 3)); kn /= np.linalg.norm(kn, axis=1, keepdims=True)
        dk = (d @ kn.T).max(1)
        lump = .95 + .16 * np.clip((dk - .72) / .28, 0, 1)
        p = c + d * (r * lump * rng.uniform(.97, 1.04, m))[:, None] * sq
        inside = np.zeros(m, bool)
        for bj, (c2, r2) in enumerate(blobs):
            if bj != bi: inside |= np.linalg.norm((p - np.array(c2)) / sq, axis=1) < r2 * .82
        k = ~inside & (d[:, 1] - d[:, 2] * .8 < .55)
        d, p, dk = d[k], p[k], dk[k]; m = len(d)
        out = (p - mid) / (np.linalg.norm(p - mid, axis=1, keepdims=True) + 1e-6)
        nn = d * .72 + out * .34 + kn[(d @ kn.T).argmax(1)] * .22 + np.array([0, -.30, .22]); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        sun = nn @ SUN
        h = .36 + contrast * (.36 * sun + .26 * ((p[:, 2] - zmin) / (zmax - zmin) - .5) + .10 * (dk - .86) / .14 * (sun > 0)) + tone
        h = h + rng.normal(size=m) * .045 + rng.normal() * .035
        g = np.array([0, 0, -1.]) + rng.normal(size=(m, 3)) * .55 + d * .4
        P.append(p); N.append(nn); D.append(g); H.append(h); W.append(np.full(m, rng.random()))
    P, N, D, H, W = np.vstack(P), np.vstack(N), np.vstack(D), np.concatenate(H), np.concatenate(W)
    C = ramp(cols, H)
    if mix_:            # some clumps turn to another palette
        for q, (share, c2) in enumerate(mix_):
            t = ((W * (7 + q * 4)) % 1 < share)[:, None]; C = np.where(t, ramp(c2, H), C)
    # fine sparkle of lit dabs over the sunny side
    o = [dabs('dabs', P.astype(np.float32), N.astype(np.float32), D, size, C, seed, mat)]
    d = Clay()
    for c, r in blobs:
        d.ball(c, (r * .955, r * .955, r * .955 * squash), cols[1], k=.012)
    v, f, c, ro, gl, me = d.mesh(80)
    # the body under the dabs takes the same light, so the gaps between them are only a shade darker
    nv = np.zeros_like(v); z = (v[:, 2] - zmin) / (zmax - zmin)
    fc = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for q in range(3): np.add.at(nv, f[:, q], fc)
    nv /= np.linalg.norm(nv, axis=1, keepdims=True) + 1e-9
    if (nv * (v - v.mean(0))).sum() < 0: nv = -nv
    o.append(add_mesh('heart', v, f, ramp(cols, .24 + contrast * (.30 * (nv @ SUN) + .26 * (z - .5)) + tone), .9, 0, 0, clay_mat('body', noise=.03, bump=0, spec=.05)))
    return o


def trunk(rng, h, bark, lean=0., r=(.13, .075, .05), roots=5):
    m = Clay()
    m.bend([(0, 0, -.02), (lean * .3, 0, h * .35), (lean, 0, h)], list(r), bark, k=.05)
    for a in rng.uniform(0, 6.28, roots):
        q = rng.uniform(.16, .25)
        m.limb((0, 0, .07), (math.cos(a) * q, math.sin(a) * q * .85, -.02), r[0] * .5, .02, bark, k=.08)
    return m


def oak(seed, cols=None, h=1.3, w=.78, bark='#6e5242', leafsize=.078, n=12000, shape='leaf', puffs=12, mix_=None, mat=None, tone=0., contrast=1.):
    rng = np.random.default_rng(seed + 10)
    lean = rng.uniform(-.12, .12)
    m = trunk(rng, h, bark, lean)
    bl = [((lean, .06, h + .12), .60 * w)]
    for i in range(puffs):
        t = (i + .5) / puffs
        z = 1 - 1.5 * t                       # from the top down
        a = i * 2.39996 + seed * 1.7
        q = math.sqrt(max(0, 1 - z * z))
        r = w * rng.uniform(.60, .74)
        c = (lean + math.cos(a) * q * r, math.sin(a) * q * r * .85, h + .12 + z * .60 * w)
        bl.append((c, w * rng.uniform(.30, .43)))
        if i % 3 == 0:
            m.limb((lean * .8, 0, h * .62), (c[0] * .75, c[1] * .75, c[2] - .05), .04, .015, bark, k=.05)
    return [add_clay('trunk', m, 90, clay_mat(**BARK))] + foliage(bl, n, rng, cols or GREENS[seed % 5], leafsize, seed, mix_=mix_, mat=mat, tone=tone, contrast=contrast)


def pine(seed, cols=None, h=2.5, w=.62, bark='#5a3c30', snow=False, n=6500, shape='leaf'):
    """tiers of drooping boughs: each tier is a star of fronds, dark in under the one above, light at the tips"""
    rng = np.random.default_rng(seed + 50)
    cols = cols or [['#17404a', '#235c56', '#3a7f5e', '#68a56a', '#b4cc88'], ['#1a4244', '#286250', '#448656', '#76aa60', '#c0d084'], ['#163c4a', '#20585c', '#367a6c', '#62a080', '#a8ca9c']][seed % 3]
    if snow: cols = ['#24424e', '#305a60', '#466f70', '#6a8c88', '#94aca8']
    m = trunk(rng, h * .8, bark, 0, (.1, .06, .03))
    P, N, H, SN, DD = [], [], [], [], []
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
            DD.append(np.tile([np.cos(a0), np.sin(a0) * .9, -.55], (k, 1)) + rng.normal(size=(k, 3)) * .22)
            N.append(d / np.linalg.norm(d, axis=1, keepdims=True))
            H.append(q ** 1.6 * .62 + t * .14 + .02 - np.cos(a0) * .1 - np.sin(a0) * .06 - np.abs(u) * .1 + rng.normal(size=k) * .035)
            SN.append((q > .22) & (np.abs(u) < .85) & (rng.random(k) < .88))
    P, N, H, SN, DD = np.vstack(P), np.vstack(N), np.concatenate(H), np.concatenate(SN), np.vstack(DD)
    C = ramp(cols, H)
    if snow:
        C[SN] = ramp(['#8ea6cc', '#adc1dc', '#c9d6e6', '#dde2e6'], H[SN] * 1.0 + .18)
    return [add_clay('trunk', m, 90, clay_mat(**BARK)), add_clay('core', core, 90), dabs('needles', P.astype(np.float32), N.astype(np.float32), DD, .10, C, seed, None, .42)]


def bush(seed, cols=None, berries=None, w=.36, n=3800, leafsize=.056, mix_=None):
    rng = np.random.default_rng(seed + 90)
    bl = [((0, .02, w * .78), w * .74)]
    for i in range(6):
        a = i * 1.05 + seed + rng.uniform(-.2, .2)
        bl.append(((math.cos(a) * w * .74, math.sin(a) * w * .5, w * rng.uniform(.42, .72)), w * rng.uniform(.42, .56)))
    o = foliage(bl, n, rng, cols or GREENS[(seed + 1) % 5], leafsize, seed, mix_=mix_)
    if berries:
        m = Clay()
        for i in range(16):
            c, r = bl[rng.integers(len(bl))]
            d = rng.normal(size=3); d[1] = -abs(d[1]); d[2] = abs(d[2]); d /= np.linalg.norm(d)
            m.ball(np.array(c) + d * r * 1.02 * np.array([1, 1, .85]), .03, berries, k=.002, rough=.3)
        o.append(add_clay('berries', m, 150))
    return o


def clump(x, y, r, seed=0, cols=None, z=0., n=700, size=.04):
    """a small round shrub or a tiny tree top"""
    rng = np.random.default_rng(seed)
    bl = [((x, y, z + r * .8), r * .72)] + [((x + math.cos(a) * r * .55, y + math.sin(a) * r * .4, z + r * rng.uniform(.55, .95)), r * rng.uniform(.4, .5)) for a in np.arange(5) * 1.257 + seed]
    return foliage(bl, n, rng, cols or GREENS[seed % 5], size, seed)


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
    m.ball(top + np.array([0, 0, .015]), .062, '#5a8a50', k=.02)
    P, N, C, D = [], [], [], []
    V, F, CC = [], [], []
    for f in range(11):
        a = f / 11 * 6.28 + rng.uniform(-.2, .2)
        L = rng.uniform(.75, .95)
        up = rng.uniform(.25, .55)
        d = np.array([math.cos(a), math.sin(a), 0])
        side = np.array([-d[1], d[0], 0])
        for j in range(30):
            t = (j + 1) / 30
            c = top + d * L * t + np.array([0, 0, up * t * 1.2 - 1.05 * t * t])
            w = .27 * math.sin(math.pi * min(1, t * .9 + .1)) ** .7 + .02
            for s in (-1, 1):
                b = c + side * s * w + d * .12 + np.array([0, 0, -.1 - .08 * t])
                n = len(V)
                V += [c - d * .01, c + d * .05, b]
                F.append((n, n + 1, n + 2))
                col = ramp(['#22604e', '#47885a', '#80ac60', '#c0cc80'], np.array([.34 + t * .30 + s * -side[0] * .16 + .14 * (d @ SUN) + rng.normal() * .06]))[0]
                CC += [col] * 3
    return [add_clay('trunk', m, 110, clay_mat(**BARK)), add_mesh('fronds', np.array(V), F, np.array(CC), .55, mat=leaf_mat(), smooth=False)]


if __name__ == '__main__':
    S = {}
    for k, f in {'tree_0': lambda: oak(0), 'pine_0': lambda: pine(0), 'bush_0': lambda: bush(0, berries='#e0403a'), 'snowpine': lambda: pine(1, snow=True), 'gnarl': lambda: bare(1, moss=['#2a2a2c', '#5a5a3c', '#8a8a4c']), 'palm': lambda: palm(1)}.items():
        reset(); light()
        S[k] = paint(render(f(), 'world', 128), seed=1)
    sheet(S, '/tmp/trees.png')
