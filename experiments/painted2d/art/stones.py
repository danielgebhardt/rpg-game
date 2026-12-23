"""Built walls, one tile wide and seamless side by side, and floor details: atlases `stone-<set>` with wallstone_<set>_0..3 (0 and 1 plain, 2 and 3 special) and deco_<set>_0..3.
  stones.py <set>[,<set>] [name prefix...]"""
import sys, math
import numpy as np
from sdf import *
from studio import *
from brush import *
from rocks import build, soft, stone, wood, woodx, shiny, glass, flame, weeds, facet, shards, skull, IRON, GOLD, T
import studio as st

WH = 1.55


def courses(rows, cols, seed=7, gap=.008, d=.06, var=.12, extra=None, z0=0., z1=WH, skip=None, y=0.):
    """rows of blocks that repeat every tile. rows: list of width lists"""
    B = []
    for t in (-1, 0, 1):
        r = np.random.default_rng(seed); n = len(rows); h = (z1 - z0) / n
        for j, ws in enumerate(rows):
            x = t - .5 + (.17 if j % 2 else 0)
            for w in ws:
                c = shade(cols[r.integers(len(cols))], r.uniform(1 - var, 1 + var)); yy = y + r.uniform(-.014, .014); z = z0 + (j + .5) * h
                if not (skip and t == 0 and skip(x + w / 2, z, w / 2, h / 2)): B.append(((x + w / 2, yy, z), (w / 2 - gap, d, h / 2 - gap), c, dict(extra or {})))
                x += w
    return B


def tile(B): return [((b[0][0] + t, *b[0][1:]), *b[1:]) for t in (-1, 0, 1) for b in B]


def crop(O, stroke=2.4, edge=.12, seed=0):
    p = render(O, 'flat', 128, samples=20); p.g = np.clip(p.g * 1.6, 0, 1)
    p = paint(p, stroke=stroke, detail=.5, edge=edge, seed=seed); x0 = int(p.ax) - 65
    p.c, p.n, p.g = p.c[:, x0:x0 + 130], p.n[:, x0:x0 + 130], p.g[:, x0:x0 + 130]; p.ax = 65
    p.c[..., 3] = np.where(p.c[..., 3] > .5, 1, p.c[..., 3])
    return p


def arched(m, cx, w, z0, z1, y, col, op='add', d=.03, pointed=0., **kw):
    """an arched slab (window, niche); z1 = where the arch springs"""
    def f(p):
        X, Y, Z = np.abs(p[..., 0] - cx), np.abs(p[..., 1] - y) - d, p[..., 2]
        a = np.where(Z > z1, np.hypot(X + pointed, Z - z1) - (w + pointed) if pointed else np.hypot(X, Z - z1) - w, X - w)
        return np.maximum(np.maximum(a, z0 - Z), Y)
    top = z1 + (w if not pointed else math.sqrt(w * w + 2 * w * pointed))
    return m.fn(f, (cx - w, y - d, z0), (cx + w, y + d, top), col, k=.004, op=op, **kw)


def archstones(cx, w, z0, z1, y, cols, th=.045, d=.09, n=7, pointed=0.):
    B = []
    for s in (-1, 1):
        k = max(2, round((z1 - z0) / .16)); h = (z1 - z0) / k
        B += [((cx + s * (w + th), y, z0 + (q + .5) * h), (th, d, h / 2 - .006), shade(cols[q % len(cols)], .95 + .1 * (q % 2))) for q in range(k)]
    R = w + pointed; top = math.acos(pointed / R) if pointed else math.pi / 2
    for s in (-1, 1):
        k = (n + 1) // 2
        for q in range(k):
            a = top * (q + .5) / k; B.append(((cx + s * (math.cos(a) * (R + th) - pointed), y, z1 + math.sin(a) * (R + th)), (th, d, R * top / k * .56), shade(cols[q % len(cols)], .95 + .12 * (q % 2)), (0, -s * a, 0)))
    return B


def in_arch(cx, w, z0, z1): return lambda x, z, a, b: abs(x - cx) < w + a * .6 and z0 - b * .5 < z < z1 + w + b * .2


def cloth(m, cx, w, z0, z1, y, col, trim=GOLD, folds=18):
    m.fn(lambda p: np.maximum.reduce([np.abs(p[..., 0] - cx) - w, np.abs(p[..., 1] - y - .014 * np.sin(p[..., 0] * folds + p[..., 2] * 3)) - .012, z0 + np.abs(p[..., 0] - cx) * .7 - p[..., 2], p[..., 2] - z1]) * .7, (cx - w, y - .04, z0), (cx + w, y + .04, z1), col, k=.004)
    if trim: m.limb((cx - w + .025, y - .02, z0 + .14), (cx - w + .025, y - .02, z1), .016, .016, trim, op='paint', k=.004); m.limb((cx + w - .025, y - .02, z0 + .14), (cx + w - .025, y - .02, z1), .016, .016, trim, op='paint', k=.004); m.limb((cx - w - .05, y - .02, z1), (cx + w + .05, y - .02, z1), .02, .02, trim, metal=.6)


ROWS = [[.36, .30, .34], [.28, .40, .32]] * 3
# ------------------------------------------------------------------ tower: pale stone worn by the wind
TOW = ['#b8b0a4', '#c8bfae', '#a8a4a4', '#d4cab4']


def wall_tower(i):
    w, z0, z1 = .19, .52, .95; hole = i in (2, 3)
    B = courses(ROWS, TOW, var=.1, skip=in_arch(0, w, z0, z1) if hole else None) + [((0, .10, WH / 2), (1.5, .02, WH / 2), '#6c6878')]
    B += tile([((0, -.07, WH - .05), (.502, .08, .055), '#d8cfbc'), ((0, -.05, .05), (.502, .06, .05), '#a09a98')]); O, m = [], Clay()
    if hole: B += archstones(0, w, z0, z1, -.02, ['#dcd2bc', '#c4bba8']) + [((0, -.08, z0 - .03), (w + .11, .10, .035), '#e0d6c0')]
    if i == 2:                       # the sky, a long way up
        arched(m, 0, w, z0, z1, .06, '#6cb0e8', glow=.75); m.ball((.05, .03, .62), (.13, .02, .06), '#f4f8ff', op='paint', k=.03, glow=.9); m.ball((-.1, .03, .82), (.09, .02, .035), '#e0f0ff', op='paint', k=.03, glow=.85); m.ball((0, .03, 1.1), (.2, .02, .16), '#4888d0', op='paint', k=.12, glow=.6)
        m.limb((0, -.0, z0), (0, -.0, z1 + w), .014, .014, '#8c8894'); m.limb((-w, 0, .80), (w, 0, .80), .012, .012, '#8c8894')
    elif i == 3:                     # a wind chime in a niche
        arched(m, 0, w, z0, z1, .07, '#5c5a72'); m.limb((-.12, -.03, 1.02), (.12, -.03, 1.02), .014, .014, '#8c5c38')
        for k, l in enumerate((.24, .32, .28, .2)): x = -.09 + k * .06; m.limb((x, -.03, 1.0), (x, -.03, .95), .004, .004, '#e8e0d0'); m.limb((x, -.03, .95), (x, -.03, .95 - l), .017, .017, '#70b8c0' if k % 2 else GOLD, metal=.5, rough=.3)
    else:                            # cracks and what has seeded in them
        g = np.random.default_rng(i); x, z = (-.2, 1.3) if i else (.25, .95)
        for _ in range(4): a, b = x + g.uniform(-.09, .11), z - g.uniform(.07, .13); m.limb((x, -.065, z), (a, -.065, b), .011, .008, '#6c6470'); x, z = a, b
        if i == 1: O.append(weeds([(-.2, -.06, .52), (.27, -.06, 1.04)], 3, .16, True, 7, ('#3c5c34', '#74944c', '#c8cc70')))
    if m.ops: O.append(add_clay('m', m, 140, soft()))
    return crop([boxes('w', B, stone(), .02, .06, 3)] + O)


def deco_tower(i):
    if i == 0: return [boxes('b', [((-.06, .02, .08), (.15, .11, .08), TOW[1], (.06, .1, .3)), ((.18, -.06, .045), (.07, .06, .045), TOW[0], (0, .2, -.5))], stone(), .02, .1), weeds([(-.2, -.1, 0), (.08, -.12, 0)], 1, .14, True, 6, ('#3c5c34', '#74944c', '#c8cc70'))]
    if i == 1:                       # a nest blown down
        g = np.random.default_rng(1); m = Clay()
        for k in range(46): a = g.uniform(0, T); r = .15 + g.normal() * .02; z = g.uniform(.02, .1); m.limb((math.cos(a) * r, math.sin(a) * r * .85, z), (math.cos(a + .7) * r, math.sin(a + .7) * r * .85, z + g.normal() * .03), .013, .008, ['#8c6a44', '#6c4c34', '#b08c58'][k % 3], k=.003)
        m.ball((0, 0, .03), (.13, .11, .03), '#5c4030')
        for x, y in ((-.04, .0), (.045, -.02), (.01, .05)): m.ball((x, y, .08), (.036, .036, .048), '#a8e0e0', rough=.4)
        return [add_clay('n', m, 120, soft())]
    if i == 2: return [boxes('b', [((g[0], g[1], .015 + .012 * k), (.10, .075, .012), ['#5c6c8c', '#70809c', '#4c5a78'][k % 3], (.1 * (k % 2), .08, g[2])) for k, g in enumerate([(-.12, .04, .3), (.08, .06, -.5), (.02, -.06, 1.1), (.2, -.07, .2), (-.2, -.07, -.3)])], stone(), .006, .08)]
    g = np.random.default_rng(4); n = 26; P = np.stack([g.normal(size=n) * .16, g.normal(size=n) * .10, g.uniform(.01, .04, n)], 1)
    return [leaves('l', P, np.tile([0, -.2, 1], (n, 1)), .10, lin(np.array([rgb(['#c87838', '#d8a848', '#98a050', '#a85838'][q]) for q in g.integers(0, 4, n)])), 2, 'leaf', .35)]


# ------------------------------------------------------------------ keep: a fortress of blue-grey stone and iron
KEE = ['#5c6880', '#6c7890', '#505a74', '#7c869c']


def wall_keep(i):
    B = courses([[.52, .48], [.42, .58]] * 2 + [[.52, .48]], KEE, var=.1, d=.07) + [((0, .10, WH / 2), (1.5, .02, WH / 2), '#22263a')]
    B += tile([((0, -.08, WH - .055), (.502, .09, .06), '#8890a4'), ((0, -.09, .07), (.502, .08, .07), '#4c546c')]); O, m = [], Clay(); g = dict(metal=.65, rough=.4)
    I = tile([((0, -.085, 1.33), (.502, .02, .035), '#4c5064', g)])
    for t in (-1, 0, 1):
        for k in range(4): m.ball((t - .375 + k * .25, -.108, 1.33), .02, '#7c8498', **g)
    if i == 1:                       # crossed spears behind a shield
        for s in (-1, 1): m.limb((-s * .27, -.10, .42), (s * .25, -.11, 1.08), .016, .016, '#8c6040'); m.limb((s * .25, -.11, 1.06), (s * .325, -.11, 1.155), .036, .003, '#c4ccdc', flat=(1, .4), **g)
        m.ball((0, -.11, .78), (.18, .05, .21), '#a83c40', rough=.45); m.torus((0, -.125, .78), .175, .02, '#aab2c4', rot=(1.57, 0, 0), sy=1.15, **g); m.ball((0, -.16, .78), .05, GOLD, **g); m.box((0, -.15, .78), (.016, .03, .19), GOLD, op='paint', k=.005)
    elif i == 2:                     # an arrow slit
        B += [((s * .085, -.05, .80), (.045, .08, .34), '#8c96aa') for s in (-1, 1)] + [((0, -.05, .44), (.16, .09, .04), '#8c96aa'), ((0, -.05, 1.16), (.16, .09, .04), '#8c96aa')]
        O.append(boxes('sl', [((0, -.075, .80), (.045, .01, .32), '#9cc4f0', dict(glow=.7)), ((0, -.08, .84), (.085, .02, .03), '#9cc4f0', dict(glow=.7))], soft(), 0))
    elif i == 3:                     # the keep's colours: a tower under a star
        cloth(m, 0, .22, .42, 1.24, -.11, '#2c4c8c'); m.box((0, -.135, .76), (.06, .03, .12), '#e8e4d8', op='paint', k=.004); m.box((0, -.135, .88), (.085, .03, .025), '#e8e4d8', op='paint', k=.004)
        for a in range(5): m.limb((0, -.135, 1.04), (math.sin(a * T / 5) * .085, -.135, 1.04 + math.cos(a * T / 5) * .085), .03, .006, '#f4c858', op='paint', k=.004)
    return crop([boxes('w', B, stone(), .028, .05, 3), boxes('i', I, shiny(), .008), add_clay('m', m, 170, shiny())] + O)


def deco_keep(i):
    m = Clay(); g = dict(metal=.7, rough=.35)
    if i == 0:
        for k in range(5): a = -.35 + k * .17; x = -.2 + .02 * k; m.limb((x, -.12 + k * .05, .03 + .01 * k), (x + .4 * math.cos(a), -.12 + k * .05 + .4 * math.sin(a) * .5, .03), .011, .011, '#a87c50'); m.limb((x + .4 * math.cos(a), -.12 + k * .05 + .2 * math.sin(a), .03), (x + .47 * math.cos(a), -.12 + k * .05 + .235 * math.sin(a), .03), .024, .002, '#b8c0d0', **g); m.limb((x, -.12 + k * .05, .035 + .01 * k), (x + .07 * math.cos(a), -.12 + k * .05 + .035 * math.sin(a), .035), .026, .02, ['#c84c44', '#e8e0d0'][k % 2], k=.004)
    elif i == 1:
        m.ball((0, 0, .11), (.14, .15, .14), '#8c96ac', **g); m.box((0, -.14, .10), (.09, .05, .022), '#1c1c2c', op='cut', k=.005); m.box((0, -.15, .10), (.012, .02, .09), '#b0b8c8', **g); m.torus((0, 0, .04), .145, .016, GOLD, sy=1.05, **g); m.bend([(0, .06, .24), (.03, .16, .27), (.08, .24, .16)], [.03, .045, .01], '#c03c3c', k=.02)
    elif i == 2:
        m.ball((0, 0, .02), (.24, .18, .055), '#3c5c94', rough=.45); m.torus((0, 0, .03), .22, .02, '#a0a8bc', sy=.78, **g); m.ball((0, 0, .07), .05, GOLD, **g); m.box((.17, .05, .05), (.12, .035, .1), '#000000', op='cut', rot=(0, 0, .7), k=.004); m.box((.21, .19, .02), (.07, .05, .015), '#3c5c94', rot=(0, .1, .4))
    else: return [boxes('b', [((-.1, .03, .06), (.12, .09, .06), KEE[1], (.1, .1, .4)), ((.12, -.03, .05), (.09, .07, .05), KEE[3], (0, .2, -.5)), ((.0, -.12, .03), (.05, .04, .03), KEE[0], (.3, 0, .8)), ((.2, .08, .03), (.05, .04, .03), KEE[2], (0, 0, .3))], stone(), .018, .1)]
    return [add_clay('m', m, 130, shiny())]


# ------------------------------------------------------------------ manor: dark panels and crimson paper
def wall_manor(i):
    D1, D2, D3 = '#4c2a20', '#6a3a28', '#84503a'
    B = tile([((0, .02, 1.05), (.5, .03, .5), '#8c2434')] + [((-.25 + k * .5, -.03, .27), (.245, .03, .27), D1) for k in range(2)] + [((-.25 + k * .5, -.062, .28), (.17, .02, .17), D3) for k in range(2)] + [((-.25 + k * .5, -.075, .28), (.125, .02, .125), D2) for k in range(2)]
             + [((0, -.07, .575), (.502, .05, .035), D3), ((0, -.07, .05), (.502, .05, .05), D1), ((0, -.08, WH - .06), (.502, .08, .065), D1), ((0, -.10, WH - .14), (.502, .06, .02), D3), ((.5, -.03, 1.0), (.045, .05, .45), D1), ((.5, -.06, 1.0), (.018, .05, .44), D3)])
    O, m, q = [], Clay(), Clay()
    q.box((0, -.012, 1.02), (1.5, .004, .43), '#8c2434', r=.002)                        # the paper: moons and sprigs
    for t in (-1, 0, 1):
        for a in range(3):
            for b in range(4):
                x, z = t - .3 + a * .3, .70 + b * .2 + (.1 if a % 2 else 0)
                q.ball((x, -.016, z), (.05, .02, .05), '#c0505c', op='paint', k=.006); q.ball((x + .02, -.016, z + .014), (.04, .02, .04), '#8c2434', op='paint', k=.006); q.limb((x, -.016, z - .06), (x, -.016, z - .10), .008, .003, '#c0505c', op='paint', k=.005)
    g = dict(metal=.65, rough=.3)
    if i == 1:                       # a sconce
        m.ball((0, -.05, .92), (.05, .03, .09), GOLD, **g)
        for s in (-1, 1): m.bend([(0, -.07, .90), (s * .07, -.13, .86), (s * .12, -.13, .95)], [.014, .014, .016], GOLD, **g); m.ball((s * .12, -.13, .97), (.04, .04, .014), GOLD, **g); m.limb((s * .12, -.13, .98), (s * .12, -.13, 1.09), .023, .021, '#f4e8c8'); flame(m, (s * .12, -.13, 1.16), .75)
    elif i == 2:                     # night outside a tall window
        O.append(boxes('p', [((s * .085, -.02, .82 + k * .17), (.075, .012, .078), ['#5878b8', '#4860a0', '#6c94cc'][(k + (s > 0)) % 3], dict(glow=.5, rough=.2)) for s in (-1, 1) for k in range(4)], glass(), .003))
        B += [((s * .19, -.05, 1.07), (.028, .04, .38), D3) for s in (-1, 1)] + [((0, -.07, .69), (.25, .06, .028), D3), ((0, -.05, 1.45), (.22, .04, .03), D3)]
        m.ball((.07, -.05, 1.24), .045, '#fff4d0', glow=1.1)
        for s in (-1, 1):
            for k in range(3): m.bend([(s * (.18 + k * .055), -.12, 1.38), (s * (.19 + k * .05), -.13, 1.05), (s * (.24 + k * .04), -.11, .94), (s * (.20 + k * .055), -.12, .64)], [.038, .04, .03, .045], shade('#6c1c34', .9 + .15 * (k % 2)), k=.012)
            m.torus((s * .27, -.12, .94), .065, .014, GOLD, **g)
        m.limb((-.38, -.13, 1.4), (.38, -.13, 1.4), .018, .018, GOLD, **g)
    elif i == 3:                     # someone's portrait, turned from the light
        B += [((0, -.03, 1.0), (.19, .02, .25), '#2c2430')]
        for a, b, h in ((0, .27, (.24, .035)), (0, -.27, (.24, .035)), (-.21, 0, (.035, .30)), (.21, 0, (.035, .30))): m.box((a, -.06, 1.0 + b), (h[0], .03, h[1]), GOLD, r=.015, **g)
        for a in (-.21, .21):
            for b in (-.27, .27): m.ball((a, -.08, 1.0 + b), .045, GOLD, k=.006, **g)
        m.ball((0, -.045, .84), (.13, .02, .10), '#3c4c6c', k=.015); m.ball((0, -.05, 1.05), (.055, .02, .07), '#c8a890', k=.008); m.ball((.02, -.048, 1.08), (.07, .02, .075), '#3a2a30', k=.01); m.ball((-.025, -.06, 1.045), (.032, .02, .055), '#d0b098', k=.008)
    if m.ops: O.append(add_clay('m', m, 160, shiny()))
    return crop([boxes('w', B, clay_mat('panel', noise=.13, noise_scale=5, bump=.4, bump_scale=20, streak=(4, 4, .8), spec=.5), .009), add_clay('q', q, 330, soft())] + O)


def deco_manor(i):
    m = Clay()
    if i == 0:                       # petals from a rose
        g = np.random.default_rng(2); n = 20; P = np.stack([g.normal(size=n) * .15, g.normal(size=n) * .10, np.full(n, .012)], 1)
        m.bend([(-.18, -.02, .02), (0, .02, .025), (.13, -.03, .03)], [.009, .009], '#3c5a34')
        for k in range(12): a = k * 2.4; r = .008 * math.sqrt(k) * 2; m.ball((.17 + math.cos(a) * r, -.05 + math.sin(a) * r, .05 + .003 * k), (.03, .03, .024), shade('#b02840', .8 + .04 * k), k=.004)
        return [add_clay('m', m, 110, soft()), leaves('p', P, np.tile([0, -.2, 1], (n, 1)), .075, lin(np.array([rgb(['#8c1c34', '#b83048', '#d05060'][q]) for q in g.integers(0, 3, n)])), 2, 'petal', .3)]
    if i == 1:
        B = [((s * .09, 0, .035), (.09, .11, .012), '#f0e6c8', (0, s * .16, 0)) for s in (-1, 1)] + [((s * .095, 0, .014), (.10, .122, .012), '#5c2438', (0, s * .12, 0)) for s in (-1, 1)] + [((s * .09, .07 - k * .035, .052), (.065, .005, .003), '#8c7c74', (0, s * .16, 0)) for s in (-1, 1) for k in range(5)] + [((-.02, -.12, .05), (.012, .06, .004), '#c83c44', (.3, 0, 0))]
        return [boxes('b', B, soft(), .004)]
    if i == 2:
        m.ball((0, 0, .02), (.13, .12, .022), GOLD, metal=.6, rough=.3); m.torus((.14, 0, .03), .035, .010, GOLD, metal=.6); m.limb((0, 0, .02), (0, 0, .14), .045, .04, '#f4e8c8'); m.ball((.035, -.03, .06), (.02, .02, .05), '#f4e8c8', k=.02); flame(m, (0, 0, .2), 1.)
    else:                            # a mask left from a ball
        m.ball((0, 0, .04), (.17, .10, .05), '#f0e8e0', k=.02); m.ball((0, .05, .05), (.09, .06, .04), '#f0e8e0', k=.04)
        for s in (-1, 1): m.ball((s * .07, -.02, .09), (.04, .026, .04), '#201828', op='cut', k=.008); m.torus((s * .07, -.02, .078), .043, .008, GOLD, sy=.7, op='paint'); m.bend([(s * .16, .0, .04), (s * .25, -.05, .02), (s * .30, .04, .015)], [.014, .012, .006], '#a02c48')
        for k in range(5): a = 1.0 + k * .28; m.limb((math.cos(a) * .10, .05 + math.sin(a) * .05, .06), (math.cos(a) * .24, .06 + math.sin(a) * .17, .05), .02, .012, ['#7c3c8c', '#a02c48'][k % 2], k=.004)
    return [add_clay('m', m, 130, shiny())]


# ------------------------------------------------------------------ forge: brick black with soot, iron, embers
BRI = ['#6c4038', '#7c4a3c', '#5a3634', '#8a5644']


def wall_forge(i):
    sk = (lambda x, z, a, b: abs(x) < .24 + a * .4 and .22 - b * .4 < z < .78 + b * .3) if i == 2 else None
    B = courses([[.25] * 4] * 11, BRI, var=.16, d=.055, gap=.007, skip=sk) + [((0, .08, WH / 2), (1.5, .02, WH / 2), '#2a1c20')]; g = dict(metal=.65, rough=.42); O, m = [], Clay()
    I = tile([((0, -.08, WH - .06), (.502, .07, .06), '#4c4854', g), ((0, -.07, .05), (.502, .06, .05), '#4c4854', g), ((.5, -.07, .78), (.065, .03, .74), '#565262', g), ((.5, -.10, .78), (.03, .03, .74), '#6c687a', g)])
    for t in (-1, 0, 1):
        for k in range(6): [m.ball((t + s * .5 + s * -.045 * 1, -.105, .16 + k * .25), .017, '#8c8898', **g) for s in (1,)]; m.ball((t + .545, -.105, .16 + k * .25), .017, '#8c8898', **g)
    if i == 1:                       # pipes and a gauge
        m.bend([(-.28, -.12, .06), (-.28, -.12, .8), (-.24, -.12, .98), (-.05, -.12, 1.04), (.18, -.12, 1.06), (.26, -.12, 1.16), (.28, -.12, 1.5)], [.045, .045], '#a86840', **g); m.torus((-.28, -.12, .45), .05, .018, '#6c687a', **g); m.torus((.27, -.12, 1.3), .05, .018, '#6c687a', **g)
        m.ball((-.02, -.18, 1.04), (.10, .035, .10), '#f0e4c8', k=.003); m.torus((-.02, -.19, 1.04), .10, .018, GOLD, rot=(1.57, 0, 0), **g); m.limb((-.02, -.215, 1.04), (.03, -.215, 1.10), .009, .004, '#c03028', k=.002)
    elif i == 2:                     # the fire behind a grate
        O.append(boxes('f', [((0, .02, .5), (.26, .02, .30), '#ff5a18', dict(glow=1.))], soft(), 0)); v = Clay(); r = np.random.default_rng(3)
        for k in range(9): x = -.2 + k * .05; v.limb((x, -.02, .22), (x + r.normal() * .02, -.02, r.uniform(.4, .66)), .045, .005, ['#ffb038', '#ff8a20', '#ffd860'][k % 3], glow=1.4, k=.02)
        O.append(add_clay('v', v, 80, soft()))
        I += [((s * .27, -.09, .5), (.035, .05, .33), '#565262', g) for s in (-1, 1)] + [((0, -.09, z), (.305, .05, .035), '#565262', g) for z in (.2, .80)]
        for k in range(5): m.limb((-.18 + k * .09, -.09, .2), (-.18 + k * .09, -.09, .8), .015, .015, '#4a4652', **g)
        m.limb((-.24, -.09, .5), (.24, -.09, .5), .014, .014, '#4a4652', **g)
    elif i == 3:                     # wheels in the wall
        for cx, cz, R, n, c in ((-.10, .62, .24, 12, '#a87848'), (.21, .98, .15, 8, '#8c8898')):
            f = lambda p, cx=cx, cz=cz, R=R, n=n: np.maximum(np.abs(p[..., 1] + .11) - .03, np.hypot(p[..., 0] - cx, p[..., 2] - cz) - R - .03 * np.clip(np.cos(np.arctan2(p[..., 2] - cz, p[..., 0] - cx) * n) * 3, -1, 1)) * .8
            m.fn(f, (cx - R - .04, -.15, cz - R - .04), (cx + R + .04, -.07, cz + R + .04), c, k=.004, **g)
            m.torus((cx, -.14, cz), R * .72, .014, shade(c, 1.2), rot=(1.57, 0, 0), k=.004, **g)
            for a in range(5): q = a * T / 5; m.ball((cx + math.cos(q) * R * .45, -.14, cz + math.sin(q) * R * .45), (R * .17, .1, R * .17), '#2a1c20', op='cut', k=.006)
            m.ball((cx, -.15, cz), R * .2, GOLD, **g)
    if i in (0, 1):                  # the heat has got into some of the joints
        r = np.random.default_rng(i + 1); O.append(boxes('e', [((x, -.035, (j + 0) * WH / 11), (.09, .012, .012), '#ff6a20', dict(glow=.9)) for x, j in zip(r.uniform(-.38, .3, 5), r.integers(1, 6, 5))], soft(), 0))
    return crop([boxes('w', B, stone(), .014, .05, 3), boxes('i', I, shiny(), .01), add_clay('m', m, 180, shiny())] + O)


def deco_forge(i):
    m = Clay(); g = dict(metal=.65, rough=.38); r = np.random.default_rng(i)
    if i == 0:
        for k in range(26): a = r.uniform(0, T); q = r.random() ** .6 * .24; m.box((math.cos(a) * q, math.sin(a) * q * .7, max(.03, .16 - q * .6)), tuple(r.uniform(.03, .055, 3)), ['#2c2832', '#3a343c', '#ff6a20'][0 if k % 5 else 2], r=.01, rot=tuple(r.uniform(-1, 1, 3)), k=.003, glow=0 if k % 5 else 1.1, rough=.45)
    elif i == 1:
        for k, (x, y, a, c, h) in enumerate([(-.09, .04, .2, '#ff7a20', 1.), (.1, .02, -.25, '#74707e', 0), (.02, -.1, .05, '#74707e', 0)]): m.box((x, y, .04), (.12, .045, .04), c, r=.02, rot=(0, 0, a), glow=h, k=.002, **({} if h else g))
    elif i == 2:
        m.limb((-.2, .06, .03), (.12, -.05, .04), .018, .016, '#a87040'); m.box((.16, -.06, .06), (.045, .09, .05), '#74707e', r=.012, rot=(0, 0, -.33), **g)
        for s in (-1, 1): m.bend([(-.2, -.12 + s * .04, .03), (0, -.12 - s * .015, .035), (.12, -.14 + s * .03, .03), (.2, -.14 + s * .004, .03)], [.012, .015, .012], '#5a5664', **g)
    else:
        for cx, cy, R, z, c in ((-.07, .02, .15, .03, '#a87848'), (.13, -.04, .10, .06, '#7c7888')):
            m.fn(lambda p, cx=cx, cy=cy, R=R, z=z: np.maximum(np.abs(p[..., 2] - z) - .02, np.hypot(p[..., 0] - cx, p[..., 1] - cy) - R - .02 * np.clip(np.cos(np.arctan2(p[..., 1] - cy, p[..., 0] - cx) * 9) * 3, -1, 1)) * .8, (cx - R - .03, cy - R - .03, z - .03), (cx + R + .03, cy + R + .03, z + .03), c, k=.003, **g); m.ball((cx, cy, z + .02), (R * .35, R * .35, .1), '#2a1c20', op='cut', k=.005)
    return [add_clay('m', m, 130, shiny())]


# ------------------------------------------------------------------ dusk: obsidian with a violet vein
OBS = ['#2c2444', '#362c54', '#241e3a', '#40345f']


def wall_dusk(i):
    w, z0, z1 = .17, .48, .86; hole = i in (2, 3)
    B = courses([[.52, .48], [.36, .30, .34], [.42, .58], [.28, .40, .32]] + [[.52, .48]], OBS, var=.18, d=.07, gap=.006, extra=dict(rough=.22)) + [((0, .10, WH / 2), (1.5, .02, WH / 2), '#140f22')]
    B += tile([((0, -.08, WH - .05), (.502, .09, .055), '#54467a', dict(rough=.25)), ((0, -.10, WH - .125), (.502, .05, .018), '#7c68a8', dict(metal=.5, rough=.3)), ((0, -.08, .06), (.502, .08, .06), '#1e1830', dict(rough=.25))]); O, m = [], Clay()
    # the vein runs from tile to tile: it leaves on the right at the height where it came in on the left
    path = {0: [(-.5, .62), (-.32, .70), (-.2, .58), (0, .78), (.16, .72), (.3, .9), (.5, .62)], 1: [(-.5, .62), (-.36, .5), (-.1, .56), (.05, .42), (.2, .66), (.36, .56), (.5, .62)]}.get(i, [(-.5, .62), (-.38, .54), (-.27, .60)])
    v = Clay()
    def run(pts, r):
        for a, b in zip(pts, pts[1:]): v.limb((a[0], -.068, a[1]), (b[0], -.068, b[1]), r, r, '#a050ff', k=.006, glow=.9)
    run(path, .011)
    if hole: run([(.5, .62), (.36, .68), (.27, .60)], .011)
    else:
        for (x, z), (a, b) in zip(path[1:-1], [(.06, .2), (-.05, -.16), (.05, .24), (.07, -.18), (-.04, .2)]): run([(x, z), (x + a * .5 + .03, z + b * .5), (x + a, z + b)], .006)
    if hole: B += archstones(0, w, z0, z1, -.06, ['#5c4c84', '#4a3c70'], pointed=.14, n=9) + [((0, -.09, z0 - .03), (w + .11, .11, .035), '#6c5a98', dict(rough=.25))]
    if i == 2:                       # a window on the long night
        arched(m, 0, w, z0, z1, -.06, '#5c2cb0', pointed=.14, glow=.6); m.ball((0, -.09, .62), (.17, .02, .16), '#c060e0', op='paint', k=.12, glow=.8)
        m.ball((.03, -.09, .98), (.055, .02, .055), '#f8e8ff', op='paint', k=.006, glow=1.4); m.ball((.055, -.095, .995), (.045, .02, .045), '#6c34c0', op='paint', k=.006, glow=.6)
        m.limb((0, -.1, z0), (0, -.1, 1.12), .012, .012, '#2a2040'); m.limb((-w, -.1, .84), (0, -.1, .70), .010, .010, '#2a2040'); m.limb((w, -.1, .84), (0, -.1, .70), .010, .010, '#2a2040')
    elif i == 3:                     # a cold flame in a niche
        arched(m, 0, w, z0, z1, -.05, '#120c20', pointed=.14); m.ball((0, -.12, .55), (.09, .07, .03), '#7c68a8', metal=.5, rough=.3); m.limb((0, -.12, .5), (0, -.12, .55), .03, .05, '#7c68a8', metal=.5)
        m.ball((0, -.13, .64), (.05, .04, .08), '#9040f0', glow=1.6, k=.03); m.limb((0, -.13, .68), (.015, -.13, .84), .035, .004, '#a058ff', glow=1.5, k=.03); m.ball((0, -.17, .63), (.026, .03, .045), '#f0d8ff', glow=2, k=.01)
    O.append(add_clay('v', v, 190, soft()))
    if m.ops: O.append(add_clay('m', m, 130, shiny()))
    return crop([boxes('w', B, clay_mat('obs', noise=.16, noise_scale=6, bump=.12, bump_scale=9, spec=.8), .022, .04, 3)] + O)


def deco_dusk(i):
    if i == 0: return [facet('g', shards(8, 6, .17, .26, .055), ['#3a2c5c', '#54408a', '#2a2044', '#8c60e0'], 4, .1)]
    m = Clay(); r = np.random.default_rng(i)
    if i == 1:
        for k in range(7): a = -2.6 + k * .75; m.torus((math.cos(a) * .17, math.sin(a) * .12, .03), .045, .015, shade('#5c5478', .9 + .1 * (k % 3)), rot=(0 if k % 2 else 1.1, 0, a), metal=.6, rough=.35, sy=.75, k=.002)
    elif i == 2:                     # a clock that stopped
        m.ball((0, 0, .02), (.20, .15, .025), '#e4dcd0', k=.003); m.torus((0, 0, .03), .20, .022, '#7c68a8', sy=.78, metal=.6, rough=.3)
        for k in range(12): a = k * T / 12; m.limb((math.cos(a) * .15, math.sin(a) * .115, .046), (math.cos(a) * .17, math.sin(a) * .13, .046), .007, .007, '#2c2040', op='paint', k=.003)
        m.limb((0, 0, .05), (.02, .09, .05), .009, .006, '#2c2040'); m.limb((0, 0, .05), (.09, -.03, .05), .010, .007, '#2c2040'); pts = [(-.2, .02), (-.1, -.02), (-.05, -.08), (.03, -.14)]
        for a, b in zip(pts, pts[1:]): m.limb((*a, .045), (*b, .045), .006, .005, '#5c4a70', op='paint', k=.003)
    else:
        for x, y, h in ((-.08, .02, .10), (.05, .04, .17), (.02, -.07, .07)): m.limb((x, y, 0), (x, y, h), .036, .03, '#5c4a84'); m.ball((x, y, 0), (.07, .055, .02), '#4c3c70', k=.03); m.ball((x, y, h + .055), (.022, .022, .045), '#a058ff', glow=1.6, k=.01); m.ball((x, y - .015, h + .045), (.012, .014, .02), '#f0d8ff', glow=2, k=.004)
    return [add_clay('m', m, 130, shiny())]


# ------------------------------------------------------------------ glasshouse: iron ribs, panes, a jungle behind
def fronds(seed, n, L, cx=0., z=.3, cols=('#1c5c40', '#3c9054', '#8cc868'), y=.05, up=1.):
    """long leaves fanning from a point, for behind the glass"""
    r = np.random.default_rng(seed); P, N, C, S = [], [], [], []; K = [lin(rgb(c)) for c in cols]
    for i in range(n):
        a = -1.25 + 2.5 * (i + .5) / n + r.normal() * .1; l = L * r.uniform(.8, 1.1)
        for t in np.linspace(.05, 1, 16):
            x = cx + math.sin(a) * l * t; zz = z + (math.cos(a) * l * t + .15 * t - .55 * t * t * l) * up
            for s in (-1, 1): P.append((x + s * .03 * math.cos(a), y + r.normal() * .01, zz - s * .03 * math.sin(a))); N.append((s * .4 + r.normal() * .1, -1, .3)); q = min(1.99, t * 1.6 + r.normal() * .15 + .2); q = max(0, q); j = int(q); C.append(K[j] * (1 - q + j) + K[j + 1] * (q - j)); S.append(.15 * (1.15 - t * .7))
    return leaves('fr', np.array(P, np.float32), np.array(N, np.float32), np.array(S), np.array(C), seed, 'leaf', .2)


def wall_glasshouse(i):
    IR = '#3c5c58'; g = dict(metal=.45, rough=.4); O = []; m = Clay()
    B = courses([[.34, .33, .33], [.25, .5, .25]], ['#a8705c', '#985e50', '#b88068'], z0=0, z1=.26, d=.08, gap=.007) + tile([((0, -.06, .285), (.502, .11, .03), '#d0c4b0')])
    S = Clay(); S.box((0, .2, .9), (1.5, .02, .66), '#b8dcc8', r=.005, glow=.3); S.box((0, .19, 1.4), (1.5, .02, .3), '#d8ecd8', op='paint', k=.4, glow=.42)      # daylight in the mist
    O.append(add_clay('S', S, 60, clay_mat('mist', noise=.10, noise_scale=3, bump=0)))
    far = [('#5c9c80', '#7cb898', '#a0d0ac')] * 4
    for t in (-1, 0, 1): O.append(fronds(20, 5, .5, t + .1, .3, far[0], .15)); O.append(fronds(21, 5, .42, t - .45, .28, far[0], .15))
    if i == 0: O.append(fronds(1, 7, .62, -.1, .30)); O.append(fronds(2, 5, .4, .3, .28, ('#24603c', '#58a04c', '#b0d470')))
    if i == 1:
        O.append(fronds(3, 6, .5, .15, .28, ('#1c4c48', '#2c8070', '#70c0a0'))); r = np.random.default_rng(3); n = 230
        x = r.uniform(-.45, .45, n); zz = 1.5 - np.abs(r.normal(size=n)) * (.22 + .22 * np.sin(x * 9) ** 2); O.append(leaves('v', np.stack([x, np.full(n, .02), zz], 1), np.tile([0, -1, .3], (n, 1)), .10, lin(np.array([rgb(['#28603c', '#4c9448', '#94c45c'][q]) for q in r.integers(0, 3, n)])), 3, 'leaf', .4))
    if i == 2:                       # roses against the pane
        r = np.random.default_rng(5); n = 260; x = r.normal(size=n) * .2; O.append(leaves('b', np.stack([x, np.full(n, .03), .32 + np.abs(r.normal(size=n)) * .30], 1), np.tile([0, -1, .4], (n, 1)), .10, lin(np.array([rgb(['#1c4c34', '#3c7c44', '#78ac54'][q]) for q in r.integers(0, 3, n)])), 5, 'leaf', .5))
        for x, z, s in ((-.2, .62, 1.), (.06, .82, 1.2), (.24, .58, .9), (-.02, .48, .9), (-.13, .95, .8)):
            for k in range(13): a = k * 2.4; q = .022 * math.sqrt(k) * s; m.ball((x + math.cos(a) * q, -.01 - .004 * (13 - k), z + math.sin(a) * q), (.034 * s, .02, .032 * s), shade('#d83c58', .75 + .04 * k), k=.004)
    if i == 3: O.append(fronds(8, 9, .7, .05, .26, ('#205040', '#48986c', '#a8e0a0'))); [m.ball((x, .0, z), .042, '#f4a838', k=.003, rough=.35) for x, z in ((-.04, .50), (.08, .46), (.14, .55), (.02, .60))]
    # ribs, panes, and a hinged top light
    I = tile([((.5, -.04, .90), (.035, .05, .64), IR, g), ((0, -.04, 1.50), (.502, .07, .045), shade(IR, 1.15), g), ((0, -.04, .335), (.502, .04, .02), IR, g), ((0, -.035, 1.06), (.502, .025, .018), IR, g), ((0, -.035, .69), (.012, .02, .37), IR, g)])
    for t in (-1, 0, 1):
        for s in (-1, 1): m.bend([(t + s * .48, -.04, 1.06), (t + s * .40, -.04, 1.30), (t + s * .18, -.04, 1.42), (t, -.04, 1.45)], [.015, .015], IR, **g); m.torus((t + s * .39, -.045, 1.40), .042, .010, IR, rot=(1.57, 0, 0), **g)
        m.ball((t + .5, -.10, 1.06), .034, GOLD, metal=.6, rough=.3)
    gl = Clay()                      # light sliding over the glass
    for x, z, l in ((-.40, .74, .16), (-.34, .70, .10), (.12, .88, .13)): gl.limb((x, -.03, z), (x + l * .6, -.03, z + l), .010, .004, '#f4fffc', glow=.5)
    if i == 3:                       # a broken pane
        for a in range(5): q = a * T / 5 + .4; gl.limb((-.28, -.03, .88), (-.28 + math.cos(q) * .15, -.03, .88 + math.sin(q) * .14), .006, .003, '#ffffff', glow=.4)
    return crop([boxes('w', B, stone(), .014, .05, 3), boxes('i', I, shiny(), .008), add_clay('m', m, 200, shiny()), add_clay('gl', gl, 120, soft())] + O, 2.2)


def deco_glasshouse(i):
    m = Clay(); G = ('#1c5c34', '#4c9c48', '#a8d868')
    if i == 0:
        m.limb((0, 0, 0), (0, 0, .15), .075, .105, '#c0683c', k=.004); m.torus((0, 0, .15), .105, .02, '#d07c4c'); m.ball((0, 0, .15), (.09, .09, .015), '#4c3428', k=.003)
        return [add_clay('m', m, 90, soft()), weeds([(0, 0, .15)], 3, .2, True, 9, G)]
    if i == 1:                       # a watering can
        m.limb((0, 0, .02), (0, 0, .19), .10, .085, '#4c8c94', k=.006, metal=.3, rough=.35); m.bend([(-.08, 0, .06), (-.17, -.02, .14), (-.23, -.02, .23)], [.028, .018, .016], '#4c8c94', metal=.3, rough=.35); m.ball((-.24, -.025, .24), (.045, .04, .03), '#68a8ac', metal=.3); m.bend([(.07, 0, .2), (.19, 0, .22), (.17, 0, .08), (.09, 0, .05)], [.014, .014], '#3c747c', metal=.3); m.ball((0, 0, .19), (.07, .07, .015), '#1c343c', k=.003)
        return [add_clay('m', m, 110, shiny())]
    if i == 2:
        g = np.random.default_rng(6); n = 24; P = np.stack([g.normal(size=n) * .17, g.normal(size=n) * .10, g.uniform(.01, .03, n)], 1)
        return [leaves('l', P, np.tile([0, -.2, 1], (n, 1)), .11, lin(np.array([rgb(['#4c8c44', '#88b04c', '#c8b850', '#2c6c40'][q]) for q in g.integers(0, 4, n)])), 2, 'leaf', .35), weeds([(.12, .04, 0)], 6, .13, True, 5, G)]
    from cave import ferns
    return ferns(3, G, 9, .24, .22)


SETS = {'tower': (wall_tower, deco_tower), 'keep': (wall_keep, deco_keep), 'manor': (wall_manor, deco_manor), 'forge': (wall_forge, deco_forge), 'dusk': (wall_dusk, deco_dusk), 'glasshouse': (wall_glasshouse, deco_glasshouse)}

if __name__ == '__main__':
    for s in sys.argv[1].split(',') if len(sys.argv) > 1 else SETS:
        w, d = SETS[s]
        I = {f'wallstone_{s}_{i}': (lambda i=i: w(i)) for i in range(4)}; I.update({f'deco_{s}_{i}': (lambda i=i: d(i)) for i in range(4)})
        S = build(f'stone-{s}', I, sys.argv[2:])
        # side by side, as the game lays them
        W = [S[f'wallstone_{s}_{i}'] for i in (0, 2, 1, 0, 3, 1) if f'wallstone_{s}_{i}' in S]
        if len(W) == 6:
            h = max(p.c.shape[0] for p in W); im = np.zeros((h, 128 * 6 + 2, 3), np.float32)
            for k, p in enumerate(W): c = p.c; x = k * 128; w0 = min(c.shape[1], im.shape[1] - x); a = c[:, :w0, 3:]; o = im[h - c.shape[0]:, x:x + w0]; o[:] = o * (1 - a) + c[:, :w0, :3] * a
            cv2.imwrite(f'/tmp/rk/row-{s}.png', np.clip(im[..., ::-1] * 255, 0, 255).astype(np.uint8))
