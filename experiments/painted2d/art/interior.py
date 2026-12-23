"""Rooms: walls one tile wide that join side by side, and the furniture. -> atlas `interior`
  interior.py [name prefix...]      (no names: everything, then pack)"""
import sys, math, os, pickle
import numpy as np
from sdf import *
from studio import *
from brush import *
import studio as st

TMPD = '/tmp/interior'
W1, W2, W3, W4 = '#5c3520', '#86532f', '#a86f42', '#c89460'
ST = ['#6c6878', '#878290', '#a29ca2', '#bcb4ac']
GOLD, IRON = '#e0ac48', '#4c4858'


def wood(): return clay_mat('wood', noise=.16, noise_scale=5, bump=.7, bump_scale=22, streak=(1, 1, 5))
def woodx(): return clay_mat('woodx', noise=.16, noise_scale=5, bump=.6, bump_scale=22, streak=(1, 5, 5))
def stone(): return clay_mat('stone', noise=.13, noise_scale=9, bump=.6, bump_scale=26)
def plain(): return clay_mat('plain', noise=.09, noise_scale=7, bump=.25)
def shiny(): return clay_mat('shiny', noise=.06, noise_scale=6, bump=.08, spec=.6)
def pane(): return clay_mat('pane', noise=.05, bump=0)


D = {}
def item(*names, view='world', **kw):
    def deco(f):
        for i, n in enumerate(names): D[n] = (f, i, view, kw)
        return f
    return deco


def flame(m, c, s=1.):
    x, y, z = c
    m.ball((x, y, z), (.045 * s, .045 * s, .075 * s), '#ff8a28', glow=2.2, k=.03)
    m.ball((x, y - .02 * s, z - .01 * s), (.028 * s, .028 * s, .05 * s), '#ffe080', glow=3, k=.01)
    m.limb((x, y, z + .03 * s), (x + .01, y, z + .12 * s), .025 * s, .004, '#ff9a30', glow=2, k=.03)


# ------------------------------------------------------------------ walls (seen square on)
WH = 1.55
def wallparts(kind, r):
    B, O, G = [], [], []
    for t in (-1, 0, 1):
        rr = np.random.default_rng(7)
        if kind == 'plaster':
            B.append(((t, .02, WH / 2), (.5, .04, WH / 2), '#e2c89c'))
            for k in range(5):
                B.append(((t - .4 + k * .2, -.04, .24), (.094, .02, .24), shade(W2, rr.uniform(.85, 1.1))))
            B.append(((t, -.06, .49), (.502, .035, .03), W3)); B.append(((t, -.065, .04), (.502, .04, .045), W1))
            B.append(((t + .5, -.06, WH / 2), (.06, .045, WH / 2), W1))
            B.append(((t, -.09, WH - .08), (.502, .06, .085), shade(W1, 1.1)))
        else:
            n = 6
            for j in range(n):
                q = np.array([.36, .30, .34]) if j % 2 else np.array([.28, .40, .32])
                x = t - .5 + (.17 if j % 2 else 0)
                for w in q:
                    B.append(((x + w / 2, rr.uniform(-.012, .012), (j + .5) * WH / n), (w / 2 - .008, .06, WH / n / 2 - .008), ST[rr.integers(4)], dict(rough=.85))); x += w
            B.append(((t, .05, WH / 2), (.5, .04, WH / 2), '#2c2838'))
            B.append(((t, -.07, WH - .05), (.502, .08, .06), ST[3]))
    return B


def do_wall(i, kind):
    r = np.random.default_rng(i)
    B = wallparts(kind, r)
    O = [boxes('w', B, clay_mat('plaster', noise=.10, noise_scale=5, bump=.45, bump_scale=20) if kind == 'plaster' else stone(), .012 if kind == 'plaster' else .024, .02 if kind == 'plaster' else .05, 3)]
    if kind == 'plaster':
        m = Clay()
        if i == 3:      # window
            O.append(boxes('win', [((s * .13, -.06, .95 + q * .13), (.115, .01, .115), '#bfe4ff', dict(glow=.9, rough=.2)) for s in (-1, 1) for q in (-1, 1)], pane(), .004))
            O.append(boxes('frame', [((0, -.08, 1.24), (.31, .03, .035), W3), ((0, -.10, .67), (.34, .06, .03), W3), ((-.275, -.08, .95), (.032, .03, .28), W3), ((.275, -.08, .95), (.032, .03, .28), W3), ((0, -.08, .95), (.014, .02, .26), W3), ((0, -.08, .95), (.26, .02, .014), W3)], wood(), .008))
            for s in (-1, 1): m.bend([(s * .30, -.13, 1.24), (s * .28, -.14, 1.0), (s * .37, -.12, .72)], [.07, .05, .06], '#b8404c', k=.02)
            m.limb((-.40, -.13, 1.27), (.40, -.13, 1.27), .018, .018, GOLD)
        elif i == 4:    # painting: hills at dawn
            O.append(boxes('pic', [((0, -.06, .95), (.27, .02, .20), '#f0b878'), ((0, -.085, 1.17), (.32, .03, .035), GOLD), ((0, -.085, .73), (.32, .03, .035), GOLD), ((-.29, -.085, .95), (.035, .03, .24), GOLD), ((.29, -.085, .95), (.035, .03, .24), GOLD)], plain(), .012))
            for a in (-.29, .29):
                for b in (.73, 1.17): m.ball((a, -.11, b), .042, GOLD, k=.004)
            m.ball((.08, -.08, 1.0), (.05, .012, .05), '#fff0c0', k=.01); m.ball((-.14, -.075, .80), (.18, .014, .11), '#5c8c6c', k=.01); m.ball((.14, -.08, .78), (.17, .014, .09), '#3c6c5c', k=.01)
        elif i == 5:    # drying herbs and a string of garlic
            m.limb((-.38, -.12, 1.32), (.38, -.12, 1.32), .014, .014, W1)
            for k, (x, c) in enumerate([(-.26, '#5c8c3c'), (-.04, '#a870b8'), (.2, '#c8a040')]):
                for a in range(7): m.limb((x, -.12, 1.30), (x + (a - 3) * .025, -.13 - (a % 2) * .03, .98 - (a % 3) * .04), .012, .026, shade(c, .8 + .08 * a), k=.01)
            for k in range(5): m.ball((.36 + (k % 2) * .03, -.12, 1.24 - k * .07), .036, '#f0e6d4', k=.005)
        elif i == 1:
            O.append(boxes('br', [((0, -.05, 1.0), (.03, .02, .60), W1, (0, .8, 0))], wood(), .01))
        if m.ops: O.append(add_clay('m', m, 130, plain()))
    elif i == 2:        # a banner-less niche with a candle
        O.append(boxes('n', [((0, -.05, .85), (.17, .04, .24), '#1c1828')], stone(), .03)); m = Clay()
        m.limb((0, -.10, .62), (0, -.10, .78), .035, .032, '#f4e6c4'); flame(m, (0, -.10, .86), 1.1); O.append(add_clay('c', m, 80, pane()))
    elif i == 3:        # moss and roots
        n = 500; P = np.stack([r.normal(size=n) * .16, np.full(n, -.07), WH - .1 - np.abs(r.normal(size=n)) * .32], -1); c = r.random(n)
        O.append(leaves('moss', P, np.tile([0, -1, .3], (n, 1)), .06, lin(np.array([rgb(['#2c5438', '#4c7c40', '#84a050'][int(v * 3)]) for v in c])), 1))
    p = paint(render(O, 'flat', 128, samples=20), stroke=2.5, detail=.5, edge=.12)
    x0 = int(p.ax) - 65
    p.c, p.n, p.g = p.c[:, x0:x0 + 130], p.n[:, x0:x0 + 130], p.g[:, x0:x0 + 130]; p.ax = 65
    # the cut edges stay solid
    p.c[..., 3] = np.where(p.c[..., 3] > .5, 1, p.c[..., 3])
    return p
for i in range(6): D[f'wall_{i}'] = (lambda i, _k=None: do_wall(i, 'plaster'), i, None, {})
for i in range(4): D[f'wallstone_{i}'] = (lambda i, _k=None: do_wall(i, 'stone'), i, None, {})


# ------------------------------------------------------------------ furniture (origin: a little in front of the tile's middle)
@item('table_0', 'table_1', 'table_2')
def table(i):
    r = np.random.default_rng(i)
    B = [((0, .22 - .4 + k * .2, .50), (.5, .098, .035), shade(W3, r.uniform(.9, 1.1))) for k in range(5)]
    B += [((x, y, .24), (.045, .045, .25), W1) for x in (-.38, .38) for y in (-.2, .64)] + [((0, -.24, .43), (.44, .02, .045), W2)]
    m = Clay()
    if i == 0:
        m.torus((-.14, .2, .555), .13, .02, '#d8d0c0', rot=(0, 0, 0)); m.ball((-.14, .2, .55), (.13, .13, .02), '#e8e0d0'); m.ball((-.14, .2, .60), (.10, .075, .06), '#d09048', k=.01)
        for k in (-1, 0, 1): m.limb((-.14 + k * .05 - .02, .16, .65), (-.14 + k * .05 + .02, .24, .65), .008, .008, '#f0c880', op='paint')
        m.limb((.24, .3, .54), (.24, .3, .70), .035, .032, '#f4e6c4'); m.ball((.24, .3, .55), (.07, .07, .02), GOLD, metal=.6); flame(m, (.24, .3, .78), .9)
    elif i == 1:
        m.ball((.16, .28, .64), (.10, .10, .11), '#4c7c9c', k=.02); m.limb((.16, .28, .72), (.16, .28, .80), .05, .06, '#4c7c9c', k=.03); m.torus((.27, .28, .68), .05, .014, '#4c7c9c', rot=(1.57, 0, 0))
        for x, y in ((-.24, .32), (-.06, .02)): m.limb((x, y, .54), (x, y, .64), .042, .046, '#b0784c'); m.ball((x, y, .65), (.036, .036, .012), '#f8e8c0', k=.003)
        m.ball((-.2, .05, .57), .045, '#d04038'); m.ball((-.29, .02, .57), .043, '#e0a038')
    else:
        O2 = [((-.10, .2, .56), (.15, .11, .02), '#7c3040', (0, 0, .2)), ((-.17, .19, .585), (.07, .10, .016), '#f4ead0', (0, .12, .2)), ((-.03, .22, .585), (.07, .10, .016), '#f4ead0', (0, -.12, .2)), ((.26, .1, .57), (.09, .07, .03), '#3c5c8c', (0, 0, -.3)), ((.26, .1, .63), (.08, .06, .025), '#4c8c5c', (0, 0, .1))]
        B += O2; m.limb((.24, .4, .54), (.24, .4, .62), .035, .03, '#2c2c3c'); m.bend([(.24, .4, .62), (.28, .38, .74), (.36, .36, .82)], [.006, .03, .004], '#f8f4ec')
    return [boxes('t', B, woodx(), .012, .02, i), add_clay('m', m, 110, shiny())]


@item('bed_0', 'bed_1')
def bed(i):
    col = ['#3c6ca8', '#a84850'][i]; hi = ['#7cacd8', '#e08878'][i]
    B = [((x, .22, .17), (.035, .52, .07), W2) for x in (-.40, .40)] + [((0, .74, .42), (.44, .04, .30), W2), ((0, -.30, .22), (.44, .04, .20), W2)]
    B += [((s * .42, y, z), (.045, .045, h), W1) for s in (-1, 1) for y, z, h in ((.74, .44, .44), (-.30, .26, .26))]
    m = Clay()
    m.box((0, .22, .27), (.38, .48, .09), '#f0e8d8', r=.06); m.box((0, .06, .32), (.40, .36, .085), col, r=.07, k=.02)
    m.box((0, .40, .38), (.40, .06, .05), '#f4ecdc', r=.04, k=.02); m.box((0, .58, .41), (.27, .11, .06), '#fbf6ea', r=.055, k=.01)
    for a in range(3):
        for b in range(3): m.box((-.26 + a * .26, -.18 + b * .19, .37), (.075, .06, .06), hi if (a + b) % 2 else shade(col, 1.25), r=.01, op='paint', k=.01)
    m.limb((-.44, -.3, .56), (-.44, -.3, .57), .05, .04, W3, mirror=True); m.limb((-.44, .74, .90), (-.44, .74, .92), .055, .045, W3, mirror=True)
    return [boxes('b', B, wood(), .015), add_clay('m', m, 110, clay_mat('cloth', noise=.08, noise_scale=6, bump=.4, bump_scale=30))]


@item('shelf_0', 'shelf_1', 'shelf_2')
def shelf(i):
    r = np.random.default_rng(i + 3)
    B = [((0, .16, .72), (.48, .02, .70), shade(W1, .7)), ((-.475, .06, .72), (.028, .12, .72), W2), ((.475, .06, .72), (.028, .12, .72), W2), ((0, .05, 1.44), (.52, .15, .035), W3)]
    B += [((0, .05, z), (.46, .11, .022), W3) for z in (.06, .50, .95)]
    m = Clay()
    PAL = ['#a83c3c', '#3c5c94', '#4c8454', '#c89440', '#7c4c8c', '#c86c3c', '#e0d0a8']
    for z, h in ((.08, .36), (.52, .36), (.97, .40)):
        x = -.42
        kind = (int(z * 10) + i) % 3
        while x < .40:
            if kind == 0 and r.random() < .75 or kind == 1:
                w = r.uniform(.022, .042); hh = r.uniform(.65, .95) * h * .5
                B.append(((x + w, .02, z + hh), (w - .003, .085, hh), PAL[r.integers(7)], (0, r.normal() * .05, 0))); B.append(((x + w, -.068, z + hh * 1.4), (w - .002, .002, .012), GOLD)); x += 2 * w
            else:
                c = ['#5cb8b0', '#e09050', '#9c7cd0', '#d8d0c0', '#88b050'][r.integers(5)]; q = r.uniform(.055, .08)
                m.limb((x + q, .02, z + q), (x + q, .02, z + q * 2.1), q, q * .9, c, rough=.2); m.limb((x + q, .02, z + q * 2.9), (x + q, .02, z + q * 3.2), q * .6, q * .6, '#8a5c38'); x += 2 * q + .03
    if not m.ops: m.ball((.3, .0, 1.52), (.08, .08, .07), '#c87848')
    if i == 2: m.ball((-.25, .02, 1.56), (.10, .10, .10), '#4c7c9c'); m.ball((.2, .02, 1.53), (.12, .1, .07), '#b08050')
    return [boxes('s', B, wood(), .006, .01, i), add_clay('m', m, 150, shiny())]


@item('counter_0', 'counter_1', 'counter_2')
def counter(i):
    r = np.random.default_rng(i)
    B = [((0, .1, .30), (.5, .24, .30), W1)] + [((-.4 + k * .2, -.15, .30), (.094, .02, .27), shade(W2, r.uniform(.88, 1.1))) for k in range(5)]
    B += [((0, .08, .635), (.502, .32, .04), W4), ((0, -.17, .06), (.502, .03, .05), W1), ((0, -.17, .54), (.502, .025, .035), W3)]
    m = Clay()
    if i == 1:
        m.limb((-.1, .1, .67), (-.1, .1, .84), .012, .012, GOLD, metal=.7, rough=.3); m.limb((-.28, .1, .85), (.08, .1, .81), .011, .011, GOLD, metal=.7, rough=.3)
        for x, z in ((-.28, .72), (.08, .69)): m.ball((x, .1, z), (.075, .075, .018), GOLD, metal=.7, rough=.3); m.limb((x, .1, z), (x, .1, .83), .004, .004, GOLD)
        m.ball((-.1, .1, .68), (.09, .07, .02), GOLD, metal=.7)
        for k in range(4): m.ball((.28 + (k % 2) * .06, .02 + (k // 2) * .06, .69), (.035, .035, .012), '#ffd860', metal=.6, rough=.3, k=.002)
    elif i == 2:
        for x, c in ((-.22, '#58b878'), (.0, '#d05858'), (.2, '#5888d8')): m.ball((x, .1, .74), .07, c, rough=.12); m.limb((x, .1, .80), (x, .1, .87), .028, .026, c, rough=.12, k=.02); m.ball((x, .1, .885), .026, '#a87848', k=.004)
    else: m.ball((.2, .1, .73), (.12, .09, .06), '#c89858', k=.01); m.ball((-.15, .08, .71), (.10, .12, .035), '#e8dcc0', k=.01)
    return [boxes('c', B, woodx(), .01, .01, i), add_clay('m', m, 120, shiny())]


@item('crate_0', 'crate_1')
def crate(i):
    r = np.random.default_rng(i); h = .30
    B = [((0, .16, h), (h - .02, h - .02, h - .02), W1)]
    for k in range(4):
        q = -h + .075 + k * .15
        B += [((0, .16 - h, h + q), (h, .02, .068), shade(W3, r.uniform(.85, 1.1))), ((q, .16, 2 * h), (.068, h, .02), shade(W4, r.uniform(.85, 1.05)))]
    for s in (-1, 1):
        B += [((s * (h - .04), .16 - h - .02, h), (.05, .022, h), W2), ((s * (h - .04), .16, 2 * h + .02), (.05, h, .02), W3)]
    B += [((0, .16 - h - .02, h), (.045, .018, h * 1.15), W2, (0, .75 if i else -.75, 0))]
    for s in (-1, 1): B.append(((0, .16 - h - .02, h + s * (h - .04)), (h, .024, .05), W2)); B.append(((0, .16 + s * (h - .04), 2 * h + .022), (h, .05, .018), W3))
    O = [boxes('c', B, wood(), .01, .03, i)]
    if i:
        m = Clay()
        for k in range(9): m.ball((-.16 + (k % 3) * .16 + r.normal() * .02, .0 + (k // 3) * .15, .70 + r.uniform(0, .03)), .08, ['#d84838', '#e8a838', '#c83c3c'][k % 3], rough=.35, k=.005)
        O.append(add_clay('a', m, 90, shiny()))
    return O


@item('barrel_0', 'barrel_1')
def barrel(i):
    B = []
    n = 14
    for k in range(n):
        a = k / n * 6.283
        for j, (z, R) in enumerate(((.10, .235), (.27, .275), (.45, .275), (.62, .235))):
            B.append(((math.cos(a) * R, .15 + math.sin(a) * R, z), (.022, .062, .10), shade(W3, .85 + .25 * ((k * 5) % 7) / 7), (0, 0, a)))
    m = Clay()
    for z, R in ((.10, .265), (.28, .30), (.46, .30), (.63, .262)): m.torus((0, .15, z), R, .018, IRON, metal=.6, rough=.45)
    m.ball((0, .15, .67), (.22, .22, .03), W4 if not i else '#4c8cb0', rough=.9 if not i else .1, k=.004)
    if not i: m.limb((-.18, .15, .70), (.18, .15, .70), .012, .012, W1, op='paint')
    return [boxes('b', B, wood(), .012), add_clay('m', m, 110, shiny())]


@item('pot_0', 'pot_1', 'pot_2')
def pot(i):
    c, b = [('#c0683c', '#f0c888'), ('#3c7088', '#d8e8e0'), ('#8c5a78', '#f0c060')][i]
    m = Clay()
    m.ball((0, .1, .22), (.21, .21, .21), c, rough=.4); m.limb((0, .1, .38), (0, .1, .46), .10, .13, c, k=.05, rough=.4); m.torus((0, .1, .48), .125, .026, shade(c, 1.2), rough=.4)
    m.ball((0, .1, .50), (.10, .10, .03), '#241c28', k=.004)
    m.torus((0, .1, .24), .21, .014, b, op='paint', k=.01); m.torus((0, .1, .16), .20, .010, b, op='paint', k=.01)
    for k in range(9): m.ball((math.cos(k * .7) * .21, .1 + math.sin(k * .7) * .21, .20), .02, b, op='paint', k=.008)
    O = [add_clay('p', m, 110, shiny())]
    if i == 1:
        r = np.random.default_rng(1); n = 160
        d = r.normal(size=(n, 3)); d[:, 2] = np.abs(d[:, 2]) + .4; d /= np.linalg.norm(d, axis=1, keepdims=True)
        O.append(leaves('l', np.array([0, .1, .5]) + d * r.uniform(.08, .32, n)[:, None], d, .13, lin(np.array([rgb(['#2c6c3c', '#4c9848', '#90c858'][k]) for k in r.integers(0, 3, n)])), 1))
    return O


def chest(open_):
    body, dark, B = '#8c4c28', W1, []
    for k in range(3): B.append(((0, -.10, .07 + k * .115), (.34, .025, .054), shade(body, .9 + .1 * k)))
    B += [((0, .10, .18), (.34, .20, .18), dark if not open_ else '#301c14')]
    m = Clay()
    trim_ = dict(metal=.65, rough=.35)
    for x in (-.32, 0, .32): B.append(((x, -.128, .18), (.035, .014, .185), GOLD, trim_))
    for z in (.02, .35): B.append(((0, -.128, z), (.36, .014, .022), GOLD, trim_))
    if not open_:
        for k in range(9):
            a = math.pi * (k + .5) / 9
            B.append(((0, .10 - math.cos(a) * .215, .36 + math.sin(a) * .16), (.35, .045, .018), shade(body, .85 + .06 * (k % 4)), (-(a - math.pi / 2), 0, 0)))
            for x in (-.32, 0, .32): B.append(((x, .10 - math.cos(a) * .228, .36 + math.sin(a) * .175), (.036, .046, .014), GOLD, (-(a - math.pi / 2), 0, 0), trim_))
        m.box((0, -.15, .36), (.055, .03, .07), GOLD, r=.02, **trim_); m.ball((0, -.185, .355), .018, '#2c1c1c', op='paint')
    else:
        for k in range(9):
            a = math.pi * (k + .5) / 9
            B.append(((0, .36 + math.sin(a) * .13, .44 - math.cos(a) * .0 + .20 * (k / 8)), (.35, .03, .06), shade(body, .7 + .05 * (k % 3))))
        B.append(((0, .32, .42), (.34, .02, .24), '#4c2c1c')); B.append(((0, .32, .66), (.36, .03, .022), GOLD, trim_)); B.append(((0, .30, .52), (.30, .02, .10), '#5c2c1c'))
        m.ball((0, .10, .30), (.28, .14, .035), '#5c2838')
    if not m.ops: m.ball((0, 0, 0), .01, GOLD)
    return [boxes('c', B, wood(), .008), add_clay('m', m, 90, shiny())]
D['chest'] = (lambda i: chest(False), 0, 'world', {}); D['chestOpen'] = (lambda i: chest(True), 0, 'world', {})


@item('lamp')
def lamp(i):
    m = Clay()
    m.ball((0, .1, .03), (.15, .15, .035), IRON, metal=.6, rough=.4); m.limb((0, .1, .03), (0, .1, 1.05), .026, .02, IRON, metal=.6, rough=.4)
    for z in (.3, .75): m.ball((0, .1, z), .036, GOLD, metal=.6, rough=.3)
    m.torus((0, .1, 1.08), .10, .015, GOLD, metal=.6); m.limb((0, .1, 1.10), (0, .1, 1.28), .085, .10, '#ffc860', glow=1.3); m.ball((0, .06, 1.17), (.05, .05, .08), '#fff0b0', glow=2.5, op='paint', k=.03)
    m.limb((0, .1, 1.33), (0, .1, 1.42), .115, .02, IRON, metal=.5)
    return [add_clay('m', m, 170, shiny())]


@item('torch', view='flat')
def torch(i):
    m = Clay()
    m.box((0, .02, .62), (.05, .02, .12), IRON, metal=.6); m.torus((0, -.06, .70), .06, .016, IRON, metal=.6)
    m.limb((0, -.04, .50), (0, -.09, .88), .028, .045, W2); m.ball((0, -.09, .92), (.065, .06, .06), '#7a3c1c', glow=.6); flame(m, (0, -.10, 1.03), 1.7)
    return [add_clay('m', m, 130, shiny())]


@item('candleOut', 'candleLit')
def candle(i):
    m = Clay(); k = dict(metal=.65, rough=.3)
    m.ball((0, .1, .03), (.15, .15, .04), GOLD, **k); m.limb((0, .1, .03), (0, .1, .62), .024, .02, GOLD, **k); m.ball((0, .1, .35), .045, GOLD, **k)
    for x, z in ((-.17, .66), (0, .74), (.17, .66)):
        m.bend([(0, .1, .52), (x * .7, .1, .50), (x, .1, z - .06)], [.014, .014, .02], GOLD, **k); m.ball((x, .1, z - .04), (.05, .05, .018), GOLD, **k)
        m.limb((x, .1, z - .02), (x, .1, z + .13), .028, .025, '#f4e8c8')
        if i: flame(m, (x, .1, z + .21), .8)
    return [add_clay('m', m, 140, shiny())]


@item('statue', 'pillar_0', 'pillar_1')
def column(i):
    r = np.random.default_rng(i)
    B = [((0, .15, .08), (.36, .32, .08), ST[1]), ((0, .15, .20), (.29, .26, .05), ST[2])]
    m = Clay(); c = ST[3]
    if i:
        def fl(p):
            x, y, z = p[..., 0], p[..., 1] - .15, p[..., 2]; a = np.arctan2(y, x)
            rad = .225 - .02 * np.abs(np.cos(a * 6)) - .02 * np.clip((z - .3) / 1.4, 0, 1)
            return np.maximum((np.sqrt(x * x + y * y) - rad) * .8, np.maximum(.2 - z, z - 1.62))
        m.fn(fl, (-.25, -.1, .2), (.25, .4, 1.62), c)
        for z in (.27, 1.60): m.torus((0, .15, z), .215, .035, ST[2])
        B += [((0, .15, 1.68), (.24, .22, .045), ST[2]), ((0, .15, 1.76), (.28, .25, .045), ST[3])]
        if i == 2: m.limb((.12, -.1, 1.3), (-.1, -.1, 1.0), .012, .006, ST[0], op='paint'); m.limb((-.1, -.1, 1.0), (.02, -.1, .75), .008, .004, ST[0], op='paint')
    else:   # a keeper holding up a shard
        m.skirt(.24, .86, .23, .12, c, folds=9, depth=.022, c=(0, .15)); m.ball((0, .15, .92), (.15, .11, .16), c, k=.05); m.ball((0, .13, 1.18), (.085, .09, .105), c, k=.02)
        m.ball((0, .17, 1.20), (.11, .11, .13), ST[2], k=.02); m.ball((0, .06, 1.17), (.06, .06, .08), ST[0], op='cut', k=.02); m.ball((0, .10, 1.16), (.06, .06, .08), c, k=.01)
        for s in (-1, 1): m.bend([(s * .13, .14, 1.02), (s * .17, .0, .92), (s * .05, -.09, 1.02)], [.05, .042, .03], c, k=.03)
        m.ball((0, -.10, 1.12), (.045, .045, .09), '#8cdcff', glow=.7, rough=.1)
    return [boxes('b', B, stone(), .02, .03, i), add_clay('m', m, 150, stone())]


@item('shrine')
def shrine(i):
    B = [((0, .2, .22), (.46, .26, .22), ST[1]), ((0, .2, .46), (.5, .30, .04), ST[3]), ((0, -.09, .30), (.18, .012, .22), '#a83c4c'), ((0, -.075, .50), (.18, .02, .012), '#a83c4c'), ((0, -.105, .12), (.18, .012, .02), GOLD, dict(metal=.5))]
    m = Clay()
    m.torus((0, .3, .85), .20, .022, GOLD, rot=(1.57, 0, 0), metal=.65, rough=.3); m.ball((0, .3, .85), (.075, .05, .075), '#ffe8a0', glow=1.2)
    for k in range(8):
        a = k * .7854; m.limb((math.cos(a) * .22, .3, .85 + math.sin(a) * .22), (math.cos(a) * .31, .3, .85 + math.sin(a) * .31), .024, .004, GOLD, metal=.65, rough=.3)
    m.limb((0, .3, .5), (0, .3, .66), .05, .025, GOLD, metal=.65)
    for x in (-.36, .36): m.limb((x, .14, .5), (x, .14, .64), .036, .032, '#f4e8c8'); flame(m, (x, .14, .72), .9)
    return [boxes('b', B, stone(), .02, .02), add_clay('m', m, 150, shiny())]


@item('stairsUp')
def stairs_up(i):
    r = np.random.default_rng(2)
    B = []
    for k in range(6):
        h = (k + 1) * .115
        for q in (-1, 1): B.append(((q * .2, -.22 + k * .16, h / 2), (.197, .085, h / 2), shade(ST[r.integers(1, 4)], .85 + .05 * k)))
    for s in (-1, 1): B += [((s * .45, -.18 + k * .2, .16 + k * .13), (.055, .11, .16 + k * .13), ST[0 + k % 2]) for k in range(5)]
    return [boxes('b', B, stone(), .018, .03)]


@item('stairsDown')
def stairs_down(i):
    B = [((0, 0, -.9), (.44, .44, .02), '#0c0a14')]
    for k in range(6): B.append(((0, .36 - k * .13, -.06 - k * .12), (.42, .07, .06), shade(ST[2], 1.0 - .15 * k)))
    for s in (-1, 1): B += [((s * .47, 0, .01), (.06, .53, .05), ST[2]), ((s * .43, 0, -.4), (.02, .47, .4), shade(ST[0], .5))]
    B += [((0, .50, .01), (.53, .05, .05), ST[3]), ((0, .455, -.4), (.42, .02, .4), shade(ST[0], .4))]
    return [boxes('b', B, stone(), .015, .02)]


@item('door', view='flat')
def door(i):
    B = [((-.26 + k * .13, 0, .62), (.062, .03, .60), shade('#8c5430', .85 + .08 * (k % 3))) for k in range(5)]
    B += [((s * .38, -.02, .64), (.065, .06, .68), ST[2]) for s in (-1, 1)] + [((0, -.02, 1.33), (.45, .07, .08), ST[3])] + [((0, -.04, z), (.32, .012, .03), IRON, dict(metal=.5)) for z in (.3, .95)]
    m = Clay(); m.torus((.18, -.07, .62), .045, .012, GOLD, rot=(1.57, 0, 0), metal=.6)
    return [boxes('b', B, wood(), .012), add_clay('m', m, 60, shiny())]


@item('arch', view='people')
def arch(i):
    r = np.random.default_rng(0); B = []
    for s in (-1, 1):
        for k in range(6): B.append(((s * .47, 0, .11 + k * .2), (.09, .12, .095), ST[r.integers(1, 4)]))
    for k in range(9):
        a = math.pi * (k + .5) / 9; B.append(((math.cos(a) * .47, 0, 1.24 + math.sin(a) * .40), (.095, .12, .082), ST[r.integers(1, 4)], (0, -a, 0)))
    return [boxes('b', B, stone(), .02, .03)]


@item('portcullis', view='people')
def port(i):
    m = Clay(); k = dict(metal=.55, rough=.5)
    for x in np.linspace(-.42, .42, 6): m.limb((x, 0, .10), (x, 0, 1.4), .026, .026, IRON, **k); m.limb((x, 0, .12), (x, 0, 0), .034, .004, IRON, **k)
    for z in (.3, .65, 1.0, 1.35): m.limb((-.48, 0, z), (.48, 0, z), .024, .024, '#5c5868', **k)
    return [add_clay('m', m, 150, shiny())]


@item('lever')
def lever(i):
    m = Clay(); m.limb((0, .08, .2), (.18, .02, .62), .026, .022, IRON, metal=.5); m.ball((.19, .02, .66), .055, '#d04838', rough=.3); m.torus((0, .04, .24), .10, .026, GOLD, rot=(1.2, 0, 0), metal=.6)
    return [boxes('b', [((0, .1, .10), (.24, .18, .10), ST[1]), ((0, .1, .21), (.18, .13, .03), ST[2])], stone(), .02), add_clay('m', m, 90, shiny())]


@item('anvil')
def anvil(i):
    m = Clay(); k = dict(metal=.6, rough=.35)
    m.box((0, .1, .42), (.19, .10, .06), '#6c6c7c', r=.02, **k); m.limb((.17, .1, .43), (.36, .1, .45), .06, .012, '#6c6c7c', **k); m.box((0, .1, .33), (.08, .065, .07), '#585868', k=.04, **k); m.box((0, .1, .26), (.15, .10, .03), '#585868', k=.04, **k)
    m.limb((-.05, .1, .52), (.1, .02, .52), .016, .016, W3); m.box((-.08, .115, .53), (.04, .07, .04), IRON, r=.01, **k)
    s = Clay(); s.limb((0, .1, 0), (0, .1, .20), .22, .20, W2); s.ball((0, .1, .22), (.18, .18, .01), W4, op='paint')
    return [add_clay('m', m, 130, shiny()), add_clay('s', s, 70, wood())]


def furnace(i):
    r = np.random.default_rng(3); B = []
    for j in range(6):
        w = .46 - max(0, j - 3) * .10; n = 4
        for k in range(n):
            x = -w + (k + .5) * 2 * w / n + (.03 if j % 2 else -.03)
            if j < 3 and abs(x) < .20: continue
            B.append(((x, .2, .10 + j * .19), (w / n - .006, .28 - max(0, j - 3) * .05, .09), shade(['#8c5444', '#a0644c', '#7c4c48'][r.integers(3)], r.uniform(.85, 1.1))))
    B += [((0, -.08, .61), (.27, .06, .05), ST[3]), ((0, .36, .3), (.24, .04, .3), '#1c1014' if i else '#ff7a28', {} if i else dict(glow=1.2))]
    m = Clay()
    for k in range(9): m.ball((-.17 + (k % 5) * .085, .02 + (k // 5) * .1, .06), .06, '#3c2420' if i else ['#ff6820', '#a83418', '#ffb040'][k % 3], glow=0 if i else 1.3, k=.01)
    if not i:
        for x, s in ((-.1, 1.5), (.02, 2.2), (.12, 1.4)): flame(m, (x, .08, .20), s)
    return [boxes('b', B, stone(), .015, .03), add_clay('m', m, 90, shiny())]
D['furnace'] = (lambda i: furnace(0), 0, 'world', {}); D['furnaceCold'] = (lambda i: furnace(1), 1, 'world', {})


@item('bellows')
def bellows(i):
    B = [((-.14, .1, .42), (.24, .18, .025), W3, (0, -.2, 0)), ((-.14, .1, .20), (.24, .18, .025), W2), ((-.42, .1, .48), (.10, .03, .02), W2, (0, -.2, 0))]
    m = Clay()
    for k in range(4): m.box((-.14 + .012 * k, .1, .23 + k * .045), (.20 + .02 * (k % 2), .15 + .02 * (k % 2), .024), '#8c4038', r=.02, k=.01)
    m.limb((.1, .1, .28), (.40, .1, .16), .06, .024, IRON, metal=.5)
    return [boxes('b', B, wood(), .012), add_clay('m', m, 100, plain())]


@item('mirror', 'tallmirror', view='people')
def mirror(i):
    m = Clay(); h = .5 if not i else .62; z = .72 if not i else .80; g = dict(metal=.6, rough=.3)
    m.ball((0, 0, z), (.30, .05, h), GOLD if not i else '#6c5c8c', **g); m.ball((0, -.035, z), (.24, .03, h - .06), '#a8d4f0' if not i else '#8c94c8', glow=.35, rough=.05, k=.004)
    m.limb((-.14, -.07, z + .1), (.02, -.07, z + .32), .02, .012, '#ffffff', op='paint', glow=.6, k=.02); m.ball((0, -.03, z + h + .02), (.09, .05, .07), GOLD if not i else '#9c7cc8', **g)
    m.limb((-.26, .02, .05), (-.24, .02, z), .026, .022, GOLD if not i else '#54486c', mirror=True, **g); m.limb((-.26, -.12, .03), (-.26, .16, .03), .028, .028, GOLD if not i else '#54486c', mirror=True, **g)
    return [add_clay('m', m, 150, shiny())]


@item('clock', 'bigclock', view='people')
def clock(i):
    s = 1 + .25 * i; B = [((0, 0, .70 * s), (.20 * s, .10, .66 * s), W1), ((0, -.02, .05), (.25 * s, .14, .06), W2), ((0, -.02, 1.38 * s), (.25 * s, .13, .05), W2), ((0, -.11, .48 * s), (.12 * s, .012, .30 * s), '#2c1c24')]
    m = Clay(); g = dict(metal=.6, rough=.3)
    m.ball((0, -.10, 1.10 * s), (.16 * s, .03, .16 * s), '#f8ecd0', k=.004); m.torus((0, -.11, 1.10 * s), .165 * s, .018, GOLD, rot=(1.57, 0, 0), **g)
    m.limb((0, -.135, 1.1 * s), (0, -.135, 1.22 * s), .010, .006, '#2c2030'); m.limb((0, -.135, 1.1 * s), (.075 * s, -.135, 1.07 * s), .011, .007, '#2c2030')
    m.limb((0, -.13, .74 * s), (.03, -.13, .40 * s), .007, .007, GOLD, **g); m.ball((.03, -.13, .36 * s), (.055, .02, .055), GOLD, **g); m.ball((0, -.02, 1.48 * s), (.06, .06, .08), GOLD, **g)
    return [boxes('b', B, wood(), .015), add_clay('m', m, 150, shiny())]


@item('cradle')
def cradle(i):
    B = [((s * .20, .12, .30), (.02, .30, .11), W3, (0, s * .25, 0)) for s in (-1, 1)] + [((0, y, .32), (.20, .02, h), W2) for y, h in ((-.18, .13), (.42, .20))] + [((0, y, .10), (.26, .03, .03), W1) for y in (-.14, .38)]
    m = Clay(); m.box((0, .1, .33), (.16, .26, .06), '#b8a8e0', r=.05); m.box((0, .32, .38), (.12, .07, .04), '#fbf6ea', r=.035); m.ball((0, .3, .85), .02, GOLD)
    return [boxes('b', B, wood(), .015), add_clay('m', m, 90, plain())]


@item('portrait', view='flat')
def portrait(i):
    B = [((0, 0, .92), (.24, .02, .32), '#3c2c3c')] + [((s * .26, -.02, .92), (.04, .035, .37), GOLD, dict(metal=.55, rough=.35)) for s in (-1, 1)] + [((0, -.02, .92 + s * .34), (.30, .035, .04), GOLD, dict(metal=.55, rough=.35)) for s in (-1, 1)] + [((s * .26, -.022, .92 + q * .34), (.055, .037, .055), GOLD, dict(metal=.55, rough=.35)) for s in (-1, 1) for q in (-1, 1)]
    m = Clay(); m.ball((0, -.03, .98), (.075, .02, .095), '#d8b090', k=.01); m.ball((0, -.02, 1.02), (.10, .02, .10), '#5c3c30', k=.01); m.ball((0, -.035, .97), (.065, .02, .085), '#e0b898', k=.005); m.ball((0, -.025, .74), (.17, .02, .14), '#7c3040', k=.02)
    return [boxes('b', B, shiny(), .012), add_clay('m', m, 90, plain())]


@item('banner', view='flat')
def banner(i):
    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        return np.maximum.reduce([np.abs(x) - .25, np.abs(y - .02 * np.sin(x * 18 + z * 3)) - .012, .28 + np.abs(x) * .7 - .0 - z, z - 1.35]) * .7
    m = Clay(); m.fn(f, (-.26, -.04, .25), (.26, .04, 1.36), '#6c2c6c'); m.torus((0, 0, .92), .12, .028, GOLD, rot=(1.57, 0, 0), op='paint'); m.ball((0, 0, .92), .05, '#f8d880', op='paint', k=.01)
    m.limb((-.23, 0, .4), (-.23, 0, 1.35), .02, .02, GOLD, op='paint', mirror=True); m.limb((-.31, 0, 1.36), (.31, 0, 1.36), .022, .022, GOLD, metal=.6)
    return [add_clay('m', m, 150, plain())]


@item('throne', view='people')
def throne(i):
    B = [((0, .1, .20), (.32, .26, .20), '#3c3050'), ((0, .30, .85), (.30, .06, .66), '#3c3050'), ((-.32, .06, .46), (.055, .24, .07), '#54446c'), ((.32, .06, .46), (.055, .24, .07), '#54446c')]
    m = Clay(); g = dict(metal=.6, rough=.3); m.box((0, .08, .43), (.24, .20, .05), '#a02c44', r=.04); m.box((0, .23, .88), (.21, .03, .38), '#a02c44', r=.05)
    for x, h in ((-.26, 1.72), (0, 1.90), (.26, 1.72)): m.limb((x, .3, 1.45), (x, .3, h), .055, .008, GOLD, **g)
    m.ball((0, .25, 1.50), (.07, .05, .07), '#c060ff', glow=.8); m.ball((-.32, -.18, .47), .06, GOLD, mirror=True, **g)
    return [boxes('b', B, stone(), .02), add_clay('m', m, 150, shiny())]


@item('armsrack')
def rack(i):
    B = [((0, .2, z), (.44, .03, .035), W2) for z in (.35, .80)] + [((s * .42, .2, .48), (.035, .05, .48), W1) for s in (-1, 1)]
    m = Clay(); k = dict(metal=.7, rough=.25)
    for x in (-.28, -.1): m.limb((x, .12, .95), (x, .12, .22), .034, .008, '#c4ccd8', flat=(1, .4), **k); m.limb((x - .07, .12, .97), (x + .07, .12, .97), .018, .018, GOLD, **k); m.limb((x, .12, .97), (x, .12, 1.12), .02, .02, W1); m.ball((x, .12, 1.14), .028, GOLD, **k)
    m.limb((.12, .12, .05), (.12, .12, 1.2), .016, .016, W3); m.limb((.12, .12, 1.18), (.12, .12, 1.42), .045, .003, '#c4ccd8', flat=(1, .4), **k)
    m.ball((.32, .10, .55), (.15, .04, .18), '#3c5c94', rough=.4); m.torus((.32, .10, .55), .14, .02, GOLD, rot=(1.57, 0, 0), **k); m.ball((.32, .05, .55), .04, GOLD, **k)
    return [boxes('b', B, wood(), .012), add_clay('m', m, 170, shiny())]


@item('biglamp', 'biglampLit', view='people')
def biglamp(i):
    m = Clay(); g = dict(metal=.6, rough=.35)
    m.ball((0, 0, .05), (.28, .28, .06), '#54486c', **g); m.limb((0, 0, .05), (0, 0, .85), .06, .045, '#54486c', **g); m.torus((0, 0, .5), .07, .022, GOLD, **g)
    m.limb((0, 0, .9), (0, 0, 1.0), .22, .26, '#54486c', **g); m.limb((0, 0, 1.12), (0, 0, 1.42), .20, .22, '#ffd070' if i else '#3c4458', glow=1.4 if i else 0, rough=.15)
    if i: m.ball((0, -.14, 1.25), (.11, .1, .15), '#fff4c8', glow=2.4, op='paint', k=.06)
    for a in range(6): m.limb((math.cos(a * 1.05) * .23, math.sin(a * 1.05) * .23, 1.0), (math.cos(a * 1.05) * .25, math.sin(a * 1.05) * .25, 1.52), .018, .018, GOLD, **g)
    m.limb((0, 0, 1.55), (0, 0, 1.75), .27, .03, '#54486c', **g); m.ball((0, 0, 1.80), .045, GOLD, **g)
    return [add_clay('m', m, 160, shiny())]


@item('chainheap')
def chains(i):
    r = np.random.default_rng(1); m = Clay()
    for k in range(38):
        a, q = r.uniform(0, 6.28), r.random() ** .5 * .32
        m.torus((math.cos(a) * q, .1 + math.sin(a) * q * .8, .04 + (.34 - q) * r.uniform(.2, .9)), .065, .018, shade('#6c6878', r.uniform(.8, 1.2)), rot=tuple(r.uniform(-1, 1, 3)), metal=.6, rough=.4, sy=1.4, k=.003)
    return [add_clay('m', m, 150, shiny())]


@item('villagebell', 'bellframe', view='people')
def bell(i):
    B = [((s * .40, 0, .72), (.05, .06, .72), W2) for s in (-1, 1)] + [((0, 0, 1.44), (.52, .07, .06), W3)] + [((s * .28, 0, 1.24), (.03, .04, .20), W1, (0, s * .8, 0)) for s in (-1, 1)] + [((s * .40, 0, .05), (.12, .22, .05), W1) for s in (-1, 1)]
    m = Clay(); g = dict(metal=.7, rough=.28)
    if i: m.limb((0, 0, 1.4), (0, 0, 1.1), .012, .012, '#c8b080')
    else: m.skirt(.72, 1.26, .27, .10, '#d89c3c', k=.03, sy=1, **g); m.ball((0, 0, 1.24), (.13, .13, .09), '#d89c3c', k=.05, **g); m.torus((0, 0, .74), .255, .03, '#f0bc58', **g); m.torus((0, 0, 1.12), .16, .014, '#f0bc58', **g); m.ball((0, -.02, .68), .055, IRON)
    return [boxes('b', B, wood(), .015), add_clay('m', m, 140, shiny())]


@item('grave_0', 'grave_1')
def grave(i):
    m = Clay(); m.box((0, .1, .30), (.21, .07, .30), ST[2], r=.05, rot=(0, .06 - i * .13, 0)); m.ball((0, .1, .58), (.21, .07, .16), ST[2], k=.04); m.torus((0, .03, .50), .07, .012, ST[0], rot=(1.57, 0, 0), op='paint'); m.limb((-.1, .03, .32), (.1, .03, .32), .012, .012, ST[0], op='paint'); m.limb((-.08, .03, .25), (.08, .03, .25), .012, .012, ST[0], op='paint')
    m.ball((0, .05, .02), (.30, .22, .07), '#5c5048', k=.05)
    r = np.random.default_rng(i); n = 160; P = np.stack([r.normal(size=n) * .18, r.uniform(-.1, .04, n), np.abs(r.normal(size=n)) * .10 + .03], -1)
    return [add_clay('m', m, 100, stone()), leaves('l', P, np.tile([0, -.5, .8], (n, 1)), .07, lin(np.array([rgb(['#3c6438', '#64904c', '#9cb464'][k]) for k in r.integers(0, 3, n)])), i)]


@item('cat')
def cat(i):
    m = Clay(); c = '#e8dcd0'; d = '#4c4450'
    m.ball((0, .1, .17), (.13, .16, .16), c, k=.04); m.ball((0, .0, .22), (.09, .08, .14), c, k=.04); m.ball((0, -.02, .40), (.10, .09, .085), c, k=.03)
    m.limb((-.06, -.01, .46), (-.075, -.01, .545), .036, .006, d, mirror=True, k=.01); m.ball((-.04, -.105, .41), .016, '#3c9c5c', op='paint', mirror=True, glow=.2); m.ball((0, -.11, .385), .010, '#e08890', op='paint')
    m.bend([(.1, .2, .06), (.24, .1, .05), (.18, -.06, .06)], [.04, .036, .03], d, k=.03); m.ball((.05, .2, .27), (.07, .07, .06), d, op='paint', k=.03); m.limb((-.045, -.05, .15), (-.045, -.07, .03), .034, .034, c, mirror=True, k=.02)
    return [add_clay('m', m, 130, clay_mat('fur', noise=.08, noise_scale=20, bump=.5, bump_scale=60))]


# ------------------------------------------------------------------ things to dress a room, shop or smithy with
def deco_room(i):
    r = np.random.default_rng(i + 40); m = Clay(); B = []; O = []; W, H = W2, W3
    tuft = lambda P, cols, size=.05, sh='needle': O.append(leaves('t', np.array(P), np.tile([0, -.4, 1], (len(P), 1)), size, lin(np.array([rgb(cols[k % len(cols)]) for k in range(len(P))])), i, sh, .5))
    if i == 0:      # round rug
        def disc(x, y, q, z, c, n=48):
            t = np.linspace(0, 6.283, n, endpoint=False); O.append(add_mesh('d', np.stack([x + np.cos(t) * q, y + np.sin(t) * q, t * 0 + z], 1), [tuple(range(n))], lin(rgb(c)), .9, mat=clay_mat('cloth', noise=.08, noise_scale=6, bump=.4, bump_scale=40), smooth=False))
        for k, (q, c) in enumerate(((.82, '#7c2c40'), (.75, '#e0b868'), (.70, '#a83c4c'), (.50, '#f0dcb0'), (.46, '#34687c'), (.26, '#e0b868'), (.21, '#a83c4c'))): disc(0, .1, q, .01 + k * .003, c)
        for k in range(12): a = k * .5236; disc(math.cos(a) * .60, .1 + math.sin(a) * .60, .055, .035, '#f0dcb0', 4); disc(math.cos(a + .26) * .36, .1 + math.sin(a + .26) * .36, .04, .036, '#f0dcb0', 16)
        m.ball((0, .1, 0), .01, W1)
        a = np.arange(0, 6.283, .05); tuft(np.stack([np.cos(a) * .83, .1 + np.sin(a) * .83, a * 0 + .015], 1), ['#e0b868', '#c89c50'], .09)
    elif i == 1:    # long rug
        B += [((0, .1, .012), (1.0, .42, .012), '#34507c'), ((0, .1, .016), (.95, .37, .012), '#e0b868'), ((0, .1, .020), (.92, .34, .012), '#9c3444')]
        for k in range(5):
            x = -.72 + k * .36; B += [((x, .1, .026), (.16, .16, .010), '#f0dcb0', (0, 0, .785)), ((x, .1, .030), (.115, .115, .010), '#34507c', (0, 0, .785)), ((x, .1, .034), (.05, .05, .010), '#e0b868', (0, 0, .785))]
        for s in (-1, 1): y = np.linspace(-.31, .51, 40); tuft(np.stack([y * 0 + s * 1.03, y, y * 0 + .01], 1), ['#f0dcb0'], .10)
        m.ball((0, .1, .0), .01, W1)
    elif i == 2:    # weapon rack
        B += [((s * .52, .18, .55), (.045, .06, .55), W1) for s in (-1, 1)] + [((0, .16, z), (.54, .035, .04), W3) for z in (.42, .92)] + [((s * .52, .1, .04), (.06, .2, .04), W1) for s in (-1, 1)]
        g = dict(metal=.65, rough=.25)
        for x, l in ((-.38, 1.0), (-.20, .86)): m.limb((x, .08, l), (x, .08, .16), .036, .008, '#c8d0dc', flat=(1, .4), **g); m.limb((x - .08, .08, l + .02), (x + .08, .08, l + .02), .02, .02, GOLD, **g); m.limb((x, .08, l + .02), (x, .08, l + .17), .021, .02, '#6c3428'); m.ball((x, .08, l + .19), .03, GOLD, **g)
        m.limb((.02, .08, .04), (.02, .08, 1.20), .02, .02, W3); m.box((.10, .08, 1.08), (.09, .018, .12), '#a8b0c0', r=.015, taper=0, **g); m.ball((.19, .08, 1.08), (.03, .02, .15), '#dce4ec', k=.01, **g)
        m.limb((.24, .08, .04), (.24, .08, 1.24), .017, .017, W3); m.limb((.24, .08, 1.22), (.24, .08, 1.46), .05, .003, '#c8d0dc', flat=(1, .4), **g)
        m.ball((.42, .02, .55), (.17, .045, .20), '#a83c3c', rough=.4); m.torus((.42, .02, .55), .16, .02, '#b8c0cc', rot=(1.57, 0, 0), sy=1.15, **g); m.ball((.42, -.03, .55), .045, GOLD, **g)
    elif i == 3:    # potion shelf
        B += [((0, .15, .58), (.46, .02, .56), shade(W1, .75))] + [((s * .46, .06, .58), (.03, .11, .58), W2) for s in (-1, 1)] + [((0, .05, z), (.45, .11, .022), W3) for z in (.05, .42, .80)] + [((0, .05, 1.17), (.52, .14, .035), W3)]
        cs = ['#4cc8a0', '#e8586c', '#5898e8', '#f0b040', '#b078e0', '#8cd850']
        for z in (.07, .44, .82, 1.205):
            x = -.40
            while x < .33:
                q = r.uniform(.05, .075); c = cs[r.integers(6)]; k = r.integers(3)
                if k: m.ball((x + q, .0, z + q), q, c, rough=.08, glow=.28, k=.003); m.limb((x + q, .0, z + 1.8 * q), (x + q, .0, z + 2.8 * q), q * .36, q * .4, shade(c, 1.25), rough=.08, k=.015); m.ball((x + q, 0, z + 3.05 * q), q * .42, '#a87848', k=.002)
                else: m.limb((x + q, .0, z + q * .7), (x + q, .0, z + q * 2.6), q * .7, q * .65, c, rough=.08, glow=.28, k=.003); m.ball((x + q, 0, z + 3.3 * q), q * .5, '#a87848', k=.002)
                x += 2 * q + r.uniform(.02, .06)
    elif i == 4:    # hanging herbs, on a pole
        m.limb((-.5, .1, 1.50), (.5, .1, 1.50), .024, .024, W2); [m.limb((s * .42, .1, 1.5), (s * .42, .1, 1.72), .008, .008, '#c8b080') for s in (-1, 1)]
        for k, (x, cs, l) in enumerate(((-.38, ['#5c8c3c', '#84b058'], .42), (-.19, ['#8c5cb0', '#b890d8', '#5c7c48'], .46), (.0, ['#d8a840', '#f0d070', '#8c8c40'], .38), (.19, ['#4c7c48', '#7ca868'], .50), (.38, ['#c85848', '#e88870', '#6c8040'], .40))):
            m.limb((x, .08, 1.52), (x, .06, 1.40), .012, .022, '#c8b080', k=.003); n = 130; t = r.random(n) ** .7; O.append(leaves('h', np.stack([x + r.normal(size=n) * .055 * t, .06 + r.normal(size=n) * .04 * t, 1.42 - t * l], 1), np.tile([0, -1, -.2], (n, 1)), .085, lin(np.array([rgb(cs[int(j)]) for j in r.integers(0, len(cs), n)])), k, 'leaf', .5))
    elif i == 5:    # stool
        m.ball((0, .1, .42), (.21, .19, .045), W3, k=.004); m.torus((0, .1, .43), .12, .008, W2, op='paint', k=.006); [m.limb((math.cos(a) * .10, .1 + math.sin(a) * .09, .40), (math.cos(a) * .20, .1 + math.sin(a) * .17, .0), .030, .024, W2, k=.004) for a in (.9, 2.4, 3.9, 5.5)]; m.torus((0, .1, .17), .155, .013, W1, k=.004)
    elif i == 6:    # chair
        B += [((-.2 + k * .1, .1, .42), (.048, .20, .025), shade(W3, r.uniform(.9, 1.1))) for k in range(5)] + [((s * .21, y, .21), (.028, .028, .21), W2) for s in (-1, 1) for y in (-.07, .27)] + [((s * .21, .30, .68), (.028, .028, .30), W2) for s in (-1, 1)] + [((0, .30, z), (.22, .018, .04), W3) for z in (.62, .76)] + [((0, .30, .92), (.25, .025, .055), W3)]
        m.box((0, .09, .47), (.19, .17, .035), '#a84850', r=.03); m.ball((0, .275, .92), (.04, .02, .03), GOLD, op='paint', k=.01)
    elif i == 7:    # basket of bread and apples
        for j in range(5): m.torus((0, .1, .05 + j * .05), .17 + .012 * j, .032, shade('#c89850', .85 + .08 * (j % 2)), k=.006, sy=.85)
        m.ball((0, .1, .10), (.18, .15, .10), '#6c4828', k=.004); m.bend([(-.21, .1, .26), (-.17, .1, .50), (0, .1, .58), (.17, .1, .50), (.21, .1, .26)], [.022, .022], '#a87840', k=.004)
        [m.ball((x, y, .30), .07, c, rough=.35, k=.003) for x, y, c in ((-.09, .02, '#d04038'), (.03, -.01, '#e0a038'), (.10, .10, '#c83c3c'), (-.04, .14, '#88b048'))]; m.limb((-.13, .2, .33), (.12, .22, .40), .045, .04, '#d8a058', k=.003)
        for k in range(14): a = 3.2 + k * .23; m.limb((math.cos(a) * .19, .1 + math.sin(a) * .165, .03), (math.cos(a) * .23, .1 + math.sin(a) * .195, .27), .008, .008, '#8c5c2c', op='paint', k=.01)
    elif i == 8:    # a cat, asleep
        c, d, e = '#e89c50', '#b8602c', '#fbecd4'
        m.ball((.03, .20, .13), (.26, .19, .15), c, k=.03); m.ball((.14, .12, .10), (.16, .14, .11), c, k=.05)
        m.bend([(.28, .16, .06), (.26, -.04, .05), (.08, -.11, .05), (-.04, -.10, .05)], [.05, .05, .045, .03], d, k=.01); m.ball((-.05, -.10, .055), .038, e, k=.02)
        m.ball((-.17, -.02, .15), (.125, .10, .105), c, k=.012); [m.limb((-.17 + a * .075, .01, .225), (-.17 + a * .095, .01, .315), .042, .008, d, k=.01) for a in (-1, 1)]
        m.ball((-.17, -.115, .115), (.06, .03, .04), e, op='paint', k=.015); m.ball((-.17, -.118, .14), .014, '#d86878', op='paint', k=.004)
        for a in (-1, 1): m.bend([(-.17 + a * .085, -.10, .175), (-.17 + a * .06, -.115, .162), (-.17 + a * .035, -.115, .175)], [.008, .008], '#4c2c20', op='paint')
        for k in range(5): m.limb((-.04 + k * .06, .06, .27 - .02 * abs(k - 2)), (-.02 + k * .055, .30, .27 - .02 * abs(k - 2)), .016, .012, d, op='paint', k=.02)
        for x in (-.03, 0, .03): m.limb((-.17 + x, -.05, .255), (-.17 + x * .8, -.09, .215), .009, .006, d, op='paint', k=.006)
    elif i == 9:    # sacks
        for x, y, s, c in ((-.13, .16, 1., '#c8a870'), (.16, .10, .82, '#b89058')): m.ball((x, y, .17 * s), (.19 * s, .16 * s, .19 * s), c, k=.03); m.ball((x, y, .05 * s), (.20 * s, .17 * s, .07 * s), c, k=.05); m.limb((x, y, .33 * s), (x + .01, y, .40 * s), .06 * s, .05 * s, c, k=.05); m.limb((x, y, .40 * s), (x + .01, y, .46 * s), .05 * s, .095 * s, shade(c, 1.1), k=.02); m.torus((x + .005, y, .395 * s), .058 * s, .014, '#7c4c2c', k=.003)
        m.ball((-.13, .01, .18), (.055, .02, .055), '#7c5c34', op='paint', k=.02)
    elif i == 10:   # broom
        m.limb((.10, .16, 1.22), (-.06, .04, .34), .020, .022, W3); m.limb((-.055, .045, .37), (-.075, .03, .28), .05, .075, '#a87c3c', k=.01); [m.torus((-.06 - .006 * k, .043 - .004 * k, .345 - .03 * k), .056 + .006 * k, .010, '#a83c3c', rot=(.1, .2, 0), k=.002) for k in range(2)]
        n = 170; x0 = r.normal(size=n) * .035; P0 = np.stack([-.075 + x0, .03 + r.normal(size=n) * .025, np.full(n, .31)], 1); d = np.stack([-.04 + x0 * 2.6 + r.normal(size=n) * .02, r.normal(size=n) * .04 - .03, -np.full(n, .29) * r.uniform(.88, 1.02, n)], 1); w_ = np.array([.008, 0, 0])
        O.append(add_mesh('br', np.stack([P0 - w_, P0 + w_, P0 + d + w_ * .7, P0 + d - w_ * .7], 1).reshape(-1, 3), np.arange(4 * n).reshape(n, 4), np.repeat(lin(np.array([rgb(['#c89c4c', '#e0bc6c', '#a87c38'][k % 3]) for k in range(n)])), 4, 0), .9, mat=st.leaf_mat(), smooth=False))
    else:           # books and candles on the floor
        z = 0
        for w_, d_, h, c, a in ((.19, .15, .035, '#7c3040', .1), (.17, .14, .04, '#34607c', -.18), (.16, .125, .03, '#4c7c4c', .22), (.14, .11, .035, '#c08c3c', -.05)):
            B += [((-.12, .14, z + h), (w_, d_, h), c, (0, 0, a)), ((-.12, .132, z + h), (w_ - .012, d_, h - .012), '#f0e4c8', (0, 0, a))]; z += 2 * h
        B += [((.20, -.02, .025), (.15, .11, .018), '#6c3c70', (0, 0, -.3)), ((.13, .0, .045), (.07, .10, .014), '#f4ead0', (0, .14, -.3)), ((.265, -.045, .045), (.07, .10, .014), '#f4ead0', (0, -.14, -.3))]
        for x, y, h in ((.27, .26, .20), (.17, .31, .12), (.36, .30, .09)): m.ball((x, y, .01), (.055, .05, .012), '#f4e4c0', k=.01); m.limb((x, y, 0), (x, y, h), .034, .030, '#f4e6c4', k=.008); flame(m, (x, y, h + .06), .95)
        m.limb((-.12, .14, z), (-.12, .14, z + .10), .034, .030, '#f4e6c4', k=.008); flame(m, (-.12, .14, z + .16), .95)
    if B: O.append(boxes('b', B, woodx() if i in (6,) else clay_mat('cloth', noise=.08, noise_scale=6, bump=.4, bump_scale=40) if i in (1, 11) else wood(), .008 if i != 1 else .005, .015, i))
    if m.ops: O.append(add_clay('m', m, 200 if i == 0 else 160, shiny() if i in (2, 3, 7) else plain()))
    return O
for i in range(12): D[f'deco_room_{i}'] = (deco_room, i, 'world', {})


def build(names):
    os.makedirs(TMPD, exist_ok=True)
    for n in names:
        f, i, view, kw = D[n]
        st._mats.clear(); reset(); light(key=2.7)
        try:
            p = f(i) if view is None else paint(render(f(i), view, 128, samples=20), stroke=2.2, seed=i, detail=.45, edge=.32)
        except Exception as e:
            print('FAILED', n, repr(e), flush=True); continue
        pickle.dump(p, open(f'{TMPD}/{n}.pkl', 'wb')); print(n, flush=True)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] != ['pack']: build([n for n in D if not a or any(n.startswith(x) for x in a)])
    S = {n: pickle.load(open(f'{TMPD}/{n}.pkl', 'rb')) for n in D if os.path.exists(f'{TMPD}/{n}.pkl')}
    sheet(S, '/tmp/interior.png', cols=10)
    if a[:1] == ['pack'] or not a: pack('interior', S)
