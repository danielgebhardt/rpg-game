"""The `cave` atlas: rock faces, stones, glowing mushrooms, crystals and the furniture of dungeons."""
import sys, math, time
import numpy as np
from sdf import *
from studio import *
from brush import *

ROCK = dict(noise=.16, noise_scale=5, bump=1., bump_scale=17)
STONE = ['#4c5468', '#5d6474', '#6f7078']
MOSS = ['#12382e', '#1f5e3c', '#3f8a44', '#86b850']
WOOD = dict(noise=.2, noise_scale=5, bump=.6, bump_scale=16, streak=(6, 6, .8))


def vnormals(v, f):
    n = np.zeros_like(v)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for i in range(3):
        np.add.at(n, f[:, i], fn)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)


def rocky(name, clay, res=100, bump=.03, bump_scale=7., seed=0, moss=.5, fade=None, tufts=0, mosscol=MOSS, glow=0):
    """rock with moss where it faces up; fade=(z0,z1): darkens from z0 up to nothing at z1"""
    rng = np.random.default_rng(seed)
    v, f, c, r, g, m = clay.mesh(res, bump=bump, bump_scale=bump_scale, seed=seed)
    n = vnormals(v, f)
    if n[:, 2][v[:, 2] > np.percentile(v[:, 2], 97)].mean() < 0:
        n = -n
    # patches where moss will grow
    q = sum(np.sin(v @ rng.normal(size=3) * k + rng.uniform(0, 6)) for k in (3, 5, 9)) / 3
    up = np.clip((n[:, 2] - .35 + q * .3) * 2.4, 0, 1) * (moss > 0)
    k = np.clip(up * moss * 1.8, 0, 1)[:, None]
    L = np.array([lin(rgb(x)) for x in mosscol])
    t = np.clip(.45 + q * .3 + n[:, 2] * .2, 0, .999) * (len(L) - 1); i = t.astype(int)
    mc = L[i] * (1 - (t - i)[:, None]) + L[np.minimum(i + 1, len(L) - 1)] * (t - i)[:, None]
    c = c * (1 - k) + mc * k
    dark = np.ones(len(v))
    if fade:
        dark = 1 - np.clip((v[:, 2] - fade[0]) / (fade[1] - fade[0]), 0, 1) ** 1.2 * .93
        c = c * dark[:, None]
    out = [add_mesh(name, v, f, c, r, g * 1, m, clay_mat(**ROCK))]
    if tufts:
        w = np.where(k[:, 0] > .55)[0]
        if len(w):
            w = rng.choice(w, tufts)
            out.append(leaves(name + 'm', v[w], n[w], .055, np.clip(mc[w] * rng.uniform(.8, 1.5, (tufts, 1)), 0, 1) * dark[w][:, None], seed, 'leaf', .7))
    return out


def cliff(seed):
    rng = np.random.default_rng(seed + 40)
    m = Clay()
    # stacked slabs, stepping back as they rise
    z = 0
    while z < 2.25:
        h = rng.uniform(.16, .34)
        n = rng.integers(2, 4)
        xs = np.sort(rng.uniform(-.5, .5, n))
        for x in xs:
            w = rng.uniform(.24, .42)
            y = .30 + z * .10 + rng.uniform(-.09, .07)
            m.box((x * .85, y, z + h * .5), (w, .26, h * .62), shade(STONE[rng.integers(3)], rng.uniform(.8, 1.12)), r=.045, rot=(rng.uniform(-.2, .2), rng.uniform(-.16, .16), rng.uniform(-.4, .4)), k=.025)
        z += h
    m.box((0, .5, 1.1), (.55, .2, 1.15), '#3a4054', r=.15, k=.1)
    for _ in range(3):
        a = rng.uniform(-.55, .55)
        m.ball((a, .06 + rng.uniform(0, .1), .06), (rng.uniform(.1, .2), .13, rng.uniform(.09, .16)), STONE[1], k=.04)
    return rocky('cliff', m, 150, .022, 11, seed, moss=.5, fade=(1.0, 2.25), tufts=1500)


def rock(seed, w=.36, h=.3, n=4, moss=.6, tufts=350, col=None):
    rng = np.random.default_rng(seed + 7)
    m = Clay()
    m.ball((0, 0, h * .4), (w * .85, w * .66, h * .75), col or STONE[seed % 3])
    m.box((0, 0, h * .4), (w * .62, w * .5, h * .55), col or STONE[seed % 3], r=.05, rot=(.25, rng.uniform(-.35, .35), rng.uniform(-.8, .8)), k=.05)
    for _ in range(n):
        a = rng.uniform(0, 6.28); r = w * rng.uniform(.4, .8)
        s = rng.uniform(.3, .55) * w
        m.box((math.cos(a) * r, math.sin(a) * r * .7, s * .55), (s, s * .8, s * rng.uniform(.6, 1.2)), shade(col or STONE[rng.integers(3)], rng.uniform(.85, 1.15)), r=.05, rot=tuple(rng.uniform(-.4, .4, 3)), k=.03)
    return rocky('rock', m, 100, .024, 11, seed, moss, tufts=tufts)


def stalag(seed):
    rng = np.random.default_rng(seed + 90)
    m = Clay()
    for i in range(3 + seed % 2):
        x = 0 if i == 0 else rng.uniform(-.27, .27); y = 0 if i == 0 else rng.uniform(-.14, .12)
        h = (1.05 + .2 * (seed % 3)) if i == 0 else rng.uniform(.3, .65)
        r = .19 if i == 0 else rng.uniform(.09, .14)
        for j in range(7):
            t = j / 7
            m.ball((x + math.sin(j * 1.7 + seed) * .012, y, h * t), (r * (1 - t) ** .75 + .02, r * (1 - t) ** .75 + .02, h * .12), shade(STONE[j % 3], 1.08 - t * .1), k=.05)
    m.ball((0, 0, .02), (.36, .25, .09), STONE[0], k=.08)
    return rocky('stal', m, 110, .012, 10, seed, .45, tufts=200)


def gem(c, r, h, col, tilt=(0, 0, 0), sides=6, glow=1.):
    """a faceted crystal as a flat-shaded mesh"""
    from sdf import _rot
    a = np.arange(sides) / sides * 2 * np.pi + .3
    ring = lambda z, q: np.stack([np.cos(a) * r * q, np.sin(a) * r * q, np.full(sides, z)], 1)
    v = np.vstack([ring(0, .7), ring(h * .22, 1), ring(h * .68, .82), [[0, 0, h]]]) @ _rot(tilt).T + np.array(c)
    f = []
    for k in range(2):
        for i in range(sides):
            j = (i + 1) % sides
            f.append((k * sides + i, k * sides + j, (k + 1) * sides + j, (k + 1) * sides + i))
    f += [(2 * sides + i, 2 * sides + (i + 1) % sides, 3 * sides) for i in range(sides)]
    f.append(tuple(range(sides))[::-1])
    cc = np.vstack([np.tile(lin(shade(col, q)), (sides, 1)) for q in (.6, .9, 1.15)] + [lin(shade(col, 1.5))[None]])
    return add_mesh('gem', v, f, cc, .15, glow, 0, clay_mat('gem', noise=.05, bump=0, spec=.8), smooth=False, fix=True)


def mush(seed, cols=('#38f0c8', '#0c7a78'), n=4, big=1.):
    rng = np.random.default_rng(seed + 20)
    m = Clay()
    for i in range(n):
        x, y = (0, 0) if i == 0 else (rng.uniform(-.24, .24) * big, rng.uniform(-.15, .13))
        h = (.36 if i == 0 else rng.uniform(.12, .27)) * big
        r = h * rng.uniform(.38, .5)
        tx = x + rng.uniform(-.05, .05)
        m.bend([(x, y, 0), (x * 1.1, y, h * .5), (tx, y, h)], [.03 * big, .017 * big, .02 * big], '#bfe8d8', k=.02, glow=.18)
        m.ball((tx, y, h), (r, r, r * .62), shade(cols[0], .8), k=.01, glow=.28, rough=.35)
        m.ball((tx, y, h - r * .35), (r * .92, r * .92, r * .42), cols[1], op='cut', k=.01, glow=.6)
        m.ball((tx, y - r * .1, h + r * .55), (r * .7, r * .7, r * .25), shade(cols[0], 1.25), op='paint', k=.12, glow=.45)
        for _ in range(5):
            a, b = rng.uniform(0, 6.28), rng.uniform(.2, .8)
            m.ball((tx + math.cos(a) * r * b, y + math.sin(a) * r * b, h + r * .62 * math.sqrt(1 - b * b)), r * .13, '#e8fff0', op='paint', k=.01, glow=.8)
    return [add_clay('mush', m, 130, clay_mat('soft', noise=.05, bump=.1))]


def ferns(seed, cols=('#14503a', '#2f8a4c', '#8ad068'), n=9, r=.32, h=.3):
    rng = np.random.default_rng(seed + 60)
    P, N, C, Z = [], [], [], []
    L = [lin(rgb(c)) for c in cols]
    for i in range(n):
        a = i / n * 6.28 + rng.uniform(-.3, .3); l = r * rng.uniform(.75, 1.2)
        for t in np.linspace(.08, 1, 20):
            c = np.array([math.cos(a) * l * t, math.sin(a) * l * t * .8, h * math.sin(t * 2.3) * 1.1 + .01])
            for s in (-1, 1):
                sd = np.array([-math.sin(a), math.cos(a), 0]) * s
                P.append(c + sd * .045 * (1.15 - t)); N.append(np.array([0, 0, 1.]) + sd * .2)
                k = t * 1.99; j = int(k); C.append(L[j] * (1 - k + j) + L[j + 1] * (k - j) if j < 2 else L[2]); Z.append(.10 * (1.15 - t))
    return [leaves('fern', np.array(P, np.float32), np.array(N, np.float32), np.array(Z), np.array(C), seed, 'leaf', .12)]


def plank_box(w, d, h, col='#8a5f3a', lid=True):
    B = []
    rng = np.random.default_rng(3)
    n = 4
    for s in (-1, 1):
        for i in range(n):
            z = (i + .5) / n * h
            B.append(((0, s * d, z), (w * .97, .02, h / n * .47), shade(col, rng.uniform(.8, 1.12))))
            B.append(((s * w, 0, z), (.02, d * .97, h / n * .47), shade(col, rng.uniform(.8, 1.12))))
    for i in range(5):
        B.append((((i - 2) / 2.5 * w, 0, h), (w / 5.4, d, .02), shade(col, rng.uniform(.9, 1.18))))
    for sx in (-1, 1):
        for sy in (-1, 1):
            B.append(((sx * w, sy * d, h / 2), (.035, .035, h / 2 + .02), shade(col, .72)))
        B.append(((sx * w * .96, 0, h + .012), (.035, d * 1.05, .022), shade(col, .75)))
    for s in (-1, 1):
        B.append(((0, s * d * 1.02, h - .03), (w * 1.02, .025, .035), shade(col, .75)))
        B.append(((0, s * d * 1.02, .03), (w * 1.02, .025, .035), shade(col, .75)))
    return [boxes('crate', B, clay_mat(**WOOD), .008, .04, 1)]


def barrel():
    m = Clay()
    H = .56
    f = lambda p: (np.sqrt(p[..., 0] ** 2 + p[..., 1] ** 2) - (.2 + .055 * np.cos((p[..., 2] / H - .5) * 2.6) - .008 * np.abs(np.cos(np.arctan2(p[..., 1], p[..., 0]) * 7)) ** 20)) * .9
    g = lambda p: np.maximum(f(p), np.maximum(-p[..., 2], p[..., 2] - H))
    m.fn(g, (-.3, -.3, 0), (.3, .3, H), '#8a5a34')
    m.limb((0, 0, H - .015), (0, 0, H + .1), .19, .19, '#000000', op='cut', k=.005)
    m.ball((0, 0, H - .02), (.19, .19, .012), '#a87848')
    for z, r in ((.1, .238), (.46, .238), (.2, .252), (.36, .252)):
        m.torus((0, 0, z), r, .016, '#5a6070', rough=.35, metal=.8, k=.004)
    return [add_clay('barrel', m, 110, clay_mat(**WOOD))]


def chest(open_=False):
    w, d, h = .33, .22, .26
    m = Clay()
    wood, gold = '#9a5528', '#e8b040'
    m.box((0, 0, h / 2), (w, d, h / 2), wood, r=.02)
    if open_:
        m.box((0, 0, h), (w - .035, d - .035, h * .72), '#3a1c14', r=.01, op='cut', k=.004)
        m.ball((0, 0, h * .45), (w * .8, d * .8, .1), '#ffd460', k=.01, glow=.7)
        # the lid leans back
        f = lambda p: np.maximum(np.maximum(np.abs(np.sqrt((p[..., 1] - d - .12) ** 2 + (p[..., 2] - h - .10) ** 2) - .2) - .022, np.abs(p[..., 0]) - w), -(p[..., 1] - d - .06) + (p[..., 2] - h - .1) * .25)
        m.fn(f, (-w, d - .1, h - .12), (w, d + .36, h + .34), wood, k=.004)
        for s in (-1, 0, 1):
            g = lambda p, s=s: np.maximum(np.maximum(np.abs(np.sqrt((p[..., 1] - d - .12) ** 2 + (p[..., 2] - h - .10) ** 2) - .2) - .034, np.abs(p[..., 0] - s * (w - .04)) - .035), -(p[..., 1] - d - .06) + (p[..., 2] - h - .1) * .25)
            m.fn(g, (-w - .05, d - .1, h - .12), (w + .05, d + .36, h + .34), gold, k=.003, metal=.7, rough=.3)
    else:
        f = lambda p: np.maximum(np.maximum(np.sqrt(p[..., 1] ** 2 + ((p[..., 2] - h) * 1.25) ** 2) - d, np.abs(p[..., 0]) - w), h - p[..., 2])
        m.fn(f, (-w, -d, h), (w, d, h + d), wood, k=.004)
        for s in (-1, 0, 1):
            g = lambda p, s=s: np.maximum(np.maximum(np.sqrt(p[..., 1] ** 2 + ((p[..., 2] - h) * 1.25) ** 2) - d - .014, np.abs(p[..., 0] - s * (w - .04)) - .035), h - p[..., 2])
            m.fn(g, (-w - .05, -d - .02, h), (w + .05, d + .02, h + d), gold, k=.003, metal=.7, rough=.3)
        m.box((0, -d - .012, h - .01), (.06, .03, .065), gold, r=.012, k=.004, metal=.7, rough=.25)
        m.ball((0, -d - .045, h - .01), .017, '#301810', op='paint', k=.006)
    for s in (-1, 1):
        m.box((s * (w - .04), 0, h / 2), (.036, d + .013, h / 2 + .004), gold, r=.008, k=.003, metal=.7, rough=.3)
    m.box((0, 0, h - .012), (w + .012, d + .012, .02), gold, r=.006, k=.003, metal=.7, rough=.3) if not open_ else None
    return [add_clay('chest', m, 150, clay_mat(**{**WOOD, 'streak': (1, 6, 6), 'bump': .35}))]


def slabs(B, seed=0, jitter=.05, mat=None):
    return [boxes('slabs', B, mat or clay_mat(**ROCK), .02, jitter, seed)]


def stairs_up():
    B = []
    rng = np.random.default_rng(1)
    for i in range(6):
        for j in range(3):
            B.append((((j - 1) * .29, .36 - (5 - i) * .145, .07 + i * .13), (.142, .16, .075), shade('#8a90a0', rng.uniform(.85, 1.1) * (1 - i * .05))))
    for s in (-1, 1):
        for i in range(6):
            B.append(((s * .5, .36 - (5 - i) * .145, .13 + i * .13), (.065, .085, .16), shade('#646b80', rng.uniform(.85, 1.1))))
    return slabs(B, 2)


def stairs_down():
    """a hole in the floor: the steps go away from us into the dark (all kept at floor height, or they'd hang out in front)"""
    B = [((0, .02, -.03), (.45, .38, .02), '#05060c')]
    rng = np.random.default_rng(5)
    for i in range(5):
        for j in range(3):
            B.append((((j - 1) * .27, -.29 + i * .125, .02 - i * .012), (.132, .052 - i * .003, .025), shade('#8a90a0', (.95 - i * .2) * rng.uniform(.9, 1.08))))
    for a in range(18):
        t = a / 18 * 6.28
        x, y = np.clip(math.cos(t) * .66, -.48, .48), np.clip(math.sin(t) * .56, -.38, .42)
        if y < -.36 and abs(x) < .4:
            continue
        B.append(((x, y, .05), (.11, .085, .09), shade('#6a7184', rng.uniform(.8, 1.15)), (rng.uniform(-.1, .1), rng.uniform(-.1, .1), rng.uniform(-.4, .4))))
    return slabs(B, 3)


def torch():
    m = Clay()
    m.limb((0, 0, .75), (0, -.07, 1.12), .025, .035, '#6a4428', k=.01)
    m.torus((0, -.065, 1.1), .05, .016, '#8a90a0', metal=.8, rough=.35)
    m.box((0, .03, .85), (.07, .02, .1), '#5a6070', metal=.7, rough=.4)
    for i, (x, h, r) in enumerate([(0, .3, .085), (-.04, .2, .06), (.045, .22, .055)]):
        m.bend([(x * .5, -.075, 1.14), (x, -.075, 1.14 + h * .4), (x * .4, -.075, 1.14 + h)], [r, r * .85, .008], '#ff8a28', k=.04, glow=1.2)
    m.ball((0, -.13, 1.2), (.04, .04, .075), '#fff0a0', k=.03, glow=2)
    return [add_clay('torch', m, 140, clay_mat('soft', noise=.05, bump=.1))]


def pillar():
    m = Clay()
    m.box((0, 0, .08), (.3, .3, .08), '#6a7184', r=.03)
    m.box((0, 0, .2), (.25, .25, .05), '#7a8194', r=.03)
    f = lambda p: np.maximum((np.sqrt(p[..., 0] ** 2 + p[..., 1] ** 2) - .19 + .012 * np.cos(np.arctan2(p[..., 1], p[..., 0]) * 12) + .012 * (np.abs(((p[..., 2] * 2.2) % 1) - .5) < .03)) * .9, np.maximum(.2 - p[..., 2], p[..., 2] - 1.75))
    m.fn(f, (-.21, -.21, .2), (.21, .21, 1.75), '#8088a0')
    m.box((0, 0, 1.78), (.25, .25, .06), '#7a8194', r=.03)
    m.box((0, 0, 1.9), (.31, .31, .07), '#6a7184', r=.03)
    return rocky('pillar', m, 130, .006, 10, 2, .35, fade=(1.2, 2.8), tufts=250)


def crystal_():
    o = rock(2, .34, .16, 5, .4, 150)
    A = '#ff9a30'
    for (x, y, r, h, t) in [(0, 0, .13, .72, (0, .06, 0)), (-.13, -.05, .075, .38, (.15, -.42, 0)), (.14, -.04, .08, .42, (.12, .45, 0)), (.05, -.13, .05, .25, (.5, .15, 0)), (-.05, .1, .06, .45, (-.3, -.15, 0))]:
        o.append(gem((x, y, .1), r, h, A, t, glow=.55))
    return o


def pedestal():
    return rock(2, .34, .16, 5, .4, 200) + slabs([((0, 0, .18), (.17, .13, .035), '#7a8090', (0, 0, .2))])


def small(n):
    """stones on the ground"""
    rng = np.random.default_rng(n + 5)
    m = Clay()
    for _ in range(4):
        x, y, r = rng.uniform(-.2, .2), rng.uniform(-.12, .12), rng.uniform(.03, .08)
        m.ball((x, y, r * .4), (r, r * .8, r * .6), shade(STONE[rng.integers(3)], rng.uniform(.9, 1.25)), k=.008)
    return rocky('peb', m, 110, .008, 20, n, .3)


def mossy(n):
    rng = np.random.default_rng(n + 15)
    P, N, C = [], [], []
    L = [lin(rgb(c)) for c in MOSS]
    for _ in range(6):
        x, y, r = rng.uniform(-.25, .25), rng.uniform(-.13, .13), rng.uniform(.08, .17)
        for _ in range(170):
            d = rng.normal(size=3); d[2] = abs(d[2]); d /= np.linalg.norm(d)
            P.append((x + d[0] * r, y + d[1] * r * .8, d[2] * r * .5)); N.append(d); k = min(2.99, max(0, d[2] * 3 + rng.normal() * .4)); C.append(L[int(k)])
    return [leaves('moss', np.array(P, np.float32), np.array(N, np.float32), .06, np.array(C), n, 'leaf', .5)]


def vines():
    rng = np.random.default_rng(4)
    P, N, C = [], [], []
    m = Clay()
    L = [lin(rgb(c)) for c in ('#1a4a30', '#3a8a44', '#90c858')]
    for i in range(7):
        x = (i - 3) * .13; l = rng.uniform(.7, 1.5); ph = rng.uniform(0, 6)
        pts = [(x + math.sin(ph + t * 4) * .04, -.03, 1.75 - l * t) for t in np.linspace(0, 1, 6)]
        m.bend(pts, [.016, .008], '#2a5a34', k=.005)
        for t in np.linspace(0, 1, int(l * 26)):
            P.append((x + math.sin(ph + t * 4) * .04 + rng.uniform(-.05, .05), -.06, 1.75 - l * t)); N.append((rng.uniform(-.4, .4), -1, .4)); C.append(L[rng.integers(3)])
    return [add_clay('v', m, 130), leaves('vl', np.array(P, np.float32), np.array(N, np.float32), .12, np.array(C), 1, 'leaf', .35)]


def ore():
    o = rock(5, .38, .4, 5, .2, 60, '#5a4c50')
    for (x, y, z, t) in [(-.12, -.22, .2, (.9, -.4, 0)), (.14, -.2, .16, (1., .4, 0)), (.02, -.2, .36, (.6, .1, 0)), (.2, -.05, .33, (.3, .6, 0)), (-.2, -.02, .34, (.2, -.6, 0))]:
        o.append(gem((x, y, z), .05, .2, '#58c8f0', t, glow=.35))
    return o


def rails(horizontal=False):
    B = []
    rot = lambda c, h: ((c[1], c[0], c[2]), (h[1], h[0], h[2])) if horizontal else (c, h)
    for i in range(3):
        c, h = rot((0, (i - 1) * .333, .02), (.38, .07, .025))
        B.append((c, h, shade('#6a4a32', .85 + .1 * i)))
    for s in (-1, 1):
        c, h = rot((s * .24, 0, .065), (.03, .5, .025))
        B.append((c, h, '#8088a0', dict(metal=.8, rough=.35)))
    return slabs(B, 1, .02, clay_mat(**WOOD))


def cart():
    m = Clay()
    m.box((0, 0, .36), (.34, .27, .2), '#6a4a34', r=.03, taper=-.25)
    m.box((0, 0, .46), (.31, .24, .16), '#2a1c18', r=.02, op='cut', k=.005)
    for z in (.2, .52):
        m.box((0, 0, z), (.36 if z < .3 else .40, .29 if z < .3 else .33, .022), '#5a6274', r=.01, metal=.7, rough=.4, k=.004)
    m.box((0, 0, .5), (.33, .26, .1), '#000000', op='cut', k=.003)
    for x in (-.2, .2):
        m.torus((x, -.27, .11), .09, .025, '#4a5264', rot=(1.57, 0, 0), metal=.7, rough=.4)
        m.ball((x, -.27, .11), .035, '#8088a0', metal=.7, rough=.4)
        m.torus((x, .27, .11), .09, .025, '#4a5264', rot=(1.57, 0, 0), metal=.7)
    rng = np.random.default_rng(1)
    for _ in range(9):
        m.ball((rng.uniform(-.22, .22), rng.uniform(-.15, .15), .44), rng.uniform(.06, .1), STONE[rng.integers(3)], k=.01)
    return [add_clay('cart', m, 140, clay_mat(**WOOD))]


def lever():
    return slabs([((0, 0, .07), (.2, .15, .07), '#6a7184'), ((0, 0, .16), (.13, .08, .03), '#5a6070', dict(metal=.7, rough=.4))], 1, .03) + [add_clay('lv', Clay().limb((0, 0, .17), (.18, -.02, .62), .025, .02, '#8088a0', metal=.7, rough=.35).ball((.19, -.02, .65), .055, '#c8402c', rough=.3), 90)]


def portcullis():
    B = []
    st = dict(metal=.7, rough=.4)
    for i in range(5):
        x = (i - 2) * .21
        B.append(((x, 0, .72), (.028, .028, .72), '#5c6478', st))
    for z in (.3, .72, 1.14):
        B.append(((0, -.01, z), (.5, .022, .03), '#6c7488', st))
    return slabs(B, 1, .01)


def statue():
    m = Clay()
    m.box((0, 0, .12), (.28, .24, .12), '#6a7184', r=.03); m.box((0, 0, .28), (.22, .19, .06), '#7a8194', r=.02)
    s = '#9098ac'
    m.skirt(.32, .95, .2, .11, s, folds=9, depth=.015); m.ball((0, 0, 1.0), (.15, .1, .16), s, k=.06)
    m.limb((-.14, 0, 1.08), (-.05, -.13, .88), .05, .035, s, mirror=True)
    m.ball((0, 0, 1.28), .095, s); m.skirt(1.1, 1.42, .16, .05, s, k=.03)
    m.limb((0, -.15, .36), (0, -.15, .98), .02, .025, shade(s, .9)); m.box((0, -.15, .88), (.09, .02, .02), shade(s, .9), r=.008)
    return rocky('statue', m, 130, .006, 12, 6, .5, tufts=200)


def grave():
    m = Clay()
    m.box((0, .02, .3), (.22, .06, .3), '#8088a0', r=.05, rot=(-.08, .06, 0)); m.ball((.03, .04, .58), (.21, .07, .14), '#8088a0', k=.03)
    m.box((.01, -.05, .42), (.018, .03, .13), '#404860', op='paint', k=.01); m.box((.01, -.05, .46), (.07, .03, .018), '#404860', op='paint', k=.01)
    m.ball((0, -.02, .02), (.34, .22, .06), '#3a4438', k=.05)
    return rocky('grave', m, 120, .008, 12, 3, .55, tufts=350)


def sluice():
    m = Clay()
    m.box((0, .04, .3), (.09, .07, .3), '#6a4a34', r=.02)
    m.torus((0, -.08, .55), .24, .032, '#c06a34', rot=(1.57, 0, 0), metal=.6, rough=.4)
    for a in range(4):
        t = a * math.pi / 4
        m.limb((-math.cos(t) * .24, -.08, .55 - math.sin(t) * .24), (math.cos(t) * .24, -.08, .55 + math.sin(t) * .24), .018, .018, '#a05a30', metal=.6, rough=.4)
    m.ball((0, -.1, .55), .06, '#e0a040', metal=.7, rough=.3)
    return [add_clay('sl', m, 120)] + rock(4, .3, .1, 5, .3, 100)


def arch():
    B = []
    rng = np.random.default_rng(2)
    for s in (-1, 1):
        for i in range(5):
            B.append(((s * .5, 0, .13 + i * .26), (.13, .15, .125), shade('#747c90', rng.uniform(.85, 1.12)), (0, 0, rng.uniform(-.06, .06))))
    for i in range(7):
        a = math.pi * (i + .5) / 7
        B.append(((math.cos(a) * .52, 0, 1.36 + math.sin(a) * .42), (.12, .15, .12), shade('#8088a0', rng.uniform(.9, 1.12)), (0, math.pi / 2 - a, 0)))
    return slabs(B, 4)


def shrine():
    m = Clay()
    m.box((0, 0, .1), (.38, .26, .1), '#7a8194', r=.03); m.box((0, .02, .4), (.28, .18, .25), '#9098ac', r=.03); m.box((0, 0, .69), (.36, .25, .05), '#a8b0c4', r=.02)
    m.ball((0, -.17, .42), (.1, .02, .1), '#ffd070', k=.005, glow=.8)
    for x in (-.24, 0, .24):
        m.limb((x, 0, .74), (x, 0, .9 if x else 1.0), .035, .032, '#f4ead0'); m.ball((x, 0, .97 if x else 1.07), (.022, .022, .05), '#ffb040', glow=2, k=.005)
    return [add_clay('sh', m, 130)]


def rubble():
    rng = np.random.default_rng(8)
    return slabs([((rng.uniform(-.34, .34), rng.uniform(-.2, .2), rng.uniform(.05, .3)), tuple(rng.uniform(.08, .17, 3)), shade(STONE[rng.integers(3)], rng.uniform(.9, 1.2)), tuple(rng.uniform(-.8, .8, 3))) for _ in range(20)], 3, .12)


def puddle():
    m = Clay(); m.ball((0, 0, 0), (.42, .3, .012), '#2a5a70', rough=.05); m.ball((.2, .1, 0), (.25, .18, .012), '#2a5a70', rough=.05, k=.05)
    return [add_clay('pud', m, 120, clay_mat('soft', noise=.05, bump=.1))]


ITEMS = {
    **{f'cliff_{i}': (lambda i=i: cliff(i)) for i in range(6)},
    **{f'rock_{i}': (lambda i=i: rock(i)) for i in range(3)},
    'boulder': lambda: rock(11, .46, .6, 6, .55, 600),
    **{f'stalag_{i}': (lambda i=i: stalag(i)) for i in range(4)},
    'crystal': crystal_, 'pedestal': pedestal,
    **{f'mushglow_{i}': (lambda i=i: mush(i, [('#38f0c8', '#0c7a78'), ('#58e8ff', '#1a5aa0'), ('#8cff9a', '#1c8a50')][i % 3], 3 + i, 1 + .15 * (i % 3))) for i in range(5)},
    **{f'moss_{i}': (lambda i=i: mossy(i)) for i in range(3)},
    **{f'fern_{i}': (lambda i=i: ferns(i)) for i in range(2)},
    'vines': vines, 'chest': chest, 'chestOpen': lambda: chest(True), 'crate': lambda: plank_box(.29, .25, .46), 'barrel': barrel,
    'stairsUp': stairs_up, 'stairsDown': stairs_down, 'torch': torch, 'pillar': pillar, 'rubble': rubble, 'ore': ore,
    **{f'pebble_{i}': (lambda i=i: small(i)) for i in range(3)}, 'puddle': puddle,
    'rails': rails, 'railsH': lambda: rails(True), 'cart': cart, 'lever': lever, 'portcullis': portcullis, 'statue': statue, 'grave': grave,
    'sluice': sluice, 'arch': arch, 'shrine': shrine,
}
BRUSH = {'stairsDown': dict(edge=.2), 'puddle': dict(edge=.05), 'torch': dict(edge=.1), 'mushglow': dict(edge=.12), 'crystal': dict(edge=.15)}


def make(k):
    reset(); light()
    p = render(ITEMS[k](), 'world', 128)
    p.g = np.clip(p.g * 1.8, 0, 1)
    return paint(p, seed=len(k), stroke=2.4, detail=.45, **BRUSH.get(k.split('_')[0], {}))


if __name__ == '__main__':
    t = time.time()
    want = sys.argv[1].split(',') if len(sys.argv) > 1 else list(ITEMS)
    keys = [k for k in ITEMS if any(k == w or k.startswith(w + '_') for w in want)] if len(sys.argv) > 1 else want
    S = {}
    for k in keys:
        try:
            S[k] = make(k)
        except Exception as e:
            print('FAIL', k, repr(e), flush=True)
    print('T', time.time() - t)
    sheet(S, '/tmp/cave.png', (.14, .17, .22), 9)
    if len(sys.argv) < 2:
        pack('cave', S)
