"""Rock faces and floor details for each kind of cave: atlases `rock-<set>` with cliff_<set>_0..5, stalag_<set>_0..2, deco_<set>_0..3.
  rocks.py <set>[,<set>] [name prefix...]   (with a prefix: only a contact sheet, /tmp/rock-<set>.png)"""
import sys, math, os, pickle, time, cv2
import numpy as np
from sdf import *
from sdf import _rot
from studio import *
from brush import *
import studio as st
from cave import rocky, gem, vnormals, WOOD

CACHE = '/tmp/rockcache'
T = 6.28318
soft = lambda: clay_mat('soft', noise=.05, bump=.1)
stone = lambda: clay_mat('stone', noise=.12, noise_scale=7, bump=.6, bump_scale=24)
wood = lambda: clay_mat(**WOOD)
woodx = lambda: clay_mat('woodx', noise=.18, noise_scale=5, bump=.6, bump_scale=20, streak=(1, 5, 5))
shiny = lambda: clay_mat('shiny', noise=.06, noise_scale=6, bump=.08, spec=.6)
glass = lambda: clay_mat('glass', noise=.05, bump=0, spec=.9)
IRON, GOLD = '#565a6e', '#e8b44a'


def fade(objs, z0=.95, z1=2.2, hue=(1, 1, 1)):
    """everything darkens from z0 up to nothing at z1, as the light of a cave does"""
    for o in objs:
        me = o.data; n = len(me.vertices)
        co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); z = co.reshape(-1, 3)[:, 2]
        k = 1 - np.clip((z - z0) / (z1 - z0), 0, 1) ** 1.2 * .94
        for name, field, w, idx in (('Col', 'color', 4, (0, 1, 2)), ('rgm', 'vector', 3, (1,))):
            a = np.empty(n * w, np.float32); me.attributes[name].data.foreach_get(field, a); a = a.reshape(-1, w)
            for i in idx: a[:, i] *= k ** (hue[i] if w == 4 else 1)
            me.attributes[name].data.foreach_set(field, a.ravel())
    return objs


def flame(m, c, s=1.):
    x, y, z = c
    m.ball((x, y, z), (.045 * s, .045 * s, .075 * s), '#ff8a28', glow=2, k=.03)
    m.ball((x, y - .03 * s, z - .01 * s), (.028 * s, .028 * s, .05 * s), '#ffe080', glow=3, k=.01)
    m.limb((x, y, z + .03 * s), (x + .01, y, z + .12 * s), .025 * s, .004, '#ff9a30', glow=2, k=.03)


def slabbed(seed, cols, step=.10, tilt=.2, back='#2a2830', feet=3):
    """the cave's own rock face: stacked slabs, stepping back as they rise"""
    rng = np.random.default_rng(seed + 40)
    m = Clay(); z = 0
    while z < 2.2:
        h = rng.uniform(.18, .36)
        for x in np.sort(rng.uniform(-.5, .5, rng.integers(2, 4))):
            w = rng.uniform(.24, .42); y = .30 + z * step + rng.uniform(-.09, .07)
            m.box((x * .85, y, z + h * .5), (w, .26, h * .62), shade(cols[rng.integers(len(cols))], rng.uniform(.82, 1.12)), r=.02, rot=(rng.uniform(-tilt, tilt), rng.uniform(-tilt, tilt) * .8, rng.uniform(-.4, .4)), k=.02)
        z += h
    m.box((0, .5, 1.1), (.55, .2, 1.12), back, r=.15, k=.1)
    for _ in range(feet):
        a = rng.uniform(-.55, .55); m.ball((a, .06 + rng.uniform(0, .1), .06), (rng.uniform(.1, .2), .13, rng.uniform(.09, .16)), cols[1], k=.04)
    return m, rng


def lump(seed, cols, w=.3, h=.2, n=4, moss=.3, mosscol=None, tufts=0, res=90):
    rng = np.random.default_rng(seed + 7)
    m = Clay()
    m.ball((0, 0, h * .3), (w * .8, w * .6, h * .7), cols[seed % len(cols)])
    for _ in range(n):
        a = rng.uniform(0, T); r = w * rng.uniform(.3, .75); s = rng.uniform(.3, .55) * w
        m.box((math.cos(a) * r, math.sin(a) * r * .7, s * .5), (s, s * .8, s * rng.uniform(.6, 1.1)), shade(cols[rng.integers(len(cols))], rng.uniform(.85, 1.15)), r=.03, rot=tuple(rng.uniform(-.4, .4, 3)), k=.02)
    return rocky('lump', m, res, .018, 11, seed, moss, tufts=tufts, mosscol=mosscol or ['#000000'])


def spires(seed, cols, mosscol, moss, big=1.):
    rng = np.random.default_rng(seed + 90)
    m = Clay()
    for i in range(3 + seed % 2):
        x = 0 if i == 0 else rng.uniform(-.27, .27); y = 0 if i == 0 else rng.uniform(-.14, .12)
        h = (.95 + .2 * (seed % 3)) * big if i == 0 else rng.uniform(.3, .65); r = .2 if i == 0 else rng.uniform(.09, .14)
        for j in range(7):
            t = j / 7; q = r * (1 - t) ** .75 + .02
            m.ball((x + math.sin(j * 1.7 + seed) * .015, y, h * t), (q, q, h * .12), shade(cols[j % len(cols)], 1.1 - t * .1), k=.04)
    m.ball((0, 0, .02), (.36, .25, .09), cols[0], k=.08)
    return rocky('stal', m, 110, .014, 10, seed, moss, mosscol=mosscol)


# ------------------------------------------------------------------ mine: brown rock, props, ore
MINE = ['#6e5a4a', '#80695a', '#5e5254']
DUST = ['#5a4838', '#7e6248', '#9c7c58', '#b89a70']


def timber(a, b, w=.07, col='#8a5c36', seed=0):
    """a squared beam between two points in the plane of the picture"""
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d)
    ang = math.atan2(d[0], d[2])
    return (tuple((a + b) / 2), (w, w * .8, L / 2), shade(col, .9 + .2 * ((seed * 7) % 5) / 5), (0, ang, 0))


def cliff_mine(i):
    m, rng = slabbed(i + 3, MINE, back='#30262a')
    o = rocky('c', m, 160, .010, 11, i, moss=.22, mosscol=DUST)
    if i in (1, 4):
        B = [timber((-.46, -.10, 0), (-.44, -.02, 1.32), .075, seed=1), timber((.46, -.10, 0), (.45, -.02, 1.32), .075, seed=3), timber((-.62, -.05, 1.38), (.62, -.05, 1.42), .085, '#9a6a3e'),
             timber((-.42, -.08, .95), (-.16, -.06, 1.34), .045, seed=2), timber((.42, -.08, .95), (.16, -.06, 1.34), .045, seed=4)]
        if i == 4: B += [((-.3 + k * .2, -.07, .42), (.09, .03, .42 - (k % 2) * .05), shade('#7a5030', .8 + .1 * k), (0, .05 * (k - 1.5), 0)) for k in range(4)]
        o.append(boxes('t', B, wood(), .014, .05, i))
        m2 = Clay()
        for x in (-.45, .45): m2.box((x, -.14, 1.30), (.09, .02, .035), IRON, r=.01, metal=.7, rough=.45)
        if i == 1:
            m2.limb((0, -.14, 1.32), (0, -.16, 1.18), .008, .008, IRON); m2.box((0, -.16, 1.05), (.06, .06, .085), '#ffc050', r=.02, glow=1.2)
            for z in (.96, 1.14): m2.box((0, -.16, z), (.08, .08, .018), IRON, r=.01, metal=.6)
            for x in (-.06, .06): m2.limb((x, -.23, .96), (x, -.23, 1.14), .01, .01, IRON)
        o.append(add_clay('i', m2, 120, shiny()))
    else:
        col = ['#50c8f0', '', '#ffb838', '#f0803c', '', '#58e0b8'][i]
        x, z = rng.uniform(-.4, -.2), rng.uniform(.3, .5)
        for _ in range(7):         # a vein climbs across the face
            o.append(gem((x, .10 + z * .10, z), rng.uniform(.045, .075), rng.uniform(.13, .22), col, (1.1 + rng.uniform(-.3, .3), rng.uniform(-.7, .7), 0), glow=.3))
            x += rng.uniform(.06, .16); z += rng.uniform(.03, .19)
    return o


def deco_mine(i):
    if i == 0:
        o = lump(2, MINE, .2, .12, 4, .3, DUST); m = Clay()
        m.limb((-.26, -.1, .05), (.18, .02, .36), .024, .02, '#a87444'); m.bend([(.06, .1, .46), (.18, .02, .37), (.26, -.06, .22)], [.008, .035, .008], '#98a0b4', metal=.7, rough=.3)
        return o + [add_clay('p', m, 100, shiny())]
    if i == 1:
        m = Clay(); m.box((0, 0, .15), (.07, .07, .10), '#ffc050', r=.03, glow=1.2)
        for z in (.03, .27): m.box((0, 0, z), (.1, .1, .025), IRON, r=.015, metal=.6)
        for x in (-1, 1): m.limb((x * .08, -.08, .03), (x * .08, -.08, .27), .012, .012, IRON, metal=.6)
        m.torus((0, 0, .34), .06, .012, IRON, rot=(1.57, 0, 0), metal=.6)
        return [add_clay('l', m, 100, shiny())]
    if i == 2:
        o = lump(5, MINE, .24, .12, 5, .3, DUST); r = np.random.default_rng(3)
        return o + [gem((r.uniform(-.24, .24), r.uniform(-.2, .1), .04), .04, .13, c, (r.uniform(-.9, .9), r.uniform(-.9, .9), 0), glow=.3) for c in ('#50c8f0', '#ffb838', '#50c8f0', '#ffb838', '#58e0b8')]
    B = [((-.02, .06, .03), (.36, .055, .025), '#9a6a3e', (0, 0, .12)), ((.03, -.08, .035), (.33, .055, .025), '#80562f', (0, 0, -.1)), ((.0, 0, .08), (.3, .05, .025), '#a87444', (.0, .04, .45))]
    m = Clay(); [m.torus((.2, -.12, .05 + k * .035), .11 - k * .006, .022, shade('#d0b078', .85 + .1 * k)) for k in range(3)]
    return [boxes('b', B, woodx(), .01, .05), add_clay('r', m, 90, soft())]


# ------------------------------------------------------------------ ash: columns of basalt with embers behind them
BAS = ['#46424c', '#54505a', '#3c3a48', '#5e5660']
CIND = ['#4a4048', '#6a5c60', '#8c7c78', '#a89890']


def columns(seed, H=2.2, w=.62, tall=None, r0=.13):
    rng = np.random.default_rng(seed + 60); V = []
    m = Clay()
    for row in range(3):
        n = 5
        for k in range(n):
            x = -w + (k + .5 * (row % 2)) * 2 * w / (n - .5) + rng.normal() * .015
            y = .06 + row * .17 + rng.uniform(-.03, .03)
            h = tall(x, row, rng) if tall else (H if row == 2 else rng.uniform(.35, 1.0) + row * .55)
            r = r0 * rng.uniform(.95, 1.15)
            a = rng.uniform(0, 1)
            def f(p, x=x, y=y, h=h, r=r, a=a):
                X, Y, Z = p[..., 0] - x, p[..., 1] - y, p[..., 2]
                d = np.max([np.cos(a + q * T / 6) * X + np.sin(a + q * T / 6) * Y for q in range(6)], 0) - r + .012 * (np.abs(((Z * 3.1 + a * 3) % 1) - .5) < .04)
                return np.maximum(d, np.maximum(Z - h - X * .15, -Z)) * .85
            m.fn(f, (x - r * 1.2, y - r * 1.2, 0), (x + r * 1.2, y + r * 1.2, h + .05), shade(BAS[rng.integers(4)], rng.uniform(.9, 1.2)), k=.006, rough=.6)
    return m, rng


def cliff_ash(i):
    m, rng = columns(i)
    for _ in range(4):
        x = rng.uniform(-.55, .55); s = rng.uniform(.08, .16); m.box((x, -.08, s * .5), (s, s, s * .8), BAS[rng.integers(4)], r=.02, rot=tuple(rng.uniform(-.6, .6, 3)))
    return seams(m, i + 2, 165, .006, cell=.36, width=.013, top=1.0, moss=.35, dust=CIND[2])


def deco_ash(i):
    r = np.random.default_rng(i + 3)
    if i in (0, 2):
        o = lump(i, BAS, .22 + .04 * i, .1, 6 + i, .5, CIND); e = Clay()
        for _ in range(9): e.box((r.uniform(-.26, .26), r.uniform(-.2, .1), .03), tuple(r.uniform(.02, .045, 3)), ['#ff6a20', '#ffa040', '#e03c18'][r.integers(3)], r=.01, rot=tuple(r.uniform(-1, 1, 3)), glow=1.1)
        return o + [add_clay('e', e, 100, soft())]
    if i == 1:
        m = Clay()                      # the ground has split
        for k in range(8): a = k * T / 8 + .2; m.box((math.cos(a) * .19, math.sin(a) * .13, .015), (.085, .065, .03), BAS[k % 4], r=.015, rot=(-math.sin(a) * .25, math.cos(a) * .25, a), k=.004)
        m.ball((0, 0, 0), (.24, .17, .02), '#ff5a18', glow=1.1, k=.003); m.ball((0, 0, .01), (.08, .05, .02), '#ffb040', op='paint', k=.05, glow=1.3)
        return [add_clay('m', m, 110, stone(), bump=.004, bump_scale=14)]
    m = Clay(); m.limb((0, 0, 0), (.02, 0, .26), .13, .10, '#3a3034'); m.ball((.02, 0, .27), (.085, .085, .03), '#ff7a28', glow=.9, op='paint', k=.05)
    for a in range(5): m.limb((math.cos(a * 1.3) * .08, math.sin(a * 1.3) * .07, .05), (math.cos(a * 1.3) * .25, math.sin(a * 1.3) * .18, .0), .05, .015, '#3a3034', k=.03)
    m.limb((.04, -.02, .24), (.1, -.05, .44), .035, .008, '#453a3e')
    return [add_clay('s', m, 100, wood(), bump=.006, bump_scale=20)]


def stalag_ash(i):
    m, rng = columns(i + 20, tall=lambda x, row, r: max(.12, (.95 + .15 * i) * (1 - (abs(x) / .42) ** 1.2) * r.uniform(.6, 1.0) + .05), w=.32, r0=.095)
    o = rocky('c', m, 120, .005, 11, i, moss=.5, mosscol=CIND)
    e = Clay(); [e.ball((rng.uniform(-.34, .34), rng.uniform(-.1, -.02), .0), (.07, .05, .022), ['#ff5a18', '#ffa040'][q % 2], glow=1.1, k=.01) for q in range(7)]
    return o + [add_clay('e', e, 80, soft())]


# ------------------------------------------------------------------ slag: black crust over fire
SLAG = ['#2e2a36', '#3a3440', '#443a42']
SOOT = ['#3a3038', '#5a4844', '#7a5c50', '#94705c']


def seams(m, seed, res, bump=.012, cell=.30, width=.030, top=2., moss=.3, dust=None, hot=True):
    """black rock split by a net of cracks, with the fire showing in them"""
    from scipy.spatial import cKDTree
    rng = np.random.default_rng(seed + 11)
    v, f, c, r, g, mt = m.mesh(res, bump=bump, bump_scale=11, seed=seed); n = vnormals(v, f)
    if n[:, 2][v[:, 2] > np.percentile(v[:, 2], 97)].mean() < 0: n = -n
    lo, hi = v.min(0) - .2, v.max(0) + .2
    P = rng.uniform(lo, hi, (max(8, int(np.prod(hi - lo) / cell ** 3)), 3))
    q = v + .035 * np.stack([np.sin(v @ (rng.normal(size=3) * 14) + k) for k in range(3)], 1)
    d, _ = cKDTree(P).query(q, 2); e = d[:, 1] - d[:, 0]
    w = width * np.clip(.42 + .6 * np.sin(v @ (rng.normal(size=3) * 3.5) + seed) + .3 * np.sin(v @ (rng.normal(size=3) * 7)), .0, 1.05) * np.clip((top - v[:, 2]) / .5, 0, 1)
    k = np.clip(1.25 - e / np.maximum(w, 1e-4), 0, 1); heat = np.clip(1.5 - e / np.maximum(w * 2.6, 1e-4), 0, 1) * (w > .003)
    u = np.clip((n[:, 2] - .45) * 2, 0, 1)[:, None] * moss; c = c * (1 - u) + lin(rgb(dust or SOOT[2])) * u
    c = c * (1 - heat[:, None] * .8) + lin(rgb('#a02810')) * heat[:, None] * .8
    kk = k[:, None]; hot = lin(rgb('#ff5a10')) * (1 - kk) + lin(rgb('#ffb038')) * kk
    c = np.where(kk > 0, c * (1 - np.minimum(1, kk * 3)) + hot * np.minimum(1, kk * 3), c)
    return [add_mesh('s', v, f, c, r, np.clip(k * 2.5, 0, 1) * 1.15 + heat * .12, mt, clay_mat('slagrock', noise=.10, noise_scale=5, bump=.5, bump_scale=20, spec=.5))]


def cliff_slag(i):
    m, rng = slabbed(i + 12, SLAG, back='#241f2a')
    for _ in range(9):                  # it ran before it froze
        x, z = rng.uniform(-.5, .5), rng.uniform(.3, 1.6); y = .05 + z * .1
        m.bend([(x, y + .08, z), (x + rng.uniform(-.03, .03), y, z - .07), (x, y + .01, z - rng.uniform(.16, .3))], [.07, .06, .03], SLAG[2], k=.05, rough=.4)
    o = seams(m, i, 165, top=1.7, width=.024); v = Clay()
    if i in (2, 5):                     # a slow run of the melt
        x = rng.uniform(-.25, .25)
        v.bend([(x, .22, 1.02), (x + .02, .03, .92), (x - .03, -.02, .55), (x + .02, -.06, .25), (x, -.10, .03)], [.05, .045, .038, .045, .08], '#ff7418', glow=1.1); v.ball((x, -.13, .0), (.22, .12, .035), '#ff6a14', glow=1.05, k=.05)
        v.bend([(x, .0, .92), (x - .03, -.05, .55), (x + .02, -.10, .25), (x, -.16, .05)], [.012, .02, .012, .03], '#ffe078', glow=1.4, op='paint', k=.03)
        o.append(add_clay('v', v, 100, soft()))
    return o


def deco_slag(i):
    if i == 0:
        m = Clay(); g = np.random.default_rng(2); m.ball((0, 0, .05), (.22, .17, .12), SLAG[0])
        for _ in range(6): m.box((g.uniform(-.18, .18), g.uniform(-.12, .1), .07), tuple(g.uniform(.06, .11, 3)), SLAG[g.integers(3)], r=.03, rot=tuple(g.uniform(-.6, .6, 3)), k=.02)
        return seams(m, 4, 90, cell=.16, width=.022)
    if i == 1:
        B = []
        for k, (x, y, z, a) in enumerate([(-.12, .05, .05, .1), (.14, .07, .05, -.08), (.0, -.06, .05, .05), (.02, .05, .14, .7)]):
            B += [((x, y, z), (.13, .06, .045), ['#7a7488', '#8c8494', '#ff8a30', '#807a90'][k], (0, 0, a), dict(metal=.6, rough=.4) if k != 2 else dict(glow=.8))]
        return [boxes('b', B, shiny(), .018, .05)]
    if i == 2:
        m = Clay()
        for x, y, r in ((0, 0, .26), (.2, -.05, .15), (-.2, .05, .13)): m.ball((x, y, 0), (r, r * .7, .05), '#2e2832', k=.03)
        for x, y, r in ((0, 0, .2), (.19, -.05, .1), (-.2, .05, .08)): m.ball((x, y, .04), (r, r * .7, .025), '#ff7a20', k=.03, glow=1.1)
        m.ball((-.02, .01, .06), (.1, .06, .02), '#ffd060', op='paint', k=.05, glow=1.6); m.ball((.08, -.06, .06), (.05, .035, .02), '#3a2c30', k=.01)
        return [add_clay('m', m, 100, soft())]
    m = Clay()
    for k in range(6): m.torus((-.22 + k * .09, .04 * math.sin(k * 1.4), .035), .05, .017, shade('#7a6c74', .85 + .06 * k), rot=(0 if k % 2 else 1.1, 0, .3), metal=.6, rough=.45, sy=.75, k=.002)
    m.bend([(.27, .0, .04), (.38, .02, .05), (.38, -.12, .05), (.28, -.13, .06)], [.022, .026, .022, .008], '#8c7c80', metal=.6, rough=.4)
    return [add_clay('m', m, 120, shiny())]


def stalag_slag(i):
    g = np.random.default_rng(i + 5); m = Clay()
    for k in range(3 + i % 2):
        x, y = (0, 0) if k == 0 else (g.uniform(-.26, .26), g.uniform(-.12, .1)); h = .85 + .16 * i if k == 0 else g.uniform(.3, .55); r = .2 if k == 0 else .12
        for j in range(7):
            t = j / 7; m.box((x + math.sin(j * 2 + i) * .02, y, h * (t + .07)), (r * (1 - t) ** .8 + .015,) * 2 + (h * .1,), shade(SLAG[j % 3], 1.15), r=.02, rot=(g.uniform(-.2, .2), g.uniform(-.2, .2), g.uniform(-.8, .8)), k=.03, rough=.45)
    m.ball((0, 0, .02), (.34, .24, .08), SLAG[0], k=.06)
    return seams(m, i + 20, 120, .008, cell=.2, width=.022)


# ------------------------------------------------------------------ ice: blue blocks, snow on every ledge, icicles
ICE = ['#4a9ad8', '#68b8ea', '#3a7cc4', '#8cd0f2']
SNOW = ['#8cb0e0', '#b8d4f4', '#e4f0fc', '#ffffff']


def facet(name, parts, cols, seed, glow=0., rough=.12, metal=0.):
    """gems: (centre, radius, height, tilt, sides); every face its own shade, as cut glass has"""
    rng = np.random.default_rng(seed); V, F, C, k0 = [], [], [], 0
    L = [rgb(c) for c in cols]
    for c, r, h, tilt, n in parts:
        a = np.arange(n) / n * T + rng.uniform(0, 1); R = _rot(tilt); tip = np.array([rng.uniform(-.2, .2) * r, rng.uniform(-.2, .2) * r, h])
        rings = [np.stack([np.cos(a) * r * q, np.sin(a) * r * q, np.full(n, z) + (np.cos(a + 1) * r * .5 if s else 0)], 1) for z, q, s in ((-.02, .8, 0), (h * .68, 1, 1))]
        for i in range(n):
            j = (i + 1) % n
            base = L[rng.integers(len(L))] * rng.uniform(.8, 1.15)
            for poly, q in (((rings[0][i], rings[0][j], rings[1][j], rings[1][i]), (.62, .62, 1.1, 1.1)), ((rings[1][i], rings[1][j], tip), (1.05, 1.05, 1.25))):
                p = np.array(poly) @ R.T + np.array(c); V.append(p); F.append(tuple(range(k0, k0 + len(p)))); k0 += len(p)
                C += [lin(np.clip(shade(np.clip(base, 0, 1), w), 0, 1)) for w in q]
    # the pieces are separate faces, so their normals have to be turned outward by hand
    fc = []; ip = 0
    for (c, r, h, tilt, n) in parts:
        ax = np.array(c) + _rot(tilt) @ np.array([0, 0, h * .4])
        for _ in range(2 * n):
            p = V[ip]; nn = np.cross(p[1] - p[0], p[2] - p[0]); f = F[ip]; fc.append(f if nn @ (p.mean(0) - ax) > 0 else f[::-1]); ip += 1
    return add_mesh(name, np.vstack(V), fc, np.array(C), rough, glow, metal, clay_mat('glass', noise=.05, bump=0, spec=.25), smooth=False)


def icicles(pts, seed=0):
    m = Clay(); r = np.random.default_rng(seed)
    for x, y, z, l in pts:
        m.limb((x, y, z), (x + r.uniform(-.01, .01), y - .01, z - l), .03, .004, '#c0e8fc', k=.02, rough=.15, glow=.1)
    return m


def cliff_ice(i):
    rng = np.random.default_rng(i + 70); m = Clay(); z = 0; edge = []
    while z < 2.15:
        h = rng.uniform(.26, .5)
        for x in np.sort(rng.uniform(-.5, .5, 2 + rng.integers(0, 2))):
            w = rng.uniform(.2, .36); y = .3 + z * .12 + rng.uniform(-.12, .07)
            m.box((x * .9, y, z + h * .5), (w, .27, h * .58), shade(ICE[rng.integers(4)], rng.uniform(.85, 1.1)), r=.012, rot=(rng.uniform(-.12, .12), rng.uniform(-.3, .3), rng.uniform(-.65, .65)), k=.006, rough=.18, glow=.06)
            edge.append((x * .9, y - .26, z + h * .1, w))
        z += h
    m.box((0, .52, 1.05), (.55, .2, 1.1), '#2c5ca0', r=.1, k=.05, rough=.2)
    v, f, c, r, g, mt = m.mesh(150, bump=.004, bump_scale=9, seed=i); n = vnormals(v, f)
    if n[:, 2][v[:, 2] > np.percentile(v[:, 2], 97)].mean() < 0: n = -n
    # white where edges are worn, deep blue within
    t = np.clip((v[:, 2] * 0 + n[:, 0] * -.5 - n[:, 1] * .1 + .2), 0, 1)[:, None]; c = np.clip(c * (1 + t * .5) + t * .06, 0, 1)
    q = sum(np.sin(v @ rng.normal(size=3) * k + rng.uniform(0, 6)) for k in (4, 7, 11)) / 3
    u = np.clip((n[:, 2] - .42 + q * .16) * 6, 0, 1)      # snow lies where there is a ledge, and thickens it
    v = v + np.stack([np.zeros(len(v)), -u * .012, u * (.035 + .02 * q)], 1).astype(np.float32); u = u[:, None]
    w = np.clip(n[:, 2:3] * .7 + .3 + q[:, None] * .1, 0, 1); c = c * (1 - u) + (lin(rgb('#a8c8f0')) * (1 - w) + lin(rgb('#f4f9ff')) * w) * u; r = r * (1 - u[:, 0]) + .7 * u[:, 0]
    o = [add_mesh('ice', v, f, c, r, g * (1 - u[:, 0]), mt, clay_mat('ice', noise=.07, noise_scale=3.5, bump=.12, bump_scale=9, spec=.8))]
    o.append(snowheap([(-.55 + k * .16, .06 + rng.uniform(-.05, .03), rng.uniform(.15, .22), rng.uniform(.06, .14)) for k in range(8)], 120))
    P = []
    for x, y, zz, w in edge:
        if zz > .35 and rng.random() < .55: P += [(x + rng.uniform(-w, w) * .8, y + .01, zz, rng.uniform(.1, .28)) for _ in range(3)]
    if P: o.append(add_clay('ici', icicles(P, i), 150, glass()))
    return o


def snowheap(pts, res=90):
    m = Clay(); [m.ball((x, y, 0), (r, r * .75, h), '#dce8fa', k=.08, rough=.6) for x, y, r, h in pts]
    return add_clay('s', m, res, clay_mat('snow', noise=.03, bump=.2, sss=.1), bump=.006, bump_scale=8)


def shards(seed, n, w, h, r):
    g = np.random.default_rng(seed); out = [((0, 0, 0), r, h, (0, g.uniform(-.1, .1), 0), 6)]
    for k in range(n):
        a = k / n * T + g.uniform(-.3, .3); d = w * g.uniform(.5, 1); s = g.uniform(.35, .7)
        out.append(((math.cos(a) * d, math.sin(a) * d * .6, 0), r * (.45 + s * .5), h * s, (-math.sin(a) * .35, math.cos(a) * .55, 0), 5 + k % 2))
    return out


def deco_ice(i):
    if i == 0: return [facet('g', shards(3, 5, .17, .28, .055), ICE, 1, .1), snowheap([(0, 0, .26, .05), (.12, -.05, .16, .05)])]
    if i == 1: return [snowheap([(0, 0, .27, .13), (-.18, -.04, .17, .09), (.18, -.03, .18, .1)])]
    if i == 2:
        m = Clay(); r = np.random.default_rng(1); m.bend([(0, 0, 0), (.02, 0, .16), (-.01, -.02, .28)], [.016, .012], '#5a9a98'); P, N = [], []
        for k in range(8): a = k * T / 8; P.append((-.01 + math.cos(a) * .02, -.03 + math.sin(a) * .015, .29)); N.append((math.cos(a) * .5, -.6, .7))
        m.ball((-.01, -.05, .3), .026, '#ffe8a0', glow=.3)
        for s in (-1, 1): m.limb((.01, 0, .08), (.01 + s * .11, -.02, .15), .022, .006, '#6ab4b0')
        o = [add_clay('st', m, 80, soft())]
        for k in range(7): a = k * T / 7; o.append(facet('p', [((-.01 + math.cos(a) * .035, -.045, .3 + math.sin(a) * .035), .026, .1, (0, math.pi / 2 - a, 0), 4)], ['#a8e4ff', '#d8f4ff', '#88c4f8'], k, .15))
        return o + [snowheap([(0, 0, .16, .05)], 60)]
    g = np.random.default_rng(2); return [facet('g', [((g.uniform(-.26, .26), g.uniform(-.15, .12), .01), g.uniform(.03, .06), g.uniform(.06, .12), (g.uniform(-1.2, 1.2), g.uniform(-1.2, 1.2), 0), 5) for _ in range(9)], ICE, 2, .08)]


def stalag_ice(i): return [facet('g', shards(i + 10, 5 + i, .2, .85 + .16 * i, .12), ICE, i, .08), snowheap([(0, -.02, .32, .08), (.18, -.06, .18, .07), (-.2, .02, .18, .07)])]


# ------------------------------------------------------------------ mirror: silver and violet facets
MIR = ['#a8a8d8', '#c8cce8', '#8474c0', '#6a5cac', '#e4e8f8', '#9888d0', '#b8d4f0']


def cliff_mirror(i):
    g = np.random.default_rng(i + 21); P = []
    for row in range(7):
        for k in range(4):
            x = -.5 + k * .33 + (.16 if row % 2 else 0) + g.uniform(-.06, .06); z = row * .34 - .12
            if row == 6 and k % 2: continue
            P.append(((x, .12 + row * .075 + g.uniform(-.05, .05), z), g.uniform(.17, .25), g.uniform(.5, .8), (g.uniform(.15, .45), g.uniform(-.38, .38) + x * .3, 0), g.integers(5, 7)))
    for k in range(5): P.append(((g.uniform(-.58, .58), -.05, 0), g.uniform(.05, .09), g.uniform(.15, .32), (g.uniform(.1, .5), g.uniform(-.6, .6), 0), 5))
    m = Clay(); m.box((0, .55, .85), (.45, .15, .9), '#3a3068', r=.1)
    return [facet('g', P, MIR, i, .05, .1, .15), add_clay('b', m, 60, glass())]


def deco_mirror(i):
    g = np.random.default_rng(i)
    if i == 0: return [facet('g', shards(5, 6, .17, .3, .06), MIR, 3, .1)]
    if i == 1:
        V, F, C, k = [], [], [], 0
        for a in range(9):         # a mirror that fell
            t0, t1 = a / 9 * T, (a + 1) / 9 * T; s = g.uniform(.01, .05); d = np.array([math.cos((t0 + t1) / 2), math.sin((t0 + t1) / 2) * .8, 0]) * s
            tri = np.array([[0, 0, .02], [math.cos(t0) * .28, math.sin(t0) * .22, .02 + g.uniform(0, .05)], [math.cos(t1) * .28, math.sin(t1) * .22, .02 + g.uniform(0, .05)]]) + d
            V.append(tri); F.append((k, k + 1, k + 2)); k += 3; c = MIR[g.integers(7)]; C += [lin(shade(c, 1.35)), lin(shade(c, .8)), lin(rgb(c))]
        m = Clay(); m.torus((0, 0, .02), .31, .022, '#8a7ab8', sy=.8, metal=.6, rough=.3)
        return [add_mesh('t', np.vstack(V), F, np.array(C), .08, .12, 0, glass(), smooth=False, fix=True), add_clay('r', m, 100, shiny())]
    if i == 2: return [facet('g', [((g.uniform(-.24, .24), g.uniform(-.14, .12), .01), g.uniform(.03, .06), g.uniform(.07, .13), (g.uniform(-1.2, 1.2), g.uniform(-1.2, 1.2), 0), 5) for _ in range(9)], MIR, 2, .06)]
    return [facet('g', [((0, 0, .02), .075, .36, (0, .15, 0), 6), ((.12, -.04, 0), .035, .16, (.2, .6, 0), 5), ((-.1, -.05, 0), .035, .14, (.2, -.6, 0), 5)], ['#ffb8e8', '#b8f0ff', '#e0c8ff', '#fff0c0'], 5, .45)]


def stalag_mirror(i): return [facet('g', shards(i + 30, 6 + i, .2, .9 + .15 * i, .13), MIR, i, .08, .1, .15)]


# ------------------------------------------------------------------ crypt and sunken: masonry
CRY = ['#6c7088', '#7c8098', '#8e8ea0', '#5e627a']
SUN = ['#48707a', '#5a8488', '#6c9890', '#3e6070']


def masonry(seed, cols, H=2.1, hole=None, wob=.05, rough=.85):
    r = np.random.default_rng(seed + 33); B = []; z = 0
    while z < H:
        h = r.uniform(.11, .15); x = -.64 + r.uniform(-.06, .06); y = .22 + z * .10
        end = .62 + r.uniform(-.07, .07)
        while x < end - .06:
            w = min(r.uniform(.12, .22), (end - x) / 2); w = w if end - x - 2 * w > .14 else (end - x) / 2; cx, cz = x + w, z + h
            if not (hole and abs(cx - hole[0]) < hole[2] + w * .75 and abs(cz - hole[1]) < hole[3] + h * .5):
                B.append(((cx, y + r.uniform(-.035, .035), cz), (w - .012, .16, h - .012), shade(cols[r.integers(len(cols))], r.uniform(.85, 1.15)), (r.normal() * wob * .5, r.normal() * wob, r.normal() * wob), dict(rough=rough)))
            x += 2 * w
        z += 2 * h
    B.append(((0, .46, H / 2 - .06), (.54, .06, H / 2 - .06), shade(cols[3], .5)))
    return B, r


def skull(m, c, s=1., col='#e8dcc4'):
    x, y, z = c
    m.ball((x, y, z + .06 * s), (.075 * s, .08 * s, .07 * s), col, k=.02 * s); m.box((x, y - .035 * s, z + .005 * s), (.045 * s, .04 * s, .035 * s), col, r=.015 * s, k=.02 * s)
    for q in (-1, 1): m.ball((x + q * .03 * s, y - .078 * s, z + .05 * s), .02 * s, '#2a2030', op='cut', k=.006 * s)
    m.ball((x, y - .085 * s, z + .022 * s), .009 * s, '#2a2030', op='cut', k=.004 * s)


def cliff_crypt(i):
    hole = {1: (0, .72, .20, .27), 3: (-.02, .66, .22, .25), 5: (.02, .74, .2, .27)}.get(i)
    B, r = masonry(i, CRY, hole=hole, wob=.03); m = Clay(); o = []
    if hole:
        x, z, w, h = hole; y = .1 + z * .1
        B += [((x, .42, z), (w + .1, .03, h + .1), '#241f34')]
        B += [((x + s * (w + .035), y - .02, z), (.045, .15, h + .02), CRY[2]) for s in (-1, 1)] + [((x, y - .05, z - h - .02), (w + .12, .18, .045), '#a0a0b0')]
        for k in range(5): a = math.pi * (k + .5) / 5; B.append(((x + math.cos(a) * (w + .035), y - .02, z + h + math.sin(a) * .09), (.07, .15, .05), CRY[1 + k % 2], (0, math.pi / 2 - a, 0)))
        if i == 1: m.ball((x, y, z - h + .14), (.10, .09, .12), '#a86848', k=.02); m.limb((x, y, z - h + .24), (x, y, z - h + .3), .05, .07, '#a86848', k=.03); m.torus((x, y, z - h + .16), .10, .012, GOLD, op='paint')
        if i == 3: skull(m, (x - .09, y - .02, z - h + .06), 1.15); skull(m, (x + .1, y, z - h + .06), 1.); skull(m, (x, y + .02, z - h + .20), 1.)
        if i == 5:
            for q, zz in ((-.11, .13), (0, .2), (.11, .1)): m.limb((x + q, y - .02, z - h), (x + q, y - .02, z - h + zz), .034, .03, '#f0e4c8'); flame(m, (x + q, y - .02, z - h + zz + .06), .75)
        o.append(boxes('back', [((x, .40, z), (w + .05, .02, h + .08), '#4a3440' if i == 5 else '#2a2438')], stone(), 0))
    else:
        if i == 0:       # a carved course of diamonds
            for k in range(5): B.append(((-.48 + k * .24, .13, .94), (.075, .06, .075), '#a0a0b0', (0, .785, 0)))
            B += [((0, .15, z), (.62, .1, .025), '#9a9aac') for z in (.80, 1.08)]
        if i == 2:       # pilaster
            B += [((0, .10, .62), (.13, .14, .62), '#8c8ea4'), ((0, .06, .07), (.19, .18, .07), '#a0a0b0'), ((0, .07, 1.24), (.19, .18, .06), '#a0a0b0')]; m.torus((0, -.045, .85), .07, .016, '#4c5068', rot=(1.57, 0, 0)); m.limb((0, -.045, .78), (0, -.045, .5), .016, .016, '#4c5068')
        if i == 4: B += [((.05, .08, .52), (.32, .06, .36), '#9a9aac'), ((.05, .03, .52), (.26, .03, .30), '#7a7c94')]; [m.limb((.05 - w, -.01, z), (.05 + w, -.01, z), .012, .012, '#44465e') for w, z in ((.15, .70), (.19, .60), (.12, .50), (.17, .40))]
    m.ball((0, .3, 0), .02, CRY[0])
    o += [boxes('b', B, stone(), .02, .05, i), add_clay('m', m, 110, soft())]
    g = np.random.default_rng(i); n = 150          # a little moss in the joints at the foot
    P = np.stack([g.uniform(-.6, .6, n), g.uniform(-.0, .06, n), np.abs(g.normal(size=n)) * .10], 1); o.append(leaves('l', P, np.tile([0, -.7, .6], (n, 1)), .055, lin(np.array([rgb(['#2c4c48', '#44706a', '#6a9484'][q]) for q in g.integers(0, 3, n)])), i))
    return o


def deco_crypt(i):
    m = Clay(); o = []
    if i == 0:
        m.ball((0, 0, .15), (.12, .12, .14), '#9a6a58', k=.02); m.limb((0, 0, .27), (0, 0, .33), .05, .08, '#9a6a58', k=.03); m.ball((0, 0, .35), (.07, .07, .012), '#241c28', k=.004); m.torus((0, 0, .17), .122, .013, GOLD, op='paint', k=.01); m.torus((0, 0, .1), .11, .008, GOLD, op='paint', k=.01); m.ball((0, 0, .02), (.09, .09, .02), '#7a5448')
    elif i == 1:
        skull(m, (.0, -.02, .03), 1.25)
        for a, b in (((-.24, -.04, .03), (-.02, .12, .04)), ((-.18, .12, .03), (.22, -.06, .03))):
            m.limb(a, b, .02, .02, '#dccfb8')
            for p in (a, b): m.ball(p, .032, '#dccfb8', k=.02)
    elif i == 2:
        for x, y, h in ((-.1, 0, .12), (.02, -.06, .2), (.12, .03, .09), (.0, .08, .15)): m.limb((x, y, 0), (x, y, h), .038, .032, '#f0e4c8'); m.ball((x, y, .0), (.07, .06, .02), '#e4d4b4', k=.03); flame(m, (x, y, h + .06), .8)
    else:
        o = [boxes('b', [((-.12, .04, .025), (.13, .10, .025), CRY[2], (.05, 0, .3)), ((.13, .02, .03), (.11, .09, .025), CRY[1], (0, .12, -.4)), ((.02, -.12, .02), (.08, .05, .02), CRY[0], (0, 0, .8))], stone(), .012, .08)]
        for k, x in enumerate((-.05, .02, .08)): m.bend([(x, -.06, .06), (x + .1, -.1, .08), (x + .2, -.1 - k * .02, .07)], [.008, .006], '#5a6048'); m.ball((x + .22, -.1 - k * .02, .08), .032, ['#8a3a50', '#a04c5c', '#70304c'][k])
    return o + [add_clay('m', m, 110, shiny())]


def broken_column(i, cols, H):
    m = Clay(); c = cols[2]
    m.box((0, 0, .06), (.26, .24, .06), cols[1], r=.02)
    m.fn(lambda p: np.maximum(np.sqrt(p[..., 0] ** 2 + p[..., 1] ** 2) - .17 + .016 * np.abs(np.cos(np.arctan2(p[..., 1], p[..., 0]) * 6)), np.maximum(.1 - p[..., 2], p[..., 2] - H - p[..., 0] * (.8 - i * .7) - .05 * np.sin(p[..., 1] * 20 + p[..., 0] * 17))) * .8, (-.2, -.2, .1), (.2, .2, H + .25), c)
    m.torus((0, 0, .15), .17, .03, cols[1]); r = np.random.default_rng(i)
    for _ in range(4): a = r.uniform(3, 6.4); m.box((math.cos(a) * .3, math.sin(a) * .2, .04), (.06, .05, .04), cols[r.integers(3)], r=.015, rot=tuple(r.uniform(-.5, .5, 3)))
    return add_clay('c', m, 110, stone(), bump=.006, bump_scale=12)


def stalag_crypt(i): return [broken_column(i, CRY, [.55, .85, .7][i])]


def barnacles(m, P, r):
    for p in P:
        s = r.uniform(.022, .042)
        m.limb(p, (p[0], p[1] - s * .9, p[2] + s * .3), s * 1.15, s * .8, ['#d8d4c4', '#c4c8b8', '#e8dcc8'][r.integers(3)], k=.008); m.ball((p[0], p[1] - s * 1.7, p[2] + s * .5), s * .55, '#38424c', op='cut', k=.004)


def weeds(P0, seed, L=.35, up=True, n=9, cols=('#0e4a48', '#1f8068', '#6cc080')):
    """ribbons of weed: standing from a floor or hanging from a ledge"""
    r = np.random.default_rng(seed); P, N, C, S = [], [], [], []; K = [lin(rgb(c)) for c in cols]
    for x, y, z in P0:
        for _ in range(n):
            a, l, ph = r.uniform(-.5, .5), L * r.uniform(.5, 1.1), r.uniform(0, 6); x0 = x + r.normal() * .05
            for t in np.linspace(0, 1, 12):
                P.append((x0 + a * l * t + math.sin(ph + t * 5) * .03, y - .05 * math.sin(t * 2) + r.normal() * .008, z + (l * t if up else -l * t))); N.append((r.uniform(-.3, .3), -1, .35)); q = t * 1.99; j = int(q); C.append(K[j] * (1 - q + j) + K[min(2, j + 1)] * (q - j)); S.append(.075 * (1.2 - t * .8))
    return leaves('w', np.array(P, np.float32), np.array(N, np.float32), np.array(S), np.array(C), seed, 'leaf', .25)


def cliff_sunken(i):
    hole = (0, .7, .2, .26) if i in (2, 5) else None
    B, r = masonry(i + 9, SUN, hole=hole, wob=.05, rough=.4); m = Clay(); o = []
    if hole:
        x, z, w, h = hole; y = .17
        B += [((x + s * (w + .03), y, z), (.045, .15, h), SUN[2]) for s in (-1, 1)] + [((x, y - .03, z - h - .02), (w + .1, .17, .04), '#7ca49c')]
        for k in range(5): a = math.pi * (k + .5) / 5; B.append(((x + math.cos(a) * (w + .03), y, z + h + math.sin(a) * .09), (.07, .15, .05), SUN[1 + k % 2], (0, math.pi / 2 - a, 0)))
        o.append(boxes('back', [((x, .40, z), (w + .05, .02, h + .08), '#2c8c94', dict(glow=.12))], soft(), 0))
        if i == 2: m.ball((x, .3, z - h + .15), (.12, .09, .13), '#c89858', k=.02); m.limb((x, .3, z - h + .26), (x, .3, z - h + .33), .05, .06, '#c89858', k=.02)
        else: o.append(weeds([(x, .3, z - h)], 3, .4, True, 7, ('#6a2c50', '#b84c70', '#f0a0a0')))
    if i in (0, 4): B += [((0, .14, z), (.62, .1, .03), '#7ca49c') for z in (.92,)]
    for _ in range(4):
        cx, cz = r.uniform(-.5, .5), r.uniform(.08, 1.0); barnacles(m, [(cx + r.normal() * .06, .06 + cz * .1, cz + r.normal() * .05) for _ in range(6)], r)
    o += [boxes('b', B, clay_mat('wet', noise=.14, noise_scale=6, bump=.5, bump_scale=20, spec=.7), .026, .07, i), add_clay('m', m, 160, soft())]
    o += [weeds([(r.uniform(-.55, .55), .07 + z * .1, z) for z in r.uniform(.7, 1.5, 5)], i, .42, False, 7), weeds([(r.uniform(-.55, .55), -.02, 0) for _ in range(3)], i + 9, .3, True, 7)]
    return o


def deco_sunken(i):
    r = np.random.default_rng(i); m = Clay()
    if i == 0: return [weeds([(-.08, 0, 0), (.07, .04, 0), (.0, -.05, 0)], 2, .42, True, 8), weeds([(.14, -.05, 0)], 5, .25, True, 6, ('#6a2c50', '#b84c70', '#f0a0a0'))]
    if i == 1:
        for k in range(5): a = k * T / 5 + .3; m.limb((-.1, 0, .03), (-.1 + math.cos(a) * .15, math.sin(a) * .13, .015), .045, .015, '#f0884c', k=.04)
        for k in range(12): a = (k % 5) * T / 5 + .3; d = .04 + (k // 5) * .035; m.ball((-.1 + math.cos(a) * d, math.sin(a) * d * .85, .062 - d * .15), .011, '#ffd8a0', op='paint', k=.01)
        for k in range(9): a = -.9 + k * .225; m.limb((.17, .02, .02), (.17 + math.sin(a) * .13, -.02 + math.cos(a) * .11, .045), .016, .018, ['#f4d8d8', '#e8a8b8'][k % 2], k=.012)
        return [add_clay('m', m, 120, shiny())]
    if i == 2:
        m.limb((0, 0, 0), (0, 0, .13), .09, .10, '#a83c6c', k=.02)
        for k in range(26): a = k * 2.4; d = .10 * (k / 26) ** .5; m.bend([(math.cos(a) * d, math.sin(a) * d, .12), (math.cos(a) * d * 1.6, math.sin(a) * d * 1.6, .22), (math.cos(a) * d * 2.1, math.sin(a) * d * 2., .25)], [.015, .013, .017], '#f080a8' if k % 3 else '#ffc0c8', k=.005, glow=.15)
        barnacles(m, [(.14, -.05, .03), (-.13, -.07, .03), (.18, 0, .02)], r); m.ball((0, 0, 0), (.2, .15, .04), SUN[0], k=.03)
        return [add_clay('m', m, 120, shiny())]
    B = []
    for k, (x, y, z, a, c) in enumerate([(-.06, .03, .035, .3, '#3c6470'), (-.03, .02, .1, -.15, '#7a4450'), (.17, -.08, .035, .9, '#4c7a5c')]): B += [((x, y, z), (.13, .09, .03), c, (0, 0, a)), ((x + .01, y - .01, z), (.125, .09, .02), '#d4d0b4', (0, 0, a))]
    return [boxes('b', B, stone(), .01, .04), weeds([(.05, .02, .12)], 4, .14, True, 6)]


def stalag_sunken(i):
    r = np.random.default_rng(i); m = Clay(); H = [.6, .9, .75][i]
    barnacles(m, [(math.sin(a) * .17, -math.cos(a) * .16, z) for a, z in zip(r.uniform(-1.1, 1.1, 14), r.uniform(.12, H * .8, 14))], r)
    return [broken_column(i, SUN, H), add_clay('m', m, 130, soft()), weeds([(-.05, -.17, H * .9), (.1, -.14, H)], i, .3, False, 6), weeds([(-.22, -.1, 0), (.22, -.06, 0)], i + 4, .3, True, 6)]


SETS = {
    'mine': (cliff_mine, deco_mine, lambda i: spires(i, MINE, DUST, .4)), 'ash': (cliff_ash, deco_ash, stalag_ash), 'slag': (cliff_slag, deco_slag, stalag_slag),
    'ice': (cliff_ice, deco_ice, stalag_ice), 'mirror': (cliff_mirror, deco_mirror, stalag_mirror), 'crypt': (cliff_crypt, deco_crypt, stalag_crypt), 'sunken': (cliff_sunken, deco_sunken, stalag_sunken),
}


def tidy(S, path, bg, W=1500):
    """contact sheet with rows only as high as they need"""
    rows, x = [[]], 0
    for k, p in S.items():
        w = p.c.shape[1] + 10
        if x + w > W: rows.append([]); x = 0
        rows[-1].append((x, p)); x += w
    out = []
    for R in rows:
        im = np.ones((max(p.c.shape[0] for _, p in R) + 10, W, 3), np.float32) * np.array(bg, np.float32)
        for x, p in R: h, w = p.c.shape[:2]; a = p.c[..., 3:]; im[4:4 + h, x:x + w] = im[4:4 + h, x:x + w] * (1 - a) + p.c[..., :3] * a
        out.append(im)
    os.makedirs(os.path.dirname(path), exist_ok=True); cv2.imwrite(path, np.clip(np.vstack(out)[..., ::-1] * 255, 0, 255).astype(np.uint8))


def build(atlas, items, only=(), view='world', post=None, brush=None, packit=True, cols=9, bg=(.14, .17, .22)):
    """renders what is new or named in `only` (the rest comes from the cache), makes the contact sheet and the atlas"""
    os.makedirs(f'{CACHE}/{atlas}', exist_ok=True); S = {}; t = time.time()
    for k, f in items.items():
        p = f'{CACHE}/{atlas}/{k}.pkl'
        if os.path.exists(p) and not any(k.startswith(o) for o in only): S[k] = pickle.load(open(p, 'rb')); continue
        st._mats.clear(); reset(); light()
        try:
            r = f(); v = view
            if isinstance(r, tuple): r, v = r
            if not hasattr(r, 'c'):
                r = render(r, v, 128, samples=20); r.g = np.clip(r.g * 1.6, 0, 1)
                r = trim(paint(r, seed=len(k), **{**dict(stroke=2.3, detail=.5), **((brush or (lambda k: {}))(k))}))
            S[k] = r; pickle.dump(r, open(p, 'wb'))
        except Exception as e:
            import traceback; traceback.print_exc(); print('FAIL', atlas, k, repr(e), flush=True)
    print(atlas, 'T', round(time.time() - t), flush=True)
    tidy(S, f'/tmp/rk/{atlas}.png', bg)
    if packit: pack(atlas, S)
    return S


if __name__ == '__main__':
    for s in sys.argv[1].split(',') if len(sys.argv) > 1 else SETS:
        c, d, g = SETS[s]
        I = {f'cliff_{s}_{i}': (lambda i=i: fade(c(i), hue=(1.7, 1.25, .8) if s == 'ice' else (1, 1, 1))) for i in range(6)}
        I.update({f'stalag_{s}_{i}': (lambda i=i: g(i)) for i in range(3)}); I.update({f'deco_{s}_{i}': (lambda i=i: d(i)) for i in range(4)})
        soft_edge = s in ('slag', 'ice', 'mirror')
        build(f'rock-{s}', I, sys.argv[2:], brush=lambda k: dict(edge=.2) if soft_edge else dict(edge=.3), cols=6)
