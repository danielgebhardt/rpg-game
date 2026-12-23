"""worldmap atlas: peaks, small woods and the miniature places of the overworld. python worldmap.py [prefixes to redo]"""
import sys
from outdoor import *
from scipy.ndimage import gaussian_filter, zoom


def peak(seed, h=2.1, w=1.15, rock=('#4e4a5c', '#807a86', '#c2b2a4'), snow='#d6deee', line=.55, foot='#457a34', glass=False):
    """a carved height field: a main summit with ridges running down it, snow lying on the gentler high ground"""
    rng = np.random.default_rng(seed + 700)
    n = 84
    x, y = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij')
    j = rng.uniform(-.7, .7, (2, n, n)) / n
    x, y = x + j[0], y + j[1]
    warp = lambda k, sd, A: gaussian_filter(zoom(np.random.default_rng(sd).normal(size=(k, k)), n / k, order=1), 1) * A
    xw, yw = x + warp(9, seed + 8, .03), y + warp(9, seed + 9, .03)
    Z = np.full((n, n), -1.)
    side = 1 if rng.random() < .5 else -1
    tops = [(side * rng.uniform(-.05, .1), .05, 1.), (-side * rng.uniform(.36, .46), rng.uniform(-.1, .15), rng.uniform(.6, .72)), (side * rng.uniform(.4, .5), rng.uniform(-.05, .2), rng.uniform(.5, .62)),
            (side * rng.uniform(.1, .25), -.38, rng.uniform(.34, .46)), (-side * rng.uniform(.15, .3), -.42, rng.uniform(.26, .36))]
    for cx, cy, s in tops:
        P = np.full((n, n), 9.)
        k = 7
        for i in range(k):
            an = (i + rng.uniform(-.28, .28)) / k * 6.283
            d = (xw - cx) * math.cos(an) + (yw - cy) * math.sin(an)
            g = rng.uniform(1.0, 2.1)
            # a face that starts steep, then a ledge, then runs out
            led = rng.uniform(.18, .4)
            P = np.minimum(P, s - g * np.maximum(d, 0) + g * .55 * np.clip(d - led, 0, .16) + g * .28 * np.maximum(d - led - .16, 0))
        Z = np.maximum(Z, P)
    fall = np.clip((1 - np.hypot(x, y)) * 5, 0, 1)
    Z = Z * fall + np.minimum(Z, 0) * (1 - fall)
    Z = np.maximum(Z, -.05)
    nz = lambda k, sd: gaussian_filter(zoom(np.random.default_rng(sd).normal(size=(k, k)), n / k, order=1), .6)
    Z += (nz(24, seed) * .012 + np.abs(nz(40, seed + 1)) * -.012) * np.clip(Z * 5, 0, 1)
    Z = np.where(Z > .02, Z, 0) - .02
    X, Y, H = x * w, y * w * .7, Z * h
    gx, gy = np.gradient(gaussian_filter(H, .7), 2 * w / n, 2 * w * .7 / n)
    slope = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
    hh = Z / Z.max()
    C = ramp(rock, (.3 + .45 * hh + nz(26, seed + 3) * .1 + .1 * np.sin(hh * 34 + nz(8, seed + 7) * 1.5) * (hh > .12)).ravel()).reshape(n, n, 3)
    sn = np.clip((hh - line + nz(18, seed + 4) * .07) * 14 + (slope - .5) * 4, 0, 1) * (hh > line * .55)
    gr = np.clip((.13 - hh + nz(26, seed + 5) * .05) * 22, 0, 1)
    if foot is not None: C = C * (1 - gr[..., None]) + ramp([shade(foot, .7), foot, shade(foot, 1.25)], (.5 + nz(26, seed + 6) * .3).ravel()).reshape(n, n, 3) * gr[..., None]
    if snow: C = C * (1 - sn[..., None]) + lin(rgb(snow)) * sn[..., None]
    lit_ = np.clip(gx * .42 - .06 + gy * .1, -1, 1)[..., None]
    C = C * np.where(lit_ > 0, 1 + lit_ * np.array([.75, .62, .4]), 1 + lit_ * np.array([.85, .8, .6]))
    I = np.arange(n * n).reshape(n, n)
    keep = (Z[:-1, :-1] > -.015) | (Z[1:, 1:] > -.015) | (Z[:-1, 1:] > -.015) | (Z[1:, :-1] > -.015)
    F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1)[keep]
    o = add_mesh('peak', np.stack([X, Y, H], -1).reshape(-1, 3), F, C.reshape(-1, 3), .25 if glass else .8, .12 if glass else 0, 0, clay_mat('peak', noise=.05, noise_scale=7, bump=.3, bump_scale=22, spec=.8 if glass else .2), smooth=False)
    return [o]


def cottage(B, x, y, w, d, h, rng, wall='#ecd9b4', roof='#c0553a', turn=0., lit='#ffd070', tall=.8, chimney=True):
    """one little house as boxes: plaster, beams, two slopes of tiles, a door and lit windows"""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda a, b, z: (x + a * c - b * s, y + a * s + b * c, z)
    B.append((P(0, 0, h / 2), (w, d, h / 2), wall, (0, 0, turn)))
    for a in (-w, w): B.append((P(a, -d, h / 2), (.012, .012, h / 2), '#6a4430', (0, 0, turn)))
    B.append((P(0, -d - .004, h * .97), (w, .01, .012), '#6a4430', (0, 0, turn)))
    rh = d * tall; L = math.hypot(d + .04, rh); an = math.atan2(rh, d + .04)
    rows = 4
    for sd in (-1, 1):
        for i in range(rows):
            t = (i + .5) / rows
            B.append((P(0, sd * (d + .04) * (1 - t), h + rh * t + .01), (w + .045, L / rows / 2 + .008, .012), shade(roof, rng.uniform(.88, 1.14)), (-sd * an if False else sd * -an, 0, turn)))
    for sd in (-1, 1):
        for i in range(3):
            t = i / 3; B.append((P(sd * (w - .005), 0, h + rh * (t + .16)), (.008, d * (1 - t) * .86, rh / 6), wall, (0, 0, turn)))
    B.append((P(0, 0, h + rh + .015), (w + .05, .018, .014), shade(roof, .7), (0, 0, turn)))
    B.append((P(-w * .1, -d - .008, h * .36), (.032, .008, h * .36), '#7a4a2c', (0, 0, turn)))
    for a in (-w * .62, w * .55): B.append((P(a, -d - .008, h * .55), (.028, .008, .035), lit, (0, 0, turn), {'glow': .55}))
    if chimney: B.append((P(w * .5, d * .35, h + rh), (.03, .03, .1), '#8a8490', (0, 0, turn)))


def grass_mound(r=(.7, .5, .06), col='#5a9a3c'):
    m = Clay(); m.ball((0, 0, 0), r, col, k=.05); return add_clay('mound', m, 70)


def minitrees(P, seed=0, cols=None, k=.2):
    rng = np.random.default_rng(seed)
    bl = []
    m = Clay()
    for x, y in P:
        s = k * rng.uniform(.8, 1.2)
        bl += [((x, y, s * 1.25), s * .62), ((x - s * .3, y, s * .95), s * .45), ((x + s * .32, y - .02, s * .95), s * .45)]
        m.limb((x, y, 0), (x, y, s), s * .14, s * .1, '#6a4836', k=.002)
    return [add_clay('mt', m, 90)] + crown(bl, 500 * len(P), rng, cols or GREENS[seed % 5], .036, seed)


def town(roof='#c0553a', wall='#ecd9b4', seed=1, ground='#6aa040', trees=None, tower=True):
    rng = np.random.default_rng(seed)
    B = []
    for x, y, w, d, h, t in ((-.42, .16, .16, .12, .2, .25), (.4, .2, .17, .12, .22, -.2), (0, .3, .19, .13, .28, 0), (-.28, -.16, .16, .11, .19, -.12), (.3, -.14, .17, .115, .2, .15), (-.62, -.05, .11, .09, .16, .4), (.64, -.02, .11, .09, .17, -.4)):
        cottage(B, x, y, w, d, h, rng, wall, shade(roof, rng.uniform(.88, 1.15)), t)
    if tower:
        B += [((.02, .06, .32), (.085, .085, .32), '#c8c0b8'), ((.02, .06, .66), (.1, .1, .02), '#8a8490'), ((.02, -.03, .55), (.03, .008, .045), '#ffd070', {'glow': .7})]
    o = [grass_mound((.88, .56, .05), ground), boxes('h', B, None, .006, .02)]
    if tower:
        m = Clay(); m.skirt(.68, 1.0, .13, .005, roof, sy=1, c=(.02, .06)); m.ball((.02, .06, 1.02), .025, GOLD, metal=.7); o.append(add_clay('sp', m, 60))
    m = Clay(); m.bend([(.05, -.6, .02), (.0, -.3, .05), (.03, -.05, .055)], [.06, .05, .04], '#d8b88a', k=.03, flat=(2, .25)); o.append(add_clay('p', m, 60))
    return o + (trees or (lambda: minitrees([(-.74, .2), (.76, .22), (-.08, -.3), (.58, -.3)], 1, k=.17)))()


def cave_icon(rockc=S1, moss='#6a9a3c', inside='#120e1c', glow='#50e8c0'):
    m = Clay()
    rng = np.random.default_rng(5)
    for x, y, r, z in ((0, .22, .5, .4), (-.38, .12, .32, .28), (.4, .14, .32, .3), (-.1, .3, .36, .62), (.2, .28, .3, .58)):
        m.box((x, y, z * .6), (r * .8, r * .6, z * .75), shade(rockc, rng.uniform(.88, 1.1)), r=.05, rot=(0, 0, rng.uniform(-.6, .6)), k=.07)
    m.ball((0, -.1, .14), (.21, .4, .3), inside, k=.04, op='cut', rough=1)
    o = [add_clay('c', m, 130, stone(), bump=.014, bump_scale=8)]
    g = Clay(); g.ball((-.12, -.22, .06), (.025, .025, .02), glow, glow=1.2, k=.002); g.ball((.15, -.2, .09), (.02, .02, .016), glow, glow=1.2, k=.002); g.ball((.1, -.26, .04), (.03, .03, .022), glow, glow=1.2, k=.002)
    o.append(add_clay('g', g, 90))
    rng = np.random.default_rng(2)
    if moss: o += crown([((-.4, .0, .42), .13), ((.34, .06, .5), .14), ((-.08, .2, .85), .15), ((.1, .2, .84), .1)], 900, rng, GREENS[0], .045, 2, heart=False)
    return o


def round_tower(m, x, y, r, h, col, roof, rh=.4, lit=True, k=.004):
    m.limb((x, y, 0), (x, y, h), r * 1.12, r * .94, col, k=k)
    m.torus((x, y, h), r * 1.0, .022, shade(col, 1.12), k=.004)
    if rh: m.skirt(h, h + rh, r * 1.28, .006, roof, sy=1, c=(x, y), k=.004)
    if lit:
        for z in np.arange(.22, h - .05, .27): m.box((x + math.sin(z * 9) * r * .35, y - r, z), (.022, .05, .045), '#ffd070', op='paint', k=.005, glow=.9)


def tower_icon():
    m = Clay()
    m.ball((0, 0, 0), (.62, .46, .24), '#7a9a50', k=.06); m.box((-.3, -.1, .1), (.18, .14, .12), S3, r=.05, k=.05); m.box((.33, 0, .12), (.18, .15, .14), S1, r=.05, k=.05)
    round_tower(m, 0, 0, .2, 1.55, '#b0a8b4', '#4a6a9a', .42)
    for z in (.55, 1.05): m.torus((0, 0, z), .205, .02, S2, k=.004)
    round_tower(m, .24, .03, .085, .95, '#a49cac', '#4a6a9a', .24, False)
    f = Clay(); f.limb((0, 0, 1.95), (0, 0, 2.18), .008, .008, W3, k=.002); f.bend([(0, 0, 2.13), (.12, 0, 2.11), (.22, 0, 2.14)], [.035, .03, .01], '#e85a4a', k=.004, flat=(1, .3))
    return [add_clay('t', m, 200, stone(), bump=.004), add_clay('f', f, 80)]


def castle():
    m = Clay(); c, r = '#4c4664', '#2a2244'
    m.ball((0, .05, 0), (1.0, .66, .3), '#3c3440', k=.1)
    m.box((0, .1, .5), (.5, .3, .45), c, r=.02, k=.01); m.box((0, .15, .95), (.28, .2, .35), shade(c, 1.1), r=.02, k=.01)
    for x, y, q, h, rh in ((-.55, -.12, .13, .95, .45), (.55, -.12, .13, .95, .45), (-.3, .3, .11, 1.35, .5), (.32, .3, .11, 1.25, .5), (0, .18, .15, 1.7, .7), (-.2, -.24, .08, .75, .3), (.2, -.24, .08, .75, .3)):
        round_tower(m, x, y, q, h, shade(c, .92 + q), r, rh, True)
    m.box((0, -.24, .25), (.09, .12, .2), '#120a18', r=.05, op='paint', k=.01); m.box((0, -.22, .25), (.05, .12, .12), '#c060ff', r=.04, op='paint', k=.03, glow=.6)
    return [add_clay('c', m, 210, stone(), bump=.004)]


def lighthouse_icon():
    m = Clay()
    for i, (x, y, r) in enumerate(((0, 0, .4), (-.32, .05, .25), (.3, -.04, .28), (.08, -.2, .25))): m.box((x, y, .06), (r, r * .75, .13), shade(S3, .9 + i * .08), r=.07, rot=(0, 0, i), k=.06)
    m.limb((0, 0, .1), (0, 0, 1.2), .19, .125, '#f2ece0', k=.02)
    for z in (.42, .84): m.fn((lambda z: lambda p: np.abs(p[..., 2] - z) - .085)(z), (-.3, -.3, z - .1), (.3, .3, z + .1), '#d8503c', op='paint', k=.008)
    m.torus((0, 0, 1.2), .15, .025, S3, k=.004); m.limb((0, 0, 1.22), (0, 0, 1.36), .09, .09, '#ffdf80', k=.004, glow=1.1); m.skirt(1.38, 1.56, .14, .01, '#b8402e', sy=1, k=.004); m.ball((0, 0, 1.57), .02, GOLD)
    return [add_clay('l', m, 180, None, bump=.004)]


def forge_icon():
    o = peak(4, 1.5, .95, ('#2c2230', '#5a4450', '#a07868'), None, .5, None)
    m = Clay(); m.box((0, -.42, .2), (.2, .12, .22), '#6a4a48', r=.02); m.box((0, -.5, .17), (.09, .1, .12), '#ff8030', r=.05, op='paint', k=.01, glow=1.2)
    round_tower(m, .28, -.36, .07, .62, '#6a4a48', '#3a2830', 0, False); round_tower(m, -.28, -.36, .06, .5, '#6a4a48', '#3a2830', 0, False); m.ball((.28, -.36, .64), (.05, .05, .03), '#ff9a40', glow=1.2)
    return o + [add_clay('f', m, 110)]


def crater_icon():
    m = Clay(); m.skirt(0, .55, .85, .42, '#5a4048', folds=9, depth=.05, sy=.75); m.ball((0, 0, .58), (.36, .28, .22), '#1c1018', op='cut', k=.05); m.ball((0, 0, .4), (.3, .23, .05), '#ff7a28', glow=1.1, k=.02)
    return [add_clay('c', m, 120, stone(), bump=.012)]


ASH, MOOR = ('#2c1c22', '#5c4242', '#9a7466'), ('#33304a', '#625a74', '#a094a4')
KILN = ['#123a5a', '#2a7a98', '#60c8c8', '#b8f4e0', '#ffffff']
WL = {
    **{f'mountain_{i}': (lambda i=i: peak(i, [2.2, 1.9, 2.4, 2.0][i], [1.15, 1.2, 1.1, 1.25][i])) for i in range(4)},
    **{f'forest_{i}': (lambda i=i: oak(i, h=[1.05, .95, 1.1][i], w=[.85, .9, .8][i], leafsize=.09, n=7000)) for i in range(3)},
    'forest_3': lambda: pine(0, n=5500), 'forest_4': lambda: pine(1, h=2.2, n=5500), 'forest_5': lambda: oak(4, h=1.0, w=.86, leafsize=.09, n=7000),
    'town': town, 'hamlet': lambda: town('#8a5a4a', '#d8b898', 3, '#6a5450', lambda: [], False), 'caveIcon': cave_icon, 'towerIcon': tower_icon, 'castle': castle,
    'lighthouseIcon': lighthouse_icon, 'woodIcon': lambda: minitrees([(-.45, .1), (-.15, .22), (.2, .2), (.5, .08), (-.3, -.12), (.05, -.05), (.34, -.14)], 0, k=.36),
    'forgeIcon': forge_icon, 'craterIcon': crater_icon, 'quietIcon': lambda: crystal('#9ad0ff', k=.9, seed=5), 'coveIcon': lambda: cave_icon('#a89a90', None, '#0e1c2c', '#ffd070'), 'mirrorIcon': lambda: crystal('#c0a8ff', '#ffffff', 9, 1.0, .35),
    **{f'ashpeak_{i}': (lambda i=i: peak(10 + i, [2.0, 2.3][i], 1.15, ASH, None, .5, '#4a3a3a')) for i in range(2)},
    **{f'moorpeak_{i}': (lambda i=i: peak(20 + i, [1.8, 2.1][i], 1.2, MOOR, '#c8c4dc', .78, '#6a6248')) for i in range(2)},
    **{f'glasspeak_{i}': (lambda i=i: crystal(['#48b8d8', '#a07ae0'][i], '#f0ffff', 30 + i, 1.7, .22)) for i in range(2)},
    **{f'moorwood_{i}': (lambda i=i: [lambda: pine(1, ['#1c1c30', '#3a3450', '#5c5470', '#8c8098', '#c0b0b8'], n=5500), lambda: oak(2, ['#2a2438', '#4c4058', '#7a6474', '#b08c84', '#dcc0a0'], h=1.05, leafsize=.09, n=7000), lambda: bare(6, '#4a4454', h=1.6)][i]()) for i in range(3)},
    **{f'glasswood_{i}': (lambda i=i: [lambda: pine(0, KILN, n=5500), lambda: oak(1, ['#4a2a6a', '#9a5aa8', '#f08ab0', '#ffc8b8', '#fff6d8'], h=1.05, bark='#7a6880', leafsize=.09, n=7000)][i]()) for i in range(2)},
    'blackglass': lambda: crystal('#2a2040', '#a080e0', 40, 1.2, .06), 'ship': lambda: ship(),
}


def ship():
    m = Clay()
    hull = lambda s: (lambda p: (np.sqrt((p[..., 0] / (.72 * s)) ** 2 + (p[..., 1] / (.26 * s)) ** 2 + ((p[..., 2] - .38) / (.36 * s)) ** 2) - 1) * .25 * s)
    m.fn(hull(1), (-.75, -.3, 0), (.75, .3, .75), '#8a4e30', k=.004); m.box((0, 0, .62), (.9, .5, .23), '#c49460', op='cut', k=.008, r=0)
    m.fn(lambda p: np.abs(p[..., 2] - .3) - .022, (-.8, -.36, .27), (.8, .36, .33), GOLD, op='paint', k=.006)
    m.box((-.5, 0, .45), (.17, .19, .1), '#8a4e30', r=.02, k=.02); m.box((-.5, -.2, .46), (.1, .03, .03), '#ffd070', op='paint', k=.006, glow=.8); m.limb((.6, 0, .4), (.95, 0, .56), .022, .012, W4, k=.01)
    for x, h in ((-.12, 1.6), (.3, 1.4)): m.limb((x, 0, .3), (x, 0, h), .022, .015, W1, k=.004)
    s = Clay()
    for x, z, a, b in ((-.08, 1.02, .3, .36), (.34, .96, .25, .3)):
        s.fn((lambda x, z, a, b: lambda p: np.maximum(np.maximum(np.abs(p[..., 0] - x - .16 * (1 - ((p[..., 2] - z) / b) ** 2) + .1) - .014, np.abs(p[..., 2] - z) - b), np.abs(p[..., 1]) - a * (1.1 - (p[..., 2] - z) * .5)) * .6)(x, z, a, b), (x - .2, -.45, z - b), (x + .2, .45, z + b), '#fbf2dc', k=.004)
    s.torus((.2, 0, 1.0), .09, .02, '#e8a040', rot=(0, 1.57, 0), op='paint', k=.01)
    f = Clay(); f.bend([(-.12, 0, 1.6), (-.26, 0, 1.63), (-.38, 0, 1.58)], [.04, .03, .01], '#e85a4a', k=.004, flat=(1, .3))
    o = [add_clay('h', m, 170, wood()), add_clay('s', s, 130), add_clay('f', f, 60)]
    for q in o: q.rotation_euler[2] = .3 * -1
    return o


if __name__ == '__main__':
    import re
    S = run('worldmap', WL, sys.argv[1:], kw=lambda n: {'stroke': 2.4, 'contrast': 1.22, 'sat': 1.1, 'broken': .012, 'edge': .35, 'temp': .07} if re.match('mount|ashp|moorp|forgeI|crater', n) else {'s': 96, 'stroke': 2.4} if re.match('forest|moorwood|glasswood', n) else {'stroke': 2.4, 'edge': .35, 'broken': .025, 'grow': 1.4 if re.match('town|hamlet|cave|cove|wood|tower|light|quiet|mirror|ship', n) else 1})
    sheet(S, '/tmp/world.png', cols=9)
