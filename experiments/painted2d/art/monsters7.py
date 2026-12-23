"""Named beasts, machines and stranger things, each with a shape no other monster uses."""
from mon_lib import *
from monsters5 import *
from monsters6 import coatman, idle_arms, gown

IRON = dict(metal=.7, rough=.42)
V = lambda *a: np.array(a, float)


def embers(R, col='#ffc040', n=12, box=(.9, 1.0, .4, 2.2), seed=1, parent=None):
    m = R.part('embers', parent, (0, 0, 1), post=fade(.9)); rng = np.random.default_rng(seed)
    for i in range(n): m.ball((rng.uniform(-box[0], box[0]), rng.uniform(-box[1], .2), rng.uniform(box[2], box[3])), rng.uniform(.008, .022), col, glow=1., k=.002)
    R.move('embers', 'y', .09, .17)


def smoke(R, nm, p, h, r, col='#5a5060', parent=None, a=.7):
    s = R.part(nm, parent, p, GEL, bend=True, post=fade(a)); x, y, z = p; s.bend([(x, y, z), (x + .06, y + .05, z + h * .35), (x - .04, y + .12, z + h * .7), (x + .06, y + .22, z + h)], [r, r * 1.25, r * 1.1, r * .3], col, rough=.9, k=.05); R.move(nm, 'bend', .25, .35 + .1 * (p[0] % .3))


def seam(m, pts, r=.018, col='#ffb030', gl=1.): m.bend(pts, [r * .4, r, r * .8, r * .3], col, glow=gl, k=.004)


def chain(m, a, b, n, r=.03, col='#8a8c98', sag=.1):
    a, b = V(*a), V(*b)
    for i in range(n): t = i / (n - 1); p = a * (1 - t) + b * t; m.torus(p - V(0, 0, sag * math.sin(t * 3.14)), r, r * .32, col, rot=(1.571 * (i % 2), .6, .5), k=.002, **IRON)


def lamp(m, p, s, glow=1., trim='#c8a050', lit='#ffd070'): lantern(m, p, s, trim, lit, glow)


@art(0xb84a22)
def slagfather():
    R = Rig('slagfather', 3.4, 165, az=.5); R.K = 1.35; c = '#4a3438'; d = shade(c, .8); hot = '#ff9a20'; rng = np.random.default_rng(4); kw = dict(rough=.8)
    for i, (x, y, z, h) in enumerate(((-.34, .3, 1.75, .5), (.05, .4, 1.9, .62), (.36, .3, 1.7, .42))):
        s = R.part(f'stack{i}', 'torso', (x, y, z), STONE, bump=.012); s.limb((x, y, z - .2), (x * 1.15, y + .05, z + h), .17, .11, shade(c, 1.1), **kw); s.torus((x * 1.15, y + .05, z + h), .10, .03, hot, glow=.9, rot=(.2, 0, 0)); smoke(R, f'smoke{i}', (x * 1.15, y + .05, z + h), .55, .09, '#4a4252', f'stack{i}', .6)
    def fist(nm, sg, cc):
        a = R.part(nm, 'torso', (sg * .55, 0, 1.45), STONE, res=130, bump=.014); a.bend([(sg * .5, .05, 1.5), (sg * .85, .0, 1.15), (sg * .84, -.28, .72)], [.26, .20, .24], cc, k=.06, **kw); a.box((sg * .84, -.38, .42), (.29, .27, .25), cc, r=.13, k=.08, rot=(.15, 0, sg * .1), **kw)
        for q in range(4): a.ball((sg * .84 + (q - 1.5) * .14, -.62, .42), (.085, .10, .13), shade(cc, 1.12), k=.03, **kw)
        for q in range(3): seam(a, [(sg * .84 + (q - 1) * .14, -.655, .52), (sg * .84 + (q - 1) * .14, -.66, .42), (sg * .84 + (q - 1) * .145, -.64, .32)], .022, hot)
        seam(a, [(sg * .66, -.20, 1.42), (sg * .80, -.24, 1.22), (sg * .82, -.36, 1.0), (sg * .74, -.46, .82)], .026, hot); return a
    fist('armB', 1, d)
    b = R.part('torso', None, (0, 0, .4), STONE, res=170, bump=.018, bump_scale=5.); b.ball((0, .1, .5), (.72, .55, .55), d, k=.1, **kw); b.ball((0, .08, 1.1), (.64, .48, .55), c, k=.15, **kw); b.ball((-.38, .1, 1.5), (.30, .28, .24), shade(c, 1.15), k=.08, **kw); b.ball((.38, .1, 1.48), (.30, .28, .24), c, k=.08, **kw)
    for i in range(9): a = -2.9 + i * .35; b.ball((math.cos(a) * .72, math.sin(a) * .55, .14), (.24, .2, .17), shade(d, .8 + .06 * (i % 4)), k=.06, **kw)
    b.ball((0, -.42, .92), (.34, .24, .22), '#1a0a0c', op='cut', k=.05); inlay(b, (0, -.25, .90), (.33, .12, .21), '#ff7a18', .95); inlay(b, (0, -.34, .80), (.20, .05, .07), '#ffe080', 1.)
    for i in range(7): x = (i - 3) * .095; b.limb((x, -.46 + abs(x) * .3, 1.10 - abs(x) * .22), (x, -.50 + abs(x) * .3, .97 - abs(x) * .1), .045, .012, shade(c, .9), k=.012, **kw)
    for i in range(6): x = (i - 2.5) * .10; b.limb((x, -.46 + abs(x) * .3, .73 + abs(x) * .22), (x, -.50 + abs(x) * .3, .85 + abs(x) * .1), .045, .012, shade(c, .8), k=.012, **kw)
    for P in ([(-.5, -.28, 1.45), (-.40, -.38, 1.3), (-.46, -.40, 1.05), (-.55, -.32, .8)], [(.45, -.28, 1.5), (.36, -.38, 1.32), (.46, -.36, 1.1), (.56, -.28, .9)], [(-.6, -.26, .6), (-.4, -.44, .5), (-.2, -.5, .56), (0, -.52, .46)], [(.1, -.52, .5), (.3, -.48, .36), (.5, -.38, .42), (.62, -.25, .3)], [(-.12, -.38, 1.55), (-.03, -.42, 1.4), (.06, -.42, 1.3), (.02, -.44, 1.2)]): seam(b, P, .032, hot)
    h = R.part('head', 'torso', (0, -.15, 1.45), STONE, res=120, bump=.01); h.ball((0, -.22, 1.62), (.26, .24, .20), shade(c, 1.12), k=.05, **kw); h.box((0, -.42, 1.70), (.24, .08, .06), d, r=.05, k=.05, rot=(.2, 0, 0), **kw)
    for sg in (-1, 1): h.ball((sg * .10, -.445, 1.62), (.055, .03, .032), '#fff2b0', glow=1., k=.004, rot=(0, sg * .3, 0)); h.limb((sg * .16, -.12, 1.76), (sg * .30, -.05, 2.0), .08, .012, c, k=.04, **kw)
    fist('armF', -1, c); embers(R, n=16, box=(1.0, .9, .6, 2.7))
    R.move('torso', 'sy', .018, .22).move('head', 'rot', .03, .2).move('armF', 'rot', .05, .22).move('armB', 'rot', -.05, .22, .2); return R


@art(0x7a5a48)
def gatebreaker():
    R = Rig('gatebreaker', 2.9, 170, az=.88); R.K = 1.32; c = '#6a5450'; d = shade(c, .72); ir = '#6c7080'; hot = '#ff8a28'; kw = dict(rough=.8)
    t = R.part('tail', 'body', (0, .85, .95), HIDE, bend=True); t.bend([(0, .8, .95), (0, 1.1, .85), (0, 1.3, .6)], [.08, .05, .04], d); chain(t, (0, 1.28, .62), (0, 1.36, .2), 6, .04, sag=0); t.ball((0, 1.36, .12), .10, ir, **IRON); R.move('tail', 'bend', .3, .4)
    def leg(nm, sg, y, cc): l = R.part(nm, None, (sg * .34, y, .75), STONE, bump=.008); l.limb((sg * .34, y, .8), (sg * .38, y - .02, .2), .23, .18, cc, **kw); l.ball((sg * .38, y - .06, .1), (.21, .25, .11), cc, k=.05, **kw); l.torus((sg * .38, y - .02, .34), .20, .045, shade(ir, .7 if sg > 0 else 1), **IRON); [l.ball((sg * .38 + q, y - .27, .06), (.05, .05, .05), '#3a2c2c', k=.01) for q in (-.11, 0, .11)]
    leg('legBB', 1, .5, d); leg('armB', 1, -.35, d)
    b = R.part('body', None, (0, .1, .4), STONE, res=160, bump=.012); b.ball((0, .45, 1.0), (.46, .55, .46), c, k=.1, **kw); b.ball((0, -.2, 1.08), (.52, .55, .54), c, k=.15, **kw)
    for i in range(5): y = .75 - i * .27; r = .42 + .10 * math.sin((i + 1) * .6); b.box((0, y, 1.36 + .12 * math.sin((i + .6) * .62)), (r, .13, .10), shade(c, 1.12), r=.05, k=.02, rot=(-.25, 0, 0), **kw); b.box((-r * .95, y, 1.10), (.09, .13, .22), shade(c, 1.05), r=.05, k=.02, rot=(0, .4, 0), **kw)
    for i in range(4): y = .60 - i * .27; seam(b, [(.25, y, 1.52), (-.1, y - .02, 1.52), (-.45, y, 1.30), (-.52, y + .02, .98)], .032, hot)
    b.torus((0, -.02, 1.02), .54, .045, '#5a3a28', rot=(1.571, 0, 0), k=.008); b.torus((0, .55, .98), .47, .04, '#5a3a28', rot=(1.571, 0, 0), k=.008)
    for i in range(7): a = i * .5 - 2.7; b.ball((math.cos(a) * .56, -.05, 1.02 - math.sin(a) * .56), .035, '#d0a850', **GOLD)
    cn = R.part('chains', 'body', (-.4, 0, 1.2), METAL, res=190); chain(cn, (-.50, .52, 1.12), (-.58, -.02, 1.10), 9, .045, sag=.25); chain(cn, (-.56, -.02, 1.02), (-.52, .10, .42), 8, .045, sag=0); R.move('chains', 'rot', .05, .5)
    n = R.part('head', 'body', (0, -.6, 1.1), STONE, res=150, bump=.008); n.ball((0, -.72, 1.08), (.36, .32, .36), c, k=.08, **kw); n.box((0, -.86, 1.26), (.30, .14, .10), d, r=.06, k=.05, rot=(.35, 0, 0), **kw)
    n.limb((0, -.8, .98), (0, -1.45, .94), .21, .23, '#7a5236', k=.02, rough=.85); n.limb((0, -1.36, .945), (0, -1.60, .93), .27, .20, ir, k=.01, **IRON); n.ball((0, -1.62, .93), (.17, .06, .17), shade(ir, 1.2), k=.02, **IRON)
    for y in (-1.02, -1.22): n.torus((0, y, .965), .225, .035, ir, rot=(1.571, 0, 0), k=.006, **IRON)
    for sg in (-1, 1): n.ball((sg * .22, -.97, 1.20), (.05, .035, .035), '#ffb040', glow=1., k=.004); n.bend([(sg * .26, -.72, 1.32), (sg * .48, -.78, 1.48), (sg * .46, -1.02, 1.62)], [.10, .08, .008], '#d8c8a8', k=.03)
    leg('legF', -1, .52, c); leg('armF', -1, -.35, shade(c, 1.06)); embers(R, n=8, box=(.7, 1.3, .6, 2.1))
    R.move('body', 'y', .014, .35).move('head', 'rot', .05, .35).move('head', 'x', .03, .35, .3); return R


@art(0x8a4a3a)
def oldbellows():
    R = Rig('oldbellows', 3.0, 170, az=.88); R.K = 1.3; c = '#7a3e34'; d = shade(c, .72); hot = '#ffa030'; cols = [c, shade(c, 1.25), '#3a2228', d]
    t = R.part('tail', 'body', (0, .85, 1.0), HIDE, bend=True); t.bend([(0, .8, 1.0), (.03, 1.0, 1.1), (-.05, 1.08, .95), (.02, 1.2, 1.04)], [.05, .035, .03, .02], d); t.ball((.02, 1.22, 1.05), .06, '#3a2228'); R.move('tail', 'bend', .5, 1.1)
    def leg(nm, sg, y, cc): l = R.part(nm, None, (sg * .28, y, .65), HIDE); l.limb((sg * .28, y, .72), (sg * .30, y + .02, .22), .19, .10, cc); l.limb((sg * .30, y + .02, .24), (sg * .30, y - .03, .08), .10, .085, cc); l.ball((sg * .30 - .035, y - .07, .06), (.05, .09, .06), '#2a1c20', k=.01); l.ball((sg * .30 + .035, y - .07, .06), (.05, .09, .06), '#2a1c20', k=.01)
    leg('legBB', 1, .5, d); leg('armB', 1, -.3, d)
    smoke(R, 'smoke', (0, .32, 2.02), .62, .11, '#5a4e58', 'body')
    b = R.part('body', None, (0, .1, .35), FUR, res=140); b.ball((0, .40, .95), (.42, .55, .44), c, k=.1); b.ball((0, -.22, 1.02), (.45, .48, .50), c, k=.15)
    R.extra('body', fur(b, 2600, .17, cols, 1, (0, 1, -.35), where=lambda p: (p[:, 2] > 1.0) | (p[:, 1] > .3), wide=1.7))
    ch = R.part('chimney', 'body', (0, .3, 1.3), STONE, res=190)
    for j in range(7):
        for i in range(8): a = (i + .5 * (j % 2)) * .785; ch.box((math.cos(a) * .19, .32 + math.sin(a) * .19, 1.34 + j * .085), (.075, .035, .036), mix('#a8523c', '#7a3a34', ((i * 5 + j * 3) % 7) / 6), r=.010, rot=(0, 0, a + 1.571), k=.004, rough=.9)
    ch.limb((0, .32, 1.28), (0, .32, 1.9), .16, .15, '#4a3a3a', k=.004); ch.torus((0, .32, 1.95), .20, .05, '#8a4a3a', k=.01, rough=.9); ch.ball((0, .32, 1.93), (.15, .15, .05), '#ff8a20', glow=.9, k=.004)
    dr = R.part('door', 'body', (-.4, .1, .9), METAL, res=140); ang = -1.45; dr.box((-.43, .18, .88), (.03, .22, .20), '#3e3a48', r=.04, rot=(0, .12, 0), k=.004, **IRON)
    for i in range(4): dr.box((-.462, .18, .77 + i * .07), (.012, .16, .017), '#ffb040', r=.006, glow=1., k=.002, rot=(0, .12, 0))
    for y in (-.02, .38):
        for z in (.70, 1.05): dr.ball((-.46, y, z), .024, '#b8a890', k=.003, **IRON)
    seam(b, [(-.38, -.30, 1.3), (-.44, -.25, 1.1), (-.43, -.2, .85), (-.33, -.2, .66)], .028, hot); seam(b, [(-.30, -.50, 1.25), (-.38, -.48, 1.0), (-.34, -.48, .8), (-.22, -.48, .64)], .026, hot)
    j = R.part('jaw', 'head', (0, -.7, .82), HIDE); j.limb((0, -.65, .80), (0, -1.12, .74), .14, .10, d, flat=(2, .7)); j.ball((0, -.95, .82), (.09, .16, .03), '#ffb040', glow=.9, k=.01)
    for sg in (-1, 1): j.bend([(sg * .10, -1.05, .80), (sg * .22, -1.16, .86), (sg * .22, -1.14, 1.08)], [.055, .045, .004], '#f0e2c0', k=.01, rough=.35)
    h = R.part('head', 'body', (0, -.5, 1.05), HIDE, res=140); h.ball((0, -.66, 1.08), (.30, .32, .32), c, k=.08); h.limb((0, -.82, 1.0), (0, -1.20, .92), .19, .135, c, k=.06); h.limb((0, -1.20, .92), (0, -1.27, .915), .15, .14, '#c88070', k=.01, rough=.4)
    for sg in (-1, 1): h.ball((sg * .055, -1.40, .92), (.032, .03, .045), '#2a1016', op='paint', k=.004); h.ball((sg * .24, -.80, .95), (.09, .16, .12), '#ff7a20', k=.04, glow=.55); h.limb((sg * .18, -.52, 1.32), (sg * .32, -.44, 1.55), .10, .012, d, k=.03, flat=(1, .5)); h.ball((sg * .165, -.93, 1.17), (.035, .03, .032), '#ffe070', glow=1., k=.003); h.limb((sg * .22, -.86, 1.26), (sg * .08, -.98, 1.20), .035, .03, '#3a2228', k=.01)
    R.extra('head', fur(h, 900, .16, cols, 2, (0, 1, .5), where=lambda p: (p[:, 1] > -.72) & (p[:, 2] > 1.05), wide=1.6))
    R.extra('body', feathers([((0, .1 - i * .06, 1.48 + .03 * math.sin(i)), ((-1) ** i * .15, .5, 1), .30, .035, ['#3a2228', '#ff8a30', '#5a2c2c'][i % 3]) for i in range(11)]))
    R.parts.insert(-1, R.parts.pop(next(i for i, p in enumerate(R.parts) if p['name'] == 'jaw')))
    leg('legF', -1, .52, c); leg('armF', -1, -.32, shade(c, 1.06)); embers(R, n=12, box=(.5, 1.3, .7, 2.3))
    R.move('body', 'sy', .03, .5).move('body', 'sx', .02, .5, .5).move('head', 'rot', .05, .5).move('jaw', 'rot', .06, .5, .2); return R


@art(0xc86a3a)
def kilnling():
    R = Rig('kilnling', 1.35, 250, az=.5); c = '#c8704c'; d = shade(c, .72)
    for sg, nm in ((1, 'legB'), (-1, 'legF')): l = R.part(nm, None, (sg * .2, 0, .25), STONE); cc = d if sg > 0 else c; l.limb((sg * .2, 0, .28), (sg * .22, -.03, .08), .10, .09, cc, rough=.8); l.box((sg * .22, -.08, .05), (.11, .15, .05), cc, r=.04, k=.03, rough=.8)
    ab = R.part('armB', 'body', (.38, 0, .62), STONE); ab.bend([(.36, 0, .62), (.52, -.06, .48), (.52, -.22, .52)], [.075, .065, .09], d, rough=.8)
    b = R.part('body', None, (0, 0, .2), STONE, res=170, bump=.004); b.ball((0, 0, .56), (.42, .38, .42), c, k=.02, rough=.8); b.box((0, 0, .18), (.38, .34, .07), d, r=.05, k=.06, rough=.8); b.limb((0, 0, .9), (0, 0, 1.10), .16, .13, shade(c, .9), k=.03, rough=.8); b.torus((0, 0, 1.11), .135, .035, d, k=.01); b.ball((0, 0, 1.10), (.11, .11, .03), '#ff9a30', glow=.9, k=.004)
    for j in range(5):
        z = .30 + j * .13; r = .43 * math.sqrt(max(.1, 1 - ((z - .56) / .45) ** 2)); b.torus((0, 0, z + .06), r * .985, .010, shade(c, .5), op='paint', sy=.9, k=.012)
        for i in range(12): a = (i + .5 * (j % 2)) * .5236; b.limb((math.cos(a) * r, math.sin(a) * r * .9, z - .06), (math.cos(a) * r * .97, math.sin(a) * r * .87, z + .06), .009, .009, shade(c, .5), op='paint', k=.012)
    b.ball((0, -.36, .48), (.19, .16, .15), '#1a0a0c', op='cut', k=.02); b.torus((0, -.335, .48), .18, .035, '#8a8078', rot=(1.571, 0, 0), k=.01, sy=.85, rough=.7); inlay(b, (0, -.25, .47), (.18, .08, .15), '#ff7a18', 1.); inlay(b, (0, -.31, .41), (.11, .03, .05), '#fff0a0', 1.)
    for sg in (-1, 1): b.ball((sg * .14, -.335, .76), (.055, .035, .06), '#241018', k=.006, rough=.1); b.ball((sg * .14 - .012, -.365, .775), .020, '#ffd070', glow=1., k=.003); b.limb((sg * .21, -.30, .87), (sg * .08, -.36, .84), .022, .018, d, k=.006)
    f = R.part('fire', 'body', (0, 0, 1.12), GEL, bend=True); flame(f, (0, 0, 1.13), .26, .09, '#ff8a20', '#fff0a0'); R.move('fire', 'bend', .3, 1.5).move('fire', 'sy', .15, 2.1)
    a = R.part('armF', 'body', (-.38, 0, .62), STONE); a.bend([(-.36, 0, .62), (-.54, -.06, .48), (-.52, -.26, .52)], [.08, .07, .095], shade(c, 1.1), rough=.8); a.limb((-.52, -.28, .30), (-.52, -.22, .86), .02, .02, '#5a5464', **IRON); a.limb((-.52, -.22, .84), (-.52, -.32, .92), .02, .015, '#ff9030', glow=.8)
    R.move('body', 'rot', .05, .7).move('body', 'y', .015, 1.4).move('armF', 'rot', .12, .7).move('armB', 'rot', -.12, .7); return R


@art(0x5a6070)
def flint():
    R = Rig('flint', 2.5, 195, az=.55); R.K = 1.2; c = '#5c6684'; d = shade(c, .72); hot = '#70b8ff'
    def limb_(nm, sg, cc): a = R.part(nm, 'torso', (sg * .42, 0, 1.45), METAL, res=130); a.box((sg * .44, 0, 1.46), (.17, .17, .15), cc, r=.03, k=.01, **IRON); a.limb((sg * .48, 0, 1.36), (sg * .54, -.04, 1.08), .10, .10, shade(cc, .85), **IRON); a.box((sg * .53, -.16, .98), (.125, .20, .12), cc, r=.025, k=.02, rot=(.25, 0, 0), **IRON); a.box((sg * .52, -.38, .96), (.11, .09, .10), shade(cc, 1.15), r=.025, k=.01, **IRON); return a
    limb_('armB', 1, d)
    for sg, nm in ((1, 'legB'), (-1, 'legF')): cc = d if sg > 0 else c; l = R.part(nm, None, (sg * .2, 0, .75), METAL); l.box((sg * .21, 0, .60), (.13, .13, .18), cc, r=.03, **IRON); l.box((sg * .21, -.02, .30), (.145, .15, .16), cc, r=.03, k=.02, **IRON); l.box((sg * .21, -.07, .08), (.16, .23, .08), shade(cc, .85), r=.03, k=.02, **IRON); l.ball((sg * .21, -.15, .46), .06, hot, glow=.35, k=.01)
    t = R.part('torso', None, (0, 0, .8), METAL, res=150); t.box((0, 0, .92), (.27, .20, .14), d, r=.04, **IRON); t.box((0, 0, 1.30), (.40, .27, .30), c, r=.05, k=.03, taper=-.12, **IRON); t.box((0, -.28, 1.0), (.24, .03, .40), '#6a4632', r=.02, k=.006, rough=.85); t.box((0, -.30, 1.28), (.20, .03, .16), '#6a4632', r=.02, k=.01, rough=.85); t.torus((0, 0, .94), .30, .035, '#4a2e22', sy=.78, k=.006)
    for x in (-.33, .33):
        for z in (1.12, 1.30, 1.48): t.ball((x, -.265, z), .026, '#c0c8d8', k=.004, **IRON)
    for x, z in ((-.17, 1.40), (.17, 1.40), (-.20, .70), (.20, .70)): t.ball((x, -.325, z), .022, '#d0a850', **GOLD)
    for i, (x, L) in enumerate(((-.12, .22), (.02, .26), (.14, .18))): t.limb((x, -.33, 1.02), (x, -.33, 1.02 - L), .012, .012, '#8a5a34', k=.003); t.box((x, -.335, 1.02 - L), (.03, .015, .035), '#a8b0c0', r=.006, k=.003, **IRON)
    h = R.part('head', 'torso', (0, 0, 1.6), METAL, res=140); h.box((0, -.02, 1.70), (.13, .12, .10), d, r=.02, **IRON); h.box((0, -.02, 1.86), (.20, .24, .10), c, r=.03, k=.05, **IRON); h.limb((0, -.20, 1.87), (0, -.58, 1.90), .10, .012, shade(c, 1.1), k=.03, **IRON); h.box((0, .24, 1.88), (.14, .08, .08), c, r=.02, k=.02, **IRON); h.box((0, -.02, 1.965), (.205, .30, .022), '#a8b4cc', r=.008, k=.004, **IRON)
    for sg in (-1, 1): h.box((sg * .19, -.10, 1.86), (.02, .07, .025), '#a0d8ff', r=.008, glow=1., k=.003); h.ball((sg * .085, -.245, 1.85), (.035, .02, .022), '#a0d8ff', glow=1., k=.003)
    a = limb_('armF', -1, c)
    w = R.part('weapon', 'armF', (-.52, -.38, .96), METAL, res=190); w.limb((-.52, -.38, .55), (-.52, -.10, 1.92), .034, .036, '#6a4632', k=.004); D = V(0, .28, 1.37); D /= np.linalg.norm(D); p = V(-.52, -.10, 1.94); w.box(p, (.15, .30, .16), '#8a94ac', r=.025, rot=(-.2, 0, 0), k=.006, **IRON)
    for s in (-1, 1): w.box(p + V(0, s * .27, -s * .056), (.165, .035, .175), '#b8c4d8', r=.012, rot=(-.2, 0, 0), k=.004, **IRON)
    w.torus(p + V(-.15, 0, 0), .06, .016, hot, rot=(0, 1.571, 0), glow=.7, k=.004); R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    R.move('torso', 'y', .012, .3).move('head', 'rot', .025, .25).move('armB', 'rot', -.05, .3).move('armF', 'rot', .05, .3); return R


@art(0xe07a30)
def tinder():
    R = Rig('tinder', 2.5, 195, az=.55); R.K = 1.2; ir = '#4a3a44'; hot = '#ff7a1c'; y_ = '#ffd860'
    fl = R.part('hairfire', 'head', (0, 0, 1.75), GEL, bend=True);
    for x, h, r in ((-.09, .42, .10), (.0, .60, .13), (.10, .38, .09)): flame(fl, (x, .03, 1.80), h, r, hot, y_, .10)
    R.move('hairfire', 'bend', .3, 1.3).move('hairfire', 'sy', .12, 1.9)
    def limb_(nm, sg, el, ha): a = R.part(nm, 'torso', (sg * .24, 0, 1.45), METAL, res=140); c = shade(ir, .75) if sg > 0 else ir; a.ball((sg * .24, 0, 1.45), .065, shade(c, 1.3), **IRON); a.limb((sg * .24, 0, 1.45), el, .026, .024, c, **IRON); a.ball(el, .045, shade(c, 1.3), **IRON); a.limb(el, ha, .024, .022, c, **IRON); a.ball(ha, .045, hot, glow=.8); return a
    ab = limb_('armB', 1, (.44, -.02, 1.22), (.46, -.28, 1.32))
    for s in (-1, 1): ab.bend([(.46, -.30, 1.34), (.46, -.42 , 1.42 + s * .05), (.46, -.56, 1.50 + s * .05), (.46, -.66, 1.55 + s * .012)], [.016, .016, .014, .010], '#7a7484', **IRON)
    for sg, nm in ((1, 'legB'), (-1, 'legF')): c = shade(ir, .75) if sg > 0 else ir; l = R.part(nm, None, (sg * .11, 0, .82), METAL, res=130); q = -.06 * sg; l.limb((sg * .11, 0, .84), (sg * .15, q - .06, .46), .028, .026, c, **IRON); l.ball((sg * .15, q - .06, .46), .05, shade(c, 1.3), **IRON); l.limb((sg * .15, q - .06, .46), (sg * .14, q + .02, .08), .026, .024, c, **IRON); l.ball((sg * .14, q - .05, .045), (.06, .12, .045), c, **IRON); l.ball((sg * .13, q - .03, .64), .04, hot, glow=.8)
    f = R.part('fire', 'torso', (0, 0, .95), GEL); f.ball((0, 0, 1.18), (.17, .13, .26), hot, glow=.95, k=.05); f.ball((0, -.04, 1.12), (.11, .10, .16), y_, glow=1., k=.05); f.limb((-.07, 0, 1.3), (-.10, 0, 1.52), .08, .01, hot, glow=.95, k=.03); f.limb((.08, 0, 1.3), (.09, 0, 1.55), .07, .01, hot, glow=.95, k=.03); R.move('fire', 'sy', .07, 1.7).move('fire', 'sx', .05, 1.7, .5)
    t = R.part('torso', None, (0, 0, .85), METAL, res=170)
    for z, r in ((.88, .13), (1.04, .205), (1.22, .235), (1.38, .22), (1.50, .14)): t.torus((0, 0, z), r, .020, ir, sy=.8, **IRON)
    for i in range(9): a = i * .698 + .2; t.bend([(math.cos(a) * .12, math.sin(a) * .10, .88), (math.cos(a) * .235, math.sin(a) * .19, 1.15), (math.cos(a) * .235, math.sin(a) * .19, 1.32), (math.cos(a) * .12, math.sin(a) * .10, 1.52)], [.016, .016, .016, .016], ir, k=.004, **IRON)
    t.limb((-.24, 0, 1.46), (.24, 0, 1.46), .026, .026, shade(ir, 1.2), **IRON); t.limb((0, 0, 1.5), (0, 0, 1.62), .03, .03, ir, **IRON); t.limb((0, 0, .72), (0, 0, .88), .07, .10, ir, **IRON); t.skirt(.52, .82, .22, .12, '#7a3022', folds=7, depth=.03, rough=.8, metal=0, sy=.8)
    h = R.part('head', 'torso', (0, 0, 1.6), GEL, res=140); h.ball((0, -.01, 1.78), (.155, .15, .18), hot, glow=.85, k=.03); h.ball((0, -.09, 1.74), (.12, .09, .13), y_, glow=1., k=.05)
    for sg in (-1, 1): h.limb((sg * .10, -.150, 1.83), (sg * .035, -.172, 1.795), .012, .024, '#5a1408', k=.004); h.bend([(sg * .155, 0, 1.62), (sg * .185, -.02, 1.78), (sg * .15, 0, 1.93)], [.018, .018, .012], ir, k=.004, **IRON)
    h.bend([(-.085, -.155, 1.715), (-.03, -.182, 1.672), (.03, -.182, 1.672), (.095, -.15, 1.73)], [.010, .030, .030, .010], '#5a1408', k=.004); h.torus((0, 0, 1.62), .10, .022, ir, k=.006, **IRON)
    a = limb_('armF', -1, (-.46, .02, 1.26), (-.42, -.24, 1.12)); w = R.part('weapon', 'armF', (-.42, -.26, 1.12), METAL, res=170); w.limb((-.42, -.34, .98), (-.42, .06, 1.74), .022, .022, '#5a4a54', **IRON); w.torus((-.42, .10, 1.82), .075, .022, '#ff9a30', rot=(0, 1.571, 0), glow=.9); w.limb((-.42, .02, 1.86), (-.42, .20, 1.80), .018, .018, '#ffd060', glow=1.); R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    embers(R, n=16, box=(.7, .7, .6, 2.3)); R.move('root', 'y', .02, .8).move('torso', 'rot', .03, .5).move('head', 'rot', .07, .6).move('armF', 'rot', .10, .7).move('armB', 'rot', -.10, .7); return R


@art(0x4a4450)
def sootmother():
    R = Rig('sootmother', 3.0, 175, az=.48); R.K = 1.28; c = '#4e4660'; d = shade(c, .7); st = '#d8a850'
    smoke(R, 'smoke0', (-.12, .1, 1.95), .5, .10, '#3a3444', 'head', .75); smoke(R, 'smoke1', (.12, .14, 1.95), .42, .08, '#3a3444', 'head', .75)
    def broom(nm, sg, cc):
        a = R.part(nm, 'torso', (sg * .30, 0, 1.38), VEL, res=140); hx = sg * .95; a.ball((sg * .32, 0, 1.38), (.14, .13, .13), cc, k=.03); a.limb((sg * .32, 0, 1.38), (sg * .52, -.06, 1.22), .10, .12, cc); a.limb((sg * .50, -.05, 1.24), (hx, -.18, 1.42), .024, .022, '#8a5a34', k=.004); a.torus((hx, -.18, 1.42), .05, .02, '#a83a3a', rot=(0, 1.1, 0), k=.004)
        for i in range(30): u = V(sg, -.12 + math.sin(i * 1.3) * .30, .28 + math.cos(i * 2.1) * .42); u /= np.linalg.norm(u); e = V(hx, -.18, 1.42); a.bend([e, e + u * .18, e + u * (.36 + .05 * (i % 3)) - V(0, 0, .03)], [.020, .017, .006], [st, '#a87a38', '#8a6040'][i % 3], k=.003)
        R.move(nm, 'rot', .14 * -sg, .45)
    broom('armB', 1, d)
    for j in range(4, 0, -1): pass
    s = R.part('skirts', None, (0, 0, 0), VEL, res=170, bump=.006)
    for j in range(5): z0 = .02 + j * .22; s.skirt(z0, z0 + .42, .74 - j * .115, .44 - j * .065, shade(c, .72 + .11 * j), folds=9 + j, depth=.055, sy=.84, k=.015)
    for i, (a, z) in enumerate(((-2.2, .34), (-1.5, .20), (-1.0, .52), (-1.9, .72), (-1.25, .86), (-.75, .28), (-2.55, .55))):
        r = .74 - (z - .02) * .50; x, y = math.cos(a) * r, math.sin(a) * r * .84
        for q in (-.045, .045): s.ball((x + q * math.sin(-a), y + q * math.cos(a) - .015, z), (.030, .022, .034), '#ffb040', glow=1., k=.004); s.ball((x + q * math.sin(-a), y + q * math.cos(a) - .036, z), .011, '#2a0c10', k=.002)
    t = R.part('torso', 'skirts', (0, 0, 1.0), VEL, res=130); t.ball((0, 0, 1.24), (.30, .23, .26), c, k=.05); t.skirt(1.20, 1.52, .38, .14, '#8a4048', folds=9, depth=.03, sy=.8); t.box((0, -.25, 1.05), (.14, .05, .16), '#b8a890', r=.03, k=.02)
    h = R.part('head', 'torso', (0, -.02, 1.5), STONE, res=140); h.ball((0, -.04, 1.72), (.24, .22, .23), '#2e2430', k=.03, rough=.9); h.ball((0, .01, 1.78), (.265, .25, .235), '#b04440', k=.01, rough=.85); h.ball((0, -.25, 1.68), (.20, .17, .19), '#b04440', op='cut', k=.02); h.ball((0, -.12, 1.68), (.185, .12, .18), '#3a2a34', k=.004, rough=.9); h.ball((0, -.13, 1.51), (.10, .06, .06), '#b04440', k=.02);
    for sg in (-1, 1): h.limb((sg * .03, -.16, 1.50), (sg * .13, -.2, 1.38), .045, .02, '#8a3030', k=.01); h.ball((sg * .075, -.225, 1.72), (.045, .02, .026), '#ffc850', glow=1., k=.003, rot=(0, -sg * .25, 0))
    h.bend([(-.10, -.205, 1.62), (0, -.235, 1.585), (.10, -.205, 1.62)], [.012, .030, .012], '#ff7a20', glow=1., k=.004)
    for i, (x, z) in enumerate(((-.13, 1.80), (.02, 1.83), (.12, 1.78), (-.06, 1.52))): h.limb((x, -.215, z), (x + .04, -.205, z - .05), .008, .004, '#ff8a30', glow=.9, k=.003)
    for i in range(5): h.ball(((i - 2) * .09, -.13 - .06 * (2 - abs(i - 2)), 1.93 - .02 * abs(i - 2)), .026, '#f0d8a0', op='paint', k=.004)
    broom('armF', -1, shade(c, 1.12)); embers(R, n=14, box=(.9, .8, .2, 2.3))
    R.move('skirts', 'sx', .025, .4).move('torso', 'rot', .035, .3).move('head', 'rot', .05, .3, .2); return R


@art(0x241430)
def lampeater():
    R = Rig('lampeater', 3.3, 165, az=.42); R.K = 1.4; c = '#3c2358'; d = shade(c, .7); kw = dict(rough=.45)
    for i, x in enumerate((-.5, -.25, 0, .25, .5)): w = R.part(f'wisp{i}', 'body', (x, .2, 1.5), GEL, bend=True, post=fade(.85)); h = .75 - abs(x) * .6; w.bend([(x, .2, 1.4), (x * 1.2 + .05, .24, 1.55 + h * .4), (x * 1.25 - .05, .24, 1.55 + h * .75), (x * 1.5 + .06, .26, 1.6 + h)], [.17, .11, .06, .005], shade(c, .85), rough=.6); R.move(f'wisp{i}', 'bend', .3, .35 + .06 * i, .2 * i)
    def hand(nm, sg, cc):
        a = R.part(nm, 'body', (sg * .55, 0, 1.2), HIDE, res=150); a.bend([(sg * .5, .05, 1.2), (sg * .95, .0, 1.0), (sg * 1.0, -.30, .62)], [.15, .10, .09], cc, **kw)
        for q in range(5): e = (q - 2) * .13; a.bend([(sg * 1.0, -.30, .62), (sg * (1.0 + e), -.50, .52), (sg * (1.0 + e * 1.7), -.56, .24), (sg * (1.0 + e * 2.2), -.62, .02)], [.055, .045, .032, .005], cc, k=.02, **kw)
        R.move(nm, 'rot', .06 * -sg, .3)
    hand('armB', 1, d)
    b = R.part('body', None, (0, 0, 0), HIDE, res=170, bump=.005); b.ball((0, .05, .62), (.60, .46, .62), c, k=.1, **kw); b.ball((0, .08, 1.25), (.62, .44, .50), c, k=.15, **kw); b.ball((0, 0, .08), (.80, .6, .14), d, k=.18, **kw)
    # the moon jaw: a crescent from ear to ear with a glow down in it
    mz = lambda x: 1.16 + .62 * x * x * 1.25
    b.fn(lambda p: (np.abs(p[..., 2] - mz(p[..., 0]) + .02) - .20 * np.sqrt(np.clip(1 - (p[..., 0] / .60) ** 2, 0, 1))) * .6 + np.maximum(0, p[..., 1] + .12) * 2, (-.62, -.7, .8), (.62, .0, 1.75), '#12040e', op='cut', k=.03)
    inlay(b, (0, -.15, 1.18), (.44, .08, .19), '#d8561c', .8); inlay(b, (0, -.20, 1.10), (.26, .05, .09), '#ffd070', 1.)
    m = R.part('mouth', 'body', (0, -.35, 1.2), HIDE, res=170)
    for i in range(13): x = (i - 6) * .088; hh = .20 * math.sqrt(max(0, 1 - (x / .60) ** 2)); y = -.36 + x * x * .55; m.limb((x, y, mz(x) + hh), (x * .98, y - .02, mz(x) + hh - .15 - .04 * (i % 2)), .036, .004, '#f0e6d0', k=.004, rough=.35)
    lj = R.part('jaw', 'body', (0, -.35, 1.0), HIDE, res=170)
    for i in range(12): x = (i - 5.5) * .088; hh = .20 * math.sqrt(max(0, 1 - (x / .60) ** 2)); y = -.37 + x * x * .55; lj.limb((x, y, mz(x) - hh - .04), (x * .98, y - .02, mz(x) - hh + .11 + .04 * (i % 2)), .036, .004, '#e4d8c0', k=.004, rough=.35)
    R.move('jaw', 'y', .025, .4).move('mouth', 'y', .02, .4, .5)
    f = R.part('eyes', 'body', (0, -.3, 1.6))
    for x, z, r in ((-.16, 1.60, .034), (.16, 1.60, .034), (-.28, 1.66, .02), (.28, 1.66, .02)): f.ball((x, -.30 + abs(x) * .2, z), (r, .02, r * .8), '#fff0b0', glow=1., k=.003); f.limb((x * 1.3, -.28, z + .055), (x * .6, -.33, z + .02), .025, .02, d, k=.01)
    # the swallowed lamps show through its belly; more hang from hooks in its hide
    for i, (x, z, s, on) in enumerate(((-.38, .74, 1.05, 1), (-.12, .60, 1.25, 1), (.16, .70, 1.1, 0), (.40, .58, 1.0, 1), (-.02, .30, .9, 0), (-.48, .36, .85, 1), (.30, .28, .9, 1))):
        l = R.part(f'lamp{i}', 'body', (x, -.45 + abs(x) * .35, z + .15), METAL, res=140); lamp(l, (x, -.50 + abs(x) * .35, z), s, 1. if on else .05, '#c8a050', '#ffd070' if on else '#4a4458'); R.move(f'lamp{i}', 'rot', .12, .45 + .05 * i, .21 * i)
    hand('armF', -1, shade(c, 1.12)); R.move('body', 'sy', .025, .3).move('body', 'sx', .02, .3, .5); return R


@art(0x6ad0c0)
def gaffersfolly():
    R = Rig('gaffersfolly', 2.9, 175, az=.4); R.K = 1.3; gl = '#6cc8bc'
    k = R.part('ink', None, (0, 0, .8), GEL, post=fade(.95)); k.ball((0, .05, .72), (.42, .3, .40), '#2a1a3c', k=.05, rough=.4)
    for i in range(6): a = i * 1.05; k.bend([(math.cos(a) * .2, .05, .75 + math.sin(a) * .2), (math.cos(a + .3) * .42, .02, .80 + math.sin(a + .3) * .42), (math.cos(a + .8) * .50, .0, .84 + math.sin(a + .8) * .52)], [.12, .07, .01], '#2a1a3c', k=.05, rough=.4)
    for x, z, r in ((-.13, .80, .07), (.15, .84, .055), (.02, .98, .035)): k.ball((x, -.24, z), (r, .03, r), '#ff60a0', glow=1., k=.003); k.ball((x, -.265, z), (r * .3, .02, r * .7), '#2a0a1a', k=.002)
    j = R.part('jar', None, (0, 0, 0), dict(noise=.04, noise_scale=3., bump=0., spec=.9), res=160)
    j.ball((0, 0, .72), (.62, .52, .66), gl, k=.02, rough=.06); j.limb((0, 0, 1.25), (0, 0, 1.48), .28, .25, gl, k=.10, rough=.06); j.torus((0, 0, 1.50), .27, .05, shade(gl, 1.3), k=.01, rough=.08); j.ball((0, 0, .05), (.5, .44, .08), shade(gl, .8), k=.08, rough=.1)
    def glassy(q):
        t = np.clip(q.n[..., 2], 0, 1) ** 1.5; q.c[..., 3] *= .95 - .62 * t; q.c[..., :3] = np.clip(q.c[..., :3] * 1.05 + .06, 0, .97)
    R.parts[-1]['post'] = glassy
    p = R.part('paint', 'jar', (0, -.5, .8), SKIN, res=170); w = '#c03a40'
    def on(x, z): return -.525 * math.sqrt(max(.02, 1 - (x / .63) ** 2 - ((z - .72) / .67) ** 2))
    def stroke(P, r, col): Q = [(x, on(x, z) - .012, z) for x, z in P]; p.bend(Q, r, col, k=.006, rough=.5)
    for sg in (-1, 1): stroke([(sg * .34, 1.06), (sg * .22, 1.14), (sg * .10, 1.06)], [.018, .034, .014], '#3a2430'); stroke([(sg * .31, .90), (sg * .21, .98), (sg * .11, .90), (sg * .21, .84), (sg * .31, .90)], [.016, .02, .016], '#f0e8d0')
    stroke([(-.38, .60), (-.22, .44), (0, .39), (.22, .44), (.38, .60)], [.02, .040, .044, .040, .02], w); stroke([(-.36, .60), (0, .56), (.36, .60)], [.012, .018, .012], w)
    for i in range(6): x = (i - 2.5) * .105; stroke([(x, .565), (x, .53 - .09 * (1 - (x / .34) ** 2)), (x, .47 - .02 * (1 - abs(x)))], [.010, .012, .010], w)
    g = R.part('gloss', 'jar', (0, 0, 1), GEL, post=fade(.8)); g.bend([(-.50, -.30, .55), (-.55, -.24, .80), (-.47, -.28, 1.05)], [.012, .035, .010], '#ffffff', glow=.6, k=.004); g.ball((-.40, -.32, 1.16), .028, '#ffffff', glow=.6); g.ball((.40, -.36, .42), (.05, .02, .03), '#ffffff', glow=.4)
    c = R.part('cork', 'jar', (0, 0, 1.5), STONE, res=120); c.limb((0, 0, 1.46), (0, 0, 1.78), .20, .245, '#c8945c', k=.02, rough=.95); c.torus((0, 0, 1.56), .235, .028, '#e0d0a0', k=.004, rot=(.1, .08, 0)); c.bend([(.2, -.15, 1.55), (.32, -.2, 1.42), (.30, -.24, 1.25)], [.016, .016, .014], '#e0d0a0'); c.box((.30, -.25, 1.16), (.07, .008, .09), '#f0e4c4', r=.006, rot=(0, .1, .4))
    ft = R.part('feet', None, (0, 0, .1), GEL)
    for x, y in ((-.32, -.2), (.32, -.2), (0, -.38)): ft.ball((x, y, .05), (.13, .15, .07), shade(gl, 1.15), k=.02, rough=.08)
    R.parts.insert(0, R.parts.pop()); R.move('ink', 'x', .05, .4).move('ink', 'rot', .25, .3).move('ink', 'sy', .06, .7).move('cork', 'y', .02, .9).move('cork', 'rot', .05, .9).move('root', 'rot', .02, .45); return R


@art(0x2a6a70)
def answerer():
    R = Rig('answerer', 3.4, 165, az=.42); R.K = 1.36; c = '#3a9a9c'; d = '#1c5a68'; pale = '#a8ecd8'; rng = np.random.default_rng(5)
    for i in range(7):
        a = (i - 3) * .30; x = math.sin(a) * .55; z = 1.62 + math.cos(a) * .35; h = R.part(f'hand{i}', 'water', (x * .5, .05, 1.45), GEL, bend=True, res=120); tip = V(x * 1.35, .0, z + .34)
        h.bend([(x * .4, .05, 1.4), (x * .85, .05, z - .02), tuple(tip)], [.10, .055, .045], [c, d][i % 2], rough=.12); h.ball(tip + V(0, 0, .04), (.065, .035, .07), pale if i % 2 else c, k=.02, rough=.12)
        for q in range(5): e = (q - 2) * .32 + a * .6; h.limb(tip + V(0, 0, .06), tip + V(math.sin(e) * .19, -.02, .06 + math.cos(e) * .19), .022, .010, pale if i % 2 else c, k=.012, rough=.12)
        R.move(f'hand{i}', 'bend', .22, .28 + .03 * i, .15 * i)
    w = R.part('water', None, (0, 0, .5), GEL, res=170); w.limb((0, 0, .45), (0, 0, 1.5), .40, .30, c, k=.05, rough=.10); w.ball((0, 0, 1.52), (.42, .33, .22), c, k=.12, rough=.10); w.ball((0, 0, .60), (.50, .42, .14), pale, k=.1, rough=.1)
    for i in range(6): a = i * 1.05; w.bend([(math.cos(a) * .40, math.sin(a) * .36, .55), (math.cos(a + .9) * .37, math.sin(a + .9) * .34, .95), (math.cos(a + 1.8) * .33, math.sin(a + 1.8) * .3, 1.45)], [.05, .04, .04], pale, k=.03, rough=.1)
    R.move('water', 'sx', .035, .35).move('water', 'sy', .02, .35, .5)
    f = R.part('faces', 'water', (0, -.3, 1.0), GEL, res=190)
    for x, y, z, s, o in ((0, -.36, 1.34, 1.25, .5), (-.24, -.32, .98, .95, .9), (.23, -.32, 1.04, .9, .7), (.02, -.40, .78, .85, 1.)):
        f.ball((x, y + .03, z), (.13 * s, .09 * s, .17 * s), pale, k=.03, rough=.15); f.ball((x, y - .06 * s, z - .005), (.018 * s, .03 * s, .04 * s), pale, k=.02, rough=.15)
        for sg in (-1, 1): f.ball((x + sg * .048 * s, y - .052 * s, z + .035 * s), (.027 * s, .02, .022 * s), '#0c3440', k=.008); f.ball((x + sg * .048 * s, y - .066 * s, z + .033 * s), .009 * s, '#e8fff0', glow=1., k=.002)
        f.ball((x, y - .055 * s, z - .075 * s), (.034 * s, .022, .05 * s * o), '#0c3440', k=.008)
    R.move('faces', 'y', .025, .3)
    r = R.part('ring', None, (0, 0, 0), STONE, res=180, bump=.006)
    for j in range(3):
        n = 13
        for i in range(n): a = (i + .5 * (j % 2)) / n * 6.283; r.box((math.cos(a) * .60, math.sin(a) * .50, .10 + j * .185), (.135, .09, .085), mix('#7a7c8c', '#5a5a70', rng.uniform(0, 1)), r=.035, rot=(rng.uniform(-.05, .05), rng.uniform(-.05, .05), a + 1.571), k=.012, rough=.9)
    R.extra('ring', tuft(r, 700, .06, ['#4a8a5a', '#2f6a4a', '#7aa85a'], 2, up=.6, zmin=.2, spread=.6))
    e = R.part('eyes', 'ring', (0, -.5, .3))
    for a, z, s in ((-2.1, .30, 1.), (-1.45, .20, 1.2), (-.95, .38, .9), (-1.75, .46, .7)): eye(e, (math.cos(a) * .64, math.sin(a) * .55, z), .055 * s, '#60ffd8', '#d8fff0', (math.cos(a) * .3, -1, .05), glow=.7, slit=True)
    dr = R.part('drops', None, (0, 0, 1), GEL, post=fade(.8))
    for i in range(14): dr.ball((rng.uniform(-.9, .9), -.2, rng.uniform(.6, 2.3)), (.018, .018, .028), pale, k=.002, rough=.05, glow=.4)
    R.move('drops', 'y', .10, .3); return R


@art(0x2a2436)
def riderblack():
    R = Rig('riderblack', 3.5, 160, az=.95); R.K = 1.36; c = '#2c2640'; d = shade(c, .72); v = '#8a50e8'; ir = '#4a4268'; kw = dict(metal=.55, rough=.35)
    t = R.part('tail', 'body', (0, .72, 1.1), GEL, bend=True);
    for x, h in ((-.05, .0), (.03, .08), (.0, -.10)): t.bend([(0, .7, 1.12), (x, .98, 1.1 + h), (x * 2, 1.22, .8 + h), (x, 1.45, .62 + h * 2)], [.07, .09, .07, .005], v if h == 0 else '#5a2cb0', glow=.6, k=.03)
    R.move('tail', 'bend', .35, .7)
    def leg(nm, sg, y, cc, up=0.): l = R.part(nm, 'body', (sg * .16, y, .95), HIDE); k = (-.16 if up else .0); l.ball((sg * .16, y, .95), (.13, .19, .22), cc, k=.05); l.limb((sg * .16, y, .85), (sg * .17, y + k - .02, .50 + up * .3), .085, .055, cc); l.limb((sg * .17, y + k - .02, .50 + up * .3), (sg * .17, y + (.03 if not up else .06), .12 + up * .55), .05, .042, cc); q = .05 + up * .5; l.ball((sg * .17, y + (.0 if not up else .06), q), (.065, .085, .06), '#14101c', k=.01, **kw); l.ball((sg * .17, y + .05, q + .10), (.075, .10, .06), v, glow=.7, k=.02)
    leg('legBB', 1, .52, d); leg('armB', 1, -.38, d, .55)
    cp = R.part('cape', 'rider', (0, .12, 2.0), bend=True); cp.ball((0, .12, 2.0), .02, c); R.extra('cape', cloth([(-.20, .06, 2.04), (0, .14, 2.06), (.20, .06, 2.04)], [(-.42, .95, .95), (-.05, 1.25, 1.10), (.36, .95, 1.0)], '#231a38', None, '#5a2ca0', folds=4, depth=.05, torn=.45, tn=8, bulge=.05, seed=5)); R.move('cape', 'bend', .20, .5)
    b = R.part('body', None, (0, .1, .8), HIDE, res=140); b.ball((0, .38, 1.08), (.27, .40, .29), c, k=.1); b.ball((0, -.22, 1.10), (.27, .38, .32), c, k=.12); b.bend([(0, -.42, 1.2), (0, -.66, 1.48), (0, -.78, 1.72)], [.24, .17, .14], c, k=.08)
    b.torus((0, -.78, 1.70), .15, .035, ir, rot=(.55, 0, 0), **kw); b.box((0, -.52, 1.16), (.30, .16, .14), ir, r=.06, k=.03, rot=(.4, 0, 0), **kw); b.ball((0, .02, 1.36), (.24, .30, .08), '#5a2c60', k=.03)
    R.extra('body', cloth([(-.28, -.35, 1.30), (-.30, .1, 1.36), (-.29, .62, 1.30)], [(-.34, -.42, .70), (-.38, .1, .62), (-.35, .72, .70)], '#3a2458', '#c8a860', None, folds=5, depth=.02, torn=.2, tn=9)); R.extra('body', cloth([(.28, -.35, 1.30), (.30, .1, 1.36), (.29, .62, 1.30)], [(.34, -.42, .70), (.38, .1, .62), (.35, .72, .70)], '#241838', None, None))
    f = R.part('neckfire', 'body', (0, -.8, 1.74), GEL, bend=True)
    for x, y, h, r in ((0, -.80, .55, .13), (-.05, -.70, .42, .10), (.04, -.88, .36, .09)): flame(f, (x, y, 1.76), h, r, v, '#f0d8ff', .16)
    R.move('neckfire', 'bend', .3, 1.2).move('neckfire', 'sy', .12, 1.8)
    rd = R.part('rider', 'body', (0, .05, 1.35), METAL, res=150); rd.ball((0, .05, 1.52), (.17, .15, .14), ir, k=.05, **kw); rd.ball((0, .03, 1.82), (.215, .16, .20), c, k=.08, **kw); rd.limb((-.16, .03, 1.98), (.16, .03, 1.98), .08, .08, ir, k=.04, **kw); rd.torus((0, .05, 1.56), .165, .022, '#c8a860', sy=.85, **GOLD); rd.limb((0, -.135, 1.72), (0, -.13, 1.94), .010, .010, v, glow=.6, k=.004)
    h = R.part('head', 'rider', (0, .02, 2.05), METAL, res=150); h.ball((0, .0, 2.22), (.145, .16, .17), c, k=.03, **kw); h.box((0, -.05, 2.14), (.115, .115, .085), c, r=.045, k=.03, **kw); h.limb((0, -.14, 2.24), (0, -.24, 2.14), .05, .02, ir, k=.03, **kw); h.box((0, -.165, 2.245), (.10, .05, .013), v, r=.004, glow=1., k=.003)
    for sg in (-1, 1): h.bend([(sg * .12, .02, 2.32), (sg * .22, .10, 2.44), (sg * .20, .26, 2.52)], [.045, .035, .004], ir, k=.02, **kw)
    pl = R.part('plume', 'head', (0, .02, 2.38), FUR, bend=True); pl.bend([(0, -.04, 2.38), (0, .14, 2.54), (0, .42, 2.48), (0, .62, 2.22)], [.03, .07, .06, .006], v, k=.01, flat=(0, .6)); R.move('plume', 'bend', .22, .6)
    R.parts.insert(-2, R.parts.pop())
    leg('legF', -1, .54, c); leg('armF', -1, -.40, shade(c, 1.1), .35)
    lg = R.part('riderleg', 'rider', (-.2, .05, 1.42), METAL); lg.bend([(-.18, .05, 1.45), (-.34, -.14, 1.22), (-.34, -.06, .92)], [.10, .085, .065], ir, **kw); lg.ball((-.34, -.14, .87), (.06, .13, .055), c, **kw); lg.ball((-.35, -.17, 1.24), .08, '#c8a860', **GOLD)
    a = R.part('arm', 'rider', (-.22, .02, 1.98), METAL); a.ball((-.24, .02, 1.98), (.12, .13, .10), ir, **kw); a.bend([(-.24, .02, 1.95), (-.36, .02, 1.72), (-.36, -.22, 1.62)], [.075, .065, .06], c, **kw); a.ball((-.36, -.26, 1.62), .06, ir, **kw)
    w = R.part('lance', 'arm', (-.36, -.26, 1.62), METAL, res=210); D = V(0, -1, .16); D /= np.linalg.norm(D); p = V(-.38, -.26, 1.62); w.limb(p - D * .75, p + D * .2, .026, .032, '#4a3040', k=.004); w.limb(p + D * .12, p + D * .24, .13, .04, '#c8a860', k=.006, **GOLD); w.limb(p + D * .2, p + D * 1.25, .048, .006, '#8a80b8', k=.004, **STEEL); w.bend([p + D * .3 + V(-.03, 0, 0), p + D * .6 + V(-.03, 0, .02), p + D * 1.0 + V(-.02, 0, 0)], [.012, .012, .008], v, glow=.9, k=.004)
    R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    R.move('root', 'y', .025, .6).move('armB', 'rot', .10, .6).move('head', 'rot', .04, .4).move('arm', 'rot', .035, .5).move('rider', 'rot', .025, .6); return R


@art(0x5a5e70)
def chainwarden():
    R = Rig('chainwarden', 3.3, 165, az=.5); R.K = 1.36; c = '#5c627c'; d = shade(c, .72); g = '#b89850'; kw = dict(metal=.65, rough=.42)
    dr = R.part('gate', 'torso', (0, .3, 1.2), METAL, res=190)
    for i in range(7): x = (i - 3) * .19; dr.limb((x, .36, .28), (x, .36, 2.05 - abs(x) * .35), .032, .032, '#4a4a5c', k=.004, **IRON); dr.limb((x, .36, 2.03 - abs(x) * .35), (x, .36, 2.22 - abs(x) * .35), .055, .004, '#8a8ca0', k=.004, **IRON)
    for z in (.45, 1.1, 1.75): dr.box((0, .35, z), (.68, .035, .045), '#5a5a70', r=.012, k=.004, **IRON)
    for sg in (-1, 1): dr.box((sg * .70, .36, 1.05), (.06, .06, .92), '#6a5040', r=.02, k=.004, rough=.85)
    def arm_(nm, sg, cc, end):
        a = R.part(nm, 'torso', (sg * .42, 0, 1.55), METAL, res=150); a.ball((sg * .42, 0, 1.56), (.21, .21, .18), cc, **kw); a.torus((sg * .43, 0, 1.50), .20, .025, g, rot=(0, -sg * .3, 0), **GOLD); a.limb((sg * .46, 0, 1.45), (sg * .60, -.08, 1.12), .13, .15, cc, **kw); a.torus((sg * .60, -.08, 1.10), .14, .03, g, rot=(.2, sg * .2, 0), **GOLD)
        q = R.part(nm + 'chain', nm, (sg * .61, -.10, 1.08), METAL, bend=True, res=190); chain(q, (sg * .61, -.10, 1.05), (sg * .72, -.34, .52), 8, .058, '#9a9cb0', sag=.03); p = V(sg * .73, -.38, .40)
        if end == 'hook': q.bend([p + V(0, 0, .1), p, p + V(0, -.02, -.18), p + V(0, -.20, -.24), p + V(0, -.32, -.08), p + V(0, -.30, .03)], [.035, .04, .05, .048, .035, .004], '#a8acc0', k=.006, **STEEL)
        else: q.limb(p + V(0, 0, .12), p + V(0, 0, -.28), .035, .04, '#a8acc0', **STEEL); q.bend([p + V(0, -.26, -.10), p + V(0, -.16, -.27), p + V(0, .0, -.32), p + V(0, .16, -.27), p + V(0, .26, -.10)], [.006, .05, .055, .05, .006], '#a8acc0', k=.006, **STEEL); q.limb(p + V(0, -.12, .06), p + V(0, .12, .06), .025, .025, '#a8acc0', **STEEL)
        R.move(nm, 'rot', .05 * -sg, .3).move(nm + 'chain', 'bend', .22, .4, .1)
    arm_('armB', 1, d, 'anchor')
    for sg, nm in ((1, 'legB'), (-1, 'legF')): cc = d if sg > 0 else c; l = R.part(nm, None, (sg * .20, 0, .62), METAL); l.limb((sg * .20, 0, .65), (sg * .23, -.02, .28), .15, .13, cc, **kw); l.limb((sg * .23, -.02, .30), (sg * .23, 0, .08), .14, .15, cc, **kw); l.ball((sg * .23, -.09, .07), (.15, .22, .08), cc, k=.03, **kw); l.torus((sg * .23, 0, .30), .14, .026, g if sg < 0 else shade(g, .7), **GOLD)
    t = R.part('torso', None, (0, 0, .7), METAL, res=150); t.ball((0, 0, 1.05), (.44, .36, .42), c, k=.05, **kw); t.ball((0, .02, 1.42), (.42, .30, .24), c, k=.1, **kw)
    for z, r in ((.76, .36), (1.0, .445), (1.26, .43)): t.torus((0, 0, z), r, .028, '#4a4a60', sy=.82, k=.006, **IRON)
    for z in (.88, 1.13):
        for i in range(7): a = -2.7 + i * .38; t.ball((math.cos(a) * .44, math.sin(a) * .36, z), .024, g, **GOLD)
    for i in range(5): a = -2.0 + i * .22; ps = V(math.cos(a) * .40, math.sin(a) * .36, .70); t.torus(ps, .035, .008, g, rot=(1.571, 0, .4 * i), **GOLD); t.limb(ps - V(0, 0, .03), ps - V(0, -.0, .22), .012, .012, g, **GOLD); t.box(ps - V(-.03, 0, .20), (.028, .008, .02), g, r=.004, **GOLD)
    h = R.part('head', 'torso', (0, -.05, 1.6), METAL, res=160); h.limb((0, -.05, 1.62), (0, -.05, 1.90), .19, .17, c, k=.02, **kw); h.ball((0, -.05, 1.94), (.175, .175, .12), c, k=.03, **kw); h.torus((0, -.05, 1.66), .195, .03, g, **GOLD); h.torus((0, -.05, 1.93), .175, .018, g, **GOLD)
    h.ball((0, -.235, 1.84), (.055, .05, .055), '#0a0610', op='cut', k=.006); h.box((0, -.235, 1.755), (.030, .05, .06), '#0a0610', op='cut', k=.006, taper=-.5); inlay(h, (0, -.17, 1.80), (.075, .03, .12), '#ff5a28', 1.)
    h.torus((0, -.215, 1.84), .072, .012, g, rot=(1.571, 0, 0), k=.004, **GOLD); h.bend([(0, -.05, 2.03), (-.0, .0, 2.16), (0, .10, 2.10)], [.02, .02, .02], '#8a8ca0', **IRON); h.torus((0, .06, 2.14), .07, .018, '#8a8ca0', rot=(0, 1.571, 0), **IRON)
    arm_('armF', -1, shade(c, 1.1), 'hook'); R.move('torso', 'sy', .012, .3).move('head', 'rot', .04, .25); return R


@art(0xa88840)
def stoppedhour():
    R = Rig('stoppedhour', 3.5, 160, az=.42); R.K = 1.36; w = '#6a4030'; d = shade(w, .7); g = '#d8ac50'
    def bell(m, x, y, z, s): m.limb((x, y, z), (x, y, z - .10 * s), .05 * s, .09 * s, g, k=.01, **GOLD); m.limb((x, y, z - .10 * s), (x, y, z - .17 * s), .09 * s, .13 * s, g, k=.01, **GOLD); m.torus((x, y, z - .17 * s), .125 * s, .016 * s, '#f0d080', **GOLD); m.ball((x, y, z - .20 * s), .035 * s, '#5a4030')
    def hand(nm, sg, L, ang, cc):
        a = R.part(nm, 'face', (sg * .42, -.05, 1.62), METAL, res=190); D = V(sg * math.cos(ang), -.35, math.sin(ang)); D /= np.linalg.norm(D); p = V(sg * .42, -.05, 1.62); a.ball(p, .075, g, **GOLD); a.limb(p, p + D * L * .55, .024, .020, cc, **IRON); q = p + D * L * .55; a.torus(q + D * .07, .07, .020, cc, rot=(1.571, 0, 0), **IRON); a.limb(q + D * .12, q + D * (L * .45), .065, .004, cc, flat=(1, .35), k=.004, **IRON)
        R.move(nm, 'rot', .10 * sg, .5)
    hand('armB', 1, 1.0, .75, '#3a3450')
    s = R.part('robe', None, (0, 0, 0), HIDE, res=190); s.skirt(.02, 1.25, .56, .33, w, folds=0, sy=.8, k=.01)
    for i in range(15): a = i / 15 * 6.283; s.limb((math.cos(a) * .565, math.sin(a) * .565 * .8, .03), (math.cos(a) * .34, math.sin(a) * .34 * .8, 1.25), .045, .030, [w, d, shade(w, 1.2)][i % 3], k=.02, rough=.6)
    s.torus((0, 0, .06), .58, .05, d, sy=.8); s.torus((0, 0, 1.24), .345, .04, g, sy=.8, **GOLD)
    s.box((0, -.44, .60), (.20, .20, .42), '#160c16', op='cut', k=.02, r=.02, taper=.15); s.box((0, -.20, .60), (.21, .03, .44), '#2a1822', r=.01, k=.004); s.fn(lambda p: np.maximum(np.maximum(np.abs(np.maximum(np.abs(p[..., 0]) / .225, np.abs(p[..., 2] - .6) / .455) - 1) * .22 - .022, np.abs(p[..., 1] + .455 - (p[..., 2] - .05) * .165) - .03), -1) * .8, (-.28, -.5, .1), (.28, -.2, 1.1), g, k=.004, metal=.85, rough=.3)
    for i, x in enumerate((-.09, .09)): m = R.part(f'pend{i}', 'robe', (x, -.33, 1.0), METAL, res=150); m.limb((x, -.36, 1.02), (x, -.38, .46 + .12 * i), .010, .010, g, **GOLD); m.ball((x, -.39, .42 + .12 * i), (.075, .025, .075), '#f0cc70', **GOLD); R.move(f'pend{i}', 'rot', .16, .5, .5 * i)
    ch = R.part('weights', 'robe', (.3, -.2, 1.1), METAL, res=150)
    for sg, L in ((-1, .62), (1, .40)): chain(ch, (sg * .36, -.24, 1.18), (sg * .44, -.33, 1.18 - L), 9, .026, g, 0); ch.limb((sg * .44, -.33, 1.12 - L), (sg * .44, -.33, .88 - L), .055, .055, '#8a8498', **IRON)
    R.move('weights', 'rot', .05, .5)
    f = R.part('face', None, (0, 0, 1.2), METAL, res=190); f.ball((0, .02, 1.62), (.47, .24, .47), w, k=.01, rough=.5); f.torus((0, -.16, 1.62), .42, .055, g, rot=(1.571, 0, 0), k=.01, **GOLD); f.ball((0, -.13, 1.62), (.40, .08, .40), '#f4e6c4', k=.004, rough=.45)
    for i in range(12): a = i * .5236; f.box((math.sin(a) * .335, -.205, 1.62 + math.cos(a) * .335), (.013, .012, .045 if i % 3 == 0 else .026), '#3a2430', r=.004, rot=(0, a, 0), k=.002)
    for sg in (-1, 1): f.ball((sg * .14, -.20, 1.70), (.062, .03, .050), '#241420', k=.006, rot=(0, sg * .35, 0)); f.ball((sg * .14, -.225, 1.695), .018, '#ffb040', glow=1., k=.002); f.limb((sg * .22, -.20, 1.78), (sg * .07, -.215, 1.755), .013, .018, '#3a2430', k=.004)
    f.ball((0, -.20, 1.40), (.15, .035, .055), '#241420', k=.006); teeth(f, [((i - 3) * .042, -.225, 1.437 - abs(i - 3) * .008) for i in range(7)], .015, h=2.6)
    h1 = R.part('hand1', 'face', (0, -.23, 1.62), METAL, res=70); h1.limb((0, -.235, 1.62), (0, -.235, 1.90), .020, .005, '#3a2a4a', k=.003); h2 = R.part('hand2', 'face', (0, -.24, 1.62), METAL, res=70); h2.limb((0, -.245, 1.62), (-.10, -.245, 1.45), .024, .006, '#a02a3a', k=.003); h2.ball((0, -.25, 1.62), .035, g, **GOLD)
    cr = R.part('crown', 'face', (0, .05, 2.0), METAL, res=170); cr.torus((0, .05, 2.02), .20, .03, g, **GOLD)
    for i, (x, z, sc) in enumerate(((-.27, 2.20, 1.1), (-.10, 2.38, 1.3), (.10, 2.38, 1.3), (.27, 2.20, 1.1))): cr.bend([(x * .7, .05, 2.0), (x, .05, z + .04)], [.018, .016], d); bell(cr, x, .03, z + .03, sc)
    cr.limb((0, .05, 2.4), (0, .05, 2.6), .05, .004, g, **GOLD); R.parts.insert(next(i for i, p in enumerate(R.parts) if p['name'] == 'face'), R.parts.pop()); R.move('crown', 'rot', .03, .7)
    hand('armF', -1, 1.15, .95, '#4a4268'); R.move('hand1', 'rot', .08, .8).move('hand2', 'rot', -.08, .8, .1).move('face', 'rot', .035, .35).move('root', 'rot', .012, .2); return R


@art(0x3a4a9a)
def magpie():
    R = Rig('magpie', 2.4, 200, az=.82); R.K = 1.18; c = '#2a3a86'; dk = '#1a1c38'; wh = '#d8dce8'; g = '#e8c050'
    t = R.part('tail', 'body', (0, .4, .8), FUR); t.ball((0, .38, .8), .10, dk); R.extra('tail', feathers([((0, .36, .8 + .01 * i), ((i - 3) * .06, 1, .12 + .02 * i), 1.0 - .08 * abs(i - 3), .06, [dk, c, '#2a7a8a', '#4a3a9a'][i % 4]) for i in range(7)])); R.move('tail', 'rot', .10, .9)
    for sg, nm in ((1, 'legB'), (-1, 'legF')):
        l = R.part(nm, None, (sg * .12, .05, .35), HIDE); l.limb((sg * .12, .05, .45), (sg * .13, .02, .08), .035, .028, '#5a5464')
        for q in (-.09, 0, .09): l.bend([(sg * .13, .02, .07), (sg * .13 + q, -.12, .06), (sg * .13 + q * 1.3, -.22, .01)], [.028, .022, .004], '#5a5464', k=.01)
    b = R.part('body', None, (0, .05, .3), FUR, res=130); b.ball((0, .06, .74), (.40, .46, .42), dk, k=.05); b.ball((0, -.14, .70), (.33, .32, .36), wh, k=.05); b.ball((0, -.14, 1.06), (.25, .26, .22), dk, k=.10)
    R.extra('body', fur(b, 2000, .15, [dk, c, '#2c3060'], 1, (0, .9, -.7), where=lambda p: (p[:, 1] > .02) | (p[:, 2] > 1.0), wide=2.)); R.extra('body', fur(b, 900, .13, [wh, '#b8c0d8'], 2, (0, .2, -1), where=lambda p: (p[:, 1] < -.02) & (p[:, 2] < .95), wide=2.))
    n = R.part('loot', 'body', (0, -.3, 1.0), METAL, res=190)
    for i in range(11): a = -2.75 + i * .24; p = V(math.cos(a) * .30, -.12 + math.sin(a) * .30, .97 - .07 * math.sin((i + .5) / 11 * 3.14)); n.torus(p, .020, .006, g, rot=(1.571 * (i % 2), 0, a), **GOLD)
    for i, (a, k) in enumerate(((-2.45, 'ring'), (-2.05, 'gem'), (-1.65, 'key'), (-1.25, 'coin'), (-.85, 'ring'))):
        p = V(math.cos(a) * .33, -.12 + math.sin(a) * .33, .83 - .03 * (i % 2))
        if k == 'ring': n.torus(p, .042, .012, g, rot=(1.571, 0, .3), **GOLD); n.ball(p + V(0, -.01, .05), .020, '#e04a60', rough=.1)
        if k == 'gem': n.box(p, (.035, .025, .045), '#50d0c0', r=.008, rot=(0, .785, 0), rough=.05, glow=.25)
        if k == 'coin': n.ball(p, (.05, .012, .05), '#f0d070', **GOLD)
        if k == 'key': n.torus(p + V(0, 0, .03), .03, .010, '#c8ccd8', rot=(1.571, 0, 0), **STEEL); n.limb(p, p - V(0, 0, .13), .011, .011, '#c8ccd8', **STEEL); n.box(p - V(-.022, 0, .11), (.022, .008, .015), '#c8ccd8', r=.003, **STEEL)
    R.move('loot', 'rot', .03, .8)
    h = R.part('head', 'body', (0, -.16, 1.15), FUR, res=140); h.ball((0, -.22, 1.32), (.235, .25, .225), dk, k=.04); h.bend([(0, -.42, 1.33), (0, -.62, 1.32), (0, -.78, 1.24)], [.10, .075, .005], '#3a3a4c', k=.02, rough=.3); h.limb((0, -.42, 1.26), (0, -.64, 1.22), .06, .008, '#2a2a3a', k=.01, rough=.3)
    R.extra('head', fur(h, 800, .10, [dk, c, '#2c3060'], 3, (0, 1, .1), where=lambda p: p[:, 1] > -.36, wide=1.8))
    for sg in (-1, 1): eye(h, (sg * .165, -.36, 1.39), .052, '#ffd050', '#f8f0d8', (sg * .9, -1, .1), glow=.5, pr=.5); h.limb((sg * .22, -.30, 1.465), (sg * .10, -.42, 1.445), .022, .018, dk, k=.004)
    bl = R.part('bell', 'head', (0, -.16, 1.5), METAL, res=140); bl.limb((0, -.14, 1.50), (0, -.10, 1.62), .20, .15, '#c89a40', k=.01, **GOLD); bl.limb((0, -.10, 1.62), (0, -.07, 1.72), .15, .06, '#c89a40', k=.02, **GOLD); bl.torus((0, -.145, 1.49), .20, .026, '#f0cc70', rot=(-.25, 0, 0), **GOLD); bl.torus((0, -.05, 1.77), .045, .014, '#a88030', rot=(0, 1.571, 0), **GOLD); R.move('bell', 'rot', .10, 1.1)
    w = R.part('wingF', 'body', (-.36, .0, .95), FUR); w.ball((-.38, .10, .85), (.07, .26, .20), dk)
    R.extra('wingF', feathers([((-.42, -.10 + .05 * i, 1.0 - .02 * i), (-.05, .75, -.75 - .05 * i), .62 - .03 * i, .06, [dk, c, '#2a7a8a'][i % 3]) for i in range(8)] + [((-.44, -.12 + .05 * i, 1.0 - .015 * i), (-.05, .7, -.7), .28, .055, [wh, '#b8c0d8'][i % 2]) for i in range(7)] + [((-.45, -.12 + .05 * i, 1.03), (-.05, .7, -.6), .15, .05, [c, dk][i % 2]) for i in range(6)]))
    for i, q in enumerate(('#50d0c0', '#e04a60', '#e8c050')): w.ball((-.475, .02 + .10 * i, .82 - .05 * i), .030, q, rough=.05, glow=.35)
    R.move('wingF', 'rot', .07, .8).move('head', 'rot', .09, .55).move('body', 'y', .02, 1.1); return R


@art(0x9a7ab0)
def lanternthief():
    R = Rig('lanternthief', 2.9, 175, az=.5); R.K = 1.25; c = '#9a72b8'; cr = '#e8d8c0'; dk = '#4a3060'
    def wing(nm, sg):
        w = R.part(nm, 'body', (sg * .10, .08, 1.35), post=fade(.97)); w.limb((sg * .08, .06, 1.35), (sg * .2, .07, 1.45), .05, .02, dk)
        def f():
            out = []; k = 1. if sg < 0 else .8
            for (cx, cz, rx, rz, tl) in ((.80, 1.72, .80, .40, .50), (.60, .95, .52, .36, -.55)):
                n = 64; T = np.linspace(0, 6.283, n, endpoint=False); ring = ((.12, '#2a1830'), (.20, '#ffc850'), (.27, '#2a1830'), (.32, c), (.55, cr), (.70, c), (.80, dk), (.86, cr), (1., dk)); Vv = [(sg * cx, .10, cz)]; C = [lin(rgb('#2a1830'))]
                for r, q in ring:
                    for t in T: rr = r * (1 + .05 * math.sin(11 * t) * r ** 3); x, z = math.cos(t) * rx * rr, math.sin(t) * rz * rr; Vv.append((sg * (cx + x * math.cos(tl) - z * math.sin(tl)), .10 + .08 * r, cz + x * math.sin(tl) + z * math.cos(tl))); C.append(lin(rgb(q)) * k)
                F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
                for q in range(len(ring) - 1): F += [(1 + q * n + i, 1 + (q + 1) * n + i, 1 + (q + 1) * n + (i + 1) % n, 1 + q * n + (i + 1) % n) for i in range(n)]
                out.append(add_mesh('w', Vv, F, np.array(C), .8, .04, 0, leaf_mat()))
            return out
        R.extra(nm, f); R.move(nm, 'sx', .20, 1.0)
    wing('wingB', 1); wing('wingF', -1)
    b = R.part('body', None, (0, 0, 1.0), FUR, res=130); b.ball((0, .02, 1.32), (.22, .20, .24), cr, k=.05); b.bend([(0, .05, 1.2), (0, .02, .9), (0, -.08, .62)], [.21, .19, .04], c, k=.05)
    for i in range(5): b.torus((0, .03 - .02 * i, 1.08 - i * .10), .185 - .024 * i, .030, [cr, dk][i % 2], k=.02, rot=(.2, 0, 0))
    R.extra('body', fur(b, 1700, .16, [cr, '#c8b0a8', '#b090c0'], 1, (0, .1, -1), where=lambda p: p[:, 2] > 1.12, wide=1.8))
    h = R.part('head', 'body', (0, -.05, 1.5), FUR, res=130); h.ball((0, -.10, 1.60), (.17, .16, .15), cr, k=.03)
    for sg in (-1, 1): h.ball((sg * .10, -.19, 1.62), (.075, .06, .085), '#2a1428', k=.005, rough=.05); h.ball((sg * .10 - .02, -.245, 1.655), .020, '#ffffff', glow=.9, k=.002); h.ball((sg * .10, -.235, 1.59), (.035, .02, .025), '#ffb040', glow=.8, k=.01)
    h.bend([(0, -.25, 1.52), (.0, -.33, 1.45), (0, -.30, 1.38), (0, -.26, 1.42)], [.014, .012, .010, .008], dk)
    R.extra('head', fur(h, 500, .11, [cr, '#c8b0a8'], 2, (0, .6, .5), where=lambda p: p[:, 1] > -.16, wide=1.6))
    an = R.part('feelers', 'head', (0, -.08, 1.72), FUR, bend=True); rows = []
    for sg in (-1, 1):
        P = [V(sg * .05, -.1, 1.72), V(sg * .16, -.16, 1.95), V(sg * .36, -.20, 2.05), V(sg * .50, -.20, 1.95)]; an.bend(P, [.018, .014, .010, .004], dk)
        for i in range(13): q = .2 + i / 13 * 2.7; j = min(2, int(q)); p = P[j] + (P[j + 1] - P[j]) * (q - j); D = P[j + 1] - P[j]; N = V(-D[2], 0, D[0]); N /= np.linalg.norm(N); rows += [(p, N * e + D * 1.5, .13 * (1.1 - i / 18), .014, cr) for e in (-1, 1)]
    R.extra('feelers', feathers(rows)); R.move('feelers', 'bend', .12, .8)
    for i, (x, y, z, s, L) in enumerate(((.30, -.12, 1.18, 1.0, .42), (.17, -.2, 1.05, .9, .58), (-.17, -.2, 1.05, 1.0, .62), (-.32, -.14, 1.18, 1.15, .40))):
        l = R.part(f'leg{i}', 'body', (x * .5, y, z), METAL, res=150); q = (x * 1.3, y - .20, z - .06); e = (x * 1.25, y - .22, z - L); l.bend([(x * .5, y, z), q, e], [.028, .022, .014], dk, k=.01); lamp(l, (e[0], e[1], e[2] - .16), s * 1.05, 1., '#c8a050', ['#ffd070', '#ffb050', '#ffe090', '#ffc860'][i]); R.move(f'leg{i}', 'rot', .10, .6, .2 * i)
    m = R.part('dust', None, (0, 0, 1), post=fade(.85)); rng = np.random.default_rng(2)
    for i in range(16): m.ball((rng.uniform(-1.2, 1.2), -.1, rng.uniform(.3, 2.1)), rng.uniform(.006, .016), '#ffe0a0', glow=1., k=.002)
    R.move('dust', 'y', .09, .2).move('root', 'y', .07, .5).move('head', 'rot', .06, .5); return R


@art(0xffe8a0)
def fallenspark():
    R = Rig('fallenspark', 2.6, 190, az=.35); R.K = 1.15; g = '#ffd468'; rng = np.random.default_rng(3); C0 = V(0, 0, 1.05)
    def ray(m, a, L, w, col, y=.1, gl=.55): D = V(math.cos(a), 0, math.sin(a)); m.limb(C0 + D * .15 + V(0, y, 0), C0 + D * .42 + V(0, y, 0), w * .7, w, col, glow=gl, k=.01, flat=(1, .45), rough=.2); m.limb(C0 + D * .42 + V(0, y, 0), C0 + D * L + V(0, y, 0), w, .004, col, glow=gl, k=.01, flat=(1, .45), rough=.2)
    s = R.part('raysB', None, tuple(C0), GEL)
    for i in range(8): ray(s, i * .785 + .39, [.72, .60, .85, .55][i % 4], .10, '#f0a040', .16, .45)
    f = R.part('raysF', None, tuple(C0), GEL)
    for i, L in enumerate((1.05, .72, 1.25, .66, 1.0, .74, .95, .62)): ray(f, i * .785 + .10, L, .135, g)
    b = R.part('core', None, tuple(C0), SKIN, res=150); b.ball(C0, (.40, .30, .40), '#ffe49c', k=.02, glow=.32, rough=.35); b.ball(C0 + V(0, -.17, -.02), (.27, .17, .28), '#ffeccc', k=.05, glow=.18)
    for sg in (-1, 1):
        x = sg * .105; b.bend([C0 + V(x - .05, -.325, .010), C0 + V(x, -.338, -.018), C0 + V(x + .05, -.325, .010)], [.006, .010, .006], '#7a4a20', k=.003)
        for q in (-.03, 0, .03): b.limb(C0 + V(x + q, -.335, -.012), C0 + V(x + q * 1.3, -.338, -.034), .005, .003, '#7a4a20', k=.002)
        b.ball(C0 + V(sg * .165, -.29, -.075), (.045, .02, .026), '#ff9a70', k=.02, op='paint'); b.limb(C0 + V(x - .035, -.325, .09), C0 + V(x + .035, -.325, .095), .006, .005, '#c08040', k=.004)
    b.ball(C0 + V(0, -.345, -.055), (.018, .014, .014), '#ffd8a8', k=.01); b.bend([C0 + V(-.03, -.338, -.125), C0 + V(0, -.342, -.133), C0 + V(.03, -.338, -.125)], [.005, .008, .005], '#a05030', k=.003)
    for i in range(5): a = 1.0 + i * .28; b.bend([C0 + V(math.cos(a) * .12, -.24, .24), C0 + V(math.cos(a) * .22, -.27, .27), C0 + V(math.cos(a) * .26 - .03, -.29, .16)], [.05, .045, .008], '#ffc850', k=.02, glow=.4)
    p = R.part('splinters', None, tuple(C0), GEL)
    for i in range(13): a = i * .483; r = rng.uniform(.82, 1.05); q = C0 + V(math.cos(a) * r, -.1, math.sin(a) * r * .95); p.box(q, (.028, .02, .055), '#fff0b0', r=.004, rot=(0, -a + 1.571 + rng.uniform(-.4, .4), .3), glow=.8, k=.002)
    fl = R.part('glow', None, (0, 0, 0), GEL, post=fade(.7)); fl.ball((0, 0, .0), (.55, .40, .035), '#ffd880', glow=.6, k=.02)
    for i in range(6): fl.box((rng.uniform(-.5, .5), -.2, .04), (.04, .03, .07), '#e8b050', r=.005, rot=tuple(rng.uniform(-1, 1, 3)), glow=.4, k=.003)
    R.parts.insert(0, R.parts.pop()); R.move('raysB', 'rot', .25, .11).move('raysF', 'rot', -.10, .16).move('raysF', 'sx', .04, .5).move('raysF', 'sy', .04, .5).move('splinters', 'rot', .35, .07).move('core', 'sy', .02, .3).move('root', 'y', .05, .3); return R


@art(0x8a98b0)
def weepingsuit():
    R = Rig('weepingsuit', 2.8, 185, az=.56); R.K = 1.24; c = '#94a4c4'; d = shade(c, .72); g = '#c8b478'; ink = '#141a34'; M = dict(metal=.55, rough=.26)
    ab = arm(R, 'armB', (.26, 0, 1.45), (.42, -.06, 1.2), (.40, -.30, 1.14), .085, d, shade(c, .85), '#b8c4dc', g, mat=METAL, kw=M, glove=d, hs=1.2); ab.ball((.28, 0, 1.50), (.15, .15, .12), d, k=.01, **M)
    s = R.part('skirt', None, (0, 0, .9), METAL, res=180); s.skirt(.10, .98, .52, .19, c, folds=14, depth=.030, sy=.85, metal=.55, rough=.26)
    for z, r in ((.34, .455), (.60, .355), (.82, .265)): s.torus((0, 0, z), r, .016, g, sy=.85, **GOLD)
    s.torus((0, 0, .11), .535, .028, g, sy=.85, **GOLD)
    for i, (a, z0, L) in enumerate(((-2.3, .82, .55), (-1.75, .6, .5), (-1.3, .85, .72), (-.85, .5, .38))): r0 = .52 - (z0 - .1) * .375; r1 = .54 - (z0 - L - .1) * .375; s.limb((math.cos(a) * r0, math.sin(a) * r0 * .85, z0), (math.cos(a) * r1, math.sin(a) * r1 * .87, z0 - L), .014, .032, ink, rough=.06, k=.01)
    w = R.part('pool', None, (0, 0, 0), GEL); w.ball((0, -.05, .0), (.68, .52, .03), ink, k=.03, rough=.05)
    for a in range(7): w.ball((math.cos(a * .9) * .64, -.05 + math.sin(a * .9) * .48, 0), (.16, .13, .025), ink, k=.04, rough=.05)
    R.parts.insert(0, R.parts.pop())
    t = R.part('torso', None, (0, 0, .95), METAL, res=150); t.ball((0, 0, 1.08), (.17, .14, .14), c, k=.05, **M); t.ball((0, -.03, 1.33), (.255, .20, .22), c, k=.08, **M); t.limb((0, -.215, 1.18), (0, -.235, 1.45), .012, .012, g, k=.01, **GOLD); t.torus((0, 0, 1.03), .185, .022, g, sy=.85, **GOLD); t.torus((0, 0, 1.54), .115, .024, g, **GOLD)
    for i in range(5): a = -2.3 + i * .37; t.limb((math.cos(a) * .10, math.sin(a) * .10, 1.17), (math.cos(a) * .22, -.02 + math.sin(a) * .18, 1.44), .010, .012, shade(c, 1.2), k=.012, **M)
    h = R.part('head', 'torso', (0, 0, 1.56), METAL, res=160); h.ball((0, 0, 1.78), (.165, .175, .19), c, k=.03, **M); h.box((0, -.05, 1.67), (.115, .12, .08), c, r=.05, k=.04, **M); f = '#dce4f4'; h.ball((0, -.11, 1.74), (.125, .085, .155), f, k=.01, **M)
    for sg in (-1, 1): h.bend([(sg * .085, -.178, 1.785), (sg * .055, -.195, 1.765), (sg * .025, -.195, 1.782)], [.008, .014, .008], '#0c1024', k=.004); h.limb((sg * .055, -.198, 1.755), (sg * .068, -.178, 1.60), .010, .018, ink, k=.004, rough=.05); h.limb((sg * .09, -.175, 1.835), (sg * .03, -.195, 1.85), .007, .007, '#5a6484', k=.004)
    h.bend([(-.035, -.190, 1.655), (0, -.195, 1.675), (.035, -.190, 1.655)], [.006, .010, .006], '#0c1024', k=.004); h.torus((0, 0, 1.87), .155, .016, g, **GOLD)
    p = R.part('plume', 'head', (0, .02, 1.95), FUR, bend=True); p.bend([(0, -.03, 1.94), (0, .12, 2.14), (0, .36, 2.10), (0, .52, 1.82)], [.03, .075, .065, .008], '#3a6ad0', flat=(0, .6)); R.extra('plume', fur(p, 420, .14, ['#3a6ad0', '#6a9af0', '#2a4aa0'], 3, (0, .7, -.7), wide=1.5)); R.parts.insert(-2, R.parts.pop()); R.move('plume', 'bend', .15, .4)
    a = arm(R, 'armF', (-.26, 0, 1.45), (-.44, -.02, 1.22), (-.44, -.28, 1.18), .09, c, shade(c, 1.1), '#b8c4dc', g, mat=METAL, kw=M, glove=c, hs=1.2); a.ball((-.29, 0, 1.51), (.16, .165, .13), shade(c, 1.08), k=.01, **M); a.torus((-.30, 0, 1.46), .155, .016, g, rot=(0, .45, 0), **GOLD)
    q = R.part('weapon', 'armF', (-.44, -.34, 1.18), METAL, res=210); x, y = -.44, -.34; q.limb((x, y, .06), (x, y, 2.12), .022, .022, '#4a3a5a', k=.004); q.limb((x, y, 2.10), (x, y, 2.46), .045, .003, '#d0d8ec', flat=(0, .4), **STEEL); q.fn(lambda p: np.maximum(np.maximum(np.abs(p[..., 0] - x) - .012, np.sqrt((p[..., 1] - y + .02) ** 2 + (p[..., 2] - 1.98) ** 2) - .24), np.maximum(.155 - np.sqrt((p[..., 1] - y + .30) ** 2 + (p[..., 2] - 1.98) ** 2) * 0 - .155 + (p[..., 1] - y + .03), -1)) * .8, (x - .03, y - .28, 1.7), (x + .03, y + .03, 2.26), '#d0d8ec', k=.003, **STEEL); q.limb((x, y + .02, 1.98), (x, y + .24, 1.94), .05, .004, '#d0d8ec', flat=(0, .4), **STEEL); q.torus((x, y, 1.72), .035, .018, g, **GOLD); q.bend([(x, y, 1.70), (x, y + .10, 1.6), (x, y + .13, 1.42)], [.02, .04, .008], '#3a6ad0')
    R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]; R.move('torso', 'sy', .012, .3).move('skirt', 'sx', .015, .3).move('head', 'rot', .05, .22).move('armF', 'rot', .035, .3).move('armB', 'rot', -.05, .3).move('pool', 'sx', .05, .2); return R


@art(0x5a4a78)
def gaunt():
    R = Rig('gaunt', 2.8, 185, az=.62); R.K = 1.2; c = '#5a4a86'; d = shade(c, .72); st = '#8a8aa8'; v = '#b080ff'; sk = '#b8b0c4'
    cp = R.part('cape', 'torso', (0, .1, 1.62), bend=True); cp.ball((0, .1, 1.6), .02, c); R.extra('cape', cloth([(-.16, .05, 1.64), (0, .12, 1.66), (.16, .05, 1.64)], [(-.30, .34, .50), (0, .46, .42), (.24, .32, .52)], '#3a2c60', None, '#6a4ab0', folds=3, depth=.04, torn=.4, tn=6, seed=2)); R.move('cape', 'bend', .14, .35)
    def thin(nm, pts, cc, par='torso'): a = R.part(nm, par, pts[0], METAL, res=130); a.ball(pts[0], (.085, .085, .07), st if cc is not d else shade(st, .7), **STEEL); a.limb(pts[0], pts[1], .040, .032, cc); a.ball(pts[1], .055, st, **STEEL); a.limb(pts[1], pts[1] + V(0, .06, .05), .03, .004, st, **STEEL); a.limb(pts[1], pts[2], .034, .030, cc); a.ball(pts[2], .046, sk if cc is not d else shade(sk, .8)); return a
    thin('armB', [V(.17, 0, 1.58), V(.44, .04, 1.36), V(.24, -.22, 1.16)], d)
    for sg, nm in ((1, 'legB'), (-1, 'legF')): cc = d if sg > 0 else c; q = -.12 * sg; l = R.part(nm, None, (sg * .08, 0, 1.0), CLOTH, res=130); l.limb((sg * .08, 0, 1.02), (sg * .16, q - .08, .56), .055, .040, cc); l.ball((sg * .16, q - .09, .56), .055, st, **STEEL); l.limb((sg * .16, q - .08, .56), (sg * .12, q, .08), .042, .036, '#2a2438'); l.ball((sg * .12, q - .07, .045), (.045, .14, .045), '#2a2438')
    t = R.part('torso', None, (0, 0, 1.0), VEL, res=130); t.limb((0, 0, 1.0), (0, 0, 1.36), .080, .10, c, k=.04); t.ball((0, -.01, 1.46), (.135, .10, .15), c, k=.06); t.limb((-.13, 0, 1.59), (.13, 0, 1.59), .045, .045, c, k=.03); t.box((0, -.09, 1.42), (.09, .03, .12), st, r=.03, k=.01, **STEEL); t.ball((0, -.12, 1.44), (.032, .015, .022), v, glow=1., k=.003); t.skirt(.74, 1.06, .16, .085, c, folds=6, depth=.02); t.torus((0, 0, 1.06), .095, .02, '#2a1c28'); t.limb((0, 0, 1.6), (0, -.02, 1.76), .034, .034, sk)
    h = R.part('head', 'torso', (0, 0, 1.72), SKIN, res=140); h.ball((0, -.03, 1.90), (.095, .105, .125), sk, k=.03); h.limb((0, -.07, 1.82), (0, -.10, 1.74), .055, .030, sk, k=.03); h.bend([(0, -.13, 1.90), (0, -.20, 1.87), (0, -.18, 1.82)], [.018, .022, .012], shade(sk, 1.05), k=.01)
    for sg in (-1, 1): h.ball((sg * .042, -.122, 1.915), (.024, .02, .016), '#2a1a3a', k=.004); h.ball((sg * .042, -.136, 1.915), .009, v, glow=1., k=.002); h.limb((sg * .075, -.115, 1.955), (sg * .015, -.138, 1.935), .010, .008, '#3a3048', k=.004); h.bend([(sg * .01, -.150, 1.812), (sg * .06, -.135, 1.80), (sg * .10, -.11, 1.77)], [.010, .010, .002], '#4a4058', k=.004)
    h.limb((-.025, -.148, 1.778), (.025, -.148, 1.778), .005, .005, '#4a2a3a', k=.003); h.limb((0, .0, 1.94), (0, .02, 2.26), .125, .10, st, k=.004, **STEEL); h.ball((0, .02, 2.26), (.10, .10, .05), st, k=.01, **STEEL); h.torus((0, 0, 1.955), .135, .018, '#c8a860', rot=(-.1, 0, 0), **GOLD); h.ball((0, -.12, 2.08), (.03, .02, .02), v, glow=1., k=.003); h.bend([(0, .02, 2.30), (0, .10, 2.42), (0, .26, 2.36)], [.02, .035, .006], '#6a3ac0')
    a = thin('armF', [V(-.17, 0, 1.58), V(-.46, .06, 1.40), V(-.36, -.24, 1.24)], c)
    w = R.part('weapon', 'armF', (-.36, -.26, 1.24), METAL, res=220); A, B = V(-.36, -.62, .10), V(-.36, .28, 2.14); D = (B - A) / np.linalg.norm(B - A); w.limb(A, B, .018, .018, '#4a3444', k=.004); w.limb(B, B + D * .34, .045, .003, '#d0d0e8', flat=(0, .4), **STEEL); N = V(0, D[2], -D[1]); w.bend([B - D * .02 , B + N * .02 - N * .16 + D * .02, B - N * .27 - D * .10, B - N * .22 - D * .26], [.06, .085, .06, .005], '#d0d0e8', flat=(0, .25), k=.02, **STEEL); w.limb(B, B + N * .20 + D * .06, .045, .004, '#d0d0e8', flat=(0, .3), **STEEL)
    R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]; R.move('head', 'rot', .05, .3).move('armF', 'rot', .04, .4).move('armB', 'rot', -.06, .4).move('torso', 'sy', .014, .35); return R


@art(0x8a4a4a)
def grim():
    R = Rig('grim', 2.1, 220, az=.55); R.K = 1.18; c = '#8c4648'; d = shade(c, .72); st = '#6a6478'; g = '#d0a050'; M = dict(metal=.55, rough=.36)
    ab = arm(R, 'armB', (.40, 0, 1.02), (.58, -.04, .78), (.52, -.28, .72), .13, d, shade(st, .8), '#c08a70', g, mat=METAL, kw=M, hs=1.5);
    p = R.part('pot', 'armB', (.52, -.34, .72), METAL, res=170); chain(p, (.52, -.36, .70), (.52, -.40, .44), 5, .035, '#9a98a8', 0); p.ball((.52, -.41, .26), (.15, .15, .13), '#3a343e', **IRON); p.torus((.52, -.41, .36), .115, .022, g, **GOLD); p.ball((.52, -.41, .37), (.10, .10, .03), '#ffb040', glow=1., k=.003); fl = R.part('potfire', 'pot', (.52, -.41, .38), GEL, bend=True); flame(fl, (.52, -.41, .40), .26, .075, '#ff8020', '#ffe890'); R.move('pot', 'rot', .16, .55).move('potfire', 'bend', .3, 1.5)
    for sg, nm in ((1, 'legB'), (-1, 'legF')): cc = shade(st, .75) if sg > 0 else st; l = R.part(nm, None, (sg * .22, 0, .42), METAL); l.limb((sg * .22, 0, .45), (sg * .26, -.02, .14), .15, .15, cc, **M); l.ball((sg * .27, -.08, .08), (.15, .22, .09), shade(cc, .85), k=.03, **M); l.torus((sg * .26, -.02, .30), .15, .024, g, **GOLD)
    t = R.part('torso', None, (0, 0, .45), METAL, res=150); t.ball((0, -.02, .72), (.42, .34, .38), c, k=.06, **M); t.ball((0, .02, .98), (.40, .28, .18), c, k=.08, **M); t.torus((0, -.01, .56), .40, .045, '#4a2c22', sy=.82, k=.01); t.box((0, -.34, .56), (.08, .03, .065), g, r=.015, **GOLD); t.skirt(.30, .54, .42, .37, d, folds=9, depth=.03, sy=.82, rough=.8, metal=0)
    for z in (.72, .86): t.torus((0, -.02, z), .415 - (z - .72) * .2, .016, shade(c, .6), sy=.82, k=.01, **M)
    t.ball((0, -.36, .80), (.075, .02, .05), '#ff5a30', glow=.9, k=.004); t.ball((0, -.375, .80), (.018, .02, .045), '#2a0a0a', k=.002)
    h = R.part('head', 'torso', (0, -.05, 1.05), METAL, res=150); sk = '#c89070'; h.ball((0, -.08, 1.20), (.20, .19, .17), sk, k=.03); h.ball((0, -.24, 1.17), (.055, .05, .045), shade(sk, 1.05), k=.02); h.ball((0, .0, 1.29), (.235, .225, .17), st, k=.006, **M); h.torus((0, -.01, 1.27), .235, .026, g, **GOLD); h.limb((0, -.23, 1.33), (0, -.245, 1.20), .022, .016, g, **GOLD); h.limb((0, 0, 1.44), (0, 0, 1.60), .06, .004, st, **M)
    for sg in (-1, 1): h.ball((sg * .085, -.245, 1.215), (.028, .02, .022), '#fff0d0', k=.003); h.ball((sg * .085, -.262, 1.213), .012, '#a02a1a', k=.002, glow=.5)
    h.ball((0, -.17, 1.07), (.18, .11, .10), '#5a2c22', k=.02)
    for i in range(5): x = (i - 2) * .075; h.limb((x, -.24, 1.05), (x * 1.1, -.27, .86 + abs(x) * .4), .045, .008, ['#5a2c22', '#6e3828'][i % 2], k=.015)
    for sg in (-1, 1): h.limb((sg * .01, -.275, 1.125), (sg * .14, -.24, 1.095), .035, .008, '#6e3828', k=.01)
    a = arm(R, 'armF', (-.40, 0, 1.02), (-.60, .04, .82), (-.60, -.22, .74), .135, c, st, '#c89070', g, mat=METAL, kw=M, hs=1.5); a.ball((-.42, 0, 1.08), (.19, .19, .14), shade(c, 1.12), k=.01, **M); [a.limb((-.42 + q, 0, 1.18), (-.46 + q * 1.8, 0, 1.36), .04, .003, st, **M) for q in (-.09, .05)]
    w = R.part('weapon', 'armF', (-.60, -.30, .73), METAL, res=190); w.limb((-.60, -.34, .50), (-.60, .02, 1.42), .03, .03, '#5a3a28', k=.004)
    for s_ in (-1, 1): w.ball((-.60, .0 + s_ * .17, 1.36 - s_ * .06), (.022, .15, .21), '#a8a8bc', k=.01, **STEEL); w.ball((-.60, .0 + s_ * .02, 1.60), .10, st, op='cut', k=.01)
    w.ball((-.60, .0, 1.36), .06, g, **GOLD); R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]; R.move('torso', 'sy', .02, .4).move('head', 'rot', .05, .3).move('armF', 'rot', .05, .4).move('armB', 'rot', -.04, .4); return R


def armour(name, size, s, K, c, g, eyes, cape, helm, weapon='great', az=.66, moss=None, trim2=None, wcol='#b8bccc', wglow=0.):
    """a towering knight (not the jointed doll): layered plates, tattered cape, helm of its own"""
    R = Rig(name, size, s, az=az); R.K = K; d = shade(c, .7); M = dict(metal=.55, rough=.32); lt = shade(c, 1.22)
    cp = R.part('cape', 'torso', (0, .14, 1.5), bend=True); cp.ball((0, .12, 1.5), .02, cape); R.extra('cape', cloth([(-.30, .08, 1.54), (0, .20, 1.58), (.30, .08, 1.54)], [(-.62, .60, .12), (-.1, .92, .14), (.50, .62, .10)], cape, g if not moss else None, shade(cape, .75), folds=5, depth=.05, torn=.45, tn=9, bulge=.06, seed=7)); R.move('cape', 'bend', .13, .28)
    ab = arm(R, 'armB', (.30, 0, 1.46), (.46, -.05, 1.18), (.42, -.30, 1.10), .105, d, d, d, g, mat=METAL, kw=M, glove=d, hs=1.3); ab.ball((.33, 0, 1.54), (.19, .19, .15), d, k=.01, **M)
    legs(R, .14, .96, c, lt, .50, .12, kw=M, step=.10, spread=.04)
    for nm, sg in (('legB', 1), ('legF', -1)): q = next(p for p in R.parts if p['name'] == nm)['clay']; q.ball((sg * .18, -.10 * sg * .7 - .10, .52), (.09, .07, .10), g if sg < 0 else shade(g, .7), k=.01, **GOLD); q.limb((sg * .18, -.10 * sg * .7 - .13, .56), (sg * .18, -.10 * sg * .7 - .19, .68), .04, .004, g if sg < 0 else shade(g, .7), **GOLD)
    t = R.part('torso', None, (0, 0, .95), METAL, res=150); t.ball((0, 0, 1.06), (.19, .15, .14), d, k=.05, **M); t.ball((0, -.03, 1.33), (.29, .215, .23), c, k=.08, **M)
    for sg in (-1, 1): t.ball((sg * .12, -.17, 1.40), (.13, .08, .13), lt, k=.03, **M); t.box((sg * .13, -.10, .84), (.11, .05, .16), c, r=.03, k=.01, rot=(.25, 0, -sg * .2), **M); t.box((sg * .21, .02, .84), (.05, .13, .16), d, r=.03, k=.01, rot=(0, -sg * .2, 0), **M)
    t.limb((0, -.235, 1.16), (0, -.255, 1.5), .014, .018, g, k=.01, **GOLD); t.torus((0, 0, 1.02), .195, .03, '#3a2430', sy=.82); t.torus((0, 0, 1.56), .125, .03, g, **GOLD)
    if trim2: t.ball((0, -.255, 1.36), (.05, .02, .06), trim2, glow=.8, k=.004)
    h = R.part('head', 'torso', (0, 0, 1.58), METAL, res=160); helm(h, c, g, eyes, M, lt, d)
    a = arm(R, 'armF', (-.30, 0, 1.46), (-.48, .02, 1.20), (-.48, -.24, 1.08), .11, c, lt, c, g, mat=METAL, kw=M, glove=d, hs=1.3); a.ball((-.33, 0, 1.55), (.21, .21, .165), lt, k=.01, **M); a.ball((-.37, 0, 1.44), (.17, .18, .12), c, k=.01, **M); a.torus((-.35, 0, 1.48), .19, .018, g, rot=(0, .5, 0), **GOLD); a.limb((-.40, 0, 1.66), (-.52, .06, 1.92), .055, .004, lt, k=.02, **M); a.limb((-.30, .04, 1.68), (-.34, .10, 1.86), .04, .004, lt, k=.02, **M)
    w = R.part('weapon', 'armF', (-.48, -.32, 1.07), METAL, res=220)
    if weapon == 'great': blade(w, (-.48, -.32, 1.07), (-.50, .30, 2.28), .085, wcol, wglow, g, .24, fuller=trim2)
    else:  # a morning star
        w.limb((-.48, -.40, .88), (-.48, .10, 1.82), .028, .03, '#4a3038', k=.004); w.ball((-.48, .16, 1.94), .15, wcol, **M)
        for i in range(14): u = i * 2.4; e = math.asin(-1 + (i + .5) / 7); D = V(math.cos(u) * math.cos(e), math.sin(u) * math.cos(e), math.sin(e)); w.limb(V(-.48, .16, 1.94) + D * .13, V(-.48, .16, 1.94) + D * .26, .04, .003, lt, **M)
    R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    if moss:
        R.extra('torso', tuft(t, 350, .055, moss, 1, up=.45, zmin=1.35, spread=.7)); R.extra('armF', tuft(a, 420, .055, moss, 2, up=.5, zmin=1.45, spread=.7)); R.extra('head', tuft(h, 160, .05, moss, 3, up=.6, spread=.7))
    R.move('torso', 'sy', .014, .28).move('head', 'rot', .03, .22).move('armF', 'rot', .035, .28).move('armB', 'rot', -.04, .28, .1); return R


def stag_helm(h, c, g, eyes, M, lt, d):
    h.ball((0, 0, 1.80), (.17, .18, .19), c, k=.03, **M); h.limb((0, -.08, 1.74), (0, -.24, 1.62), .12, .045, lt, k=.05, **M); h.box((0, -.17, 1.80), (.13, .05, .014), '#08060c', r=.005, op='cut', k=.004); h.ball((0, -.09, 1.80), (.13, .08, .03), '#08060c', k=.003)
    for sg in (-1, 1):
        h.ball((sg * .062, -.165, 1.80), (.028, .012, .012), eyes, glow=1., k=.002, rot=(0, sg * .25, 0)); h.bend([(sg * .13, 0, 1.90), (sg * .30, .04, 2.06), (sg * .36, .0, 2.30)], [.050, .040, .006], '#3a3040', k=.02, rough=.5)
        for p, q in (((.20, .02, 1.96), (.20, -.12, 2.14)), ((.30, .04, 2.06), (.48, -.02, 2.16)), ((.34, .03, 2.16), (.28, -.10, 2.34))): h.limb((sg * p[0], p[1], p[2]), (sg * q[0], q[1], q[2]), .032, .004, '#3a3040', k=.01, rough=.5)
    h.torus((0, 0, 1.90), .165, .016, g, **GOLD); h.limb((0, -.15, 1.92), (0, -.22, 1.68), .012, .012, g, k=.006, **GOLD)


def barrow_helm(h, c, g, eyes, M, lt, d):
    h.ball((0, 0, 1.78), (.17, .18, .18), c, k=.03, **M); h.box((0, -.04, 1.68), (.14, .14, .09), c, r=.05, k=.03, **M)
    h.box((0, -.17, 1.785), (.12, .06, .030), '#0a0a08', r=.01, op='cut', k=.004); h.box((0, -.17, 1.70), (.022, .06, .08), '#0a0a08', r=.006, op='cut', k=.004); h.ball((0, -.07, 1.74), (.125, .08, .10), '#0c0e0c', k=.003)
    for sg in (-1, 1): h.ball((sg * .055, -.150, 1.785), .020, eyes, glow=1., k=.003)
    h.torus((0, 0, 1.88), .172, .022, g, **GOLD)
    for i in range(7): q = i * .898; h.limb((math.sin(q) * .17, -math.cos(q) * .175, 1.88), (math.sin(q) * .20, -math.cos(q) * .205, [2.06, 2.0][i % 2] if i != 2 else 1.93), .032, .008, g, k=.006, **GOLD)


@art(0x3a2a5a)
def grimmald(): return armour('grimmald', 3.0, 180, 1.26, '#3c3258', '#a88a50', '#ff4a60', '#5a1c38', stag_helm, 'great', trim2='#ff4a60', wcol='#8a84b0', wglow=.08)
@art(0x9a8a5a)
def warden(): return armour('warden', 2.7, 195, 1.20, '#8a7c58', '#c8a048', '#80ffc0', '#4a5a4a', barrow_helm, 'star', moss=['#5a8a3a', '#7aa84a', '#3a6a3a'], wcol='#7a7468')


@art(0x8a90a8)
def dustmaid():  # a dust sheet with a maid's cap and a feather duster
    R = Rig('dustmaid', 1.7, 250, az=.5); c = '#a4a8c0'; ap = '#c8ccdc'
    for i, x in enumerate((-.22, .02, .24)): m = R.part(f'tatter{i}', 'sheet', (x, .05, .3), CLOTH, bend=True, post=fade(.85)); m.bend([(x, .05, .35), (x + .03, .08, .18), (x - .05, .14, .06), (x + .03, .22, .0)], [.17, .14, .09, .01], shade(c, .72 + .08 * i), k=.05); R.move(f'tatter{i}', 'bend', .3, .4 + .05 * i, .3 * i)
    ab = R.part('armB', 'sheet', (.18, 0, .98), CLOTH); ab.bend([(.18, 0, .98), (.38, -.05, .92), (.46, -.18, 1.0)], [.10, .09, .035], shade(c, .8))
    s = R.part('sheet', None, (0, 0, .3), CLOTH, res=140); s.skirt(.20, 1.10, .38, .16, c, folds=9, depth=.045, sy=.85); s.ball((0, 0, 1.18), (.21, .20, .23), c, k=.08); s.ball((0, -.02, .98), (.21, .16, .12), c, k=.06)
    s.fn(lambda p: np.maximum(np.maximum(np.abs(np.sqrt(p[..., 0] ** 2 + (p[..., 1] / .85) ** 2) - (.40 - (p[..., 2] - .2) * .235)) - .02, np.abs(p[..., 0]) - .17), np.maximum(np.maximum(.30 - p[..., 2], p[..., 2] - .86), p[..., 1])) * .8, (-.2, -.45, .28), (.2, 0, .88), ap, k=.01); s.torus((0, 0, .86), .235, .022, ap, sy=.85)
    f = R.part('face', 'sheet', (0, -.18, 1.2))
    for sg in (-1, 1): f.ball((sg * .075, -.190, 1.20), (.034, .025, .050), '#1c1c34', k=.006); f.ball((sg * .075, -.212, 1.19), .012, '#a0c8ff', glow=1., k=.002)
    f.ball((0, -.205, 1.09), (.026, .02, .034), '#1c1c34', k=.006)
    cp = R.part('cap', 'sheet', (0, 0, 1.35), CLOTH, res=130); cp.ball((0, .02, 1.40), (.17, .165, .10), '#d8dae6', k=.03)
    for i in range(16): a = i * .3927; cp.ball((math.cos(a) * .20, .01 + math.sin(a) * .19, 1.35 + .012 * (i % 2)), (.05, .05, .034), '#e4e6f0', k=.02)
    cp.torus((0, .01, 1.37), .185, .013, '#6a70a0', k=.004); cp.bend([(.02, .19, 1.37), (.08, .28, 1.28), (.05, .32, 1.14)], [.02, .03, .01], '#6a70a0'); R.move('cap', 'rot', .05, .5)
    a = R.part('armF', 'sheet', (-.18, 0, .98), CLOTH); a.bend([(-.18, 0, .98), (-.38, -.05, .90), (-.42, -.20, .98)], [.10, .09, .04], shade(c, 1.1)); a.limb((-.42, -.24, .86), (-.44, -.18, 1.22), .016, .016, '#6a4634', k=.004)
    R.extra('armF', feathers([((-.44, -.18, 1.20), (math.cos(i * 2.4) * .6, math.sin(i * 2.4) * .6, .5 + .12 * (i % 5)), .24, .032, ['#7a6a8a', '#a894b0', '#5a4c6a'][i % 3]) for i in range(24)]))
    d = R.part('motes', None, (0, 0, .8), post=fade(.7)); rng = np.random.default_rng(3)
    for i in range(14): d.ball((rng.uniform(-.6, .6), -.2, rng.uniform(.1, 1.5)), rng.uniform(.006, .014), '#e0e0f0', glow=.5, k=.002)
    R.move('motes', 'y', .07, .2).move('root', 'y', .04, .4).move('armF', 'rot', .22, .9).move('armB', 'rot', .08, .4).move('sheet', 'sx', .025, .4); return R


def silver(key):
    """a hero cast in silver, from the heroes' own battle figures"""
    S, Vw = pickle.load(open(f'/tmp/people-cache/heroes-{key}.pkl', 'rb')); v = Vw['side']; out = {}; name = 'silver' + key; K = 1.55
    for p in v['parts']:
        q = S[p['sprite']]; L = np.clip(q.c[..., :3] @ np.array([.3, .55, .15], np.float32), 0, 1); nx, ny, nz = q.n[..., 0], q.n[..., 1], q.n[..., 2]
        # polished metal: bands of light by the way the surface faces, over the figure's own drawing
        band = .5 + .5 * np.sin((ny * 2.1 + nx * .8) * 3.0 + .9); lum = np.clip(.24 + .46 * L + .34 * band * (.35 + .65 * L) + .30 * np.clip(-nx * .6 + ny * .7, 0, 1) ** 3, 0, .97)
        lo, mid, hi = (rgb(x) for x in ('#2c3048', '#929db4', '#f2f4f8')); t = lum[..., None]
        m = np.where(t < .5, lo + (mid - lo) * t * 2, mid + (hi - mid) * (t - .5) * 2); m = m * .95 + q.c[..., :3] * .05
        k = f'{name}/battle/' + p['sprite'].split('/')[-1]; g = q.g.copy()
        if p['name'] == 'head':  # cold light where the eyes were
            yy, xx = np.mgrid[0:L.shape[0], 0:L.shape[1]]; g = np.maximum(g, .0)
        out[k] = Picture(np.dstack([m.astype(np.float32), q.c[..., 3]]), q.n, np.maximum(g, .10 * (lum > .8)), q.ax, q.ay, q.s / K)
    parts = [{**p, 'sprite': f'{name}/battle/' + p['sprite'].split('/')[-1], 'px': round(p['px'] * K, 3), 'py': round(p['py'] * K, 3)} for p in v['parts']]; nm = [p['name'] for p in parts]
    idle = [{'part': 'torso', 'kind': 'sy', 'amp': .014, 'hz': .32, 'ph': 0}, {'part': 'head', 'kind': 'rot', 'amp': .03, 'hz': .25, 'ph': 0}, {'part': 'armF', 'kind': 'rot', 'amp': .06, 'hz': .32, 'ph': 0}, {'part': 'armB', 'kind': 'rot', 'amp': -.05, 'hz': .32, 'ph': .2}] + [{'part': p, 'kind': 'bend', 'amp': a, 'hz': .4, 'ph': .1} for p, a in (('cape', .12), ('hair', .10), ('robe', .05)) if p in nm]
    return out, {'parts': parts, 'idle': idle, 'size': 2.4}


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'silver':
        for k in ('kael', 'lyra', 'tobin', 'vex'):
            S, v = silver(k); pickle.dump((S, v, 0xb8d0e8), open(f'{CACHE}/silver{k}.pkl', 'wb')); save('silver' + k, S, v, 'silver' + k)
        sys.exit()
    main()
