"""worldmap atlas: peaks, small woods and the miniature places of the overworld. python worldmap.py [prefixes to redo]"""
import re, sys
from outdoor import *
from scipy.ndimage import gaussian_filter, zoom


def peak(seed, h=2.1, w=1.15, rock=('#4e4a5c', '#807a86', '#c2b2a4'), snow='#d6deee', line=.55, foot='#5c8a48', glass=False):
    """a carved height field: a main summit with ridges running down it, snow lying on the gentler high ground"""
    rng = np.random.default_rng(seed + 700)
    n = 84 if snow == '#d6deee' else 170
    x, y = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij')
    j = rng.uniform(-.7, .7, (2, n, n)) / n * (snow == '#d6deee')      # the jitter roughens the flat-shaded peaks only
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
    if snow == '#d6deee': nz = lambda k, sd: gaussian_filter(zoom(np.random.default_rng(sd).normal(size=(k, k)), n / k, order=1), .6)
    else:               # filtered white noise: a noise on a lattice shows as a weave on plain rock
        def nz(k, sd):
            q = gaussian_filter(np.random.default_rng(sd).normal(size=(n, n)), n / k * .5); return q / q.std() * .62
    Z += (nz(24, seed) * .012 + np.abs(nz(40, seed + 1)) * -.012) * np.clip(Z * 5, 0, 1)
    Z = np.where(Z > .02, Z, 0) - .02
    X, Y, H = x * w, y * w * .7, Z * h
    gx, gy = np.gradient(gaussian_filter(H, .7 if n == 84 else 2.5), 2 * w / n, 2 * w * .7 / n)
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
    o = add_mesh('peak', np.stack([X, Y, H], -1).reshape(-1, 3), F, C.reshape(-1, 3), .25 if glass else .8, .12 if glass else 0, 0, clay_mat('peak', noise=.05, noise_scale=7, bump=.3, bump_scale=22, spec=.8 if glass else .2), smooth=snow != '#d6deee')
    return [o]


MEADOW = '#6d8a4e'          # what the grass of the ground page averages to


def cottage(B, x, y, w, d, h, rng, wall='#e8d8b8', roof='#b85c44', turn=0., lit='#ffd88a', tall=1.0, chimney=True, gable=False):
    """one little house as boxes: a stone foot, plaster, beams, tiled slopes, a door and lit windows; gable = turned end on"""
    if gable: turn += math.pi / 2
    c, s = math.cos(turn), math.sin(turn)
    P = lambda a, b, z: (x + a * c - b * s, y + a * s + b * c, z)
    R = (0, 0, turn)
    beam = '#6e4c3a'
    B.append((P(0, 0, h / 2), (w, d, h / 2), wall, R)); B.append((P(0, 0, .02), (w + .012, d + .012, .03), '#a09a98', R))
    for a in (-w, w):
        for b in (-d, d): B.append((P(a, b, h / 2), (.012, .012, h / 2), beam, R))
    for b in (-d - .003, d + .003): B.append((P(0, b, h * .97), (w, .01, .012), beam, R))
    rh = d * tall; L = math.hypot(d + .05, rh); an = math.atan2(rh, d + .05)
    rows = 4
    for sd in (-1, 1):
        for i in range(rows):
            t = (i + .5) / rows
            for j in range(4):
                B.append((P((j - 1.5) * (w + .05) / 2, sd * (d + .05) * (1 - t), h + rh * t + .012), ((w + .05) / 4, L / rows / 2 + .009, .012), shade(roof, rng.uniform(.86, 1.16)), (sd * -an, 0, turn)))
    for sd in (-1, 1):
        for i in range(4):
            t = i / 4; B.append((P(sd * (w - .005), 0, h + rh * (t + .12)), (.008, d * (1 - t) * .9, rh / 8 + .004), wall, R))
        B.append((P(sd * (w + .004), 0, h * 1.0), (.008, d, .012), beam, R)); B.append((P(sd * (w + .004), 0, h + rh * .4), (.008, .01, rh * .4), beam, R))
    B.append((P(0, 0, h + rh + .018), (w + .055, .016, .014), shade(roof, .74), R))
    G = {'glow': .5}
    if gable:
        sd = -1 if s > 0 else 1
        B.append((P(sd * (w + .008), 0, h * .33), (.008, .03, h * .33), '#7a4e34', R))
        B.append((P(sd * (w + .008), 0, h + rh * .32), (.008, .024, .03), lit, R, G))
        for b in (-d * .6, d * .6): B.append((P(sd * (w + .008), b, h * .55), (.008, .02, .034), lit, R, G))
    else:
        B.append((P(-w * .1, -d - .008, h * .33), (.03, .008, h * .33), '#7a4e34', R))
        for a in (-w * .62, w * .30, w * .70):
            B.append((P(a, -d - .006, h * .56), (.032, .006, .044), beam, R)); B.append((P(a, -d - .012, h * .56), (.022, .006, .033), lit, R, G))
    if chimney:
        B.append((P(w * .5, d * .3, h + rh * .95), (.028, .028, .11), '#a8a09c', R)); B.append((P(w * .5, d * .3, h + rh * .95 + .115), (.035, .035, .012), '#8a8488', R))





def grass_mound(r=(.95, .66, .03), col=MEADOW):
    m = Clay(); m.ball((0, 0, 0), r, col, k=.05); return add_clay('mound', m, 80, clay_mat('sod', noise=.06, noise_scale=6, bump=.15, bump_scale=30, spec=.05))


def minitrees(P, seed=0, cols=None, k=.2):
    o = []
    m = Clay()
    for i, (x, y) in enumerate(P):
        s = k * (1 + .2 * math.sin(i * 2.7 + seed))
        o += clump(x, y, s * .85, seed + i, cols, z=s * .62, n=int(500 + 2200 * k), size=.026 + .06 * k)
        m.limb((x, y, 0), (x, y, s), s * .13, s * .1, '#6e5242', k=.002)
    return [add_clay('mt', m, 90)] + o


def town(roof='#b85c44', wall='#e8d8b8', seed=1, ground=MEADOW, trees=None, tower=True, soil='#bf9c70', leaf=None):
    rng = np.random.default_rng(seed)
    B = []
    for x, y, w, d, h, t, g in ((-.50, .26, .15, .11, .21, .18, 0), (.46, .27, .16, .11, .21, -.15, 0), (-.20, .40, .15, .11, .22, 0, 0), (.20, .42, .13, .11, .23, .05, 1), (-.33, -.02, .13, .11, .22, -.06, 1), (.40, -.02, .17, .115, .22, .10, 0),
                                (-.68, .02, .12, .10, .18, .32, 0), (-.46, -.30, .15, .10, .19, -.12, 0), (.34, -.32, .13, .10, .20, .06, 1), (.70, .0, .10, .09, .18, -.3, 0)):
        cottage(B, x, y, w, d, h, rng, shade(wall, rng.uniform(.95, 1.05)), shade(roof, rng.uniform(.86, 1.16)), t, gable=bool(g))
    o = [grass_mound(col=ground)]
    m = Clay()
    if tower:           # the chapel with its bell tower stands over the square
        B += [((0, .12, .34), (.09, .09, .34), '#cfc6ba'), ((0, .12, .69), (.108, .108, .018), '#a49c98'), ((0, .024, .56), (.032, .008, .055), '#5a4038'), ((0, .018, .56), (.022, .008, .044), '#ffd88a', {'glow': .6}), ((0, .024, .30), (.018, .008, .05), '#ffd88a', {'glow': .5}), ((0, .024, .09), (.035, .008, .08), '#7a4e34')]
        for a in (-.09, .09): B.append(((a, .03, .34), (.016, .016, .34), '#b4aca4'))
        m.skirt(.70, 1.14, .15, .004, shade(roof, .92), sy=1, c=(0, .12)); m.ball((0, .12, 1.15), .024, GOLD, metal=.7)
    else:
        m.skirt(0, .16, .10, .09, '#8a8488', sy=1, c=(0, .05)); m.ball((0, .05, .17), (.07, .07, .03), '#2a2a38', k=.004)
    o.append(boxes('h', B, None, .005, .02))
    # a trodden square and lane, garden fences, a well
    m.bend([(.03, -.70, .015), (-.04, -.44, .022), (.03, -.2, .026), (.0, -.02, .026)], [.060, .058, .075, .12], soil, k=.05, flat=(2, .2))
    for x0, x1, y in ((-.78, -.62, -.24), (.56, .78, -.24)):
        for i in range(5): m.limb((x0 + (x1 - x0) * i / 4, y, 0), (x0 + (x1 - x0) * i / 4, y, .085), .010, .009, W4, k=.002)
        m.limb((x0, y, .055), (x1, y, .055), .007, .007, W4, k=.002)
    if tower: m.skirt(0, .09, .055, .055, '#b4aca8', sy=1, c=(.13, -.16), k=.004); m.ball((.13, -.16, .095), (.042, .042, .012), '#4c88a4', op='paint', k=.004)
    o.append(add_clay('sq', m, 200))
    if trees is None:
        o += minitrees([(-.82, .20), (.80, .22), (.02, .60), (-.14, -.34), (.60, -.30)], 1, leaf, k=.20)
        for i, (x, y) in enumerate(((-.62, -.34), (.16, -.36), (-.28, .20), (.62, .16), (-.86, -.06), (.88, -.04))): o += clump(x, y, .075, i + 3, leaf, n=300, size=.03)
        rng = np.random.default_rng(4)
        P = np.stack([rng.uniform(-.8, .8, 26), rng.uniform(-.5, -.36, 26), np.full(26, .04)], 1)
        o += blossoms(P, ['#f0e8dc', '#e8a0a8', '#ecc868'], .026, 4)
    else: o += trees()
    return o


def cave_icon(rockc=S1, moss='#7e9c54', inside='#1a1626', glow='#58d8bc', ground=MEADOW):
    """split crags leaning round a dark mouth, a timber frame and a lit lantern to say someone goes in"""
    rng = np.random.default_rng(5)
    m = Clay()

    def crag(c, r, k=.02):
        c, r = np.array(c, np.float32), np.array(r, np.float32)
        n = rng.normal(size=(13, 3)); n[:, 2] = np.abs(n[:, 2]) * .7; n /= np.linalg.norm(n, axis=1, keepdims=True); n = n.astype(np.float32)
        d = rng.uniform(.68, .95, 13).astype(np.float32)
        m.fn(lambda p: ((((p - c) / r) @ n.T) - d).max(-1) * float(r.min()) * .85, c - r * 1.5, c + r * 1.5, shade(rockc, rng.uniform(.88, 1.12)), k=k)
    for c, r in (((0, .30, .30), (.50, .34, .82)), ((-.36, .16, .16), (.32, .28, .52)), ((.38, .18, .18), (.32, .28, .60)), ((-.20, .34, .44), (.28, .26, .66)), ((.24, .34, .36), (.28, .24, .72)),
                 ((-.60, .04, .06), (.20, .18, .26)), ((.62, .02, .05), (.20, .18, .30)), ((-.30, -.10, .02), (.14, .12, .22)), ((.32, -.10, .02), (.14, .12, .20)), ((0, .10, .56), (.30, .20, .20))): crag(c, r)
    m.box((0, 0, -.5), (2, 2, .5), rockc, r=0, op='cut', k=.01)
    m.fn(lambda p: np.maximum(np.hypot(p[..., 0] / .20, np.maximum(p[..., 2] - .18, 0) / .26) - 1, np.abs(p[..., 1] + .1) / .34 - 1) * .18, (-.24, -.46, -.05), (.24, .26, .50), inside, k=.02, op='cut', rough=1)
    # paint by height and slope: warm lit tops, cool feet
    c = add_clay('c', m, 150, stone(), bump=.004, bump_scale=12)
    at_ = c.data.attributes['Col']; N = len(c.data.vertices)
    col = np.empty(N * 4, np.float32); at_.data.foreach_get('color', col); col = col.reshape(-1, 4)
    co = np.empty(N * 3, np.float32); c.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    no = np.empty(N * 3, np.float32); c.data.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
    if no[co[:, 2].argmax(), 2] < 0: no = -no
    dark = (np.abs(co[:, 0]) < .20) & (co[:, 2] < .40) & (co[:, 1] > -.12) & (co[:, 1] < .26)
    l = np.clip(no @ SUN, -.3, 1)[:, None]
    col[:, :3] *= np.where(l > .2, 1 + (l - .2) * np.array([.42, .32, .12]), 1 + (l - .2) * np.array([.7, .6, .3]))
    if moss:
        k = np.clip((no[:, 2] - .72) * 5 + np.sin(co[:, 0] * 13) * np.sin(co[:, 1] * 11 + 1) * .7 - .2, 0, 1)[:, None] * .85
        col[:, :3] = col[:, :3] * (1 - k) + ramp([shade(moss, .7), moss, shade(moss, 1.15)], .5 + np.sin(co[:, 0] * 31) * .3) * k
    col[dark, :3] = lin(rgb(inside))
    at_.data.foreach_set('color', col.ravel())
    o = ([grass_mound((.86, .52, .02), ground)] if ground else []) + [c]
    B = [((-.175, -.20, .17), (.024, .024, .18), W1, (0, .05, 0)), ((.175, -.20, .17), (.024, .024, .18), W1, (0, -.05, 0)), ((0, -.20, .355), (.225, .028, .026), W2, (0, .02, 0))]
    o.append(boxes('f', B, wood(), .008, .03))
    h = Clay(); h.box((0, .0, .02), (.19, .20, .014), inside, r=.005, rough=1); h.box((0, .16, .2), (.24, .02, .22), inside, r=.005, k=.002, rough=1); o.append(add_clay('dark', h, 60, clay_mat('ink', noise=0, bump=0, spec=0)))
    g = Clay(); g.box((.235, -.24, .25), (.026, .026, .035), '#ffc868', r=.01, glow=.9); g.box((.235, -.24, .292), (.032, .032, .008), IRON, k=.002); g.limb((.21, -.22, .33), (.235, -.24, .30), .006, .006, IRON, k=.002)
    for x, y, r in ((-.09, -.10, .020), (.07, -.02, .024), (.02, .08, .018)): g.ball((x, y, .03), (r, r, r * .8), glow, glow=.9, k=.002)
    o.append(add_clay('g', g, 130))
    if moss:
        for i, (x, y, r, z) in enumerate(((-.52, -.12, .11, 0), (.54, -.12, .10, 0), (-.34, .10, .10, .50), (.36, .16, .09, .58))): o += clump(x, y, r, i, None, z=z, n=420, size=.036)
    return o


def round_tower(m, x, y, r, h, col, roof, rh=.4, lit=True, k=.004, crown_=False):
    m.limb((x, y, 0), (x, y, h), r * 1.14, r * .94, col, k=k)
    m.torus((x, y, h), r * 1.02, .022, shade(col, 1.10), k=.004)
    if crown_:
        for a in np.arange(9) * .698: m.box((x + math.cos(a) * r, y + math.sin(a) * r, h + .045), (.024, .024, .035), shade(col, 1.08), r=.006, rot=(0, 0, a), k=.003)
    if rh: m.skirt(h + .01, h + rh, r * 1.30, .005, roof, sy=1, c=(x, y), k=.004); m.torus((x, y, h + .015), r * 1.28, .012, shade(roof, .8), k=.003)
    if lit:
        for z in np.arange(.22, h - .05, .30): m.box((x + math.sin(z * 9) * r * .32, y - r, z), (.018, .06, .042), '#ffd88a', op='paint', k=.004, glow=.75)


def tower_icon(ground=MEADOW):
    c, rf = '#bcb4b4', '#56779e'
    m = Clay()
    round_tower(m, 0, .08, .21, 1.50, c, rf, .58)
    for z in (.50, 1.0): m.torus((0, .08, z), .222 - z * .012, .018, shade(c, 1.12), k=.004)
    round_tower(m, .235, .02, .09, .98, shade(c, .95), rf, .32, False); round_tower(m, -.21, .16, .075, .72, shade(c, .92), rf, .26, False)
    m.torus((0, .08, 1.24), .27, .020, W2, k=.003)      # a gallery round the top
    for a in np.arange(12) * .5236: m.limb((math.cos(a) * .27, .08 + math.sin(a) * .27, 1.24), (math.cos(a) * .27, .08 + math.sin(a) * .27, 1.33), .008, .008, W4, k=.002)
    m.torus((0, .08, 1.33), .27, .008, W4, k=.002)
    m.box((0, -.145, .12), (.065, .04, .12), '#7a4e34', r=.03, k=.004); m.torus((0, -.175, .16), .072, .018, S2, rot=(1.571, 0, 0), k=.004)
    for i in range(3): m.box((0, -.22 - i * .055, .035 - i * .012), (.10 + i * .02, .035, .02), S2, r=.006, k=.003)
    B = []; rng = np.random.default_rng(3)
    cottage(B, .46, -.04, .13, .10, .18, rng, '#d8ccb8', rf, -.2)
    f = Clay(); f.limb((0, .08, 2.06), (0, .08, 2.26), .008, .008, W3, k=.002); f.bend([(0, .08, 2.22), (.12, .08, 2.19), (.24, .08, 2.23)], [.036, .03, .008], '#cc6050', k=.004, flat=(1, .3))
    o = [grass_mound((.80, .50, .02), ground), add_clay('t', m, 230, stone(), bump=.004), add_clay('f', f, 80), boxes('b', B, None, .005, .02)]
    P = []
    rng = np.random.default_rng(8)
    for i in range(170): a = rng.uniform(3.3, 5.3); z = rng.random() ** 1.5 * 1.0; P.append((math.cos(a) * .235, .08 + math.sin(a) * .235, z) if a < 4.4 else (math.cos(a) * .235, .08 + math.sin(a) * .235, z * .4))
    P = np.array(P); o.append(leaves('ivy', P.astype(np.float32), (P - [0, .08, 0]) .astype(np.float32) * [1, 1, 0] + [0, 0, .1], .060, ramp(GREENS[3], .2 + P[:, 2] * .3 + rng.random(170) * .3), 2, 'leaf', .3))
    for r in rock(60, (.16, .13, .15), S1, None, 4, 60): r.location = (-.46, -.06, 0); o.append(r)
    for i, (x, y, r) in enumerate(((-.34, -.20, .09), (.30, -.24, .08), (.62, .10, .12))): o += clump(x, y, r, i, None, n=380, size=.034)
    return o


def castle():
    """Duskhold: a black keep on a crag, tall crooked spires, violet and candle light"""
    m = Clay(); c, r = '#5a5270', '#38304e'
    rng = np.random.default_rng(4)
    for i in range(15):
        a = i / 15 * 6.283; q = .80 + .08 * math.sin(i * 2.4)
        m.box((math.cos(a) * q, .08 + math.sin(a) * q * .62, .05), (.17, .14, .12 + .07 * math.sin(i * 3.1)), shade('#4a4456', rng.uniform(.85, 1.15)), r=.02, rot=(rng.uniform(-.3, .3), rng.uniform(-.3, .3), a), k=.03)
    m.ball((0, .08, .02), (.82, .55, .14), '#4e4858', k=.05)
    m.box((0, -.20, .30), (.56, .05, .22), c, r=.01); m.box((-.55, .08, .30), (.05, .30, .22), c, r=.01); m.box((.55, .08, .30), (.05, .30, .22), c, r=.01)
    for x in np.arange(-.50, .51, .11): m.box((x, -.24, .55), (.032, .02, .04), shade(c, 1.1), r=.005, k=.002)
    m.box((0, .16, .62), (.34, .22, .52), shade(c, 1.04), r=.012); m.box((0, .20, 1.16), (.20, .15, .24), shade(c, 1.1), r=.012)
    for x in np.arange(-.30, .31, .10): m.box((x, -.06, 1.16), (.026, .02, .04), shade(c, 1.14), r=.005, k=.002)
    for x, y, q, h, rh, cr in ((-.56, -.20, .125, .74, .50, 1), (.56, -.20, .125, .74, .50, 1), (-.36, .14, .095, 1.32, .58, 1), (.37, .16, .10, 1.18, .54, 1), (.02, .22, .125, 1.74, .86, 1), (-.17, .30, .06, 1.62, .42, 0), (.21, .28, .055, 1.50, .40, 0), (-.13, -.25, .062, .66, .32, 0), (.13, -.25, .062, .66, .32, 0)):
        round_tower(m, x, y, q, h, shade(c, .94 + q), shade(r, 1 + q), rh, q > .07, crown_=bool(cr))
    for x in (-.20, 0, .20): m.box((x, -.06, .80), (.022, .03, .09), '#c088e8', r=.02, op='paint', k=.004, glow=.55)
    m.ball((0, .05, 1.22), (.055, .03, .055), '#c088e8', op='paint', k=.004, glow=.6)
    m.box((0, -.25, .20), (.085, .05, .17), '#1c1624', r=.06, op='paint', k=.006); m.box((0, -.25, .17), (.050, .06, .12), '#a868d8', r=.05, op='paint', k=.03, glow=.45)
    m.bend([(0, -.32, .06), (.03, -.46, .03), (-.03, -.62, .015)], [.075, .07, .06], '#6c6474', k=.02, flat=(2, .3))
    f = Clay()
    for x, y, z in ((-.56, -.20, 1.22), (.56, -.20, 1.22)): f.limb((x, y, z), (x, y, z + .14), .006, .006, IRON, k=.002); f.bend([(x, y, z + .12), (x + .08, y, z + .10), (x + .16, y, z + .13)], [.028, .024, .006], '#8c5cb8', k=.004, flat=(1, .3))
    return [grass_mound((1.05, .72, .02), '#8a7e78'), add_clay('c', m, 250, stone(), bump=.004), add_clay('f', f, 110)]


def lighthouse_icon():
    m = Clay()
    for i, (x, y, r) in enumerate(((0, 0, .4), (-.32, .05, .25), (.3, -.04, .28), (.08, -.2, .25))): m.box((x, y, .06), (r, r * .75, .13), shade(S3, .9 + i * .08), r=.07, rot=(0, 0, i), k=.06)
    m.limb((0, 0, .1), (0, 0, 1.2), .19, .125, '#f2ece0', k=.02)
    for z in (.42, .84): m.fn((lambda z: lambda p: np.abs(p[..., 2] - z) - .085)(z), (-.3, -.3, z - .1), (.3, .3, z + .1), '#d8503c', op='paint', k=.008)
    m.torus((0, 0, 1.2), .15, .025, S3, k=.004); m.limb((0, 0, 1.22), (0, 0, 1.36), .09, .09, '#ffdf80', k=.004, glow=1.1); m.skirt(1.38, 1.56, .14, .01, '#b8402e', sy=1, k=.004); m.ball((0, 0, 1.57), .02, GOLD)
    return [add_clay('l', m, 180, None, bump=.004)]


def forge_icon():
    o = peak(4, 1.5, .95, ('#2c2230', '#5a4450', '#a07868'), None, .5, None)
    o[0].location.y = .30
    m = Clay(); m.box((0, -.42, .2), (.2, .12, .22), '#6a4a48', r=.02); m.box((0, -.5, .17), (.09, .1, .12), '#ff8030', r=.05, op='paint', k=.01, glow=1.2)
    round_tower(m, .28, -.36, .07, .62, '#6a4a48', '#3a2830', 0, False); round_tower(m, -.28, -.36, .06, .5, '#6a4a48', '#3a2830', 0, False); m.ball((.28, -.36, .64), (.05, .05, .03), '#ff9a40', glow=1.2)
    return o + [add_clay('f', m, 110)]


def crater_icon():
    m = Clay(); m.skirt(0, .55, .85, .42, '#5a4048', folds=9, depth=.05, sy=.75); m.ball((0, 0, .58), (.36, .28, .22), '#1c1018', op='cut', k=.05); g = Clay(); g.ball((0, 0, .46), (.32, .24, .03), '#ff8030', glow=.8); g.ball((.05, -.05, .475), (.16, .10, .03), '#ffc060', glow=1.0, k=.05)
    return [add_clay('c', m, 120, stone(), bump=.012), add_clay('g', g, 60)]


ASH, MOOR = ('#2c1c22', '#5c4242', '#9a7466'), ('#33304a', '#625a74', '#a094a4')
KILN = ['#2c5872', '#487e92', '#6ea4ac', '#9cc4c4', '#cadcd8']
WL = {
    **{f'mountain_{i}': (lambda i=i: peak(i, [2.2, 1.9, 2.4, 2.0][i], [1.15, 1.2, 1.1, 1.25][i])) for i in range(4)},
    **{f'forest_{i}': (lambda i=i: oak(i, h=[1.05, .95, 1.1][i], w=[.85, .9, .8][i], leafsize=.115, n=5200)) for i in range(3)},
    'forest_3': lambda: pine(0, n=4200), 'forest_4': lambda: pine(1, h=2.2, n=4200), 'forest_5': lambda: oak(4, h=1.0, w=.86, leafsize=.115, n=5200),
    'town': town, 'hamlet': lambda: town('#86604e', '#d0b498', 3, '#8e7c74', lambda: [], False, '#a89084'), 'caveIcon': lambda: cave_icon(ground=None), 'towerIcon': tower_icon, 'castle': castle,
    'lighthouseIcon': lighthouse_icon, 'woodIcon': lambda: [grass_mound((.85, .5, .02))] + minitrees([(-.50, .1), (-.17, .24), (.2, .22), (.54, .08), (-.32, -.14), (.04, -.04), (.36, -.16)], 0, k=.36),
    'forgeIcon': forge_icon, 'craterIcon': crater_icon, 'quietIcon': lambda: crystal('#9ad0ff', k=.9, seed=5), 'coveIcon': lambda: cave_icon('#b4a494', None, '#142030', '#ffd070', '#cdb68e'), 'mirrorIcon': lambda: crystal('#c0a8ff', '#ffffff', 9, 1.0, .35),
    **{f'ashpeak_{i}': (lambda i=i: peak(10 + i, [2.0, 2.3][i], 1.15, ASH, None, .5, '#4a3a3a')) for i in range(2)},
    **{f'moorpeak_{i}': (lambda i=i: peak(20 + i, [1.8, 2.1][i], 1.2, MOOR, '#c8c4dc', .78, '#6a6248')) for i in range(2)},
    **{f'glasspeak_{i}': (lambda i=i: crystal(['#48b8d8', '#a07ae0'][i], '#f0ffff', 30 + i, 1.7, .22)) for i in range(2)},
    **{f'moorwood_{i}': (lambda i=i: [lambda: pine(1, ['#2c2c42', '#464460', '#645f7c', '#8c8498', '#b4a8b0'], n=4200), lambda: oak(2, ['#383248', '#564c64', '#7a6a7c', '#a48c8c', '#c8b09c'], h=1.05, leafsize=.115, n=5200), lambda: bare(6, '#4a4454', h=1.6)][i]()) for i in range(3)},
    **{f'glasswood_{i}': (lambda i=i: [lambda: pine(0, KILN, n=4200), lambda: oak(1, ['#5c4a78', '#866a98', '#b08cae', '#d0b0bc', '#e8d8cc'], h=1.05, bark='#7a6880', leafsize=.115, n=5200)][i]()) for i in range(2)},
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


def KW(n):
    if re.match('mount|ashp|moorp|forgeI|crater', n): return {'stroke': 2.4, 'contrast': 1.22, 'sat': 1.1, 'broken': .012, 'edge': .35, 'temp': .07}
    if re.match('forest|moorwood|glasswood', n): return {'s': 96, 'stroke': 2.0, 'edge': .22, 'broken': .02, 'detail': .5, 'sat': 1.0, 'contrast': 1.0, 'temp': .06}
    if n == 'castle': return {'stroke': 2.0, 'edge': .35, 'broken': .02, 's': 150, 'grow': 1.15}
    return {'stroke': 2.0, 'edge': .35, 'broken': .025, 'grow': 1.4 if re.match('town|hamlet|cave|cove|wood|tower|light|quiet|mirror|ship|castle|cliff', n) else 1}


if __name__ == '__main__':
    S = run('worldmap', WL, sys.argv[1:], kw=KW)
    sheet(S, '/tmp/world.png', cols=9)
