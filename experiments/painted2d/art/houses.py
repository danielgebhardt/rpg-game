"""Storybook cottages, one per shape found in the maps: house_<r|R>_<width>_<face row>. Front wall on y=0, the house runs back (+y).
  houses.py <theme|plain> [only this name]      -> atlas `houses` or `houses-<theme>`"""
import sys, math, os
import numpy as np
from sdf import *
from studio import *
from brush import *
import studio as st

PLAIN = ['r 5 hwhDh', 'R 7 hwwhDwh', 'r 5 hwDwh', 'r 6 hwhDwh', 'R 7 hwwDwwh', 'r 7 hwhDwhh', 'r 4 hDwh']
SIGS = {
    'plain': PLAIN,
    'ash': ['r 6 hwhDwh', 'R 8 hwwhDwwh', 'r 5 hwDwh'], 'moor': ['r 6 hwhDwh', 'R 8 hwwhDwwh', 'r 5 hwDwh'],
    'snow': ['r 5 hwDwh', 'R 7 hwwhDwh'], 'coast': ['r 5 hwDwh', 'R 7 hwwhDwh'], 'kiln': ['r 5 hwDwh', 'R 7 hwwhDwh'],
    'vale': ['r 5 hwDwh', 'R 7 hwwDwwh', 'R 18 hwhwhwhwhhwhwhwhwh'], 'camp': ['R 5 hwDwh', 'r 4 hDwh', 'r 4 whDh'],
}
RED = ['#7c2c20', '#a83e28', '#c85834', '#dc7a48', '#b84a3c']
BLUE = ['#2c4468', '#3e6088', '#5480a8', '#7ca4c0', '#46587c']
STY = {
    'plain': dict(r=RED, R=BLUE, wall='#ecd9b4', wallR='#e6dcc8', beam='#5c3a24', stone=['#8c8488', '#a8a098', '#c0b4a0'], door='#a85a30', doorR='#3c7474', ivy=1, box=1),
    'ash': dict(r=['#4c3a3c', '#6c5250', '#8a6a60', '#a07a68'], R=['#5c2c28', '#80382c', '#a04c34', '#6c3c38'], wall='#b8a498', wallR='#a89890', beam='#3a2828', stone=['#5c5054', '#7a6a68', '#988480'], door='#9c4828', doorR='#9c4828', ivy=0, box=0, stonewall=1),
    'moor': dict(r=['#38343c', '#504858', '#6c6070', '#54604c'], R=['#383050', '#504470', '#6c5c8c', '#4c5c5c'], wall='#8c7c70', wallR='#988878', beam='#2c2024', stone=['#54505c', '#70687a', '#8c8490'], door='#5c4468', doorR='#7c3c3c', ivy=1, box=0, planks=1),
    'snow': dict(r=['#5c3028', '#7c4434', '#985844'], R=['#30486c', '#48688c', '#5c80a0'], wall='#c8b498', wallR='#d8ccb8', beam='#4c3024', stone=['#7c8494', '#98a0b0', '#b4bcc8'], door='#a03c30', doorR='#305c78', ivy=0, box=0, snow=1, logs=1),
    'coast': dict(r=['#a88c50', '#ccac68', '#e4cc8c'], R=['#2c6c80', '#3c8c9c', '#64acb4', '#8cc4c0'], wall='#f6f0e2', wallR='#f8f4ea', beam='#7c94a0', stone=['#a8a498', '#c4beac', '#dcd4c0'], door='#2c7c98', doorR='#d86c4c', ivy=0, box=1, thatch=1),
    'kiln': dict(r=['#1c6c70', '#2c9494', '#54b8ac', '#e08850'], R=['#8c3c5c', '#b45468', '#dc8068', '#ecac78'], wall='#dcb494', wallR='#e8c8a8', beam='#6c4038', stone=['#8c6860', '#ac8474', '#c8a08c'], door='#6c3c34', doorR='#2c6c74', ivy=0, box=0, glaze=1),
    'vale': dict(r=['#38384c', '#505068', '#6c6c84', '#5c5058'], R=['#302c44', '#484460', '#645c7c', '#584858'], wall='#d8c8b0', wallR='#b0a4a8', beam='#382830', stone=['#6c6874', '#888490', '#a49ca4'], door='#6c2c34', doorR='#6c2c34', ivy=2, box=1),
}


def house(c, w, face, sty, seed):
    r = np.random.default_rng(seed)
    big = c == 'R'
    P = STY[sty]
    D, H = 2.15, 1.18 if not big else 1.26
    rise = 1.12 if not big else 1.2
    ov = .17                                   # eaves
    hw = w / 2 - .10
    run = D / 2 + ov
    ang = math.atan2(rise + .16, run)
    L = math.hypot(run, rise + .16)
    beam, wallc = P['beam'], P['wallR' if big else 'wall']
    cx = lambda i: -w / 2 + i + .5
    doors = [i for i, q in enumerate(face) if q == 'D']; wins = [i for i, q in enumerate(face) if q == 'w']
    O = []
    grain = clay_mat('wood', noise=.16, noise_scale=5, bump=.7, bump_scale=22, streak=(1, 1, 5))
    rough_m = clay_mat('plaster', noise=.10, noise_scale=4, bump=.5, bump_scale=18)
    stone_m = clay_mat('stone', noise=.13, noise_scale=9, bump=.6, bump_scale=26)
    tile_m = clay_mat('tile', noise=.13, noise_scale=7, bump=.35, bump_scale=30, spec=.35)
    # walls and gable ends
    O.append(boxes('wall', [((0, D / 2, H / 2), (hw, D / 2, H / 2), wallc)], rough_m, .02))
    zr = H + rise
    V = [(-hw, 0, H), (-hw, D, H), (-hw, D / 2, zr - .04), (hw, 0, H), (hw, D, H), (hw, D / 2, zr - .04)]
    O.append(add_mesh('gable', V, [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (0, 3, 5, 2), (1, 2, 5, 4)], lin(rgb(wallc)), .85, mat=rough_m, smooth=False))
    # stone footing, laid by hand
    B = []
    rows = 2 if not P.get('stonewall') else 6
    for j in range(rows):
        x = -hw - .03
        while x < hw:
            q = r.uniform(.16, .34); q = min(q, hw + .03 - x)
            if q > .05:
                keep = rows == 2 or r.random() < .75
                if keep: B.append(((x + q / 2, -.005 - .02 * (j == 0), .085 + j * .165), (q / 2 - .008, .05 + r.uniform(0, .02), .078), P['stone'][r.integers(len(P['stone']))], (0, r.normal() * .03, 0)))
            x += q
    O.append(boxes('foot', B, stone_m, .03, .06, seed))
    # timber frame
    B = []
    t = .055
    j = lambda: r.normal() * .018
    B.append(((0, -.02, H - .05), (hw + .04, .06, .07), beam, (0, j() * .4, 0)))
    if not P.get('logs') and not P.get('planks'):
        B.append(((0, -.012, .40), (hw, .045, .035), beam, (0, j() * .3, 0)))
    for i in range(w + 1):
        x = np.clip(-w / 2 + i, -hw + .05, hw - .05)
        B.append(((x, -.015, H / 2 + .02), (t, .055, H / 2), beam, (0, j(), 0)))
    for i, q in enumerate(face):
        if q == 'h' and not P.get('planks') and not P.get('logs'):
            s = 1 if r.random() < .5 else -1
            B.append(((cx(i), -.012, .76), (.036, .045, .50), beam, (0, s * .85, 0)))
            if big: B.append(((cx(i), -.010, .76), (.036, .042, .50), beam, (0, -s * .85, 0)))
    if P.get('planks'):
        x = -hw
        while x < hw:
            q = r.uniform(.12, .2); B.append(((x + q / 2, .0, H / 2), (q / 2 - .006, .028 + r.uniform(0, .012), H / 2), shade(wallc, r.uniform(.72, 1.08)), (0, j() * .4, 0))); x += q
    if P.get('logs'):
        for k in range(6):
            B.append(((0, .0, .30 + k * .16), (hw + .07, .06, .074), shade('#94643c', r.uniform(.8, 1.15)), (0, j() * .2, 0)))
    O.append(boxes('beams', B, grain, .014, .03, seed))
    # doors
    B, G = [], []
    dc = P['doorR' if big else 'door']
    S = Clay()
    for i in doors:
        x = cx(i); dw, dh = .33, .94
        for k in range(5):
            B.append(((x + (k - 2) * dw * .4, -.055, dh / 2 + .02), (dw * .195, .035, dh / 2), shade(dc, r.uniform(.8, 1.15))))
        for z in (.28, .72):
            B.append(((x, -.095, z), (dw * .96, .012, .028), '#3a3038', dict(metal=.5, rough=.5)))
        for s in (-1, 1):
            B.append(((x + s * (dw + .055), -.06, dh / 2), (.06, .075, dh / 2 + .03), beam))
        B.append(((x, -.065, dh + .07), (dw + .16, .09, .065), shade(beam, 1.12)))
        S.ball((x + dw * .66, -.12, .5), .034, '#e8b850', rough=.35, metal=.7)
        # doorstep, and a lantern beside
        B.append(((x, -.24, .03), (dw + .16, .17, .045), P['stone'][-1]))
        lx = x + dw + .19
        G.append(((lx, -.17, .86), (.05, .05, .075), '#ffc860', dict(glow=2.2)))
        B += [((lx, -.17, .95), (.075, .075, .016), '#33283a'), ((lx, -.17, .775), (.062, .062, .013), '#33283a'), ((lx, -.10, 1.0), (.012, .09, .012), '#33283a')]
    # windows: warm panes, bars, shutters, a box of flowers
    PF, NF, CF = [], [], []
    for i in wins:
        x, z, ww, wh = cx(i), .72, .235, .235
        for a in (-1, 1):
            for b in (-1, 1):
                G.append(((x + a * ww * .5, -.035, z + b * wh * .5), (ww * .46, .02, wh * .46), ['#ffb648', '#ffc860', '#ffa83c'][r.integers(3)], dict(glow=r.uniform(.85, 1.25), rough=.2)))
        for a, b, hx, hz in ((0, 0, .016, wh), (0, 0, ww, .016), (0, 1, ww + .04, .03), (0, -1, ww + .04, .03), (-1, 0, .03, wh + .03), (1, 0, .03, wh + .03)):
            B.append(((x + a * (ww + .01), -.065, z + b * (wh + .01)), (hx, .035, hz), shade(beam, 1.25)))
        sc = shade(dc, 1.05)
        if w < 12:
            for s in (-1, 1):
                for k in (-1, 1):
                    B.append(((x + s * (ww + .115) + k * .038, -.06, z), (.035, .02, wh + .015), shade(sc, r.uniform(.85, 1.1)), (0, j() * .5, 0)))
        if P['box']:
            B.append(((x, -.15, z - wh - .075), (ww + .05, .075, .05), '#7a4a2c'))
            m = 60
            PF.append(np.stack([r.uniform(x - ww, x + ww, m), r.uniform(-.22, -.08, m), z - wh - .01 + r.uniform(-.05, .09, m)], -1)); NF.append(np.tile([0, -.6, .8], (m, 1)))
            pal = [['#e84860', '#ff8898'], ['#ffd050', '#fff0a0'], ['#a878e8', '#d0b0ff'], ['#ffffff', '#ffd8e0']][r.integers(4)]
            CF.append(np.array([lin(rgb(pal[0] if q < .4 else pal[1] if q < .6 else '#4c8c38' if q < .85 else '#2c6430')) for q in r.random(m)]))
    O.append(boxes('joinery', B, grain, .008, .02, seed))
    if G: O.append(boxes('lit', G, clay_mat('pane', noise=.05, bump=0), .004))
    if S.ops: O.append(add_clay('knob', S, 60))
    if PF: O.append(leaves('blooms', np.vstack(PF), np.vstack(NF), .07, np.vstack(CF), seed, 'petal', .7))
    # the roof
    ca, sa = math.cos(ang), math.sin(ang)
    e0 = np.array([0, -ov, H - .16 + .10])
    sag = lambda x: -.12 * math.cos(x / (hw + .15) * math.pi / 2) + .012 * math.sin(x * 5 + seed)
    at = lambda x, s, lift=0: (x, e0[1] + ca * s - sa * lift, e0[2] + sa * s + ca * lift + sag(x) * (.15 + .85 * s / L))
    rw = hw + .20
    # underlay
    nx = 14
    V, F = [], []
    for k in range(nx + 1):
        x = -rw + .03 + (2 * rw - .06) * k / nx
        yb = D + ov
        V += [at(x, 0, -.03), at(x, L, -.03), (x, yb, at(x, 0)[2] - .03)]
        if k: a = k * 3; F += [(a - 3, a, a + 1, a - 2), (a - 2, a + 1, a + 2, a - 1)]
    cols = P['R' if big else 'r']
    O.append(add_mesh('under', V, F, lin(shade(cols[0], .6)), .9, smooth=False))
    if P.get('thatch') and not big:
        n = int(2600 * w)
        s = np.maximum(r.uniform(-.02, 1, n), 0) ** .9 * L; x = r.uniform(-rw, rw, n)
        lift = .02 + .10 * r.random(n) * (.5 + .5 * ((s * 4) % 1))
        Pt = np.array([at(a, b, l) for a, b, l in zip(x, s, lift)])
        dn = np.array([0, -ca, -sa]); q = r.uniform(.12, .3, n)[:, None]
        sd = np.stack([np.full(n, 1.), r.normal(size=n) * .1, r.normal(size=n) * .1], -1) * .011
        d = dn + r.normal(size=(n, 3)) * .10
        V = np.stack([Pt - sd, Pt + sd, Pt + d * q + sd * .6, Pt + d * q - sd * .6], 1).reshape(-1, 3)
        C = lin(np.array([rgb(cols[k]) for k in r.integers(0, 3, n)]) * r.uniform(.7, 1.15, (n, 1)).astype(np.float32))
        O.append(add_mesh('thatch', V, np.arange(4 * n).reshape(n, 4), np.repeat(C, 4, 0), .9, mat=st.leaf_mat(), smooth=False))
        T = [((x, *at(x, L, .05)[1:]), (.07, .10, .06), shade(cols[1], r.uniform(.8, 1.1)), (0, 0, r.normal() * .2)) for x in np.arange(-rw, rw, .13)]
        O.append(boxes('ridge', T, grain, .03, .1, seed))
    else:
        B = []
        n = 11
        for k in range(n):
            s = (k + .5) / n * L
            x = -rw + (k % 2) * -.08
            while x < rw:
                q = r.uniform(.15, .23)
                if x + q > -rw:
                    col = shade(mix(np.mean([rgb(q) for q in cols], 0), cols[r.integers(len(cols))], .5), r.uniform(.86, 1.08) * (.84 + .24 * k / n))
                    if sty in ('plain', 'moor') and math.sin(x * 1.9 + seed * 2) + math.sin(k * 1.1 + seed) + r.normal() * .9 > 1.9: col = mix(col, '#7c8c48', .42)
                    p = at(x + q / 2, s + r.normal() * .012, .028 + r.uniform(0, .012))
                    B.append((p, (q / 2 - .004, L / n * .68, .017), col, (ang - .10 + r.normal() * .03, r.normal() * .03, r.normal() * .035), dict(rough=.35 if P.get('glaze') else .7)))
                x += q
        for x in np.arange(-rw + .05, rw, .19):
            z = at(x, L, .05)
            B.append((z, (.105, .085, .04), shade(cols[1], r.uniform(.85, 1.1)), (0, r.normal() * .05, r.normal() * .05), dict(rough=.4 if P.get('glaze') else .7)))
        O.append(boxes('tiles', B, tile_m, .014, .05, seed))
    # barge boards
    B = []
    for s in (-1, 1):
        a, b = np.array(at(s * rw, -.03, .02)), np.array(at(s * rw, L, .04)); m = (a + b) / 2
        B.append((m, (.035, L / 2 + .03, .06), shade(beam, 1.2), (ang, 0, 0)))
    O.append(boxes('barge', B, grain, .012))
    # a gable over the door on the bigger houses
    gs = []
    if big:
        gs = [cx(doors[0])] if doors else []
        if w > 12: gs = [cx(2.5), cx(8.5), cx(14.5)]
    gs = [(g, .62, .62, -.16, H - .03, D / 2) for g in gs]
    if w >= 6 and w < 12 and not P.get('thatch'):
        i = wins[0] if doors[0] > w / 2 - 1 else wins[-1]
        gs.append((cx(i) + .1, .42, .40, .28, H + .66, D / 2 + .25))
    for gx, gw, gh, y0, zb, yb in gs:
        V = [(gx - gw, y0, zb), (gx + gw, y0, zb), (gx, y0, zb + gh), (gx - gw, yb, zb), (gx + gw, yb, zb), (gx, yb, zb + gh)]
        O.append(boxes('gb', [((gx, y0 + .3, zb - .15), (gw - .02, .3, .17), wallc), ((gx, y0 - .015, zb - .12), (gw * .52, .02, .11), '#ffc258', dict(glow=1.1)), ((gx, y0 - .03, zb - .12), (.018, .02, .13), beam), ((gx, y0 - .03, zb - .25), (gw * .7, .05, .025), beam)] if y0 > 0 else [((gx, y0 + .3, zb - .10), (gw - .02, .2, .1), wallc)], rough_m)); O.append(add_mesh('g', V, [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], lin(rgb(wallc)), .85, mat=rough_m, smooth=False))
        B = []
        a = math.atan2(gh, gw); Lg = math.hypot(gh, gw) + .14
        for s in (-1, 1):
            for k in range(5):
                for yy in np.arange(y0 - .12, yb + .05, .15):
                    d = (k + .5) / 5 * Lg
                    B.append(((gx + s * (Lg - d) * math.cos(a), yy + .07 + r.normal() * .01, zb + gh + .05 - (Lg - d) * math.sin(a) + .02), (Lg / 5 * .66, .075, .015), shade(cols[r.integers(len(cols))], r.uniform(.85, 1.12)), (0, s * (a - .08) + r.normal() * .02, r.normal() * .03), dict(rough=.35 if P.get('glaze') else .7)))
            B.append(((gx + s * Lg / 2 * math.cos(a), y0 - .13, zb + gh + .02 - Lg / 2 * math.sin(a)), (Lg / 2, .03, .05), shade(beam, 1.2), (0, s * a, 0)))
        B.append(((gx, y0 - .02, zb + gh * .48), (.03, .03, gh * .45), beam)); B.append(((gx, y0 - .02, zb + gh * .3), (gw * .62, .03, .03), beam))
        B.append(((gx, y0 - .02, zb + .02), (gw + .05, .05, .05), beam))
        O.append(boxes('gt', B, tile_m, .012, .04, seed + 5))
        O.append(boxes('gw', [((gx + s * gw * .2, y0 - .02, zb + gh * .5), (gw * .14, .015, gh * .13), '#ffc258', dict(glow=1.1)) for s in (-1, 1)], clay_mat('pane', noise=.05, bump=0), .004))
    # chimney
    for chx in ([hw * .62, -hw * .62] if w > 12 else [hw * (.62 if seed % 2 else -.62)]):
        B = []
        zc = at(chx, L * .72)[2]; yc = at(chx, L * .72)[1] + .12
        for k in range(6):
            for i in range(2):
                for jy in range(2):
                    B.append(((chx + (i - .5) * .19 + (k % 2 - .5) * .03, yc + (jy - .5) * .17, zc - .12 + k * .115), (.09, .085, .053), P['stone'][r.integers(len(P['stone']))] if not (sty == 'plain' and big) else '#a8604a', (0, 0, r.normal() * .05)))
        B.append(((chx, yc, zc + .59), (.23, .21, .035), shade(P['stone'][0], .9)))
        B.append(((chx, yc, zc + .66), (.09, .09, .06), '#a85838'))
        O.append(boxes('chim', B, stone_m, .02, .06, seed))
    # ivy up one corner and over the eaves
    for q in range(P['ivy']):
        side = (-1 if seed % 2 else 1) * (1 if q == 0 else -1)
        n = 420
        t = r.random(n); x = side * (hw - np.abs(r.normal(size=n)) * .26 * (1 - t * .3)); z = t ** .8 * (H + .02)
        A = np.stack([x, np.full(n, -.07) - r.random(n) * .05, z], -1); Nn = np.tile([0, -1, .4], (n, 1))
        m = 260
        s = np.abs(r.normal(size=m)) * .42; xx = side * (hw - np.abs(r.normal(size=m)) * .3)
        A2 = np.array([at(a, b, .06) for a, b in zip(xx, s)]); N2 = np.tile([0, -sa, ca], (m, 1))
        pal = ['#234c2c', '#2f6c34', '#4c9040', '#80b04c'] if sty != 'vale' else ['#5c2430', '#8c3430', '#b85434', '#d88440']
        h = np.clip(np.concatenate([t, .7 + 0 * s]) * .7 + r.normal(size=n + m) * .18, 0, .99)
        O.append(leaves('ivy', np.vstack([A, A2]).astype(np.float32), np.vstack([Nn, N2]), .075, lin(np.array([rgb(pal[int(v * 4)]) for v in h])), seed, 'leaf', .45))
    # snow on the roof, the sill and the step
    if P.get('snow'):
        m = Clay(); sn = '#f0f6ff'
        ph = r.uniform(0, 6, 3)
        for k in range(int(w * 6)):
            x = -rw + .05 + (2 * rw - .1) * (k + .5) / (w * 6)
            lo = L * (.20 + .11 * math.sin(x * 2.1 + ph[0]) + .06 * math.sin(x * 5.3 + ph[1]) + .03 * math.sin(x * 11 + ph[2]))
            m.limb(at(x, lo, .05), at(x, L, .08), .12, .12, sn, k=.10, rough=.6)
        m.limb(at(-rw, L, .1), at(0, L, .1), .11, .11, sn, k=.12); m.limb(at(0, L, .1), at(rw, L, .1), .11, .11, sn, k=.12)
        for i in wins: m.limb((cx(i) - .24, -.12, .47), (cx(i) + .24, -.12, .47), .05, .05, sn, k=.03)
        for x in np.arange(-hw, hw + .1, .4):
            if all(abs(x - cx(i)) > .55 for i in doors): m.ball((x, -.08, 0), (.3, .16, r.uniform(.07, .16)), sn, k=.1)
        chx = hw * (.62 if seed % 2 else -.62); m.ball((chx, at(0, L * .72)[1] + .12, at(chx, L * .72)[2] + .64), (.22, .2, .07), sn)
        O.append(add_clay('snow', m, 170, clay_mat('snowm', noise=.03, bump=.15, sss=.2)))
        B = [((x, -ov - .03, H - .22), (.014, .014, r.uniform(.04, .11)), '#c8e8ff', dict(rough=.15)) for x in r.uniform(-rw, rw, w * 4)]
        O.append(boxes('ice', B, clay_mat('icem', noise=0, bump=0), .01))
    # grass at the foot
    if sty in ('plain', 'moor', 'vale', 'coast'):
        n = 130 * w
        x = r.uniform(-hw - .08, hw + .08, n)
        for i in doors: x = x[np.abs(x - cx(i)) > .55]
        n = len(x); L0 = r.uniform(.07, .2, n)
        pal = {'plain': ['#2c6434', '#5ca040', '#a4cc54'], 'moor': ['#3a3c30', '#6c6c44', '#948c58'], 'vale': ['#7a5a20', '#b48c30', '#e0c050'], 'coast': ['#6c8c48', '#a4b468', '#d8d890']}[sty]
        b = np.stack([x, r.uniform(-.2, -.04, n), np.zeros(n)], -1); d = np.stack([r.normal(size=n) * .35, -r.random(n) * .4, np.ones(n)], -1) * L0[:, None]
        V = np.stack([b - [.014, 0, 0], b + [.014, 0, 0], b + d], 1).reshape(-1, 3)
        C = np.repeat(lin(np.array([rgb(pal[k]) for k in r.integers(0, 3, n)])), 3, 0); C.reshape(n, 3, 3)[:, :2] *= .6
        O.append(add_mesh('tufts', V, np.arange(3 * n).reshape(n, 3), C, .8, mat=st.leaf_mat(), smooth=False))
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
        O = tent(c, w, face, n + 3) if sty == 'camp' else house(c, w, face, sty, n + 3)
        p = render(O, 'world', 128, samples=16)
        S[name] = paint(p, stroke=2.5, seed=n, detail=.5, edge=.3, broken=.04, contrast=1.05, sat=1.0)
        print(sty, name, p.c.shape, flush=True)
    return S


if __name__ == '__main__':
    sty = sys.argv[1]; only = sys.argv[2] if len(sys.argv) > 2 else None
    S = build(sty, only)
    sheet(S, f'/tmp/h_{sty}.png', cols=2)
    if not only: pack('houses' if sty == 'plain' else f'houses-{sty}', S)
