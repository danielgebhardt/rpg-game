"""Things that stand about in towns and on roads: timber, stone, iron and light."""
import math
import numpy as np
from sdf import *
from studio import *
from brush import *
from trees import *

W1, W2, W3, W4 = '#8a5c3a', '#a87448', '#6a432c', '#c49460'
WOODS = [W1, W2, '#9a6840', '#7c5034']
IRON, GOLD = '#5a5e70', '#e8b44a'
S1, S2, S3 = '#9a98a0', '#b8b4b0', '#74727e'
WOOD = dict(noise=.16, noise_scale=7, bump=.7, bump_scale=16, streak=(1, 6, 6))
WOODV = dict(noise=.16, noise_scale=7, bump=.7, bump_scale=16, streak=(6, 6, 1))
ROCK = dict(noise=.09, noise_scale=5, bump=.55, bump_scale=11)
wood = lambda: clay_mat(**WOOD)
woodv = lambda: clay_mat(**WOODV)
stone = lambda: clay_mat(**ROCK)


def rock(seed, r=(.42, .34, .34), col=S1, moss='#6a9a3c', n=5, res=100, grass=True):
    """a few boulders cut by flat planes, so they read as split stone; lighter above, moss on the tops"""
    from scipy.ndimage import gaussian_filter
    rng = np.random.default_rng(seed + 200)
    m = Clay()
    r = np.array(r, np.float32)
    for i in range(n):
        a = rng.uniform(0, 6.28) if i > 1 else rng.uniform(-.6, .6)
        q = 0 if i == 0 else rng.uniform(.5, .8)
        s = 1 if i == 0 else rng.uniform(.38, .62)
        c = np.array([math.cos(a) * q * r[0], math.sin(a) * q * r[1], r[2] * s * .5], np.float32)
        N = rng.normal(size=(15, 3)); N[:, 2] = N[:, 2] * .8 + .15; N /= np.linalg.norm(N, axis=1, keepdims=True)
        N = np.vstack([N, [0, 0, 1]]).astype(np.float32)
        D = np.append(rng.uniform(.68, .95, 15), .85).astype(np.float32)
        R = r * s

        def f(p, c=c, N=N, D=D, R=R):
            u = (p - c) / R
            return ((u @ N.T) - D).max(-1) * float(R.min()) * .9
        m.fn(f, c - R * 1.5, c + R * 1.5, shade(col, rng.uniform(.9, 1.1)), k=.012)
    m.box((0, 0, -.5), (3, 3, .5), col, r=0, op='cut', k=.02)
    o = [add_clay('rock', m, res, stone(), bump=.003, bump_scale=14, seed=seed)]
    me = o[0].data
    N = len(me.vertices)
    co = np.empty(N * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    no = np.empty(N * 3, np.float32); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
    if no[co[:, 2].argmax(), 2] < 0:
        no = -no
    at = me.attributes['Col']; c = np.empty(N * 4, np.float32); at.data.foreach_get('color', c); c = c.reshape(-1, 4)
    z = co[:, 2] / co[:, 2].max()
    lum = (.5 + .45 * np.clip(z, 0, 1) + no[:, 2] * .22)[:, None]
    warm = np.clip(no[:, 2] * .6 + .3, 0, 1)[:, None]
    c[:, :3] = c[:, :3] * lum * (np.array([.86, .88, 1.12]) * (1 - warm) + np.array([1.1, 1.04, .9]) * warm)
    if moss:
        w = np.sin(co[:, 0] * 11 + seed) * np.sin(co[:, 1] * 13 + seed * 2) + .5 * np.sin(co[:, 0] * 27 + co[:, 1] * 19)
        k = np.clip((no[:, 2] - .7) * 4 + w * .9 - .5, 0, 1)[:, None]
        c[:, :3] = c[:, :3] * (1 - k) + ramp([shade(moss, .5), shade(moss, .85), shade(moss, 1.12)], .5 + w * .3) * k
    at.data.foreach_set('color', c.ravel())
    if grass and moss:
        for i, (x, y) in enumerate(((-r[0] * .75, -r[1] * .6), (r[0] * .7, -r[1] * .7))):
            for q in tuft(seed + i, n=16, h=.16, r=.09):
                q.location = (x, y, 0); o.append(q)
    return o


def planks(x0, x1, y, z0, z1, n, cols, rng, th=.025, gap=.006, up=True):
    """a board wall facing the viewer"""
    B = []
    w = (x1 - x0) / n if up else (z1 - z0) / n
    for i in range(n):
        c = shade(cols[rng.integers(len(cols))], rng.uniform(.88, 1.1))
        if up:
            B.append(((x0 + w * (i + .5), y, (z0 + z1) / 2 + rng.uniform(-.01, .01)), (w / 2 - gap, th, (z1 - z0) / 2), c, (0, rng.uniform(-.012, .012), 0)))
        else:
            B.append((((x0 + x1) / 2, y, z0 + w * (i + .5)), ((x1 - x0) / 2, th, w / 2 - gap), c, (0, rng.uniform(-.012, .012), 0)))
    return B


def crate(seed=0):
    rng = np.random.default_rng(seed + 5)
    h, z = .33, .33
    B = [((0, 0, z), (h - .02, h - .02, h - .02), W3)]
    B += planks(-h, h, -h, .03, .63, 5, WOODS, rng)
    for i in range(5):
        B.append(((-h + .132 * (i + .5), 0, .65), (.06, h, .022), shade(WOODS[i % 4], 1.08)))
    for x in (-h, h):
        B.append(((x * .98, -h - .02, z), (.045, .03, h), W4))
        B.append(((x * .98, 0, .675), (.045, h + .02, .02), W4))
    for zz in (.05, .61):
        B.append(((0, -h - .02, zz), (h, .03, .045), W4))
    B.append(((0, -h - .02, z), (.4, .02, .04), W4, (0, .72, 0)))
    return [boxes('crate', B, wood(), .012, .02, seed)]


def barrel():
    B, H = [], .72
    m = Clay()
    m.fn(lambda p: np.maximum((np.sqrt(p[..., 0] ** 2 + p[..., 1] ** 2) - (.24 + .07 * (1 - ((p[..., 2] - H / 2) / (H / 2)) ** 2)) + .006 * (np.abs(np.sin(np.arctan2(p[..., 1], p[..., 0]) * 8)) < .12)) * .9, np.abs(p[..., 2] - H / 2) - H / 2), (-.33, -.33, 0), (.33, .33, H), W2, k=.005)
    m.ball((0, 0, H + .05), (.225, .225, .085), W3, k=.015, op='cut')
    m.ball((0, 0, H), (.225, .225, .03), shade(W1, .95), k=.005)
    o = [add_clay('b', m, 100, woodv())]
    r = Clay()
    for z, q in ((.1, .275), (.27, .312), (.46, .312), (.63, .275)):
        r.torus((0, 0, z), q, .02, IRON, metal=.7, rough=.45)
    return o + [add_clay('r', r, 100)]


def pot(col='#c0683c', flowers=True):
    m = Clay()
    m.ball((0, 0, .22), (.22, .22, .21), col, rough=.5)
    m.torus((0, 0, .41), .15, .035, shade(col, 1.15), k=.04)
    m.torus((0, 0, .27), .213, .012, '#f0d8a0', k=.004)
    m.ball((0, 0, .47), .125, '#2a1a18', k=.01, op='cut')
    o = [add_clay('pot', m, 90)]
    if flowers:
        rng = np.random.default_rng(3)
        bl = [((0, 0, .5), .15), ((-.11, 0, .47), .12), ((.12, 0, .48), .12), ((0, -.1, .46), .11)]
        o += crown(bl, 700, rng, GREENS[1], .07, 3)
        P = np.array([[rng.uniform(-.2, .2), rng.uniform(-.16, .08), rng.uniform(.54, .66)] for _ in range(9)])
        o += blossoms(P, ['#ff6a7a', '#ffd35a', '#ff9ac0'], .055, 3)
    return o


def blossoms(P, cols, size, seed=0, petals=5, centre='#ffe070'):
    """little open flowers at points P"""
    rng = np.random.default_rng(seed)
    V, F, C = [], [], []
    m = Clay()
    for i, p in enumerate(P):
        n = np.array([rng.normal() * .3, -.5 + rng.normal() * .3, 1.]); n /= np.linalg.norm(n)
        a = np.cross(n, [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(n, a)
        c = lin(rgb(cols[i % len(cols)])); s = size * rng.uniform(.8, 1.2)
        for j in range(petals):
            t = j / petals * 6.283 + i
            d = a * math.cos(t) + b * math.sin(t); e = -a * math.sin(t) + b * math.cos(t)
            k = len(V)
            V += [p, p + d * s * .6 + e * s * .42 + n * s * .15, p + d * s * 1.1 + n * s * .25, p + d * s * .6 - e * s * .42 + n * s * .15]
            F.append((k, k + 1, k + 2, k + 3)); C += [c * .7, c, np.clip(c * 1.15 + .04, 0, 1), c]
        m.ball(p + n * s * .12, s * .26, centre, k=.001, glow=.0)
    return [add_mesh('petals', np.array(V), F, np.array(C), .6, mat=leaf_mat(), smooth=False), add_clay('eyes', m, 150)]


def tuft(seed, cols=None, n=46, h=.3, r=.13, flowers=None):
    """a clump of grass blades that curve outward"""
    rng = np.random.default_rng(seed + 300)
    cols = cols or [['#16492e', '#3a8a34', '#8cc444', '#dce66c'], ['#1c4a28', '#4a9434', '#a0cc48', '#ece678'], ['#145040', '#2e8a4c', '#74bc58', '#cce47c']][seed % 3]
    V, F, C = [], [], []
    L = np.array([lin(rgb(x)) for x in cols])
    tips = []
    for i in range(n):
        a = rng.uniform(0, 6.28); q = r * math.sqrt(rng.random())
        b = np.array([math.cos(a) * q, math.sin(a) * q * .7, 0])
        d = np.array([math.cos(a), math.sin(a) * .7, 0]) * rng.uniform(.1, .6) * (q / r + .3) + rng.normal(size=3) * .08
        H = h * rng.uniform(.6, 1.15); w = rng.uniform(.011, .019)
        s = np.array([1, 0, 0]) * w
        k = len(V)
        t0 = rng.uniform(-.1, .12)
        for j in range(5):
            t = j / 4
            p = b + d * H * t * t * 1.3 + np.array([0, 0, H * (t - .22 * t * t)])
            ww = s * (1 - t) ** .7
            V += [p - ww, p + ww]
            tt = np.clip(t * .9 + t0, 0, .999) * 3; ii = int(tt)
            c = L[ii] * (1 - tt + ii) + L[ii + 1] * (tt - ii)
            C += [c, c]
        F += [(k + 2 * j, k + 2 * j + 1, k + 2 * j + 3, k + 2 * j + 2) for j in range(4)]
        tips.append(V[-1])
    o = [add_mesh('grass', np.array(V), F, np.array(C), .7, mat=leaf_mat(), smooth=False)]
    if flowers:
        t = np.array(sorted(tips, key=lambda p: -p[2])[:flowers[1]])
        o += blossoms(t + np.array([0, 0, .02]), flowers[0], flowers[2], seed)
    return o


def fern(seed, cols=('#123e2e', '#2a7a44', '#6ab850', '#c8e070'), L0=.42):
    rng = np.random.default_rng(seed + 340)
    V, F, C = [], [], []
    for f in range(9):
        a = f / 9 * 6.28 + rng.uniform(-.2, .2)
        d = np.array([math.cos(a), math.sin(a) * .8, 0]); s = np.array([-d[1], d[0], 0])
        L = L0 * rng.uniform(.75, 1.1)
        for j in range(15):
            t = (j + 1) / 16
            p = d * L * t + np.array([0, 0, .42 * t - .5 * t * t + .02]) * L0 / .42
            w = L * .3 * math.sin(math.pi * (t * .82 + .12)) + .01
            for q in (-1, 1):
                k = len(V)
                V += [p, p + d * .02 + s * q * w * .5 + d * w * .1, p + s * q * w + d * w * .4 - np.array([0, 0, .02]), p + d * .035]
                F.append((k, k + 1, k + 2, k + 3))
                C += [ramp(cols, np.array([.1 + t * .75 + rng.normal() * .05]))[0]] * 4
    return [add_mesh('fern', np.array(V), F, np.array(C), .7, mat=leaf_mat(), smooth=False)]


def reed(seed):
    rng = np.random.default_rng(seed + 360)
    o = tuft(seed + 7, ['#1c4a34', '#4a8a3c', '#9cbc4c', '#dcd878'], 26, .75, .1)
    m = Clay()
    for i in range(4):
        x = rng.uniform(-.12, .12); h = rng.uniform(.62, .85); l = rng.uniform(-.1, .1)
        m.limb((x, 0, 0), (x + l, 0, h), .01, .008, '#7a9a48', k=.002)
        m.limb((x + l, 0, h - .16), (x + l * 1.1, 0, h - .02), .026, .026, '#7a4a2c', k=.002, rough=.95)
        m.limb((x + l * 1.1, 0, h), (x + l * 1.2, 0, h + .07), .006, .003, '#c8b070', k=.002)
    return o + [add_clay('reed', m, 170)]


def shroom(seed, cap='#d84a3a', glow=0., spots='#fff0dc', stem='#f0e0c4', n=3, k=1.):
    rng = np.random.default_rng(seed + 400)
    m = Clay()
    for i in range(n):
        x, y = (0, 0) if i == 0 else (rng.uniform(-.17, .17) * k, rng.uniform(-.1, .06) * k)
        if i: x += math.copysign(.07, x)
        h = (.24 if i == 0 else rng.uniform(.1, .17)) * k
        r = h * .62; l = rng.uniform(-.02, .03)
        m.limb((x, y, 0), (x + l, y, h), r * .3, r * .22, stem, k=.004, glow=glow * .25)
        m.ball((x + l, y, h), (r, r, r * .72), cap, k=.006, rough=.4, glow=glow)
        m.ball((x + l, y, h - r * .5), (r * .95, r * .95, r * .5), shade(stem, .8), k=.01, op='cut')
        for j in range(6):
            a = j * 1.05 + i; e = .5 + .28 * (j % 2)
            m.ball((x + l + math.cos(a) * r * e, y + math.sin(a) * r * e, h + r * .72 * math.sqrt(1 - e * e)), r * .15, spots, k=.006, op='paint', glow=glow * 1.3)
    return [add_clay('shroom', m, 130)]


def fence(kind):
    rng = np.random.default_rng(11)
    B = []
    post = lambda x, y: [((x, y, .3), (.05, .05, .32), W1, (0, rng.uniform(-.04, .04), 0)), ((x, y, .635), (.062, .062, .022), W4)]
    L = .5 / .75 * .75
    if kind in ('h', 'post'):
        B += post(-.25, 0) + post(.25, 0) if kind == 'h' else post(0, 0)
        for z in (.2, .43):
            B.append(((0, -.03 if kind == 'h' else 0, z), (.52, .022, .045), shade(W2, rng.uniform(.95, 1.1)), (0, rng.uniform(-.03, .03), 0)))
    if kind in ('v', 'post'):
        if kind == 'v': B += post(0, 0)
        for z in (.2, .43):
            B.append(((0, 0, z), (.022, .52, .045), shade(W2, 1.05)))
    return [boxes('fence', B, wood(), .012, .03)]


def sign():
    B = [((0, .02, .42), (.045, .045, .46), W3), ((0, -.04, .66), (.33, .028, .155), W2, (0, .035, 0)), ((0, -.055, .66), (.29, .024, .115), W4, (0, .035, 0))]
    for z, w in ((.70, .2), (.62, .15)):
        B.append(((-.03, -.085, z), (w, .006, .013), '#4a2c20', (0, .035, 0)))
    m = Clay()
    for x in (-.27, .27): m.ball((x, -.075, .665), .018, IRON, k=.002, metal=.8, rough=.4)
    return [boxes('sign', B, wood(), .014, .04), add_clay('nail', m, 60)] + tuft(1, h=.15, n=20, r=.13)


def well():
    rng = np.random.default_rng(8)
    B = []
    for row in range(3):
        for i in range(14):
            a = (i + row * .5) / 14 * 6.283
            B.append(((math.cos(a) * .42, math.sin(a) * .42, .09 + row * .165), (.075, .09, .078), shade([S1, S2, S3, '#a8a090'][rng.integers(4)], rng.uniform(.9, 1.12)), (0, 0, a)))
    for i in range(12):
        a = i / 12 * 6.283
        B.append(((math.cos(a) * .43, math.sin(a) * .43, .53), (.1, .112, .035), shade(S2, rng.uniform(.95, 1.12)), (0, 0, a)))
    m = Clay(); m.ball((0, 0, .3), (.36, .36, .06), '#2a6a9a', rough=.08); m.skirt(.0, .3, .36, .36, '#1a1c2c', sy=1)
    T = [((x, 0, .82), (.045, .05, .5), W1) for x in (-.43, .43)] + [((0, 0, 1.22), (.5, .03, .03), W3)]
    R = []
    for sd in (-1, 1):
        for row in range(4):
            for i in range(7):
                R.append(((-.51 + i * .17, sd * (.08 + row * .115), 1.44 - row * .085), (.081, .075, .016), shade(['#b8503a', '#c8623e', '#a04434'][rng.integers(3)], rng.uniform(.9, 1.12)), (-sd * .62, 0, rng.uniform(-.03, .03))))
    R.append(((0, 0, 1.5), (.6, .035, .03), '#8a3a30'))
    b = Clay(); b.skirt(.72, .9, .085, .105, W2, sy=1, c=(.06, -.02)); b.ball((.06, -.02, .92), (.085, .085, .03), '#3a2a24', op='paint', k=.004)
    b.limb((.06, -.02, .95), (.06, 0, 1.2), .009, .009, '#d8c090', k=.002); b.torus((.06, -.02, .8), .1, .012, IRON, metal=.7)
    return [boxes('ring', B, stone(), .025, .06), add_clay('w', m, 80), boxes('t', T, woodv(), .014, .02), boxes('r', R, wood(), .012, .05), add_clay('b', b, 90)]


def lamp(lit=True):
    m = Clay()
    c = '#3c4258'
    m.skirt(0, .12, .13, .07, c, sy=1, metal=.6, rough=.5); m.torus((0, 0, .13), .065, .018, c, metal=.6)
    m.limb((0, 0, .1), (0, 0, 1.22), .033, .026, c, metal=.6, rough=.45)
    m.torus((0, 0, .75), .035, .014, GOLD, metal=.8, rough=.35)
    m.bend([(0, 0, 1.0), (.09, 0, 1.07), (.12, 0, 1.2)], [.012, .01], c, metal=.6); m.bend([(0, 0, 1.0), (-.09, 0, 1.07), (-.12, 0, 1.2)], [.012, .01], c, metal=.6)
    m.box((0, 0, 1.24), (.135, .135, .018), c, metal=.6)
    m.box((0, 0, 1.56), (.165, .165, .02), c, metal=.6); m.box((0, 0, 1.63), (.13, .13, .055), c, taper=.75, metal=.6); m.ball((0, 0, 1.72), .032, GOLD, metal=.8, rough=.3)
    B = [((x, y, 1.4), (.014, .014, .15), c) for x in (-.125, .125) for y in (-.125, .125)]
    g = Clay(); g.box((0, 0, 1.4), (.105, .105, .14), '#ff9a28', r=.03, glow=.42); g.ball((0, -.09, 1.38), (.045, .04, .075), '#ffc850', k=.03, glow=.6)
    return [add_clay('post', m, 190), boxes('bars', B, None, .004), add_clay('g', g, 60)]


def flame(m, c, k, seed=0):
    c = np.array(c)
    for x, h, r, col in ((0, .34, .1, '#ff6a1c'), (-.07, .22, .065, '#ff7a24'), (.075, .25, .06, '#ff5a18'), (0, .22, .065, '#ffb03a'), (0, .12, .045, '#fff0a0')):
        y = -.0 if col == '#ff6a1c' else -.05
        m.bend([c + np.array([x, y, 0]) * k, c + np.array([x * 1.3 + .02, y, h * .5]) * k, c + np.array([x * .6 - .02, y, h]) * k], [r * k, r * .75 * k, .006], col, k=.015, glow=1.3)


def torch():
    m = Clay()
    m.limb((0, 0, 0), (0, 0, .85), .035, .045, W1); m.skirt(.8, .95, .05, .1, IRON, sy=1, metal=.6); m.torus((0, 0, .95), .1, .016, IRON, metal=.6); m.skirt(0, .06, .13, .05, S3, sy=1)
    f = Clay(); flame(f, (0, 0, .96), 1.0)
    return [add_clay('t', m, 130, woodv()), add_clay('f', f, 100)]


def campfire():
    rng = np.random.default_rng(4)
    o = []
    m = Clay()
    for i in range(10):
        a = i / 10 * 6.283
        m.box((math.cos(a) * .36, math.sin(a) * .33, .05), (.09, .075, .07), shade([S1, S3, '#8a8478'][i % 3], rng.uniform(.8, 1.1)), r=.035, rot=(0, 0, a), k=.004)
    o.append(add_clay('s', m, 110, stone(), bump=.006))
    l = Clay()
    for a in (.3, 1.35, 2.5, 3.6, 4.8):
        l.limb((math.cos(a) * .25, math.sin(a) * .22, .05), (-math.cos(a) * .05, -math.sin(a) * .04, .24), .042, .036, W3, k=.004)
        l.ball((math.cos(a) * .25, math.sin(a) * .22, .05), .045, W4, k=.004)
    l.ball((0, 0, .03), (.24, .22, .035), '#ff5a20', glow=.9, k=.02)
    o.append(add_clay('l', l, 110, woodv()))
    f = Clay(); flame(f, (0, -.02, .12), 1.45)
    return o + [add_clay('f', f, 110)]


def grave(seed=0):
    m = Clay()
    m.box((0, 0, .34), (.24, .075, .3), S1, r=.04, rot=(0, .05, 0)); m.ball((.015, 0, .6), (.235, .075, .19), S1, k=.03)
    m.box((0, 0, .04), (.33, .16, .055), S3, r=.03)
    m.box((.015, -.085, .55), (.02, .02, .13), S3, op='cut', k=.008); m.box((.015, -.085, .59), (.08, .02, .02), S3, op='cut', k=.008)
    return [add_clay('g', m, 110, stone(), bump=.01, seed=seed)] + tuft(seed + 1, h=.17, n=30, r=.24)


def statue():
    """an old keeper with a raised lamp"""
    m = Clay()
    m.box((0, 0, .1), (.36, .3, .11), S3, r=.02); m.box((0, 0, .28), (.28, .23, .1), S2, r=.02)
    m.skirt(.36, 1.05, .22, .11, S1, sy=.8, folds=9, depth=.018)
    m.limb((0, 0, 1.0), (0, 0, 1.18), .12, .13, S1, k=.05); m.ball((0, -.01, 1.42), (.09, .095, .11), S2, k=.03); m.ball((0, .03, 1.45), (.12, .12, .13), S1, k=.02)
    m.ball((0, -.13, 1.40), (.075, .08, .095), S2, k=.02, op='paint')
    m.limb((-.13, 0, 1.2), (-.2, -.1, .98), .05, .04, S1, k=.04); m.limb((-.2, -.1, .98), (-.02, -.19, .95), .04, .035, S1, k=.03)
    m.limb((.13, 0, 1.2), (.25, -.05, 1.4), .05, .04, S1, k=.04); m.limb((.25, -.05, 1.4), (.24, -.06, 1.62), .038, .032, S1, k=.03)
    m.box((.24, -.06, 1.75), (.06, .06, .08), '#ffd070', r=.02, glow=.7, k=.005); m.box((.24, -.06, 1.85), (.075, .075, .03), S3, taper=.6)
    return [add_clay('st', m, 200, stone(), bump=.006)] + tuft(2, h=.14, n=16, r=.3)


def counter():
    rng = np.random.default_rng(6)
    B = planks(-.5, .5, -.26, .03, .62, 5, WOODS, rng, gap=.004)
    B += [((0, 0, .31), (.5, .23, .29), W3), ((0, -.3, .1), (.5, .02, .04), W4), ((0, -.3, .57), (.5, .02, .035), W4)]
    for i in range(3):
        B.append(((0, -.24 + i * .23, .665), (.51, .112, .035), shade([W4, W2, '#b8845a'][i], rng.uniform(.98, 1.1))))
    return [boxes('c', B, wood(), .01, .01)]


def chest(open_=False):
    m = Clay()
    red, g = '#8a4a2c', dict(metal=.75, rough=.3)
    m.box((0, 0, .17), (.32, .23, .17), red, r=.02)
    for x in (-.29, 0, .29): m.box((x, -.005, .17), (.035, .24, .175), GOLD, r=.012, k=.004, **g)
    m.box((0, 0, .32), (.33, .24, .025), GOLD, r=.012, k=.004, **g); m.box((0, 0, .02), (.33, .24, .022), GOLD, r=.01, k=.004, **g)
    if open_:
        m.box((0, 0, .36), (.28, .19, .13), '#1a1018', r=.02, op='cut', k=.006)
        l = Clay()
        l.fn(lambda p: np.maximum(np.maximum(np.sqrt(((p[..., 2] - .37) / 1.) ** 2 + ((p[..., 1] - .33) / .55) ** 2) - .24, np.abs(p[..., 0]) - .32) * .7, .12 - p[..., 1] * 0 - .5), (-.33, .1, .1), (.33, .5, .64), red)
        l.box((0, .2, .37), (.27, .07, .17), '#3a2026', r=.02, op='paint', k=.01)
        for x in (-.29, .29): l.box((x, .33, .37), (.03, .16, .26), GOLD, op='paint', k=.004, **g)
        return [add_clay('c', m, 130, wood()), add_clay('l', l, 100, wood())]
    f = lambda R, y: (lambda p: np.maximum(np.sqrt(((p[..., 2] - .34) / .8) ** 2 + p[..., 1] ** 2) - R, np.maximum(np.abs(p[..., 0]) - y, .34 - p[..., 2])) * .85)
    m.fn(f(.235, .32), (-.33, -.25, .33), (.33, .25, .55), shade(red, 1.08), k=.004)
    for x in (-.29, 0, .29):
        m.fn((lambda c: lambda p: f(.248, .036)(p - np.array([c, 0, 0], np.float32)))(x), (x - .05, -.26, .33), (x + .05, .26, .56), GOLD, k=.004, **g)
    m.box((0, -.255, .32), (.055, .03, .07), '#ffd878', r=.02, k=.004, **g); m.ball((0, -.29, .315), .017, '#2a1a18', op='paint', k=.004)
    return [add_clay('c', m, 150, wood())]


def boat():
    m = Clay()
    hull = lambda s: (lambda p: (np.sqrt((p[..., 0] / (.78 * s)) ** 2 + (p[..., 1] / (.34 * s)) ** 2 + ((p[..., 2] - .32) / (.34 * s)) ** 2) - 1) * .3 * s)
    m.fn(hull(1), (-.8, -.36, -.03), (.8, .36, .7), W2, k=.004)
    m.fn(hull(.88), (-.8, -.36, .02), (.8, .36, .7), W3, k=.01, op='cut'); m.box((0, 0, .55), (.9, .5, .23), W3, op='cut', k=.01, r=.0)
    m.fn(lambda p: np.abs(p[..., 2] - .2) - .022, (-.8, -.36, .17), (.8, .36, .23), '#e8dcc0', op='paint', k=.006)
    B = [((x, 0, .25), (.07, .29 if x == 0 else .22, .018), W4) for x in (-.36, 0, .36)] + [((.1, -.12, .33), (.55, .018, .018), W4, (0, .06, .25)), ((-.5, -.27, .36), (.13, .012, .05), W4, (0, .06, .25))]
    return [add_clay('h', m, 150, wood()), boxes('s', B, wood(), .008)]


def crystal(col='#2f9cf0', hot='#a8ecff', seed=0, k=1., glow=.3):
    rng = np.random.default_rng(seed + 21)
    V, F, C = [], [], []
    for i in range(8):
        a = i / 7 * 6.283
        t = 0 if i == 0 else rng.uniform(.3, .62)
        L = (1.15 if i == 0 else rng.uniform(.4, .75)) * k; r = (.17 if i == 0 else rng.uniform(.075, .12)) * k
        o = np.array([0, 0, 0]) if i == 0 else np.array([math.cos(a) * .2, math.sin(a) * .16, 0]) * k
        d = np.array([math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)])
        u = np.cross(d, [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); n = len(V)
        for zz, rr in ((0, r * .75), (L * .74, r)):
            for j in range(6):
                q = j / 6 * 6.283 + i; V.append(o + d * zz + (u * math.cos(q) + v * math.sin(q)) * rr); C.append(lin(mix(shade(col, .55), hot, .1 + .5 * zz / L)))
        V.append(o + d * L); C.append(lin(rgb(hot)))
        for j in range(6):
            e = (j + 1) % 6; F += [(n + j, n + e, n + 6 + e, n + 6 + j), (n + 6 + j, n + 6 + e, n + 12)]
    c = add_mesh('cr', np.array(V), F, np.array(C), .12, glow, 0, clay_mat('gem', noise=.12, noise_scale=6, bump=0, spec=.9), smooth=False, fix=True)
    m = Clay()
    for i in range(9):
        a = i / 9 * 6.283; m.box((math.cos(a) * .27 * k, math.sin(a) * .22 * k, .05 * k), np.array((.11, .09, .09)) * k, shade(S3, rng.uniform(.8, 1.1)), r=.03 * k, rot=(a, .3, a), k=.03)
    return [c, add_clay('base', m, 80, stone())]


def shrine():
    rng = np.random.default_rng(2)
    B = [((0, 0, .06), (.46, .34, .07), S3), ((0, 0, .19), (.38, .27, .07), S2)]
    for x in (-.28, .28): B.append(((x, 0, .62), (.06, .1, .38), S1))
    B.append(((0, .1, .6), (.26, .05, .36), '#5a5c78'))
    R = []
    for sd in (-1, 1):
        for i in range(4): R.append(((sd * (.07 + i * .115), 0, 1.17 - i * .075), (.075, .3, .022), shade('#4a6a9a', rng.uniform(.9, 1.15)), (0, sd * .6, 0)))
    R.append(((0, 0, 1.23), (.04, .32, .03), GOLD, {'metal': .7, 'rough': .35}))
    m = Clay()
    m.torus((0, -.02, .72), .13, .02, GOLD, rot=(1.57, 0, 0), metal=.7, rough=.3, glow=.15); m.ball((0, -.02, .72), .075, '#ffe08a', glow=1.0)
    for a in range(8): m.limb((math.cos(a * .785) * .16, -.02, .72 + math.sin(a * .785) * .16), (math.cos(a * .785) * .21, -.02, .72 + math.sin(a * .785) * .21), .013, .005, GOLD, metal=.7, glow=.3)
    for x in (-.15, .15): m.limb((x, -.14, .25), (x, -.14, .36), .03, .028, '#f4ead0'); m.ball((x, -.14, .40), (.014, .014, .032), '#ffb040', glow=1.6)
    return [boxes('b', B, stone(), .02, .02), boxes('r', R, wood(), .012, .04), add_clay('m', m, 150)]


def cart():
    rng = np.random.default_rng(9)
    B = planks(-.48, .48, -.26, .36, .62, 3, WOODS, rng, up=False) + planks(-.48, .48, .26, .36, .62, 3, WOODS, rng, up=False)
    B += [((0, 0, .35), (.5, .27, .025), W3), ((-.48, 0, .49), (.025, .27, .13), W1), ((.48, 0, .49), (.025, .27, .13), W1), ((.8, -.18, .33), (.36, .022, .022), W4, (0, .18, 0)), ((.8, .18, .33), (.36, .022, .022), W4, (0, .18, 0))]
    m = Clay()
    for y in (-.33, .33):
        m.torus((-.1, y, .29), .25, .035, W3, rot=(1.571, 0, 0)); m.ball((-.1, y, .29), (.06, .05, .06), IRON, metal=.6)
        for a in range(8): m.limb((-.1, y, .29), (-.1 + math.cos(a * .785) * .24, y, .29 + math.sin(a * .785) * .24), .017, .017, W2, k=.004)
    h = Clay()
    for i in range(11): h.ball((rng.uniform(-.36, .36), rng.uniform(-.16, .16), .6 + rng.uniform(0, .06)), rng.uniform(.1, .15), ['#e8c050', '#d8a840', '#f0d068'][i % 3], k=.05)
    P = np.stack([rng.uniform(-.44, .44, 700), rng.uniform(-.24, .24, 700), np.zeros(700)], 1); P[:, 2] = .68 + .08 * (1 - (P[:, 0] / .46) ** 2)
    return [boxes('b', B, wood(), .01, .02), add_clay('w', m, 150, wood()), add_clay('h', h, 80), leaves('hay', P.astype(np.float32), np.tile([0, 0, 1.], (700, 1)).astype(np.float32), .16, ramp(['#a87828', '#e0b040', '#fbe488'], rng.random(700)), 1, 'needle', .9)]


def log():
    m = Clay(); m.limb((-.42, 0, .15), (.42, -.03, .14), .15, .135, W3, k=.01); m.limb((.1, .02, .2), (.2, .08, .38), .05, .035, W3, k=.04)
    m.ball((-.555, 0, .15), (.03, .12, .12), '#d8a868', op='paint', k=.02); m.ball((-.57, 0, .15), (.03, .06, .06), '#b07c48', op='paint', k=.01)
    m.ball((.1, 0, .27), (.2, .1, .05), '#6a9a3c', op='paint', k=.05)
    o = [add_clay('l', m, 120, clay_mat(**{**BARK, 'streak': (.7, 3, 3)}), bump=.008)]
    return o + tuft(3, h=.14, n=18, r=.3) + shroom_at([(.3, -.13, .08), (.2, -.15, .1)])


def shroom_at(P):
    m = Clay()
    for p in P: m.limb((p[0], p[1], p[2] - .06), p, .015, .013, '#f0e0c4', k=.004); m.ball(p, (.05, .05, .034), '#e8944a', k=.004)
    return [add_clay('sh', m, 70)]


def stump():
    m = Clay(); m.skirt(0, .27, .25, .2, W3, sy=.9, folds=7, depth=.03)
    for a in (0.3, 1.6, 2.9, 4.1, 5.3): m.limb((math.cos(a) * .15, math.sin(a) * .13, .07), (math.cos(a) * .34, math.sin(a) * .29, 0), .06, .02, W3, k=.06)
    m.ball((0, 0, .29), (.185, .165, .03), '#e0b478', op='paint', k=.01)
    for r in (.14, .09, .045): m.torus((0, 0, .272), r, .008, '#b07c48', op='paint', k=.006, sy=.9)
    return [add_clay('s', m, 110, clay_mat(**BARK), bump=.006)] + tuft(4, h=.13, n=14, r=.27)


def lilypad():
    m = Clay()
    for x, y, r, a in ((0, 0, .2, .5), (.27, .12, .13, 2.), (-.2, .2, .12, 4.)):
        m.ball((x, y, .01), (r, r, .018), '#3f9a4c', k=.003, rough=.35); m.limb((x, y, .02), (x + math.cos(a) * r * 1.2, y + math.sin(a) * r * 1.2, .02), .004, r * .22, '#1c5c4c', op='cut', k=.004)
    return [add_clay('l', m, 130)] + blossoms(np.array([[.02, .02, .05], [.02, .02, .08]]), ['#ff9ac4', '#ffd8e8'], .1, 1, 8)


def rubble(seed=0, col=S1):
    rng = np.random.default_rng(seed + 60)
    m = Clay()
    for i in range(15):
        a = rng.uniform(0, 6.28); q = math.sqrt(rng.random()) * .4; s = rng.uniform(.08, .19) * (1.2 - q)
        m.box((math.cos(a) * q, math.sin(a) * q * .75, s * .6 + (.42 - q) * .55), (s, s * .85, s * .8), shade(col, rng.uniform(.75, 1.15)), r=s * .25, rot=tuple(rng.uniform(-1, 1, 3)), k=.008)
    return [add_clay('r', m, 130, stone(), bump=.006, seed=seed)]
