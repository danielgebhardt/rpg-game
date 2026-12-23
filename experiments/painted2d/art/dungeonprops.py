"""What stands about in dungeons (atlas `dungeonprops`, plain legend names) and small things for any floor (atlas `deco`).
  dungeonprops.py props|deco [name prefix...]"""
import sys, math
import numpy as np
from sdf import *
from studio import *
from brush import *
import interior, props, outdoor, cave
from trees import *
from rocks import build, soft, stone, wood, woodx, shiny, glass, flame, weeds, facet, shards, skull, lump, rocky, CRY, MINE, DUST, IRON, GOLD, T

ST = ['#6c6878', '#878290', '#a29ca2', '#bcb4ac']
g_ = dict(metal=.65, rough=.4)


def of_room(n):
    f, i, view, _ = interior.D[n]
    return lambda: (f(i), view)


def portcullis():
    """iron teeth in a stone frame"""
    m = Clay(); B = []
    for x in np.linspace(-.34, .34, 5): m.limb((x, 0, .1), (x, 0, 1.22), .034, .034, '#6a7088', **g_); m.limb((x, 0, .13), (x, 0, 0), .048, .004, '#8a90a8', **g_)
    for z in (.32, .66, 1.0):
        m.box((0, -.02, z), (.42, .02, .035), '#565c74', r=.008, **g_)
        for x in np.linspace(-.34, .34, 5): m.ball((x, -.045, z), .024, '#a0a6bc', **g_)
    r = np.random.default_rng(2)
    for s in (-1, 1): B += [((s * .455, 0, .10 + k * .2), (.055, .13, .095), shade(ST[r.integers(1, 4)], r.uniform(.9, 1.1))) for k in range(6)]
    B += [((-.36 + k * .24, 0, 1.30), (.115, .14, .10), shade(ST[1 + k % 3], 1.05)) for k in range(4)]; m.torus((0, -.16, 1.30), .06, .018, GOLD, rot=(1.57, 0, 0), **g_)
    return [boxes('b', B, stone(), .02, .04), add_clay('m', m, 150, shiny())], 'people'


def lever():
    m = Clay(); m.torus((0, -.02, .17), .12, .03, '#8c7048', rot=(0, 1.57, 0), **g_)
    for s in (-1, 1): m.box((s * .055, -.02, .20), (.018, .13, .09), '#5a6078', r=.01, **g_)
    m.limb((0, -.02, .18), (.17, -.04, .60), .03, .024, '#8a90a8', **g_); m.limb((.15, -.04, .55), (.19, -.045, .66), .036, .036, '#6a4030'); m.ball((.2, -.045, .70), .06, '#e04838', rough=.25)
    return [boxes('b', [((0, 0, .06), (.27, .20, .06), ST[1]), ((0, 0, .135), (.20, .16, .025), ST[3])], stone(), .02, .04), add_clay('m', m, 110, shiny())]


def sluice():
    """a wooden gate between posts, its wheel, and a little water getting past"""
    B = [((s * .36, 0, .46), (.065, .08, .46), '#6a4630') for s in (-1, 1)] + [((0, 0, .93), (.46, .09, .055), '#80563a')] + [((-.24 + k * .12, .03, .33), (.057, .03, .33), shade('#8a6040', .85 + .1 * (k % 3))) for k in range(5)] + [((0, -.01, z), (.29, .02, .03), IRON, g_) for z in (.14, .52)]
    m = Clay(); m.limb((0, -.02, .6), (0, -.02, .88), .02, .02, IRON, **g_); m.torus((0, -.13, .92), .19, .03, '#c86c34', rot=(1.57, 0, 0), metal=.5, rough=.4)
    for a in range(3): t = a * math.pi / 3 + .3; m.limb((-math.cos(t) * .19, -.13, .92 - math.sin(t) * .19), (math.cos(t) * .19, -.13, .92 + math.sin(t) * .19), .018, .018, '#a85c30', metal=.5, rough=.4)
    m.ball((0, -.15, .92), .05, GOLD, **g_); m.limb((0, -.13, .92), (0, 0, .92), .025, .025, IRON)
    w = Clay(); w.ball((0, -.1, 0), (.34, .17, .03), '#58b8d8', rough=.1, glow=.1); w.ball((-.05, -.13, .02), (.2, .06, .02), '#c8f0fc', op='paint', k=.04, glow=.2)
    return [boxes('b', B, wood(), .012, .04), add_clay('m', m, 120, shiny()), add_clay('w', w, 70, glass())]


def cart():
    m = Clay(); r = np.random.default_rng(1)
    B = [((0, -.27, .27 + k * .1), (.33 + k * .015, .025, .047), shade('#8a5c3a', .85 + .1 * k)) for k in range(3)] + [((s * .34, 0, .27 + k * .1), (.025, .26, .047), shade('#7a5034', .85 + .1 * k)) for s in (-1, 1) for k in range(3)] + [((0, .26, .37), (.34, .025, .15), '#6a4630'), ((0, 0, .22), (.33, .26, .02), '#4a3226')]
    I = [((s * .33, -.285, .36), (.035, .025, .17), IRON, g_) for s in (-1, 1)] + [((0, -.29, .53), (.385, .03, .025), '#767c94', g_), ((0, .28, .53), (.385, .03, .025), '#767c94', g_)] + [((s * .375, 0, .53), (.03, .29, .025), '#767c94', g_) for s in (-1, 1)] + [((0, -.2, .15), (.30, .03, .03), IRON, g_)]
    for x in (-.2, .2):
        m.torus((x, -.29, .11), .085, .028, '#6a7088', rot=(1.57, 0, 0), **g_); m.ball((x, -.31, .11), .04, '#a0a6bc', **g_)
        for a in range(4): t = a * T / 8; m.limb((x - math.cos(t) * .08, -.29, .11 - math.sin(t) * .08), (x + math.cos(t) * .08, -.29, .11 + math.sin(t) * .08), .012, .012, '#6a7088')
    R = Clay(); [R.box((r.uniform(-.24, .24), r.uniform(-.17, .17), .52 + r.uniform(0, .07)), tuple(r.uniform(.05, .09, 3)), shade(MINE[r.integers(3)], r.uniform(.9, 1.3)), r=.015, rot=tuple(r.uniform(-1, 1, 3)), k=.006) for _ in range(20)]
    return [boxes('b', B, woodx(), .01, .04), boxes('i', I, shiny(), .008), add_clay('m', m, 130, shiny()), add_clay('r', R, 90, stone()),
            facet('g', [((x, y, .56), .045, .15, (a, b, 0), 6) for x, y, a, b in ((-.14, -.06, .5, -.4), (.1, .02, .2, .5), (.0, -.12, .8, 0), (.2, -.12, .7, .6))], ['#58c8f0', '#90e0f8', '#3c98d8'], 3, .35)]


def ore():
    return lump(5, ['#6c6068', '#7c6e70', '#5c545e'], .36, .34, 6, .25, DUST, res=110) + [facet('g', [((x, y, z), r, h, t, 6) for x, y, z, r, h, t in [(-.14, -.22, .14, .055, .20, (.9, -.5, 0)), (.14, -.20, .14, .06, .22, (.9, .5, 0)), (.0, -.16, .34, .06, .24, (.5, .1, 0)), (.22, -.04, .28, .045, .17, (.3, .8, 0)), (-.22, -.02, .3, .05, .19, (.2, -.7, 0)), (.03, -.25, .12, .04, .13, (1.2, 0, 0))]], ['#58c8f0', '#98e4fc', '#3c98d8', '#c8f4ff'], 2, .4)]


def rubble(i):
    r = np.random.default_rng(i + 8); B = []
    for k in range(15): a = r.uniform(0, T); q = r.random() ** .6 * .3; s = r.uniform(.08, .16) * (1.15 - q); B.append(((math.cos(a) * q, math.sin(a) * q * .7, max(.05, .30 - q * .85)), (s * 1.2, s * .85, s * .75), shade(ST[r.integers(4)], r.uniform(.85, 1.1)), tuple(r.uniform(-.6, .6, 3))))
    if i: B.append(((.05, -.12, .22), (.055, .055, .34), '#80563a', (.5, .7, 0)))
    return [boxes('b', B, stone(), .02, .1, i)]


def crystals(cols, glow, seed=4, base=('#7c7c90', '#8c8a9c', '#6c6c82')):
    return lump(2, list(base), .33, .12, 6, 0) + [facet('g', [(c, r, h, t, 6) for c, r, h, t in [((0, 0, .06), .135, .78, (0, .06, 0)), ((-.15, -.05, .05), .08, .46, (.12, -.42, 0)), ((.15, -.04, .05), .085, .50, (.1, .42, 0)), ((.06, -.15, .04), .055, .28, (.5, .2, 0)), ((-.06, .1, .05), .07, .56, (-.25, -.2, 0)), ((-.09, -.16, .04), .04, .19, (.6, -.3, 0)), ((.25, -.1, .03), .04, .2, (.3, .8, 0))]], cols, seed, glow)]


def bellows():
    """a smith's bellows on a stand, nose to the fire"""
    B = [((-.05, 0, .42), (.03, .15, .03), '#6a4630')] + [((x, y, .16), (.028, .028, .17), '#6a4630') for x in (-.22, .12) for y in (-.13, .13)] + [((-.05, y, .10), (.22, .02, .02), '#5a3a28') for y in (-.13, .13)]
    m = Clay()
    pear = lambda z, h, t: (lambda p: np.maximum(np.hypot((p[..., 0] + .06) / 1.35, p[..., 1]) - .20 + .10 * np.clip((p[..., 0] + .06) / .4, -.2, 1), np.abs(p[..., 2] - z - t * (p[..., 0] - .3)) - h) * .7)
    m.fn(pear(.34, .022, .0), (-.4, -.26, .28), (.3, .26, .40), '#9a6840'); m.fn(pear(.52, .022, -.42), (-.4, -.26, .4), (.3, .26, .86), '#a87448')
    L = Clay()
    for k in range(5): L.fn(lambda p, k=k: (np.hypot((p[..., 0] + .06) / 1.35, p[..., 1]) - (.185 if k % 2 else .165) + .10 * np.clip((p[..., 0] + .06) / .4, -.2, 1)) * .6 + np.maximum(0, np.abs(p[..., 2] - (.37 + k * .032) + (.084 * k) * (p[..., 0] - .3)) - .02), (-.38, -.24, .34), (.26, .24, .82), ['#8c3a34', '#a84a40'][k % 2], k=.012)
    m.limb((.18, 0, .40), (.42, 0, .30), .06, .028, IRON, **g_); m.limb((-.32, 0, .77), (-.47, 0, .84), .024, .03, '#6a4630')
    for a in range(7): t = math.pi * .5 + a * math.pi / 6; m.ball((-.06 + math.cos(t) * .25, math.sin(t) * .185, .52 - .42 * (-.36 + math.cos(t) * .25) + .024), .016, GOLD, **g_)
    return [boxes('b', B, wood(), .01), add_clay('m', m, 140, shiny()), add_clay('l', L, 110, soft())]


def cradle():
    B = [((s * .20, .02, .27), (.022, .30, .12), '#a87448', (0, s * .25, 0)) for s in (-1, 1)] + [((0, -.28, .25), (.20, .022, .12), '#8a5c3a'), ((0, .32, .34), (.21, .022, .22), '#8a5c3a')] + [((0, y, .07), (.27, .03, .028), '#6a4630') for y in (-.22, .26)]
    m = Clay(); m.box((0, .0, .30), (.16, .27, .05), '#c0b0ec', r=.045); m.box((0, -.13, .325), (.17, .13, .045), '#a48cdc', r=.04); m.box((0, .22, .34), (.12, .07, .04), '#fbf6ea', r=.035); m.ball((0, .32, .56), (.09, .025, .06), '#a87448', k=.02); m.ball((0, .29, .56), .03, '#ffd870', op='paint', k=.004)
    for x, y in ((-.08, -.1), (.06, -.18), (.08, -.04)): m.ball((x, y, .37), .02, '#ffe8a0', op='paint', k=.004)
    return [boxes('b', B, wood(), .015, .02), add_clay('m', m, 100, soft())]


def gloom():
    """living darkness: arms of shadow turning round a violet heart; its edges are smoke"""
    m = Clay(); N, V = ['#161026', '#221838', '#2e2050'], '#7038c8'
    m.ball((0, 0, .5), (.26, .2, .34), N[0], k=.1)
    for k in range(7):
        a = k * T / 7; P, h = [], .12 + .13 * (k % 4)
        for t in np.linspace(0, 1, 9): q = a + t * 3.0; rr = .16 + .30 * math.sin(t * 2.6) * (1 - t * .35); P.append((math.cos(q) * rr, math.sin(q) * rr * .75, h + t * (.75 + .12 * (k % 3))))
        m.bend(P, [.10, .085, .06, .008], N[k % 3], k=.05)
    for k in range(8): a = k * T / 8 + .3; m.bend([(math.cos(a) * .12, math.sin(a) * .1, .1), (math.cos(a) * .3, math.sin(a) * .22, .05), (math.cos(a + .5) * .44, math.sin(a + .5) * .30, .03)], [.09, .06, .01], N[k % 3], k=.05)
    for k in range(9): a = k * 2.4; z = .15 + k * .09; m.bend([(math.cos(a + d) * .26, math.sin(a + d) * .24 - .03, z + d * .09) for d in (0, .35, .7, 1.05)], [.02, .03, .008], V, op='paint', k=.05, glow=.5)
    for s in (-1, 1): m.ball((s * .085, -.25, .62), (.045, .05, .022), '#e8c0ff', glow=1.8, k=.006, rot=(0, s * .35, 0))
    p = render([add_clay('m', m, 150, clay_mat('dark', noise=.12, bump=.1, spec=.2))], 'world', 128, samples=20); p.g = np.clip(p.g * 1.5, 0, 1)
    p = paint(p, stroke=3, detail=.35, edge=0)
    pad = 26; p.c = np.pad(p.c, ((pad, pad), (pad, pad), (0, 0))); p.n = np.pad(p.n, ((pad, pad), (pad, pad), (0, 0))); p.g = np.pad(p.g, pad); p.ax += pad; p.ay += pad
    a = p.c[..., 3]; h, w = a.shape; c = fill(p.c[..., :3], a, 10)
    s = cv2.GaussianBlur(a, (0, 0), 7) * np.clip(1 + .55 * noise(h, w, 15, 3), .2, 1.7); inner = cv2.GaussianBlur(cv2.erode(a, np.ones((5, 5))), (0, 0), 2.2)
    out = np.clip(np.maximum(inner * .97, s * .75), 0, 1); k = (out > a * .98)[..., None] * np.clip(1 - a, 0, 1)[..., None]
    p.c = np.dstack([c * (1 - k) + np.array([.13, .08, .24]) * k, out]).astype(np.float32)
    return p


def blackrose():
    """a dark bush with roses the colour of old wine"""
    o = outdoor.bush(3, ['#0c1c1c', '#1c3a30', '#2f5a40', '#5a8050', '#8aa868'], w=.42); r = np.random.default_rng(2); P, N, C, S = [], [], [], []
    for x, y, z, s in ((-.22, -.30, .26, 1.), (.04, -.38, .20, 1.2), (.26, -.28, .30, 1.), (-.08, -.28, .46, 1.15), (.16, -.20, .52, .95), (-.30, -.16, .48, .85)):
        for k in range(30):             # rings of petals, smaller, darker and further out toward the heart
            t = k / 30; P.append((x, y - .045 * t * s, z + .045 * t * s)); N.append((r.normal() * .25, -.66, .75)); C.append(lin(shade(mix('#a03468', '#2a0c24', t ** .7), r.uniform(.8, 1.2)))); S.append(.13 * s * (1.05 - .75 * t))
    return o + [leaves('r', np.array(P, np.float32), np.array(N, np.float32), np.array(S), np.array(C), 4, 'petal', .22)]


def tentflap():
    m = Clay(); c = '#c8a878'
    for s in (-1, 1):
        for k in range(4): m.bend([(s * (.03 + k * .085), 0, 1.02 - k * .02), (s * (.09 + k * .08), -.03, .62), (s * (.24 + k * .06), -.02, .42), (s * (.22 + k * .075), -.05, .02)], [.055, .06, .045, .07], shade(c, .82 + .12 * (k % 2) + .05 * k), k=.018)
        m.torus((s * .31, -.03, .42), .10, .02, '#a83c3c', sy=.5, k=.004)
        m.limb((s * .47, .02, 0), (s * .43, .02, 1.12), .035, .03, '#7a5034')
    m.limb((-.5, 0, 1.10), (.5, 0, 1.10), .04, .04, '#8a5c3a'); m.box((0, .06, .52), (.40, .02, .52), '#2c2028', r=.01)
    for k in range(6): x = -.4 + k * .16; m.fn(lambda p, x=x: np.maximum(np.abs(p[..., 1] + .05) - .014, np.maximum(np.abs(p[..., 0] - x) - .08 * np.clip((p[..., 2] - .92) / .12, 0, 1), p[..., 2] - 1.1)) * .6, (x - .08, -.07, .92), (x + .08, -.03, 1.1), ['#a83c3c', '#e8d0a0'][k % 2], k=.004)
    return [add_clay('m', m, 150, clay_mat('cloth', noise=.08, noise_scale=8, bump=.3, bump_scale=45))], 'people'


def pedestal():
    B = [((0, 0, .05), (.32, .28, .05), ST[1]), ((0, 0, .13), (.25, .21, .035), ST[2]), ((0, 0, .33), (.15, .13, .17), ST[1]), ((0, 0, .53), (.23, .19, .035), ST[3])]
    m = Clay(); m.torus((0, 0, .575), .13, .022, GOLD, sy=.85, **g_); m.ball((0, 0, .57), (.12, .10, .02), '#3c3450'); m.torus((0, -.135, .33), .065, .012, GOLD, rot=(1.57, 0, 0), **g_); m.ball((0, -.135, .33), (.03, .015, .03), '#ffe0a0', glow=.7)
    return [boxes('b', B, stone(), .022, .02), add_clay('m', m, 100, shiny())]


def shrine():
    """a wayside altar: a sun disc over a stone table, candles and a bowl"""
    return interior.D['shrine'][0](0)


def clocks(big):
    """as the one in the rooms, but the great one is black and stopped at ten past four"""
    f, i, view, _ = interior.D['bigclock' if big else 'clock']
    if not big: return f(0), view
    B = [((0, 0, .14), (.36, .17, .14), '#3a2c4c'), ((0, 0, .66), (.27, .13, .42), '#4a3860'), ((0, -.03, 1.36), (.34, .15, .31), '#4a3860'), ((0, -.03, 1.71), (.40, .18, .045), '#6c548c'), ((0, -.02, 1.06), (.37, .17, .035), '#6c548c'), ((0, -.135, .64), (.17, .012, .32), '#17101f')] + [((s * .30, -.06, .66), (.045, .10, .40), '#6c548c') for s in (-1, 1)]
    m = Clay(); m.ball((0, -.18, 1.37), (.25, .03, .25), '#f4ead8', k=.003, glow=.12); m.torus((0, -.20, 1.37), .25, .028, GOLD, rot=(1.57, 0, 0), **g_)
    for k in range(12): a = k * T / 12; m.limb((math.sin(a) * .175, -.215, 1.37 + math.cos(a) * .175), (math.sin(a) * .205, -.21, 1.37 + math.cos(a) * .205), .010, .010, '#3a2838', op='paint', k=.003)
    for a, l, r in ((T * (4 + 1 / 6) / 12, .12, .016), (T / 6, .18, .012)): m.limb((0, -.225, 1.37), (math.sin(a) * l, -.225, 1.37 + math.cos(a) * l), r, .006, '#2c1c30')
    m.limb((0, -.16, .95), (0, -.16, .52), .010, .010, GOLD, **g_); m.ball((0, -.165, .48), (.075, .025, .075), GOLD, **g_); m.limb((0, 0, 1.74), (0, 0, 1.98), .10, .004, '#5c4878')
    for s in (-1, 1): m.limb((s * .34, -.04, 1.74), (s * .34, -.04, 1.90), .045, .004, GOLD, **g_)
    return [boxes('b', B, wood(), .018), add_clay('m', m, 170, shiny())], view


L = {
    'portcullis': portcullis, 'lever': lever, 'sluice': sluice, 'arch': of_room('arch'), 'rails': cave.rails, 'railsH': lambda: cave.rails(True), 'cart': cart, 'ore': ore,
    'pillar_0': of_room('pillar_0'), 'pillar_1': of_room('pillar_1'), 'rubble_0': lambda: rubble(0), 'rubble_1': lambda: rubble(1),
    'fence_h': lambda: props.fence('h'), 'fence_v': lambda: props.fence('v'), 'fence_post': lambda: props.fence('post'),
    'statue': of_room('statue'), 'grave_0': of_room('grave_0'), 'grave_1': of_room('grave_1'),
    'crystal': lambda: crystals(['#a8a0d0', '#c4bce4', '#9098c8', '#d8d0f0', '#d0b8b8'], .22), 'crystal_ice': lambda: crystals(['#58b0e8', '#88ccf0', '#3c88d4', '#a8dcf4'], .25, 5, ('#a8c4e4', '#c4dcf4', '#8cacd8')),
    'coral_0': lambda: outdoor.coral(0), 'coral_1': lambda: outdoor.coral(1), 'furnace': of_room('furnace'), 'furnaceCold': of_room('furnaceCold'), 'anvil': of_room('anvil'), 'bellows': bellows,
    **{n: of_room(n) for n in ('mirror', 'tallmirror', 'candleOut', 'candleLit', 'banner', 'armsrack', 'biglamp', 'biglampLit', 'throne', 'chainheap', 'portrait', 'crate_0', 'crate_1', 'barrel_0', 'barrel_1', 'bellframe', 'villagebell', 'shrine')},
    'table': of_room('table_2'), 'gloom': gloom, 'bigclock': lambda: clocks(True), 'clock': lambda: clocks(False), 'cradle': cradle, 'campfire': props.campfire, 'boat': props.boat,
    'vines': outdoor.vines, 'blackrose': blackrose, 'whitetree_0': outdoor.LIST['whitetree'], 'tentflap': tentflap, 'pedestal': pedestal,
}


# ------------------------------------------------------------------ small things for any floor
def faint(O, k=.7, view='world'):
    p = paint(render(O, view, 128, samples=20), stroke=1.6, detail=.7, edge=0); p.c[..., 3] *= k
    return p


def cobweb():
    """hangs in a corner, top left"""
    m = Clay(); C = np.array([-.34, 0, 1.40]); E = []
    for k in range(6): a = -math.pi / 2 * k / 5; l = [.74, .60, .66, .62, .70, .78][k]; e = C + np.array([math.cos(a) * l, 0, math.sin(a) * l]); E.append(e); m.limb(tuple(C), tuple(e), .007, .005, '#e8ecf8', k=.003)
    for t in (.22, .38, .54, .70, .86):
        for a, b in zip(E, E[1:]): p, q = C + (a - C) * t, C + (b - C) * t; mid = (p + q) / 2 + (C - (p + q) / 2) * .10; m.bend([tuple(p), tuple(mid), tuple(q)], [.0048, .0048], '#e8ecf8', k=.003)
    return faint([add_clay('m', m, 260, soft())], .72, 'flat')


def deco(n):
    m = Clay(); r = np.random.default_rng(3)
    if n == 'bones':
        for a, b, s in (((-.24, .06, .03), (.05, -.10, .035), 1), ((-.05, .10, .03), (.24, .04, .03), .9), ((.0, -.02, .05), (.2, -.14, .03), .7)):
            m.limb(a, b, .02 * s, .02 * s, '#e0d4bc')
            d = np.array(b) - np.array(a); d /= np.linalg.norm(d); o = np.array([-d[1], d[0], 0]) * .022 * s
            for p in (a, b): m.ball(tuple(np.array(p) + o), .028 * s, '#e8dcc4', k=.014); m.ball(tuple(np.array(p) - o), .028 * s, '#e8dcc4', k=.014)
        for k in range(4): m.bend([(-.2 + k * .055, -.16, .02), (-.19 + k * .055, -.15, .12), (-.14 + k * .055, -.10, .14 - .01 * k)], [.014, .013, .008], '#d8ccb4')
    elif n == 'skull': skull(m, (0, 0, .03), 1.4); m.limb((.07, -.10, .02), (.13, .0, .02), .014, .012, '#d8ccb4')
    elif n == 'pot':
        c = '#c0683c'; m.limb((-.06, .02, .1), (.02, .0, .1), .13, .12, c, k=.03, rough=.4); m.ball((.09, -.02, .12), .12, '#5c3028', op='cut', k=.01); m.torus((-.05, .02, .1), .125, .012, '#f0c888', rot=(0, 1.57, 0), op='paint')
        for x, y, a in ((.2, -.08, .4), (.12, -.17, 1.5), (-.02, -.19, 2.2), (.25, .05, .1), (.06, -.13, .9)): m.box((x, y, .025), (.05, .035, .014), shade(c, r.uniform(.85, 1.15)), r=.01, rot=(r.uniform(-.4, .4), r.uniform(-.4, .4), a), k=.002)
    elif n == 'chain':
        for k in range(10): t = k / 9; x = -.32 + t * .64; y = .09 * math.sin(t * 7); a = math.atan2(.09 * 7 * math.cos(t * 7) / .64, 1); m.torus((x, y, .035), .042, .0145, shade('#7c8098', .9 + .06 * (k % 3)), rot=(0 if k % 2 else 1.2, 0, a), sy=.7, k=.002, **g_)
    elif n == 'puddle':
        for x, y, a, b in ((0, 0, .32, .2), (.2, -.06, .18, .11), (-.2, .07, .17, .1)): m.ball((x, y, 0), (a, b, .012), '#3c6888', rough=.05, k=.02)
        m.ball((-.08, .05, .01), (.17, .045, .02), '#c0e0f4', op='paint', k=.03); m.ball((.16, -.05, .01), (.07, .02, .02), '#c0e0f4', op='paint', k=.02)
        return faint([add_clay('m', m, 110, glass())], .82)
    elif n == 'root':
        for pts in ([(-.36, .1, .0), (-.18, .04, .09), (.02, -.02, .05), (.18, -.08, .10), (.36, -.12, .0)], [(-.05, .0, .04), (.06, .10, .07), (.2, .13, .0)], [(-.18, .02, .07), (-.12, -.10, .06), (-.02, -.17, .0)], [(.12, -.05, .07), (.14, -.15, .04), (.2, -.2, .0)]): m.bend(pts, [.05, .045, .015] if pts[0][0] < -.3 else [.032, .012], '#7a5a44', k=.03)
        return [add_clay('m', m, 130, wood(), bump=.004, bump_scale=20)]
    elif n == 'moss': return cave.mossy(1)
    elif n == 'candles':
        for x, y, h in ((-.12, .02, .10), (.0, .05, .20), (.11, .01, .13), (-.03, -.07, .07), (.07, -.09, .10)): m.limb((x, y, 0), (x, y, h), .036, .031, '#f2e6cc'); m.ball((x, y, 0), (.065, .055, .02), '#e6d8b8', k=.03); m.ball((x + .026, y - .02, h * .7), (.014, .014, .035), '#f2e6cc', k=.015); flame(m, (x, y, h + .055), .72)
    elif n == 'papers':
        B = [((x, y, .012 + .008 * k), (.085, .11, .003), shade('#f0e6cc', r.uniform(.9, 1.05)), (r.uniform(-.1, .1), r.uniform(-.12, .12), a)) for k, (x, y, a) in enumerate(((-.14, .05, .4), (.06, .07, -.3), (.18, -.05, .8), (-.03, -.09, -.7)))]
        from sdf import _rot
        for c, h, col, e in list(B):
            for q in range(5): B.append((tuple(np.array(c) + _rot(e) @ np.array([-.01, .065 - q * .03, .005])), (.055 - .012 * (q % 3), .0045, .001), '#7c7488', e))
        return [boxes('p', B, soft(), 0)]
    elif n == 'coins':
        for k in range(17): a = r.uniform(0, T); q = r.random() ** .7 * .2; m.fn((lambda x, y, z: lambda p: np.maximum(np.hypot(p[..., 0] - x, p[..., 1] - y) - .042, np.abs(p[..., 2] - z) - .010) * .8)(math.cos(a) * q, math.sin(a) * q * .7, max(.012, .09 - q * .45)), (-.26, -.2, 0), (.26, .2, .12), shade('#f0b838', r.uniform(.85, 1.2)), k=.002, metal=.55, rough=.3)
        m.ball((.2, .08, .03), .032, '#e04858', rough=.15, k=.002)
    elif n == 'feather':
        P, N, C, S = [], [], [], []
        for t in np.linspace(0, 1, 34):
            x, y = -.2 + .42 * t, -.05 + .10 * math.sin(t * 2.2)
            for s in (-1, 1): P.append((x + .012, y + s * .026 * math.sin(.35 + t * 2.6), .03 + .04 * math.sin(t * 3))); N.append((.1, s * .1 - .2, 1)); C.append(lin(mix('#5c78b8', '#e4ecfc', min(1, max(0, 1.2 - t * 1.1))))); S.append(.075 * math.sin(.5 + t * 2.3))
        m.bend([(-.28, -.085, .02), (-.1, .02, .055), (.1, .055, .07), (.21, .035, .045)], [.008, .004], '#f0ead8', k=.003)
        o = leaves('f', np.array(P, np.float32), np.array(N, np.float32), np.array(S), np.array(C), 1, 'leaf', .05); return [o, add_clay('m', m, 110, soft())]
    return [add_clay('m', m, 130, shiny())]


SMALL = {'deco_cobweb': cobweb, **{f'deco_{n}': (lambda n=n: deco(n)) for n in ('bones', 'skull', 'pot', 'chain', 'puddle', 'root', 'moss', 'candles', 'papers', 'coins', 'feather')}}

if __name__ == "__main__":
    w = sys.argv[1] if len(sys.argv) > 1 else 'props'
    if w == 'props': build('dungeonprops', L, sys.argv[2:], brush=lambda k: dict(edge=.15) if k.startswith('crystal') else {})
    else: build('deco', SMALL, sys.argv[2:])
