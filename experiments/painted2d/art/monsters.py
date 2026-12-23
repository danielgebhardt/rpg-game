"""Chapter 1's monsters."""
from mon_lib import *


@art(0x5ac85a)
def slime():
    R = Rig('slime', .9, az=.42)
    G = '#5ac85a'
    b = R.part('body', None, (0, 0, 0), GEL, post=gelly(.97, .86))
    b.ball((0, 0, .33), (.47, .45, .38), G, k=.1, rough=.12)
    b.ball((0, 0, .08), (.56, .54, .12), shade(G, .75), k=.16, rough=.15)
    for a, r in ((.4, .1), (1.5, .13), (2.6, .1), (3.6, .12), (4.4, .1), (5.4, .13)):
        b.ball((math.cos(a) * .5, math.sin(a) * .5, .05), (r, r, .07), shade(G, .8), k=.09, rough=.15)
    b.bend([(0, .02, .62), (.02, .04, .76), (.1, .1, .83)], [.12, .05, .018], shade(G, 1.15), k=.14, rough=.12)
    b.ball((-.1, -.3, .3), (.3, .25, .24), shade(G, .62), k=.24, op='paint')
    b.ball((0, 0, .72), .26, shade(G, 1.45), k=.3, op='paint')
    l = R.part('leaf', 'body', (-.1, -.2, .2), post=fade(.62))
    l.ball((-.30, -.34, .3), (.13, .012, .062), '#d89a30', rot=(0, -.6, -.3), k=.004)
    l.limb((-.44, -.3, .2), (-.18, -.37, .39), .007, .005, '#7a4a18', k=.003)
    u = R.part('bubbles', 'body', (0, 0, .2), GEL, post=fade(.55))
    for x, y, z, r in ((-.38, -.2, .48, .035), (-.42, -.1, .32, .05), (-.16, -.4, .56, .026), (.1, -.42, .44, .04), (-.3, -.3, .58, .02), (.18, -.4, .24, .028)):
        u.ball((x, y, z), r, '#e8ffe0', k=.002, rough=.05, glow=.25)
    f = R.part('face', 'body', (0, -.3, .4))
    for sg in (-1, 1):
        f.ball((sg * .15, -.405, .41), (.05, .028, .072), '#16301c', k=.004, rough=.08); f.ball((sg * .15 - .018, -.434, .438), .016, '#ffffff', k=.002, glow=.9); f.ball((sg * .15 + .015, -.434, .385), .008, '#d0ffe0', k=.002, glow=.7)
    f.bend([(-.08, -.47, .27), (0, -.485, .245), (.08, -.47, .27)], [.013, .018, .013], '#1c3a20', k=.004)
    f.ball((-.27, -.40, .29), (.045, .02, .028), '#ff9a8a', k=.004); f.ball((.27, -.40, .29), (.045, .02, .028), '#ff9a8a', k=.004)
    g = R.part('gloss', 'body', (0, 0, .4), GEL, post=fade(.8))
    g.ball((-.36, -.02, .60), (.03, .1, .055), '#ffffff', k=.004, rot=(.6, .75, 0), glow=.5)
    g.ball((-.44, -.13, .50), .024, '#ffffff', k=.003, glow=.5)
    R.move('body', 'sy', .05, .55).move('body', 'sx', .04, .55, .5)
    R.move('leaf', 'rot', .14, .2).move('bubbles', 'y', .022, .3).move('face', 'y', .014, .55, .4)
    return R


def _bat(R, c, big=1.):
    mem = shade(c, .72)
    ear = shade(c, .85)
    for side, nm in ((1, 'wingB'), (-1, 'wingF')):
        w = R.part(nm, 'body', (side * .13, .03, .66), HIDE, res=120)
        S = (side * .13, .04, .66); E = (side * .42, .1, .98); T = [(side * .98, .16, .84), (side * .84, .18, .46), (side * .56, .16, .34), (side * .28, .1, .42)]
        w.limb(S, E, .042, .03, c, k=.03)
        for i, t in enumerate(T):
            w.bend([E, tuple((np.array(E) + np.array(t)) / 2 + np.array([side * .05, 0, .03 if i < 2 else 0])), t], [.024, .015, .008], shade(c, .9), k=.012)
        w.limb(E, (E[0], E[1] - .03, E[2] + .1), .02, .004, '#e8dcc0', k=.01)
        P = [S, E]
        tri = []
        # scalloped web between the fingers
        pts = [S, E]
        ring = []
        for i in range(len(T)):
            ring.append(T[i])
            nx = T[i + 1] if i + 1 < len(T) else (side * .12, .06, .5)
            ring.append(tuple((np.array(T[i]) + np.array(nx)) / 2 * .8 + np.array(E) * .2))
        ring.append((side * .12, .06, .5))
        pts += ring
        tri = [(1, 2 + i, 3 + i) for i in range(len(ring) - 1)] + [(1, len(pts) - 1, 0)]
        R.extra(nm, membrane(pts, tri, mix(mem, '#c04a6a', .25), shade(mem, .8)))


def bat_like(name, c, size=1.25, boss=False, eyes='#ffd040'):
    R = Rig(name, size, 256 if not boss else 230, az=.62)
    far = len(R.parts)
    b = Clay()
    _bat(R, c)
    wf = R.parts.pop()  # the near wing goes in front
    ft = R.part('feet', 'body', (0, .02, .5))
    for x in (-.08, .08):
        for dx in (-.025, 0, .025):
            ft.bend([(x, .02, .5), (x + dx, -.02, .4), (x + dx * 1.6, -.06, .36)], [.022, .014, .005], '#4a3a4a', k=.015)
    m = R.part('body', None, (0, 0, .62), FUR)
    m.ball((0, 0, .64), (.2, .19, .23), c, k=.06)
    m.ball((0, -.12, .6), (.15, .12, .17), shade(c, 1.45), k=.12)
    R.extra('body', fur(m, 1500, .085, [c, shade(c, 1.25), shade(c, .8)], 1, (0, .3, -1)))
    e = R.part('ears', 'head', (0, -.05, .95), FUR)
    for sg in (-1, 1):
        e.limb((sg * .1, -.06, .93), (sg * .19, -.02, 1.2), .085, .012, shade(c, .9), k=.03, flat=(1, .45))
        e.limb((sg * .105, -.1, .95), (sg * .18, -.05, 1.13), .05, .008, '#e08a9a', k=.01, flat=(1, .5))
    h = R.part('head', 'body', (0, -.04, .78), FUR)
    h.ball((0, -.09, .87), (.19, .175, .165), c, k=.05)
    h.ball((0, -.23, .82), (.085, .06, .055), shade(c, 1.4), k=.05)
    h.ball((0, -.285, .84), (.032, .022, .024), '#3a2030', k=.01)
    R.extra('head', fur(h, 1100, .07, [c, shade(c, 1.3), shade(c, .85)], 2, (0, 1, .2), where=lambda p: p[:, 1] > -.15))
    f = R.part('face', 'head', (0, -.2, .88))
    eye(f, (.08, -.212, .905), .046, eyes, eyes, (.2, -1, .05), slit=boss, glow=.7)
    eye(f, (-.08, -.212, .905), .046, eyes, eyes, (-.2, -1, .05), slit=boss, glow=.7)
    f.bend([(-.07, -.262, .785), (0, -.29, .772), (.07, -.262, .785)], [.01, .013, .01], '#3a1424', k=.004)
    teeth(f, [(-.035, -.283, .78), (.035, -.283, .78)], .012, h=4)
    R.parts.append(wf)
    R.move('wingB', 'rot', .42, 1.5, .0).move('wingF', 'rot', -.42, 1.5, .0).move('root', 'y', .05, 1.5, .25)
    R.move('head', 'rot', .05, .4).move('ears', 'rot', .06, .9).move('feet', 'rot', .15, 1.5, .5)
    return R


@art(0x7a5aa8)
def bat():
    return bat_like('bat', '#7a5aa8')


@art(0xc8a070)
def hare():
    R = Rig('hare', 1.2)
    c = '#c8a070'; lt = '#f0dcb8'
    t = R.part('tail', 'body', (0, .42, .42), FUR)
    t.ball((0, .5, .45), .1, lt)
    R.extra('tail', fur(t, 500, .09, [lt, '#fff4e0'], 5, (0, 1, .6)))
    lb = R.part('legB', 'body', (.17, .25, .36), FUR)
    lb.ball((.2, .22, .3), (.12, .2, .19), shade(c, .85), k=.05); lb.limb((.2, .3, .14), (.21, -.02, .05), .06, .045, shade(c, .8), k=.06)
    ab = R.part('armB', 'body', (.12, -.2, .42), FUR)
    ab.limb((.12, -.2, .42), (.13, -.27, .06), .065, .042, shade(c, .82)); ab.ball((.13, -.3, .045), (.05, .075, .04), lt)
    b = R.part('body', None, (0, .1, .1), FUR)
    b.ball((0, .15, .42), (.24, .34, .27), c, k=.1); b.ball((0, -.14, .47), (.19, .19, .23), shade(c, 1.1), k=.12)
    b.ball((0, -.25, .4), (.13, .1, .16), lt, k=.1)
    R.extra('body', fur(b, 3800, .1, [c, shade(c, 1.2), shade(c, .8), shade(c, .95)], 1, (0, 1, -.45)))
    lf = R.part('legF', 'body', (-.17, .25, .36), FUR)
    lf.ball((-.22, .22, .3), (.12, .21, .2), c, k=.05); lf.limb((-.23, .32, .12), (-.24, -.05, .05), .06, .05, c, k=.06); lf.ball((-.24, -.08, .05), (.055, .09, .045), lt, k=.04)
    R.extra('legF', fur(lf, 1100, .08, [c, shade(c, 1.2), shade(c, .85)], 2, (0, 1, -.5), where=lambda p: p[:, 2] > .13))
    af = R.part('armF', 'body', (-.12, -.2, .42), FUR)
    af.limb((-.12, -.2, .42), (-.13, -.29, .06), .068, .043, c); af.ball((-.13, -.32, .045), (.05, .08, .04), lt)
    for sg, nm in ((1, 'earB'), (-1, 'earF')):
        e = R.part(nm, 'head', (sg * .07, -.18, .85), FUR, bend=True)
        e.bend([(sg * .07, -.18, .82), (sg * .13, -.08, 1.05), (sg * .15, .1, 1.2)], [.055, .075, .015], c if sg < 0 else shade(c, .85), k=.02, flat=(1, .5))
        e.bend([(sg * .075 , -.215, .86), (sg * .13, -.12, 1.05), (sg * .15, .06, 1.17)], [.025, .042, .008], '#e8a08a', k=.01, flat=(1, .5))
    an = R.part('antlers', 'head', (0, -.2, .85), dict(noise=.2, bump=.8, bump_scale=20.), res=130)
    br = '#7a5238'
    for sg in (-1, 1):
        an.bend([(sg * .06, -.24, .82), (sg * .16, -.24, .98), (sg * .3, -.16, 1.08), (sg * .34, -.1, 1.26)], [.034, .028, .02, .008], br, k=.02)
        an.bend([(sg * .15, -.24, .97), (sg * .14, -.3, 1.1), (sg * .2, -.33, 1.2)], [.022, .015, .005], br, k=.02)
        an.bend([(sg * .29, -.16, 1.08), (sg * .4, -.22, 1.12), (sg * .47, -.2, 1.2)], [.02, .013, .005], br, k=.02)
        for q in ((.1, -.24, .9, 1), (.2, -.26, 1.02, -1), (.27, -.15, 1.05, 1), (.33, -.1, 1.17, -1), (.16, -.3, 1.13, 1)):
            an.limb((sg * q[0], q[1], q[2]), (sg * (q[0] + .04 * q[3]), q[1] - .02, q[2] + .055), .013, .002, '#d8b890', k=.008)
    def lv():
        P = np.array([(s * a, b, d) for s in (-1, 1) for a, b, d in ((.17, -.24, 1.0), (.31, -.14, 1.12), (.4, -.21, 1.13), (.14, -.31, 1.1), (.34, -.08, 1.25), (.24, -.2, 1.05), (.46, -.2, 1.2))] * 3, np.float32)
        rng = np.random.default_rng(3)
        return leaves('l', P + rng.normal(size=P.shape) * .015, np.tile([-.6, -.7, .5], (len(P), 1)), .085, np.array([lin(rgb(x)) for x in ('#4a9a3a', '#8ac84a', '#2f7a3a')])[rng.integers(0, 3, len(P))], 3, spread=.6)
    R.extra('antlers', lv)
    h = R.part('head', 'body', (0, -.16, .58), FUR)
    h.ball((0, -.28, .7), (.17, .2, .165), c, k=.06); h.ball((0, -.44, .64), (.09, .09, .075), lt, k=.06)
    for sg in (-1, 1):
        h.ball((sg * .1, -.36, .62), (.08, .08, .06), lt, k=.05)
    h.ball((0, -.53, .67), (.028, .018, .02), '#c86a6a', k=.01)
    h.bend([(0, -.53, .65), (0, -.525, .61), (-.04, -.51, .595)], [.006, .006, .004], '#6a3a34', k=.003)
    h.box((0, -.52, .585), (.018, .008, .026), '#fff8e8', r=.004, k=.003)
    R.extra('head', fur(h, 1500, .06, [c, shade(c, 1.2), shade(c, .85)], 4, (0, 1, .1), where=lambda p: (p[:, 1] > -.36) & (p[:, 2] > .6)))
    f = R.part('face', 'head', (0, -.4, .72))
    eye(f, (-.125, -.395, .735), .04, '#c83a28', '#c83a28', (-.62, -1, .1), glow=.4, pr=.5)
    eye(f, (.125, -.395, .735), .04, '#c83a28', '#c83a28', (.62, -1, .1), glow=.4, pr=.5)
    f.limb((-.17, -.40, .81), (-.07, -.47, .775), .015, .009, '#6a4a30', k=.004); f.limb((.17, -.40, .81), (.07, -.47, .775), .015, .009, '#6a4a30', k=.004)
    R.move('earB', 'bend', .16, .5, .1).move('earF', 'bend', .16, .5).move('head', 'rot', .045, .33).move('body', 'sy', .02, .6).move('tail', 'rot', .3, 1.3).move('armF', 'rot', .05, .33)
    return R


@art(0x6a9a3a)
def goblin():
    R = Rig('goblin', 1.25, az=.62)
    c = '#7aa83e'; lea = '#8a5a34'; cl = '#b04a34'
    ab = R.part('armB', 'torso', (.2, 0, .68))
    ab.limb((.2, 0, .68), (.34, -.08, .5), .06, .05, shade(c, .85)); ab.limb((.34, -.08, .5), (.3, -.26, .42), .05, .045, shade(c, .85), k=.04); ab.ball((.29, -.3, .42), .06, shade(c, .9))
    # shield in the far hand
    ab.ball((.3, -.38, .44), (.2, .04, .2), '#7a5234', k=.01, rot=(.1, 0, .35)); ab.torus((.3, -.385, .44), .19, .022, '#a8a4a0', rot=(1.57 + .1, 0, .35), metal=.7, rough=.4); ab.ball((.31, -.43, .44), .055, '#b8b4b0', metal=.8, rough=.35, k=.01)
    for sg, nm in ((1, 'legB'), (-1, 'legF')):
        l = R.part(nm, None, (sg * .1, 0, .34)); cc = shade(c, .85) if sg > 0 else c
        l.limb((sg * .1, 0, .36), (sg * .15, -.05, .2), .085, .06, '#5a4636'); l.limb((sg * .15, -.05, .2), (sg * .15, .0, .07), .055, .045, cc, k=.02)
        l.ball((sg * .15, -.07, .045), (.075, .14, .05), lea, k=.03); l.torus((sg * .15, 0, .12), .05, .018, '#c8a070', k=.01)
    b = R.part('torso', None, (0, 0, .36), CLOTH)
    b.ball((0, -.02, .5), (.2, .17, .2), lea, k=.05); b.ball((0, 0, .67), (.2, .13, .1), lea, k=.05); b.ball((0, -.14, .66), (.08, .06, .08), c, k=.03)
    b.skirt(.26, .42, .25, .19, cl, folds=7, depth=.02)
    b.torus((0, -.02, .42), .185, .03, '#5a3a22', sy=.85); b.box((0, -.19, .42), (.04, .015, .035), '#e0b040', metal=.8, rough=.3)
    for i in range(5): b.ball((-.14 + i * .07, -.17 + abs(i - 2) * .012, .55), .012, '#d8c890', k=.004, metal=.5)
    s = R.part('scarf', 'torso', (0, 0, .72), CLOTH)
    s.torus((0, -.01, .75), .125, .05, cl, rot=(.15, 0, 0), sy=.9); s.bend([(-.05, .1, .74), (-.08, .22, .66), (-.04, .34, .62)], [.045, .04, .02], shade(cl, .85))
    for sg, nm in ((1, 'earB'), (-1, 'earF')):
        e = R.part(nm, 'head', (sg * .19, -.02, .98))
        cc = shade(c, .85) if sg > 0 else c
        e.bend([(sg * .17, -.02, .98), (sg * .36, .03, 1.05), (sg * .56, .1, 1.12)], [.075, .07, .008], cc, k=.02, flat=(1, .5))
        e.bend([(sg * .2, -.05, .985), (sg * .36, 0, 1.05), (sg * .5, .06, 1.095)], [.035, .038, .004], '#d8886a', k=.01, flat=(1, .5))
        e.torus((sg * .4, .0, .99), .035, .009, '#f0c040', rot=(0, 1.4, 0), metal=.9, rough=.25)
    j = R.part('jaw', 'head', (0, -.08, .86))
    j.ball((0, -.12, .83), (.13, .12, .06), shade(c, .9), k=.04); j.ball((0, -.17, .865), (.09, .07, .02), '#5a1a24', k=.01); teeth(j, [(-.07, -.215, .85), (.07, -.215, .85)], .014, down=False, h=4)
    h = R.part('head', 'torso', (0, 0, .78))
    h.ball((0, -.03, .98), (.215, .2, .17), c, k=.06); h.ball((0, -.1, .92), (.17, .14, .1), shade(c, 1.08), k=.06)
    h.bend([(0, -.2, .99), (0, -.31, .97), (0, -.39, .915)], [.045, .042, .035], shade(c, 1.12), k=.04); h.ball((0, -.41, .92), .035, '#c89a50', k=.04)
    for sg in (-1, 1): h.limb((sg * .15, -.19, 1.075), (sg * .04, -.24, 1.03), .034, .03, shade(c, .9), k=.03)
    h.bend([(-.12, -.19, .885), (0, -.245, .872), (.12, -.19, .885)], [.01, .014, .01], '#3a1a1a', k=.006)
    teeth(h, [(-.045, -.235, .876), (.05, -.232, .876)], .011, h=2.4)
    h.ball((0, .03, 1.06), (.2, .19, .12), '#8a5a34', k=.012); h.torus((0, .01, 1.075), .19, .02, '#5a3a22', sy=.95, rot=(.12, 0, 0)); h.limb((0, .05, 1.16), (0, .1, 1.24), .03, .004, '#d8c890', k=.02)
    f = R.part('face', 'head', (0, -.18, 1.0))
    for sg in (-1, 1): eye(f, (sg * .085, -.195, 1.005), .042, '#f8d030', '#f8d030', (sg * .3, -1, 0), glow=.45, pr=.42)
    a = R.part('armF', 'torso', (-.2, 0, .68))
    a.limb((-.2, 0, .68), (-.33, -.03, .52), .065, .052, c); a.limb((-.33, -.03, .52), (-.32, -.24, .47), .052, .045, c, k=.04); a.torus((-.32, -.18, .485), .05, .02, lea, rot=(1.4, 0, 0)); a.ball((-.32, -.28, .47), .062, shade(c, 1.05))
    # a chipped cleaver, held back over the shoulder
    a.limb((-.32, -.30, .40), (-.33, -.22, .60), .022, .022, '#5a3a22', k=.004); a.box((-.335, -.215, .60), (.03, .05, .018), '#e0b040', r=.008, rot=(-.4, 0, 0), k=.004, metal=.8, rough=.3)
    a.box((-.345, -.09, .86), (.014, .085, .24), '#d4d8e0', r=.008, rot=(-.42, 0, 0), k=.004, metal=.6, rough=.35); a.ball((-.345, -.13, .94), .035, '#ffffff', op='cut', k=.004)
    R.move('armF', 'rot', .07, .5).move('armB', 'rot', .05, .5, .3).move('head', 'rot', .04, .5, .15).move('earF', 'rot', .09, .7).move('earB', 'rot', -.09, .7, .1).move('torso', 'sy', .018, .5).move('jaw', 'y', .008, .5).move('scarf', 'rot', .04, .4)
    return R


@art(0xc84a6a)
def mushroom():
    R = Rig('mushroom', 1.2, az=.42)
    c = '#d04a62'; st = '#ecdcc0'
    for sg, nm in ((1, 'footB'), (-1, 'footF')):
        l = R.part(nm, None, (sg * .12, 0, .16)); l.ball((sg * .13, -.05, .07), (.1, .15, .075), shade(st, .75 if sg > 0 else .88), k=.04); l.limb((sg * .12, 0, .1), (sg * .1, 0, .22), .07, .08, shade(st, .9), k=.05)
    b = R.part('body', None, (0, 0, .12))
    b.ball((0, 0, .32), (.24, .22, .25), st, k=.08); b.limb((0, 0, .4), (0, 0, .72), .2, .15, st, k=.1); b.ball((0, -.1, .22), (.2, .16, .12), shade(st, .82), k=.15, op='paint')
    b.skirt(.52, .64, .27, .16, '#f8ecd4', folds=11, depth=.025, sy=.95)
    b.bend([(-.09, -.225, .36), (0, -.245, .325), (.09, -.225, .36)], [.012, .018, .012], '#5a2a34', k=.005)
    for x, z in ((-.12, .12), (.14, .16), (.03, .1)): b.ball((x, -.18, z), .03, '#b8a078', k=.02)
    f = R.part('face', 'body', (0, -.2, .42))
    for sg in (-1, 1):
        eye(f, (sg * .09, -.205, .435), .052, '#f0a030', '#fff2d8', (sg * .25, -1, .05), glow=.3, pr=.5)
        f.limb((sg * .15, -.2, .515), (sg * .04, -.24, .485), .02, .014, shade(st, .7), k=.004)
    for sg, nm in ((1, 'armB'), (-1, 'armF')):
        a = R.part(nm, 'body', (sg * .2, -.02, .42), bend=False); cc = shade(st, .85) if sg > 0 else st
        a.bend([(sg * .2, -.02, .4), (sg * .32, -.04, .3), (sg * .36, -.12, .25)], [.055, .045, .05], cc); a.ball((sg * .365, -.14, .24), .062, cc, k=.03)
    g = R.part('gills', 'cap', (0, 0, .7), dict(noise=.1, bump=.2))
    g.ball((0, 0, .735), (.44, .42, .07), '#f0c8b0', k=.02)
    for i in range(30):
        a = i / 30 * 6.283; g.limb((math.cos(a) * .17, math.sin(a) * .17, .69), (math.cos(a) * .42, math.sin(a) * .4, .72), .008, .012, '#b8705a', k=.006)
    cp = R.part('cap', 'body', (0, 0, .72), dict(noise=.12, noise_scale=6., bump=.3, spec=.6), res=120)
    cp.ball((0, .0, .8), (.52, .5, .3), c, k=.05, rough=.35); cp.ball((0, 0, .58), (.6, .6, .15), c, op='cut', k=.05); cp.ball((0, .02, 1.04), (.2, .19, .1), shade(c, 1.15), k=.15, rough=.35)
    cp.ball((0, 0, .7), (.56, .54, .08), shade(c, .7), k=.1, op='paint')
    rng = np.random.default_rng(4)
    for a, e, r in ((-2.4, .5, .085), (-1.3, .35, .07), (-1.9, .95, .075), (-3.0, .8, .06), (-.5, .55, .08), (-2.85, .25, .05), (-1.65, .12, .045), (-.95, .85, .055), (-2.1, .2, .04), (.2, .9, .05), (1.5, .7, .07)):
        p = np.array([math.cos(a) * math.cos(e) * .51, math.sin(a) * math.cos(e) * .49, .8 + math.sin(e) * .295]); cp.ball(p, (r, r, r * .6), '#fff0d8', k=.012, rough=.8)
    s = R.part('spores', None, (0, 0, .8), post=fade(.85))
    for i in range(16): s.ball((rng.uniform(-.6, .6), rng.uniform(-.5, .1), rng.uniform(.3, 1.3)), rng.uniform(.008, .02), '#ffe08a', k=.002, glow=.9)
    R.move('cap', 'rot', .05, .4).move('cap', 'sy', .035, .8, .2).move('body', 'sy', .025, .8).move('armF', 'rot', .16, .8).move('armB', 'rot', -.16, .8, .2).move('spores', 'y', .06, .17).move('spores', 'x', .04, .11)
    return R


@art(0x9a7a6a)
def crab():
    R = Rig('crab', 1.05, az=.45); R.K = .8
    c = '#c8704a'; st = '#8a7a70'
    for sg, nm in ((1, 'legsB'), (-1, 'legsF')):
        l = R.part(nm, None, (sg * .3, .05, .3), HIDE, res=130)
        for i, (y, x2) in enumerate(((-.14, .74), (.08, .82), (.28, .72))):
            cc = shade(c, .8) if sg > 0 else c
            l.limb((sg * .3, y, .3), (sg * .55, y - .02 + i * .03, .44), .06, .05, cc, k=.03); l.limb((sg * .55, y - .02 + i * .03, .44), (sg * x2, y - .05 + i * .05, .02), .045, .01, shade(cc, .85), k=.03)
            l.ball((sg * .55, y - .02 + i * .03, .45), .055, shade(cc, 1.15), k=.02)
    b = R.part('body', None, (0, 0, .2), HIDE)
    b.ball((0, 0, .32), (.42, .34, .2), c, k=.06); b.ball((0, -.2, .25), (.3, .17, .1), shade(c, 1.3), k=.08)
    for x in (-.08, 0, .08): b.limb((x, -.34, .27), (x * 1.3, -.37, .2), .022, .008, shade(c, .8), k=.01)
    sh = R.part('shell', 'body', (0, .05, .4), STONE, res=120, bump=.006, bump_scale=9.)
    sh.ball((0, .06, .5), (.47, .4, .26), st, k=.03, rough=.95)
    for p, r, rot in (((-.2, -.08, .66), (.2, .17, .16), (.3, .2, .4)), ((.2, .04, .7), (.21, .19, .2), (.1, -.4, .2)), ((-.02, .16, .82), (.21, .18, .19), (.4, .1, .9)), ((-.36, .12, .52), (.15, .17, .14), (0, .5, 0)), ((.38, .0, .5), (.13, .16, .13), (0, -.5, .3)), ((.02, -.22, .58), (.14, .1, .1), (.5, 0, .1))):
        sh.box(p, r, mix(st, '#a89a90', (p[0] + .4)), r=.05, rot=rot, k=.03, rough=.95)
    R.extra('shell', tuft(sh, 900, .045, ['#4a8a3a', '#8ab84a', '#2f6a34', '#c0d060'], 1, up=.72, spread=.7))
    def cry():
        m = Clay()
        for p, d, L in (((-.24, -.02, .78), (-.3, -.3, 1), .26), ((-.3, -.05, .74), (-.8, -.3, .8), .17), ((-.16, -.04, .82), (.2, -.4, 1), .18)):
            p, d = np.array(p), np.array(d) / np.linalg.norm(d); m.limb(p, p + d * L * .75, .045, .04, '#5ad0e8', k=.004, rough=.15, glow=.45); m.limb(p + d * L * .75, p + d * L, .04, .004, '#b0f4ff', k=.01, rough=.15, glow=.6)
        return add_clay('cry', m, 90)
    R.extra('shell', cry)
    for sg in (1, -1):
        e = R.part('eyeB' if sg > 0 else 'eyeF', 'body', (sg * .11, -.28, .36))
        e.limb((sg * .11, -.28, .34), (sg * .13, -.38, .52), .026, .022, c); eye(e, (sg * .13, -.4, .555), .056, '#ffd050', '#fff0c8', (sg * .2, -1, .05), glow=.3, pr=.5)
    for sg, nm in ((1, 'clawB'), (-1, 'clawF')):
        k = 1. if sg < 0 else .82; cc = c if sg < 0 else shade(c, .85)
        a = R.part(nm, 'body', (sg * .32, -.18, .3), HIDE, res=120)
        a.limb((sg * .32, -.18, .3), (sg * .5, -.34, .34), .07, .06, cc); P = np.array([sg * .5, -.5, .42])
        a.ball(P, (.14 * k, .17 * k, .15 * k), cc, k=.05); a.bend([P + [0, -.1, .1], P + [sg * -.02, -.3 * k, .12], P + [sg * -.06, -.42 * k, .0]], [.085 * k, .06 * k, .012], shade(cc, 1.1), k=.03)
        a.bend([P + [0, -.1, -.08], P + [sg * -.03, -.25 * k, -.09], P + [sg * -.06, -.36 * k, -.03]], [.06 * k, .042 * k, .01], shade(cc, .9), k=.03)
        for i in range(4): a.ball(P + [sg * .06, .06 - i * .06, .14 * k], .026, '#f0c8a0', k=.02)
    R.move('body', 'y', .015, .6).move('clawF', 'rot', .12, .45).move('clawB', 'rot', -.1, .45, .3).move('eyeF', 'rot', .12, .7).move('eyeB', 'rot', -.12, .55, .2).move('legsF', 'rot', .02, .6).move('legsB', 'rot', -.02, .6)
    return R


def toad_like(name, c, size=3.2, s=200, moss=True, eyes='#ffa820', belly='#e0d898'):
    R = Rig(name, size, s, az=.72, stroke=3.4)
    d = shade(c, .72); lt = shade(c, 1.25)
    lb = R.part('legB', None, (.75, .5, .7), HIDE); lb.ball((.95, .45, .55), (.42, .62, .5), d, k=.1); lb.limb((1.05, .6, .15), (1.15, -.15, .1), .2, .16, d, k=.15)
    for x in (-.14, 0, .14): lb.limb((1.15 + x * .5, -.15, .1), (1.17 + x * 1.7, -.42, .06), .09, .07, d, k=.05)
    ab = R.part('armB', 'body', (.72, -.45, .85), HIDE); ab.limb((.72, -.45, .85), (.98, -.65, .45), .26, .19, d); ab.limb((.98, -.65, .45), (.88, -.85, .12), .18, .15, d, k=.1)
    for x in (-.17, 0, .17): ab.limb((.88 + x * .4, -.85, .1), (.9 + x * 1.7, -1.1, .06), .08, .075, d, k=.05)
    b = R.part('body', None, (0, .2, .2), HIDE, res=130, bump=.012, bump_scale=7.)
    b.ball((0, .3, 1.05), (1.02, 1.0, .85), c, k=.2); b.ball((0, .55, 1.45), (.75, .7, .6), c, k=.25); b.ball((0, -.45, .7), (.82, .5, .58), belly, k=.35)
    rng = np.random.default_rng(7)
    for i in range(34):
        a, e = rng.uniform(-3.3, .3), rng.uniform(.05, 1.1); r = rng.uniform(.04, .1)
        b.ball((math.cos(a) * math.cos(e) * 1.0, .3 + math.sin(a) * math.cos(e) * .98, 1.05 + math.sin(e) * .9), r, mix(c, '#d8c060', rng.uniform(.1, .5)), k=.05)
    if moss:
        rk = R.part('rocks', 'body', (0, .5, 1.6), STONE, res=140, bump=.014, bump_scale=6.)
        for p, r, rot in (((-.35, .35, 1.95), (.42, .4, .34), (.2, .15, .3)), ((.35, .5, 2.05), (.45, .42, .42), (.1, -.25, .8)), ((-.02, .85, 1.95), (.5, .4, .5), (-.3, .1, .2)), ((-.72, .7, 1.6), (.3, .32, .3), (0, .4, .5)), ((.1, .12, 1.98), (.24, .2, .2), (.4, .2, .9)), ((.02, .55, 2.42), (.27, .25, .24), (.2, .3, .5))):
            rk.box(p, r, mix('#7a7a80', '#a09488', rng.uniform(0, 1)), r=.12, rot=rot, k=.06, rough=.95)
        gm = ['#4f9034', '#7ab83e', '#b8d850', '#3a6e34', '#98c848']
        R.extra('rocks', tuft(rk, 5200, .085, gm, 1, up=.55, spread=.7)); R.extra('body', tuft(b, 2600, .085, gm, 2, up=.62, zmin=1.45, spread=.7, where=lambda p: p[:, 1] > -.1))
        def fern(P, sd):
            def f():
                rows = []; r2 = np.random.default_rng(sd)
                for p, a0, L in P:
                    for k in range(7):
                        a = a0 + (k - 3) * .42; pr = np.array(p, float)
                        for j in range(9):
                            t = j / 9; q = pr + np.array([math.cos(a) * t * L * .8, math.sin(a) * t * L * .5, L * (t * 1.05 - t * t * .75)])
                            for sg in (-1, 1): rows.append((q, (math.cos(a) * .5 - math.sin(a) * sg, math.sin(a) * .5 + math.cos(a) * sg * .4, .25 * sg * math.cos(a) + .1), L * .3 * (1.05 - t), L * .045, ['#5aa83a', '#3f8a34', '#94cc4a'][r2.integers(0, 3)]))
                return feathers(rows)()
            return f
        fr = R.part('ferns', 'rocks', (0, .5, 2.2), bend=True); R.extra('ferns', fern([((.42, .35, 2.4), 1.2, .62), ((-.6, .55, 1.95), 2.6, .5), ((-.12, .1, 2.12), -1.6, .32)], 3))
        ms = R.part('shrooms', 'rocks', (-.3, .3, 2.1), dict(noise=.08, bump=.15, spec=.6), res=170)
        for x, y, z, h, r in ((-.5, .12, 2.15, .42, .2), (-.24, .02, 2.2, .26, .13), (-.75, .3, 1.88, .28, .15), (.25, .05, 2.18, .34, .15), (.0, .42, 2.62, .36, .18), (.2, .4, 2.6, .2, .1), (-.92, .1, 1.5, .22, .12)):
            ms.bend([(x, y, z - .08), (x + .02, y, z + h * .5), (x - .02, y, z + h)], [.045, .03, .03], '#d8f0e0', k=.02, glow=.15)
            ms.ball((x - .02, y, z + h), (r, r, r * .62), '#38d8c8', k=.02, rough=.3, glow=.75); ms.ball((x - .02, y, z + h - r * .55), (r * 1.2, r * 1.2, r * .5), '#38d8c8', op='cut', k=.02)
            for a in (-2.4, -1.4, -3.0): ms.ball((x - .02 + math.cos(a) * r * .72, y + math.sin(a) * r * .72, z + h + r * .4), r * .16, '#d8fff4', k=.01, glow=.9)
    th = R.part('throat', 'body', (0, -.6, .75)); th.ball((0, -.82, .72), (.56, .4, .36), belly, k=.05, rough=.45); th.ball((0, -.9, .95), (.6, .4, .16), shade(belly, .75), op='paint', k=.2)
    for sg, nm in ((1, 'eyeB'),):
        pass
    j = R.part('jaw', 'head', (0, -.35, .98), HIDE); j.ball((0, -.72, .98), (.78, .56, .2), mix(belly, c, .35), k=.08); j.ball((0, -.75, 1.08), (.7, .5, .1), '#7a2434', k=.03)
    h = R.part('head', 'body', (0, -.3, 1.2), HIDE, res=140, bump=.008, bump_scale=8.)
    h.ball((0, -.62, 1.25), (.84, .64, .3), c, k=.12); h.ball((0, -.35, 1.35), (.7, .5, .32), c, k=.15); h.ball((0, -.72, 1.05), (.9, .7, .06), c, op='cut', k=.05)
    h.ball((0, -.7, 1.09), (.83, .62, .05), mix(lt, '#d8a060', .4), k=.05)
    for sg in (-1, 1):
        h.ball((sg * .48, -.62, 1.55), (.27, .27, .25), c, k=.1); h.ball((sg * .14, -1.2, 1.3), .035, '#1a1a14', k=.02, op='paint')
        for q in ((.25, -.95, 1.45, .06), (.6, -.9, 1.3, .07), (.72, -.6, 1.32, .08), (.4, -1.05, 1.32, .045), (.1, -.95, 1.5, .05)): h.ball((sg * q[0], q[1], q[2]), q[3], mix(c, '#d8c060', .45), k=.04)
    f = R.part('eyes', 'head', (0, -.75, 1.6))
    for sg in (-1, 1): eye(f, (sg * .5, -.72, 1.59), .205, eyes, eyes, (sg * .35, -1, .08), glow=.55, pr=.4); f.ball((sg * .5 + sg * .08, -.93, 1.585), (.13, .04, .055), '#120c10', k=.01)
    li = R.part('lids', 'head', (0, -.7, 1.75), HIDE)
    for sg in (-1, 1):
        li.ball((sg * .5, -.70, 1.62), .235, d, k=.02); li.ball((sg * .5, -.95, 1.48), (.4, .4, .235), d, op='cut', k=.03)
    if moss: R.extra('lids', tuft(li, 700, .06, gm, 5, up=.6, spread=.8))
    lf = R.part('legF', None, (-.75, .5, .7), HIDE); lf.ball((-.98, .42, .6), (.42, .65, .53), c, k=.1); lf.limb((-1.1, .62, .16), (-1.2, -.15, .12), .22, .17, c, k=.15)
    for x in (-.15, 0, .15): lf.limb((-1.2 + x * .5, -.15, .1), (-1.22 + x * 1.7, -.45, .06), .095, .085, lt, k=.05)
    for q in ((-1.3, .3, .8, .09), (-1.33, .55, .6, .07), (-1.28, .1, .6, .06)): lf.ball(q[:3], q[3], mix(c, '#d8c060', .5), k=.04)
    af = R.part('armF', 'body', (-.75, -.45, .85), HIDE); af.limb((-.75, -.4, .88), (-1.0, -.65, .48), .28, .2, c); af.limb((-1.0, -.65, .48), (-.9, -.9, .13), .19, .16, c, k=.1)
    for x in (-.18, 0, .18): af.limb((-.9 + x * .4, -.9, .11), (-.92 + x * 1.7, -1.18, .06), .085, .085, lt, k=.05)
    if moss:
        gl = R.part('motes', None, (0, 0, 1.5), res=200, post=fade(.9))
        for i in range(14): gl.ball((rng.uniform(-1.3, 1.1), rng.uniform(-.8, .4), rng.uniform(1.2, 3.1)), rng.uniform(.016, .035), '#a0ffe0', k=.002, glow=1.)
        R.move('motes', 'y', .1, .13).move('motes', 'x', .07, .09).move('ferns', 'bend', .1, .3).move('shrooms', 'rot', .02, .3, .2)
    R.move('body', 'sy', .025, .28).move('throat', 'sy', .14, .56).move('throat', 'sx', .06, .56).move('head', 'y', .03, .28, .1).move('jaw', 'y', .02, .28, .2).move('lids', 'y', .03, .11, .1).move('armF', 'rot', .02, .28)
    return R


@art(0x5a8a3a)
def toad():
    return toad_like('toad', '#6a9a3c', moss=False)


@art(0x5a8a3a)
def mossback():
    return toad_like('mossback', '#6a9a3c')


if __name__ == '__main__':
    main()
