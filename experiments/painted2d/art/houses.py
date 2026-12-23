"""Storybook houses, one per shape found in the maps: house_<r|R>_<width>_<face row>. Front wall on y=0, the house runs back (+y).
Seen from a little lower than the ground is (VIEW), so that fronts and doors stand as tall as the people beside them.
Each shape is put together from blocks: long roofs ('x'), gables facing us ('y'), round towers ('o'), lean-tos.
  houses.py <theme|plain> [only this name]      -> atlas `houses` or `houses-<theme>`"""
import sys, math, os, pickle
import numpy as np
from sdf import *
from sdf import _rot
from studio import *
from brush import *
from kit import *
import studio as st

VIEW = 36
PLAIN = ['r 5 hwhDh', 'R 7 hwwhDwh', 'r 5 hwDwh', 'r 6 hwhDwh', 'R 7 hwwDwwh', 'r 7 hwhDwhh', 'r 4 hDwh']
SIGS = {
    'plain': PLAIN,
    'ash': ['r 6 hwhDwh', 'R 8 hwwhDwwh', 'r 5 hwDwh'], 'moor': ['r 6 hwhDwh', 'R 8 hwwhDwwh', 'r 5 hwDwh'],
    'snow': ['r 5 hwDwh', 'R 7 hwwhDwh'], 'coast': ['r 5 hwDwh', 'R 7 hwwhDwh'], 'kiln': ['r 5 hwDwh', 'R 7 hwwhDwh'],
    'vale': ['r 5 hwDwh', 'R 7 hwwDwwh', 'R 18 hwhwhwhwhhwhwhwhwh'], 'camp': ['R 5 hwDwh', 'r 4 hDwh', 'r 4 whDh'],
}
RED = ['#7c2c20', '#a83e28', '#c85834', '#dc7a48', '#b84a3c']
BLUE = ['#2c4468', '#3e6088', '#5480a8', '#7ca4c0', '#46587c']
F1, F2, F3 = ['#e84860', '#ff8898'], ['#ffd050', '#fff0a0'], ['#a878e8', '#d0b0ff']
STY = {
    'plain': dict(r=RED, R=BLUE, wall='#ecd9b4', wallR='#e6dcc8', beam='#5c3a24', stone=['#8c8488', '#a8a098', '#c0b4a0'], door='#a85a30', doorR='#3c7474', ivy=1, fl=[F1, F2, F3], moss=.5, tuft=['#2c6434', '#5ca040', '#a4cc54']),
    'ash': dict(r=['#4c3a3c', '#6c5250', '#8a6a60', '#a07a68'], R=['#5c2c28', '#80382c', '#a04c34', '#6c3c38'], wall='#b8a498', wallR='#a89890', beam='#3a2828', stone=['#6c5c5e', '#8a7672', '#a89084', '#7c5c50'], door='#a84c28', doorR='#a84c28', ivy=0, fl=None, stonewall=1, copper=1),
    'moor': dict(r=['#38343c', '#504858', '#6c6070', '#54604c'], R=['#383050', '#504470', '#6c5c8c', '#4c5c5c'], wall='#8c7c70', wallR='#988878', beam='#2c2024', stone=['#54505c', '#70687a', '#8c8490'], door='#6c4c78', doorR='#8c4040', ivy=1, fl=None, planks=1, moss=.7, tuft=['#3a3c30', '#6c6c44', '#948c58'], sag=1.7),
    'snow': dict(r=['#5c3028', '#7c4434', '#985844'], R=['#30486c', '#48688c', '#5c80a0'], wall='#a87850', wallR='#b08058', beam='#4c3024', stone=['#7c8494', '#98a0b0', '#b4bcc8'], door='#b03c30', doorR='#305c80', ivy=0, fl=None, snow=1, logs=1),
    'coast': dict(r=['#a88c50', '#ccac68', '#e4cc8c'], R=['#2c6c80', '#3c8c9c', '#64acb4', '#8cc4c0'], wall='#e8e2d4', wallR='#ece6da', beam='#6c8896', stone=['#a8a498', '#c4beac', '#dcd4c0'], door='#2c7c98', doorR='#d86c4c', ivy=0, fl=[F1, F3, ['#ffffff', '#ffd8e0']], thatch=1, tuft=['#6c8c48', '#a4b468', '#d8d890']),
    'kiln': dict(r=['#1c6c70', '#2c9494', '#54b8ac', '#e08850'], R=['#8c3c5c', '#b45468', '#dc8068', '#ecac78'], wall='#dcb494', wallR='#e8c8a8', beam='#6c4038', stone=['#8c6860', '#ac8474', '#c8a08c'], door='#7c3c34', doorR='#2c7c84', ivy=0, fl=[F3, F2], glaze=1),
    'vale': dict(r=['#38384c', '#505068', '#6c6c84', '#5c5058'], R=['#302c44', '#484460', '#645c7c', '#584858'], wall='#d8c8b0', wallR='#b0a4a8', beam='#382830', stone=['#6c6874', '#888490', '#a49ca4'], door='#7c2c34', doorR='#7c2c34', ivy=1, ivpal=['#5c2430', '#8c3430', '#b85434', '#d88440'], fl=[F1, ['#ffffff', '#ffd8e0']], moss=.2, tuft=['#7a5a20', '#b48c30', '#e0c050'], sag=.8, steep=1),
}
# blocks: ('x', a, b, H, ridge, {}) a long roof; ('y', a, b, H, ridge, {'y': how far it stands out}) a gable to the front; ('o', centre, radius, H, tip, {}) a round tower
LAY = {
    'r 5 hwhDh': dict(b=[('x', 0, 5, 1.62, 2.95, {}), ('y', 2.55, 4.5, 1.95, 3.22, dict(y=.16))], dorm=[1.45], chim=[(.8, .3)], prop=[('barrel', 2.35), ('pot', 4.65)], sign=2.75, bench=0),
    'R 7 hwwhDwh': dict(b=[('x', 0, 7, 1.62, 2.75, {}), ('y', .85, 3.15, 2.15, 3.45, dict(y=.2, jet=1))], porch=1, dorm=[5.5], chim=[(6.3, .3)], prop=[('barrel', 3.5), ('barrel', .42), ('pot', 5.1), ('crate', 6.55)], sign=3.62),
    'r 5 hwDwh': dict(b=[('x', 0, 5, 1.62, 2.85, dict(hip=(0, .5))), ('y', .5, 2.0, 1.85, 3.0, dict(y=.14))], porch=2, dorm=[3.6], chim=[(4.1, .35)], prop=[('pot', 3.12), ('barrel', 4.55)], sign=3.0),
    'r 6 hwhDwh': dict(b=[('x', 1.0, 6, 1.66, 2.9, {}), ('x', 0, 1.15, 1.42, 2.3, dict(y=.25)), ('y', 3.75, 5.75, 1.95, 3.3, dict(y=.16, half=1))], awn=3, dorm=[2.1], chim=[(3.0, .3)], prop=[('logs', .55), ('pot', 2.4), ('crate', 2.62)], ivy=[5.8]),
    'R 7 hwwDwwh': dict(b=[('x', 0, 7, 1.66, 2.75, dict(hip=(.55, .55))), ('y', 2.0, 5.0, 2.15, 3.55, dict(y=.24, jet=1))], porch=3, dorm=[1.4, 5.6], chim=[(6.0, .3)], cup=0, prop=[('pot', 2.92), ('pot', 4.08), ('barrel', .4)], sign=0),
    'r 7 hwhDwhh': dict(b=[('x', 0, 5.6, 1.62, 2.85, {}), ('o', 6.0, .9, 2.35, 3.85, {}), ('y', .7, 2.3, 1.85, 3.05, dict(y=.14))], porch=1, dorm=[4.3], chim=[(3.0, .3)], prop=[('barrel', 2.55), ('logs', 6.0), ('pot', 4.98)], ivy=[.25]),
    'r 4 hDwh': dict(b=[('x', 0, 4, 1.55, 2.6, dict(hip=(0, .4))), ('y', .5, 2.03, 1.95, 3.15, dict(y=.16))], dorm=[3.05], chim=[(3.3, .3)], prop=[('pot', .35), ('barrel', 3.6)], awn=1, sign=0),
    'R 8 hwwhDwwh': dict(b=[('x', 0, 8, 1.66, 2.8, {}), ('y', 3.1, 6.0, 2.1, 3.5, dict(y=.24, jet=1)), ('y', .55, 2.98, 1.8, 3.1, dict(y=.12))], porch=1, dorm=[6.5], chim=[(7.3, .3), (3.0, .4)], prop=[('barrel', 2.62), ('crate', .4), ('pot', 3.5), ('barrel', 7.55)], sign=3.62),
    'R 7 hwwhDwh|coast': dict(b=[('x', 1.2, 7, 1.62, 2.8, {}), ('o', 1.0, .95, 2.5, 3.75, dict(light=1)), ('y', 3.8, 5.2, 1.9, 3.05, dict(y=.16))], dorm=[2.9], chim=[(6.2, .3)], prop=[('crate', 3.5), ('barrel', 6.55), ('pot', 3.86)], sign=0),
    'R 7 hwwhDwh|kiln': dict(b=[('x', 0, 6.2, 1.62, 2.8, {}), ('o', 6.42, .64, 1.6, 3.6, dict(kiln=1)), ('y', .85, 3.15, 2.05, 3.3, dict(y=.18))], porch=1, dorm=[4.4], chim=[(3.6, .3)], prop=[('pots', 3.5), ('pot', .4)], sign=0),
    'r 6 hwhDwh|moor': dict(b=[('x', 0, 6, 1.6, 2.8, {}), ('o', .62, .62, 2.3, 3.8, {}), ('y', 2.55, 5.05, 1.95, 3.35, dict(y=.16))], dorm=[1.9], chim=[(5.4, .3)], prop=[('barrel', 2.3), ('logs', 5.5)], sign=2.78),
    'r 5 hwDwh|ash': dict(b=[('x', 0, 5, 1.62, 2.75, {}), ('y', 2.95, 4.75, 1.95, 3.15, dict(y=.14))], awn=2, dorm=[1.4], chim=[(.75, .1), (1.15, .35)], prop=[('barrel', .42), ('crate', 4.62)], sign=1.95),
    'r 5 hwDwh|snow': dict(b=[('x', 0, 5, 1.6, 2.75, {}), ('y', .95, 4.05, 1.85, 3.4, dict(y=.24, horns=1))], dorm=[], chim=[(4.2, .3)], prop=[('logs', .42), ('barrel', 4.6)], sign=0),
    'R 7 hwwhDwh|snow': dict(b=[('x', 0, 7, 1.62, 2.75, {}), ('y', 3.3, 6.02, 1.95, 3.45, dict(y=.26, horns=1)), ('y', .85, 3.12, 1.75, 2.95, dict(y=.1))], dorm=[], chim=[(6.3, .3)], prop=[('logs', .4), ('barrel', 3.4), ('logs', 6.6)], sign=3.72),
    'r 5 hwDwh|vale': dict(b=[('x', 0, 5, 1.66, 2.8, {}), ('y', 2.8, 4.7, 1.95, 3.55, dict(y=.14)), ('o', .7, .62, 2.2, 3.7, {})], porch=2, dorm=[1.95], chim=[(2.6, .35)], prop=[('pot', 4.72), ('pot', 1.95)], sign=0, ivy=[4.75]),
    'R 7 hwwDwwh|vale': dict(b=[('x', 0, 7, 1.7, 2.8, {}), ('y', 2.0, 5.0, 2.15, 3.7, dict(y=.24, jet=1)), ('o', 6.45, .58, 2.3, 3.75, {}), ('o', .55, .58, 2.3, 3.75, {})], porch=1, dorm=[1.75, 5.25], chim=[(5.0, .3)], prop=[('pot', 2.92), ('pot', 4.08)], sign=0, ivy=[2.0]),
}


def tower_(K, x, R, H, zt, o, P, sty, cols, stone_, holes, dc, beam, rough, cy=None, sc=None):
    r = K.r; cy = R * .62 if cy is None else cy; kiln = o.get('kiln'); sc = sc or (['#a8604a', '#b87058', '#9c5044', '#c88060'] if kiln else stone_ if not o.get('light') else ['#e8e2d6', '#dcd6ca', '#f0ece0'])
    rad = lambda z: R * (1 - .06 * z / H) if not kiln else R * (1 - .10 * z / H if z < H else .9 * max(.27, 1 - ((z - H) / (zt - H)) ** 1.0 * .75))
    z = 0; ztop = H if not kiln else zt
    K.clay('stone').skirt(0, H, R - .05, R * .92 - .05, shade(sc[0], .5), k=.001, sy=1, c=(x, cy))
    if kiln: K.clay('stone').limb((x, cy, H), (x, cy, zt - .05), R * .86, R * .2, shade(sc[0], .5), k=.001)
    while z < ztop - .05:
        q = rad(z + .08); n = max(6, int(6.283 * q / .27)); off = r.uniform(0, 1)
        for k in range(n):
            a = (k + off) / n * 6.283
            if math.sin(a) > .35: continue
            px, py = x + math.cos(a) * q, cy + math.sin(a) * q
            if any(h[0] < px < h[1] and h[2] - .05 < z + .08 < h[3] + .02 for h in holes) and math.sin(a) < -.2: continue
            if kiln and abs(px - x) < .26 and z < .75: continue
            K.box('stone', (px, py, z + .082), (3.1416 * q / n - .006, .05, .076), shade(sc[r.integers(len(sc))], r.uniform(.9, 1.08)), (0, 0, a + 1.5708), jit=.05)
        z += .165
    if kiln:
        K.box('pane', (x, cy - R - .0, .32), (.24, .04, .32), '#f05c20', glow=1.4); K.box('pane', (x, cy - R - .035, .2), (.17, .02, .15), '#ffa030', glow=1.8); K.box('pane', (x, cy - R - .05, .12), (.11, .02, .08), '#ffe080', glow=2.2)
        for k in range(7): a = math.pi * (k + .5) / 7; K.box('stone', (x + math.cos(a) * .30, cy - R - .02, .55 + math.sin(a) * .22), (.065, .09, .075), sc[3], (0, -a, 0))
        for s in (-1, 1): K.stones(x + s * .30 - .07, x + s * .30 + .07, 0, .55, cy - R - .02, sc, big=(.13, .15), d=.08)
        K.clay('stone').torus((x, cy, zt), R * .27, .05, shade(sc[1], .8)); K.clay('stone').torus((x, cy, H), R * .93, .05, IRON, metal=.5)
    else:
        # a pointed cap of shingles, flaring at the eaves
        n = int((zt - H) / .13); prof = lambda s: (R + .2) * max(0, 1 - s) ** 1.12 + .02
        K.clay('stone').limb((x, cy, H - .05), (x, cy, zt - .1), R, .02, shade(cols[0], .5), k=.001); 
        for k in range(n):
            s = (k + .3) / n; q = prof(s); z = H - .06 + (zt - H) * s; dz = (zt - H) / n; m = max(5, int(6.283 * q / .19)); sl = math.atan2(dz, prof(s) - prof(s + 1 / n))
            for i in range(m):
                a = (i + .5 * (k % 2)) / m * 6.283
                if math.sin(a) > .75: continue
                M = np.stack([[-math.sin(a), math.cos(a), 0], [-math.cos(a) * math.cos(sl), -math.sin(a) * math.cos(sl), math.sin(sl)], [math.cos(a) * math.sin(sl), math.sin(a) * math.sin(sl), math.cos(sl)]], 1) @ _rot((-.12, 0, r.normal() * .03))
                K.box('tile', (x + math.cos(a) * q, cy + math.sin(a) * q, z), (3.1416 * q / m - .003, dz * .78 / max(.5, math.sin(sl)), .018), shade(mix(np.mean([rgb(v) for v in cols], 0), cols[r.integers(len(cols))], .6), r.uniform(.86, 1.1) * (.85 + .25 * s)), basis=M, rough=rough, jit=.05)
        m = K.clay(); m.limb((x, cy, zt - .08), (x, cy, zt + .30), .03, .008, IRON); m.ball((x, cy, zt - .02), .06, GOLD, metal=.6, rough=.3)
        K.box('cloth', (x + .15, cy, zt + .20), (.14, .012, .06), dc, (0, .15, 0)) if not P.get('steep') else m.ball((x, cy, zt + .1), .035, GOLD, metal=.6)
        K.clay('wood').torus((x, cy, H - .06), R * .97, .045, beam)
        zz = H - .42; yy = -(R * .95 - cy) - .055
        if o.get('light'):
            for k in (-1, 0, 1): K.window(x + k * R * .56, zz + .02, .13, .17, yy + abs(k) * .13, beam, glow=1.3, sill=False)
        else: K.window(x, zz, .16, .2, yy, shade(beam, 1.3), arch=True, sill=True)

def house(c, w, face, sty, seed):
    P = STY[sty]; sig = f'{c} {w} {face}'
    L = LAY.get(sig + '|' + sty) or LAY[sig]
    big = c == 'R'; K = Kit(seed); r = K.r
    beam, wallc, cols, stone_ = P['beam'], P['wallR' if big else 'wall'], P['R' if big else 'r'], P['stone']
    dc = P['doorR' if big else 'door']; W0 = -w / 2
    if P.get('thatch') and not big: style = 'thatch'
    else: style = 'tile'
    rough = .3 if P.get('glaze') else .7
    n_ = lambda ln: max(5, int(ln / .165))
    X = lambda q: float(np.clip(W0 + q, W0 + .10, -W0 - .10))
    kw = dict(rough=rough, moss=P.get('moss', 0), style=style, beam=shade(beam, 1.2), scale=bool(P.get('glaze') or sty == 'vale'))
    if P.get('snow'): kw['snow'] = .24
    D = 2.0; blocks = L['b']
    front = lambda x: max([(b[5].get('y', 0), i) for i, b in enumerate(blocks) if b[0] != 'o' and W0 + b[1] - .02 <= x <= W0 + b[2] + .02] + [(0, 0)])
    for b in blocks:
        if b[0] == 'o' and False: pass
    wins, door = [i + .5 for i, q in enumerate(face) if q == 'w'], face.index('D') + .5
    tower = [b for b in blocks if b[0] == 'o']
    def surf(q):
        """how far forward the wall is at column position q"""
        y = front(W0 + q)[0]
        for t in tower:
            d = abs(q - t[1])
            if d < t[2] * .8: y = max(y, math.sqrt(t[2] ** 2 - d ** 2) - t[2] * .62)
        return y
    holes = [(W0 + q - .27, W0 + q + .27, .60, 1.24) for q in wins] + [(W0 + door - .42, W0 + door + .42, 0, 1.46)]
    eave_at = {}
    for bi, (kind, a, b, H, zr, o) in enumerate(blocks):
        y0 = -o.get('y', 0)
        if kind == 'o': continue
        xa, xb = X(a), X(b); xm = (xa + xb) / 2; jet = .09 if o.get('jet') else 0
        gable = kind == 'y'; ov = .16
        yk = D if not gable else 1.0      # a gable's walls stop short of the ridge behind it
        K.box('plaster', (xm, (y0 + yk) / 2, H / 2), ((xb - xa) / 2, (yk - y0) / 2, H / 2), wallc if not P.get('stonewall') else stone_[0], jit=0)
        top = (lambda x: H) if not gable else (lambda x: H + (zr - H - .08) * (1 - abs(x - xm) / ((xb - xa) / 2)))
        yf = y0 - jet
        if gable:
            z1 = 1.62 if jet else H
            V = [(xa, yf, z1), (xb, yf, z1), (xb, yf, H), (xm, yf, zr - .06), (xa, yf, H)]; V += [(x, 1.0, z) for x, _, z in V]
            K.mesh(V, [(0, 1, 2, 3, 4), (0, 4, 9, 5), (1, 6, 7, 2), (4, 3, 8, 9), (3, 2, 7, 8), (0, 5, 6, 1)], wallc if not P.get('stonewall') else stone_[0])
        # wall skins
        hs = [h for h in holes if h[1] > xa and h[0] < xb]
        if P.get('stonewall'): K.stones(xa, xb, 0, H if not gable else (1.62 if jet else zr), y0 - .01, stone_, hs + ([(xm - .24, xm + .24, H + .05, H + .62)] if gable else []), None if jet or not gable else top, row=.16)
        else:
            K.stones(xa - .02, xb + .02, 0, .36, y0 - .015, stone_, hs, row=.17)
            if P.get('logs'):
                for k in range(int((H - .3) / .155)):
                    z = .42 + k * .155
                    segs = [(xa - .06, xb + .06)]
                    for h in hs:
                        if h[2] - .03 < z < h[3] + .05: segs = [s for u, v in segs for s in ((u, min(v, h[0])), (max(u, h[1]), v)) if s[1] - s[0] > .06]
                    for u, v in segs: K.clay('woodx').limb((u, y0 - .02, z), (v, y0 - .02, z), .075, .075, shade(wallc, r.uniform(.8, 1.12)), k=.004)
                if gable:
                    z = H + .05; zw = H + (.36 if zr - H > 1.05 else .28)
                    while z < zr - .3:
                        q = (xb - xa) / 2 * (1 - (z - H) / (zr - H)) - .06; 
                        for u, v in ([(-q, q)] if abs(z - zw) > .27 or q < .3 else [(-q, -.24), (.24, q)]): K.clay('woodx').limb((xm + u, yf - .02, z), (xm + v, yf - .02, z), .075, .075, shade(wallc, r.uniform(.8, 1.12)), k=.004)
                        z += .155
            elif P.get('planks'):
                x = xa
                while x < xb:
                    q = min(r.uniform(.12, .2), xb - x); z = top(x + q / 2) - (.05 if gable else 0)
                    K.box('wood', (x + q / 2, y0 - .005, z / 2 + .15), (q / 2 - .006, .028 + r.uniform(0, .012), max(.1, z / 2 - .15)), shade(wallc, r.uniform(.7, 1.08)), (0, r.normal() * .006, 0)); x += q
            elif sty in ('plain', 'coast', 'kiln', 'vale'):      # plaster gone here and there
                for _ in range(2): 
                    x = r.uniform(xa + .1, xb - .5); K.stones(x, x + .42, .42, .42 + r.uniform(.17, .5), y0 + .025, [shade(q, .95) for q in (['#a8604a', '#b87058'] if big or sty == 'kiln' else stone_)], hs, row=.085, big=(.12, .2), skip=.25)
        # timbers
        t = .052; j = lambda: r.normal() * .016; bm = lambda p, q, th=t, yy=None, m='wood': K.beam((p[0], (y0 if yy is None else yy) - .02, p[1]), (q[0], (y0 if yy is None else yy) - .02, q[1]), th, shade(beam, r.uniform(.9, 1.12)), m, d=.05)
        zt = 1.62 if jet else H
        if not P.get('stonewall') or gable: bm((xa - .02, zt - .05), (xb + .02, zt - .05 + j()), .065)
        if not P.get('stonewall'):
            cs = sorted({xa + .05, xb - .05} | {W0 + i for i in range(1, w) if xa + .3 < W0 + i < xb - .3 and not any(h[0] - .05 < W0 + i < h[1] + .05 for h in hs)})
            for x in cs: bm((x + j(), .3), (x + j(), zt))
            if not P.get('logs') and not P.get('planks'):
                for u, v in zip(cs, cs[1:]):
                    mid = (u + v) / 2
                    if any(h[0] < v - .06 and h[1] > u + .06 for h in hs): continue
                    if v - u > .3: s = 1 if r.random() < .5 else -1; bm((mid - s * (v - u) * .42, .42), (mid + s * (v - u) * .42, zt - .12), .036); 
                    if big and v - u > .3: bm((mid + s * (v - u) * .42, .42), (mid - s * (v - u) * .42, zt - .12), .034)
        # roof
        sg = (.09 if style != 'thatch' else .12) * P.get('sag', 1)
        if not gable:
            hip = o.get('hip', (0, 0)); yb = D / 2
            E = (y0 - ov, H - .02); R_ = (yb, zr); Lr = math.hypot(yb - y0 + ov, zr - H)
            u0, u1 = xa - .13, xb + .13; sag = lambda u: -sg * math.sin(np.clip((u - u0) / (u1 - u0), 0, 1) * math.pi) + .012 * math.sin(u * 5 + seed)
            lim = lambda s: (u0 + hip[0] * max(0, s - .35) / .65, u1 - hip[1] * max(0, s - .35) / .65)
            K.slope(u0, u1, E, R_, lambda u, d, z: (u, d, z), cols, lim, n=n_(Lr), sag=sag, edge=(1, 1), **kw)
            eave_at[bi] = (K.at, u0, u1)
            for e in (0, 1):
                if hip[e]:
                    s = -1 if e == 0 else 1; p = eave_at[bi][0]((u0, u1)[e], .35, 0)[0]; q = eave_at[bi][0]((u0 + hip[0], u1 - hip[1])[e], 1., 0)[0]; hy = yb - p[1]
                    K.slope(p[1], 2 * yb - p[1], (p[0], p[2]), (q[0], q[2]), lambda u, d, z: (d, u, z), cols, (lambda s_: (yb - hy * (1 - s_) - .02, yb + hy * (1 - s_) + .02)), n=5, ridge=False, **{**kw, 'beam': None, 'snow': .02 if P.get('snow') else None}, curve=-.02)
            V = [(xa, 0, H - .1), (xa, D, H - .1), (xa, D / 2, zr - .12), (xb, 0, H - .1), (xb, D, H - .1), (xb, D / 2, zr - .12)]
            if not hip[0]: K.mesh(V[:3], [(0, 1, 2)], wallc)
            if not hip[1]: K.mesh(V[3:], [(0, 1, 2)], wallc)
        else:
            yb = D / 2 + .1; ovs = .15; sl = (zr - H) / ((xb - xa) / 2)
            Lr = math.hypot((xb - xa) / 2 + ovs, zr - H)
            sag = lambda u: -.05 * math.sin(np.clip((u - y0) / (yb - y0), 0, 1) * math.pi)
            for s in (-1, 1):
                E = (xm + s * ((xb - xa) / 2 + ovs), H - sl * ovs * .55); 
                K.slope(yf - .16, yb, E, (xm, zr), lambda u, d, z: (d, u, z), cols, n=n_(Lr), sag=sag, curve=.10, edge=(1, 0), ridge=s > 0, wid=(.14, .2), **kw)
            K.peak(xm, yf - .165, zr - .07, shade(beam, 1.2))
            # gable woodwork and its window
            gh = zr - H; wide = xb - xa
            if o.get('horns') or P.get('steep'):
                m = K.clay('wood')
                if o.get('horns'):
                    for s in (-1, 1): m.bend([(xm - s * .10, yf - .2, zr - .06), (xm + s * .10, yf - .2, zr + .16), (xm + s * .26, yf - .2, zr + .26), (xm + s * .22, yf - .2, zr + .40)], [.05, .045, .035, .02], shade(beam, 1.5))
                else: m.limb((xm, yf - .1, zr), (xm, yf - .1, zr + .3), .035, .008, IRON); m.ball((xm, yf - .1, zr + .12), .05, GOLD, metal=.6)
            if jet:
                bm((xa - .05, 1.62), (xb + .05, 1.62), .075, yf - .02)
                for q in np.linspace(xa + .08, xb - .08, 7): K.box('wood', (q, y0 - .06, 1.52), (.035, .075, .05), shade(beam, 1.15))
                if not P.get('stonewall') and not P.get('planks'): bm((xa + .05, 1.62), (xa + .05, H), .05, yf); bm((xb - .05, 1.62), (xb - .05, H), .05, yf)
            if P.get('stonewall') and jet:
                for u in np.arange(xa, xb, .16): z = top(u + .08) - .06; K.box('wood', (u + .08, yf - .005, (1.66 + z) / 2), (.074, .025, (z - 1.66) / 2), shade('#7c5040', r.uniform(.8, 1.1)))
            if not P.get('logs') and not P.get('planks'):
                q = (1 - .16) * wide / 2
                bm((xm - q, H + .02), (xm + q, H + .02), .05, yf)
                if gh > .8 and not P.get('stonewall'):
                    for s in (-1, 1): bm((xm + s * .36, H + .02), (xm + s * .36, top(xm + .36) - .1), .038, yf); bm((xm + s * .36, H + .3), (xm + s * wide * .40, H + .04), .034, yf)
            if L.get('cup') is None or 1:
                zw = H + (.36 if gh > 1.05 else .28)
                K.window(xm, zw, .20, .21, yf - (.07 if P.get('logs') else .045 if P.get('planks') else .01), shade(beam, 1.3), arch=(sty in ('vale', 'coast', 'kiln') or bi % 2 == 0), lattice=sty in ('vale', 'moor'), bars=(1, 1), box=None if not P['fl'] or gh < 1.1 else P['fl'][seed % len(P['fl'])])
    # round towers
    for _, cx, R, H, zt, o in tower: tower_(K, W0 + cx, R, H, zt, o, P, sty, cols, stone_, holes, dc, beam, rough)
    # doors, windows, porch
    yd = -surf(door); xd = W0 + door
    K.door(xd, yd - (.05 if P.get('logs') else 0), 1.38, .33, dc, beam, stone_[2], arch=sty in ('plain', 'coast', 'vale', 'kiln') and (seed % 2 == 0 or sty in ('vale', 'kiln')))
    for q in wins:
        K.window(W0 + q, .92, .235, .27, -surf(q) - (.06 if P.get('logs') else .04 if P.get('planks') else 0), shade(beam, 1.3), shut=shade(dc, 1.08) if not any(abs(q - t[1]) < t[2] for t in tower) and sty != 'ash' else None, box=P['fl'][int(q * 7 + seed) % len(P['fl'])] if P['fl'] else None, lattice=sty in ('vale', 'moor'), arch=False)
        if P.get('stonewall'):
            for s in (-1, 1): K.box('stone', (W0 + q + s * .30, -surf(q) - .05, .92), (.055, .05, .30), stone_[2])
            K.box('stone', (W0 + q, -surf(q) - .05, 1.27), (.38, .06, .06), stone_[2])
    if L.get('porch'):
        k = L['porch']; pw, zp, yp = .58, 1.52, yd - .34; ph = [0, .46, .36, .52][k]
        for s in (-1, 1):
            K.beam((xd + s * .52, yp + .05, 0), (xd + s * .52, yp + .05, zp), .042, beam); K.beam((xd + s * .52, yp + .05, zp - .28), (xd + s * .34, yp + .05, zp - .02), .028, beam)
        K.beam((xd - .6, yp + .05, zp), (xd + .6, yp + .05, zp), .05, shade(beam, 1.15))
        K.mesh([(xd - .52, yp + .05, zp), (xd + .52, yp + .05, zp), (xd, yp + .05, zp + ph - .05)], [(0, 1, 2)], wallc)
        for s in (-1, 1): K.slope(yp - .05, yd + .02 + (.3 if k != 3 else 0), (xd + s * (pw + .12), zp - .06), (xd, zp + ph), lambda u, d, z: (d, u, z), cols, n=5, curve=.08, edge=(1, 0), ridge=s > 0, wid=(.12, .17), **{**kw, 'moss': 0, 'style': 'tile' if style != 'thatch' else 'thatch', 'snow': .15 if P.get('snow') else None})
        K.peak(xd, yp - .06, zp + ph - .05, shade(beam, 1.2), .065); K.lantern(xd, yp - .02, zp - .22, .8)
    elif L.get('awn'):
        al = ['#d8503c', '#f4e4c4'] if sty != 'ash' else ['#b86c3c', '#5c3c34']
        for k in range(9):
            x = xd + (k - 4) * .125; cc = al[k % 2]
            K.box('cloth', (x, yd - .22, 1.56), (.063, .25, .014), cc, (.62, 0, 0), jit=.03); K.box('cloth', (x, yd - .425, 1.37), (.060, .012, .05), shade(cc, .92), jit=.05)
        for s in (-1, 1): K.beam((xd + s * .56, yd - .42, 1.40), (xd + s * .56, yd, 1.30), .015, IRON)
    if not L.get('porch'): K.lantern(xd + (.57 if L.get('awn') is None else .72), yd - .16, 1.12, 1.05, arm=.12)
    if L.get('sign'):
        x = W0 + L['sign']; y = -surf(L['sign']) - .34; z = 1.28
        K.box('wood', (x, y + .15, z + .24), (.018, .22, .018), IRON); K.box('wood', (x, y + .03, z), (.21, .022, .18), '#7a4a2c', (0, 0, .25)); K.box('wood', (x, y + .005, z), (.17, .02, .145), '#d8b070', (0, 0, .25))
        m = K.clay(); e = ['#c84838', '#3c7ca0', '#5c8c3c', '#8c5cb0'][seed % 4]
        if seed % 3 == 0: m.ball((x, y - .03, z - .01), (.055, .03, .06), e); m.limb((x, y - .03, z + .03), (x, y - .03, z + .08), .022, .026, e)
        elif seed % 3 == 1: 
            for k in range(6): a = k * 1.047; m.ball((x + math.cos(a) * .045, y - .03, z + math.sin(a) * .045), (.028, .02, .028), e)
            m.ball((x, y - .04, z), .026, GOLD)
        else: m.limb((x - .05, y - .03, z - .05), (x + .05, y - .03, z + .06), .018, .006, '#c4ccd8', metal=.5); m.limb((x - .055, y - .03, z + .005), (x - .005, y - .03, z - .045), .012, .012, GOLD)
        for s in (-1, 1): m.limb((x + s * .12, y + .02, z + .14), (x + s * .10, y + .04, z + .24), .008, .008, IRON)
    # dormers on the long roof
    main = max((b for b in blocks if b[0] == 'x'), key=lambda b: b[2] - b[1]); mi = blocks.index(main); at, u0, u1 = eave_at[mi]
    zz = main[3]; zr = main[4]
    for q in L.get('dorm', []):
        x = W0 + q; p = at(x, .30, 0)[0]; yy, zb = p[1] - .10, p[2]; gw, dh, gh = .34, .46, .36
        K.box('plaster', (x, yy + .4, zb + dh / 2 - .15), (gw, .4, dh / 2 + .15), wallc if not P.get('planks') and not P.get('logs') else shade(wallc, .9), jit=0)
        K.mesh([(x - gw, yy, zb + dh), (x + gw, yy, zb + dh), (x, yy, zb + dh + gh - .04)], [(0, 1, 2)], wallc)
        K.window(x, zb + .24, .19, .19, yy - .005, shade(beam, 1.3), lattice=sty in ('vale', 'moor'), box=P['fl'][seed % len(P['fl'])] if P['fl'] and sty != 'vale' else None)
        for s in (-1, 1): K.box('wood', (x + s * gw, yy - .01, zb + .2), (.032, .035, .27), beam)
        yb = yy + 1.0; K.peak(x, yy - .135, zb + dh + gh - .05, shade(beam, 1.2), .065)
        for s in (-1, 1): K.slope(yy - .13, yb, (x + s * (gw + .13), zb + dh - .10), (x, zb + dh + gh), lambda u, d, z: (d, u, z), cols, n=4, curve=.10, edge=(1, 0), ridge=s > 0, wid=(.12, .17), **{**kw, 'snow': .12 if P.get('snow') else None})
    # crooked chimneys
    for q, back in L.get('chim', []):
        x = W0 + q; p = at(x, 1., 0)[0]; y = p[1] + .02; z = p[2] - .34 - (.2 if back < .2 else 0); lean = r.uniform(-.05, .05); top = min(3.72 if len(L['chim']) < 2 else 3.6, zr + .72)
        cc = stone_ if sty not in ('plain', 'kiln') or not big else ['#a8604a', '#b87058', '#9c5044']
        k = 0; K.box('stone', (x, y, (z + top) / 2 - .1), (.15, .13, (top - z) / 2 - .05), shade(cc[0], .55))
        while z < top - .1:
            dx = lean * math.sin(k * .7) * 1.2 + lean * k * .25
            for i in range(2): K.box('stone', (x + dx + (i - .5) * .20 + (k % 2 - .5) * .035, y - .03, z), (.098, .16, .055), shade(cc[r.integers(len(cc))], r.uniform(.88, 1.08)), (0, lean, r.normal() * .04), jit=.05)
            z += .115; k += 1
        K.box('stone', (x + dx, y, z), (.25, .21, .04), shade(cc[0], .9), (0, lean, 0)); K.box('stone', (x + dx, y, z + .07), (.20, .17, .03), shade(cc[1], 1.), (0, lean, 0))
        pc = '#b8683c' if not P.get('copper') else '#c87c4c'
        for i in (-1, 1): K.clay('stone').limb((x + dx + i * .085, y - .02, z + .10), (x + dx + i * .085, y - .02, z + .20 + .04 * i), .055, .045, pc, k=.004, metal=.5 if P.get('copper') else 0)
        if P.get('snow'): K.clay('snow').ball((x + dx, y, z + .1), (.23, .19, .06), '#aebbd4')
    # odds and ends against the wall
    for kind, q in L.get('prop', []):
        x, y = W0 + q, -surf(q) - .24
        if kind == 'barrel': K.barrel(x, y, .92 + r.uniform(-.06, .08))
        elif kind == 'pot':
            if P['fl']: K.pot(x, y - .02, 1.1, P['fl'][int(q * 3) % len(P['fl'])])
            else: K.crate(x, y, .17)
        elif kind == 'crate': K.crate(x, y, .21); K.crate(x + .03, y + .02, .15) if 0 else None
        elif kind == 'logs': K.logs(x, y + .05)
        elif kind == 'pots':
            for i, (dx, s, cc) in enumerate(((-.2, 1.2, '#c0683c'), (.16, 1.5, '#2c9494'), (.02, .8, '#d8a050'))):
                m = K.clay(); yy = y - (.16 if i == 2 else 0); m.ball((x + dx, yy, .15 * s), (.14 * s, .14 * s, .15 * s), cc, k=.004, rough=.3); m.limb((x + dx, yy, .27 * s), (x + dx, yy, .33 * s), .07 * s, .09 * s, cc, k=.03, rough=.3)
    pal = P.get('ivpal')
    if P['ivy']:
        for q in L.get('ivy', [.36 if seed % 2 else w - .36]):
            K.ivy(W0 + q, 0, 1.75, .32, -surf(q) - .06, pal, 520)
            s = np.abs(r.normal(size=240)) * .28; u = W0 + q + r.normal(size=240) * .22; u = np.clip(u, u0 + .05, u1 - .05)
            A = np.array([at(a, b, .07)[0] for a, b in zip(u, s)]); pp = pal or ['#234c2c', '#2f6c34', '#4c9040', '#80b04c']
            if front(W0 + q)[0] < .1: K.O.append(leaves('ivr', A, np.tile([0, -.7, .7], (240, 1)), .08, lin(np.array([rgb(pp[int(v * 4)]) for v in np.clip(.5 + r.normal(size=240) * .25, 0, .99)])), seed))
    if P.get('snow'):
        m = K.clay('snow')
        for q in wins: m.limb((W0 + q - .24, -surf(q) - .12, .62), (W0 + q + .24, -surf(q) - .12, .62), .042, .042, '#aebbd4', k=.03)
        for x in np.arange(W0 + .1, -W0, .34):
            if abs(x - xd) > .6: m.ball((x, -surf(x - W0) - .10, 0), (.26, .13, r.uniform(.07, .15)), '#aebbd4', k=.1)
        for bl in blocks:
            if bl[0] == 'x':
                for x in r.uniform(W0 + bl[1], W0 + bl[2], int((bl[2] - bl[1]) * 5)): 
                    p = eave_at[blocks.index(bl)][0](x, 0, 0)[0]; h = r.uniform(.05, .12); K.clay().limb((x, p[1], p[2]), (x, p[1], p[2] - h * 1.7), .018, .003, '#a8c8e8', rough=.1)
    if P.get('tuft'):
        n = 130 * w; x = r.uniform(W0 + .02, -W0 - .02, n); x = x[np.abs(x - xd) > .55]; n = len(x); L0 = r.uniform(.08, .22, n)
        yb = np.array([-surf(v - W0) for v in x]) - r.uniform(.05, .2, n)
        b = np.stack([x, yb, np.zeros(n)], -1); d = np.stack([r.normal(size=n) * .35, -r.random(n) * .4, np.ones(n)], -1) * L0[:, None]
        V = np.stack([b - [.014, 0, 0], b + [.014, 0, 0], b + d], 1).reshape(-1, 3)
        C = np.repeat(lin(np.array([rgb(P['tuft'][k]) for k in r.integers(0, 3, n)])), 3, 0); C.reshape(n, 3, 3)[:, :2] *= .6
        K.mesh(V, np.arange(3 * n).reshape(n, 3), C, 'leaf', .8)
    return K.flush()


def manor(w, face, seed):
    """Vesperholt itself, two rows of face high: its feet stand a row below the anchor, its great door in column 8 of the lower row"""
    P = STY['vale']; K = Kit(seed); r = K.r; W0 = -w / 2; cols = P['R']; beam = '#4c3a48'
    st_ = ['#94889c', '#a89cac', '#bcb0bc', '#8c7c90']; trim_ = '#cfc4cc'; dc = P['door']
    dy = -.75 / math.sin(math.radians(VIEW)); X = lambda q: W0 + q
    H = 2.95; zr = 4.05; D = 2.1; wins = [i + .5 for i, q in enumerate(face) if q == 'w']
    B = [(.9, 4.3, 3.0, 4.45, .22), (6.1, 10.9, 3.2, 4.75, .34), (13.7, 17.1, 3.0, 4.45, .22)]
    yf = lambda q: next((b[4] for b in B if b[0] < q < b[1]), 0)
    holes = [(X(q) - .26, X(q) + .26, z0, z1) for q in wins for z0, z1 in ((.55, 1.42), (1.92, 2.72))] + [(X(8.5) - .56, X(8.5) + .56, 0, 1.72)]
    kw = dict(moss=.15, beam=trim_, scale=True, rough=.6)
    K.box('plaster', (0, D / 2, H / 2), (w / 2 - .4, D / 2, H / 2), st_[0], jit=0); K.stones(X(.4), X(17.6), 0, H, -.01, st_, holes, row=.2, big=(.24, .5))
    sag = lambda u: .015 * math.sin(u * 3)
    K.slope(X(.25), X(17.75), (-.2, H), (D / 2, zr), lambda u, d, z: (u, d, z), cols, n=9, sag=sag, curve=.2, edge=(1, 1), **kw); at = K.at
    K.box('stone', (0, -.08, H - .06), (w / 2 - .35, .12, .06), trim_)
    for a, b, h, z, y in B:
        xa, xb = X(a), X(b); xm = (xa + xb) / 2; top = lambda x: h + (z - h - .06) * (1 - abs(x - xm) / ((xb - xa) / 2))
        K.box('plaster', (xm, (D - y) / 2, h / 2), ((xb - xa) / 2, (D + y) / 2, h / 2), st_[0], jit=0); K.mesh([(xa, -y, h), (xb, -y, h), (xm, -y, z - .06)], [(0, 1, 2)], st_[0])
        rose = [(xm - .3, xm + .3, h + .16, h + .80)]
        K.stones(xa, xb, 0, z, -y - .01, st_, holes + rose, top, row=.2, big=(.22, .46))
        for q in (xa, xb): K.stones(q - .09, q + .09, 0, h, -y - .05, [trim_, '#c0b4c0'], big=(.17, .18), row=.24, d=.07)
        for zz in (1.68, h - .03): K.box('stone', (xm, -y - .05, zz), ((xb - xa) / 2 + .08, .08, .05), trim_)
        sl = (z - h) / ((xb - xa) / 2)
        for s in (-1, 1): K.slope(-y - .14, 1.35, (xm + s * ((xb - xa) / 2 + .15), h - sl * .08), (xm, z), lambda u, d, zz: (d, u, zz), cols, n=10, curve=.10, edge=(1, 0), ridge=s > 0, wid=(.13, .19), **kw)
        for k in range(10): 
            t = k * .6283; K.box('pane', (xm + math.cos(t) * .16, -y - .03, h + .48 + math.sin(t) * .16), (.075, .03, .075), ['#c878e8', '#ffb648', '#e85c78', '#7c9cf0'][k % 4], glow=.9, jit=0)
        K.box('pane', (xm, -y - .035, h + .48), (.09, .03, .09), '#ffe090', glow=1.4); K.clay('stone').torus((xm, -y - .06, h + .48), .27, .045, trim_, rot=(1.5708, 0, 0))
        K.peak(xm, -y - .145, z - .07, trim_, .10); m = K.clay(); m.limb((xm, -y - .1, z), (xm, -y - .1, z + .34), .035, .008, IRON); m.ball((xm, -y - .1, z + .1), .055, GOLD, metal=.6)
    K.box('stone', (0, -.05, 1.68), (w / 2 - .4, .06, .05), trim_)
    for q in wins:
        for zz, hh in ((.92, .32), (2.24, .28)): K.window(X(q), zz, .225, hh, -yf(q), trim_, arch=True, lattice=False, bars=(1, 2), glow=1.05 if r.random() < .75 else .25)
    for q in (5.0, 11.8, 12.6):
        x = X(q); p = at(x, .3, 0)[0]; yy, zb = p[1] - .1, p[2]
        K.box('plaster', (x, yy + .4, zb + .1), (.28, .4, .32), st_[1], jit=0); K.mesh([(x - .28, yy, zb + .42), (x + .28, yy, zb + .42), (x, yy, zb + .80)], [(0, 1, 2)], st_[1]); K.window(x, zb + .22, .15, .19, yy, trim_, glow=1.); K.peak(x, yy - .105, zb + .81, trim_, .06)
        for s in (-1, 1): K.slope(yy - .1, yy + 1, (x + s * .38, zb + .36), (x, zb + .86), lambda u, d, z: (d, u, z), cols, n=4, curve=.1, edge=(1, 0), ridge=s > 0, wid=(.12, .17), **kw)
    for q in (5.55, 12.2):
        x = X(q)
        for k in range(7):
            for i in (-1, 1): K.box('stone', (x + i * .1 + (k % 2 - .5) * .03, D / 2, zr - .35 + k * .13), (.1, .16, .06), st_[k % 4], jit=.05)
        K.box('stone', (x, D / 2, zr + .55), (.26, .2, .045), trim_); K.clay('stone').limb((x - .09, D / 2, zr + .6), (x - .09, D / 2, zr + .72), .055, .045, '#a85838'); K.clay('stone').limb((x + .09, D / 2, zr + .6), (x + .09, D / 2, zr + .76), .055, .045, '#a85838')
    for q in (.55, 17.45): tower_(K, X(q), .56, 3.35, 5.05, {}, P, 'vale', cols, st_, [], dc, trim_, .6, cy=.3)
    # the great door under its stone hood, steps and lamps
    x, y = X(8.5), -yf(8.5)
    K.door(x, y - .02, 1.6, .46, dc, '#4c3040', trim_, arch=True); K.beam((x, y - .1, .05), (x, y - .1, 1.55), .014, '#3a1c24')
    for k in range(3): K.box('stone', (x, y - .30 - .12 * k, .10 - .04 * k), (.72 + .1 * k, .16, .035), shade(trim_, 1 - .05 * k))
    for s in (-1, 1): K.lantern(x + s * .70, y - .20, 1.3, 1.15, arm=.15)
    K.ivy(X(6.42), 0, 2.6, .30, y - .06, P['ivpal'], 520)
    K.ivy(X(4.05), 0, 2.4, .3, -.28, P['ivpal'], 460); K.ivy(X(13.95), 0, 1.6, .3, -.28, P['ivpal'], 340)
    n = 2200; gx = r.uniform(X(0.1), X(17.9), n); gx = gx[np.abs(gx - x) > .95]; n = len(gx); q = np.array([yf(v - W0) for v in gx])
    b = np.stack([gx, -q - r.uniform(.05, .22, n), np.zeros(n)], -1); d = np.stack([r.normal(size=n) * .35, -r.random(n) * .4, np.ones(n)], -1) * r.uniform(.08, .24, n)[:, None]
    C = np.repeat(lin(np.array([rgb(P['tuft'][k]) for k in r.integers(0, 3, n)])), 3, 0); C.reshape(n, 3, 3)[:, :2] *= .6
    K.mesh(np.stack([b - [.014, 0, 0], b + [.014, 0, 0], b + d], 1).reshape(-1, 3), np.arange(3 * n).reshape(n, 3), C, 'leaf', .8)
    O = K.flush()
    for ob in O: ob.location.y = dy
    return O


def tent(c, w, face, seed):
    """Lastlight's tents: patched canvas on poles, a lit opening over the door column"""
    r = np.random.default_rng(seed)
    big = c == 'R'
    cols = ['#b89c74', '#d4bc90'] if not big else ['#8c4440', '#d8c49c']
    D, H, hw = 2.0, .62, w / 2 - .12
    zr = 1.95 if not big else 2.15
    dx = -w / 2 + face.index('D') + .5
    O = []
    nx, ns = w * 14, 26
    V, C = [], []
    prof = lambda t: (-.05 + (D / 2 + .05) * t, H * min(1, t * 5) if t < .2 else H + (zr - H) * ((t - .2) / .8) ** 1.12)
    for i in range(nx + 1):
        x = -hw + 2 * hw * i / nx
        for k in range(ns + 1):
            t = k / ns
            y, z = prof(t)
            y += .18 * (1 - min(1, t * 5))
            sagg = .17 * math.sin(math.pi * ((x + hw) / (2 * hw) * w % 1)) * math.sin(math.pi * t)
            z -= sagg * .9 + .012 * math.sin(x * 23 + k)
            y += sagg * .5
            x2 = x * (1 - .05 * t)
            V.append((x2, y, z))
            stripe = int((x + hw) / (2 * hw) * w * (1 if not big else 2)) % 2
            col = shade(cols[stripe if big else 0], .92 + .12 * math.sin(i * .9 + k * .3) * .5 + .1 * t - .25 * (1 - min(1, t * 8)))
            if not big and (int(x * 1.7 + 9) * 7 + int(t * 4) * 5 + seed) % 11 == 0: col = shade('#a07c58', 1.05)
            C.append(lin(col))
    F = []
    for i in range(nx):
        x = -hw + 2 * hw * (i + .5) / nx
        for k in range(ns):
            y, z = prof((k + .5) / ns)
            if abs(x - dx) < .34 * (1 - max(0, z - .55) / .75) and z < 1.2: continue
            a = i * (ns + 1) + k; F.append((a, a + ns + 1, a + ns + 2, a + 1))
    cl = clay_mat('canvas', noise=.05, noise_scale=2, bump=.5, bump_scale=60)
    O.append(add_mesh('canvas', V, F, np.array(C), .9, mat=cl))
    # back half, dark inside, warm floor light
    O.append(boxes('in', [((0, D * .55, .7), (hw * .9, .02, .7), '#8a5a34', dict(glow=.35)), ((0, D * .3, .01), (hw * .9, D * .3, .01), '#5c4030', dict(glow=.12))], clay_mat('pane', noise=.1, bump=0)))
    m = Clay(); wood = '#7a5638'
    for s in (-1, 1): m.limb((s * hw * .97, D / 2, 0), (s * hw * .94, D / 2, zr + .28), .05, .04, wood)
    m.limb((-hw * 1.02, D / 2, zr + .02), (hw * 1.02, D / 2, zr + .02), .045, .045, wood)
    for s in (-1, 1): m.limb((dx + s * .33, .0, 0), (dx + s * .04, .42, 1.28), .03, .026, wood)
    for s in (-1, 1): m.bend([(dx + s * .36, -.02, .02), (dx + s * .46, -.06, .45), (dx + s * .22, .2, 1.0)], [.055, .05, .03], shade(cols[-1], .8), k=.01)
    for i in range(w + 1):
        x = -hw + 2 * hw * i / w
        if abs(x - dx) > .4: m.limb((x, .0, H * .9), (x * 1.04, -.34, .02), .022, .020, '#d8c8a0'); m.limb((x * 1.04, -.36, .14), (x * 1.04, -.32, -.02), .025, .018, wood)
    O.append(add_clay('poles', m, 200, clay_mat('wood', noise=.16, noise_scale=5, bump=.7, bump_scale=22, streak=(1, 1, 5))))
    B = [((dx + .5, -.22, .72), (.05, .05, .075), '#ffc860', dict(glow=2.4)), ((dx + .5, -.22, .81), (.07, .07, .015), '#33283a'), ((dx + .5, -.22, .63), (.06, .06, .013), '#33283a'), ((dx + .5, -.12, .40), (.022, .022, .42), wood)]
    if big:
        for s in (-1, 1):
            for k in range(6): B.append(((s * hw * .94 + .06 + k * .07, D / 2, zr + .2 - k * .005), (.036, .008, .10 - k * .014), '#d8a83c'))
    for k, i in enumerate(q for q in range(w) if face[q] == 'w'):
        B.append(((-w / 2 + i + .5, -.18, .13), (.17, .14, .13), '#7c5838', (0, 0, r.normal() * .3)))
    O.append(boxes('kit', B, clay_mat('kitm', noise=.1, bump=.3), .01))
    return O


def build(sty, only=None):
    S = {}
    for n, sig in enumerate(SIGS[sty]):
        c, w, face = sig.split(); w = int(w)
        name = f'house_{c}_{w}_{face}'
        if only and only != name: continue
        st._mats.clear(); reset(); light(key=2.7)
        man = w == 18
        O = tent(c, w, face, n + 3) if sty == 'camp' else manor(w, face, n + 3) if man else house(c, w, face, sty, n + 3)
        p = render(O, 'world' if sty == 'camp' else VIEW, 104 if man else 128, samples=14)
        S[name] = paint(p, stroke=2.5, seed=n, detail=.5, edge=.3, broken=.04, contrast=1.05, sat=1.0)
        os.makedirs('/tmp/houses', exist_ok=True); pickle.dump(S[name], open(f'/tmp/houses/{sty}-{name}.pkl', 'wb')); print(sty, name, p.c.shape, flush=True)
    return S


if __name__ == '__main__':
    sty = sys.argv[1]; only = sys.argv[2] if len(sys.argv) > 2 else None
    T = '/tmp/houses'; os.makedirs(T, exist_ok=True)
    if only != 'pack':
        for k, p in build(sty, only).items(): pickle.dump(p, open(f'{T}/{sty}-{k}.pkl', 'wb'))
    names = ['house_' + q.replace(' ', '_') for q in SIGS[sty]]
    S = {k: pickle.load(open(f'{T}/{sty}-{k}.pkl', 'rb')) for k in names if os.path.exists(f'{T}/{sty}-{k}.pkl')}
    sheet(S, f'/tmp/h_{sty}.png', cols=2)
    if len(S) == len(names):
        if sty == 'plain':      # laid out by hand, so that all seven share one page
            import brush
            order = ['house_r_7_hwhDwhh', 'house_R_7_hwwDwwh', 'house_r_6_hwhDwh', 'house_R_7_hwwhDwh', 'house_r_5_hwhDh', 'house_r_5_hwDwh', 'house_r_4_hDwh']
            brush.sorted = lambda it, key: [(k, trim(S[k])) for k in order]
        pack('houses' if sty == 'plain' else f'houses-{sty}', S)
