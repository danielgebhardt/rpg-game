"""Later chapters: beasts, constructs, spirits."""
from mon_lib import *
import monsters as M1


@art(0x8a8a9a)
def wolf():
    R = Rig('wolf', 1.5, az=1.1)
    c = '#7c7f9c'; lt = '#c8c8d4'; dk = shade(c, .75)
    cols = [c, shade(c, 1.2), shade(c, .8)]
    t = R.part('tail', 'body', (0, .55, .82), FUR, bend=True); t.bend([(0, .52, .82), (0, .75, .85), (0, .98, .72), (0, 1.12, .6)], [.06, .1, .09, .02], c)
    R.extra('tail', fur(t, 900, .14, cols, 1, (0, 1, -.3)))
    for sg, nm in ((1, 'legBB'), (1, 'armB')):
        y = .42 if nm == 'legBB' else -.3
        l = R.part(nm, 'body', (sg * .13, y, .7), FUR)
        if nm == 'legBB': l.ball((.13, .42, .62), (.1, .17, .2), dk); l.limb((.13, .47, .5), (.13, .56, .28), .075, .045, dk); l.limb((.13, .56, .28), (.13, .48, .05), .045, .04, dk); l.ball((.13, .43, .04), (.055, .09, .04), dk)
        else: l.limb((.13, -.28, .72), (.13, -.27, .36), .1, .055, dk); l.limb((.13, -.27, .36), (.13, -.31, .05), .05, .042, dk); l.ball((.13, -.36, .04), (.055, .09, .04), dk)
    b = R.part('body', None, (0, .1, .3), FUR, res=120)
    b.ball((0, .34, .76), (.19, .3, .21), c, k=.1); b.ball((0, -.18, .78), (.22, .34, .28), c, k=.12); b.ball((0, .1, .66), (.16, .3, .14), lt, k=.12); b.limb((0, -.3, .85), (0, -.55, 1.08), .2, .15, c, k=.1)
    R.extra('body', fur(b, 4200, .13, cols + [lt], 2, (0, 1, -.35)))
    mn = R.part('mane', 'body', (0, -.3, .95), FUR); mn.ball((0, -.38, .95), (.21, .24, .25), c)
    R.extra('mane', fur(mn, 2200, .2, [lt, shade(c, 1.3), c, dk], 3, (0, 1, -.1), spread=.45))
    for nm in ('legF', 'armF'):
        l = R.part(nm, 'body', (-.14, .42 if nm == 'legF' else -.3, .7), FUR)
        if nm == 'legF': l.ball((-.15, .4, .62), (.11, .18, .21), c); l.limb((-.15, .48, .5), (-.15, .58, .28), .08, .048, c); l.limb((-.15, .58, .28), (-.15, .5, .05), .048, .042, lt); l.ball((-.15, .44, .04), (.06, .1, .04), lt)
        else: l.limb((-.15, -.28, .74), (-.15, -.29, .36), .11, .06, c); l.limb((-.15, -.29, .36), (-.15, -.33, .05), .054, .045, lt); l.ball((-.15, -.39, .04), (.06, .1, .04), lt)
        R.extra(nm, fur(l, 700, .09, cols, 4, (0, .7, -1), where=lambda p: p[:, 2] > .35))
    j = R.part('jaw', 'head', (0, -.62, 1.08), HIDE); j.limb((0, -.6, 1.04), (0, -.92, .96), .07, .04, lt, flat=(2, .6)); j.limb((0, -.62, 1.065), (0, -.88, .995), .045, .03, '#b04050', k=.01, flat=(2, .5)); teeth(j, [(-.035, -.9, .98), (.035, -.9, .98)], .014, down=False, h=4)
    h = R.part('head', 'body', (0, -.45, 1.05), FUR)
    h.ball((0, -.58, 1.16), (.16, .18, .15), c, k=.06); h.limb((0, -.66, 1.13), (0, -.96, 1.05), .1, .055, lt, k=.06); h.ball((0, -1.0, 1.075), (.035, .03, .028), '#1a1620', k=.01, rough=.2)
    for sg in (-1, 1): h.limb((sg * .1, -.52, 1.25), (sg * .14, -.46, 1.47), .065, .008, c, k=.03, flat=(1, .5)); h.limb((sg * .1, -.56, 1.27), (sg * .135, -.5, 1.41), .032, .005, '#c08a8a', k=.008, flat=(1, .5)); h.ball((sg * .13, -.55, 1.06), (.07, .1, .09), lt, k=.05)
    teeth(h, [(-.045, -.92, 1.02), (.045, -.92, 1.02), (-.055, -.84, 1.03)], .016, h=4)
    R.extra('head', fur(h, 1200, .09, cols + [lt], 5, (0, 1, .1), where=lambda p: p[:, 1] > -.72))
    f = R.part('face', 'head', (0, -.7, 1.2))
    for sg in (-1, 1): eye(f, (sg * .085, -.71, 1.195), .034, '#ffc040', '#ffc040', (sg * .55, -1, .1), glow=.8, pr=.4); f.limb((sg * .13, -.67, 1.25), (sg * .05, -.76, 1.215), .02, .014, dk, k=.004)
    R.move('tail', 'bend', .3, .5).move('head', 'rot', .05, .4).move('jaw', 'rot', .05, .8).move('mane', 'sx', .03, .8).move('body', 'y', .012, .8)
    return R


@art(0xe0a0f0)
def pixie():
    R = Rig('pixie', 1.35, az=.6)
    c = '#c86ae0'; lt = '#f8d8ff'; sk = '#f4d8d8'
    for sg, nm in ((1, 'wingB'), (-1, 'wingF')):
        w = R.part(nm, 'torso', (sg * .04, .06, .82), post=fade(.92))
        rng = np.random.default_rng(3)
        def wing(sg=sg):
            out = []
            for (cx, cz, rx, rz, tilt, col) in ((.42, 1.08, .4, .24, .6, c), (.34, .66, .28, .19, -.6, shade(c, .85))):
                T = np.linspace(0, 6.283, 40, endpoint=False); V = [(sg * cx, .1, cz)]; C = [lin(rgb('#fff0c0'))]
                for ring, col2 in ((.35, '#ffe8b0'), (.72, lt), (.92, col), (1., shade(col, .55))):
                    for t in T:
                        r = ring * (1 + .06 * math.sin(6 * t)); x, z = math.cos(t) * rx * r, math.sin(t) * rz * r
                        V.append((sg * (cx + x * math.cos(tilt) - z * math.sin(tilt)), .1 + .06 * ring, cz + x * math.sin(tilt) + z * math.cos(tilt))); C.append(lin(rgb(col2)))
                F = [(0, 1 + i, 1 + (i + 1) % 40) for i in range(40)]
                for q in range(3): F += [(1 + q * 40 + i, 1 + (q + 1) * 40 + i, 1 + (q + 1) * 40 + (i + 1) % 40, 1 + q * 40 + (i + 1) % 40) for i in range(40)]
                out.append(add_mesh('w', V, F, np.array(C), .5, .12, 0, leaf_mat()))
            m = Clay(); m.ball((sg * .56, .08, 1.18), (.075, .02, .075), '#5a2a7a', k=.004); m.ball((sg * .57, .06, 1.19), (.035, .02, .035), '#ffe070', k=.004, glow=.4); m.ball((sg * .42, .08, .56), (.045, .02, .045), '#5a2a7a', k=.004)
            return out + [add_clay('spot', m, 90)]
        R.extra(nm, wing); w.limb((sg * .05, .07, .85), (sg * .12, .08, .9), .015, .01, '#7a4a8a')
    l = R.part('legs', 'torso', (0, 0, .6)); 
    for sg in (-1, 1): l.bend([(sg * .04, 0, .62), (sg * .06, -.02, .42), (sg * .05, .06, .24)], [.045, .032, .012], sk)
    d = R.part('dress', 'torso', (0, 0, .74), CLOTH)
    def petals():
        rng = np.random.default_rng(1); N = 26; a = np.linspace(0, 6.283 * 2, N); P = np.stack([np.cos(a) * .07, np.sin(a) * .06, .74 - np.linspace(0, .05, N)], 1)
        rows = [(P[i], (math.cos(a[i]) * .55, math.sin(a[i]) * .5, -1), .26, .055, [c, lt, shade(c, 1.2), '#f0a0d0'][i % 4]) for i in range(N)]
        return feathers(rows)()
    d.ball((0, 0, .7), (.1, .085, .08), c); R.extra('dress', petals)
    ab = R.part('armB', 'torso', (.07, 0, .9)); ab.bend([(.07, 0, .9), (.18, -.05, .82), (.22, -.16, .9)], [.028, .024, .02], shade(sk, .9))
    b = R.part('torso', None, (0, 0, .75)); b.ball((0, 0, .82), (.075, .06, .11), c, k=.03); b.ball((0, 0, .92), (.08, .05, .04), lt, k=.03); b.limb((0, 0, .92), (0, 0, 1.), .03, .03, sk)
    h = R.part('head', 'torso', (0, 0, .97)); h.ball((0, -.02, 1.1), (.135, .13, .135), sk, k=.03)
    for sg in (-1, 1): h.limb((sg * .12, 0, 1.1), (sg * .24, .04, 1.17), .03, .004, sk, flat=(1, .5)); h.bend([(sg * .04, -.05, 1.24), (sg * .1, -.12, 1.38), (sg * .2, -.16, 1.44)], [.012, .009, .008], '#6a3a7a'); h.ball((sg * .2, -.16, 1.44), .022, '#ffe070', glow=.8)
    hr = R.part('hair', 'head', (0, .02, 1.18), FUR, bend=True); hr.ball((0, .03, 1.15), (.15, .14, .13), '#f8f0ff', k=.03); hr.bend([(0, .12, 1.15), (.02, .22, 1.0), (0, .26, .82)], [.1, .08, .015], '#e8d8ff'); hr.bend([(-.1, -.06, 1.2), (-.03, -.13, 1.21), (.09, -.1, 1.19)], [.05, .045, .03], '#f8f0ff')
    R.parts.insert(-2, R.parts.pop())
    f = R.part('face', 'head', (0, -.13, 1.1))
    for sg in (-1, 1): f.ball((sg * .055, -.142, 1.095), (.028, .012, .04), '#3a1a5a', k=.003, rough=.1); f.ball((sg * .055 - .008, -.156, 1.112), .009, '#ffffff', k=.002, glow=.9); f.ball((sg * .09, -.122, 1.055), (.022, .01, .014), '#ff9ab0', k=.004)
    f.bend([(-.02, -.148, 1.04), (0, -.151, 1.034), (.02, -.148, 1.04)], [.005, .006, .005], '#a03a5a', k=.002)
    af = R.part('armF', 'torso', (-.07, 0, .9)); af.bend([(-.07, 0, .9), (-.18, -.02, .8), (-.25, -.08, .9)], [.03, .025, .02], sk); af.ball((-.27, -.1, .97), .05, '#ffe890', glow=1., k=.003)
    R.move('wingB', 'sx', .22, 2.2).move('wingF', 'sx', .22, 2.2).move('root', 'y', .06, .5).move('dress', 'rot', .06, .5, .2).move('legs', 'rot', .1, .5, .4).move('hair', 'bend', .15, .5).move('armF', 'rot', .12, .5)
    return R


@art(0x8ad8ff)
def wisp(name='wisp', c='#8ad8ff', body='#ffffff', eyes='#14305a', extra=None):
    R = Rig(name, 1.1, az=.3)
    dark = body != '#ffffff'; rng = np.random.default_rng(1)
    for i, (sg, a) in enumerate(((-1, .7), (1, .75), (0, .9))):
        t = R.part(f'tail{i}', 'core', (0, .05, .6), GEL, bend=True, post=fade(a * .8))
        t.bend([(sg * .1, .05, .6), (sg * .24, .08, .82), (sg * .16, .06, 1.02), (sg * .28 , .05, 1.2 + .1 * (sg == 0))], [.17, .12, .07, .008], mix(c, '#4060ff' if name == 'wisp' else shade(c, .6), .3 * abs(sg)), k=.05, glow=.55 if not dark else .15)
    b = R.part('core', None, (0, 0, .5), GEL, post=gelly(.8, .97)); b.ball((0, 0, .5), (.3, .29, .31), c, k=.05, glow=.5 if not dark else .1); b.ball((0, 0, .66), (.24, .22, .22), shade(c, 1.2), k=.12, glow=.5 if not dark else .1); b.ball((0, -.18, .5), (.2, .16, .2), body, op='paint', k=.25, glow=1. if not dark else .1)
    f = R.part('face', 'core', (0, -.27, .5))
    for sg in (-1, 1): f.ball((sg * .1, -.272, .54), (.035, .02, .06), eyes, k=.003, rough=.1, glow=1. if dark else 0)
    f.ball((0, -.29, .42), (.03, .015, .024), '#14305a', k=.003)
    if extra: extra(R)
    s = R.part('sparks', None, (0, 0, .5))
    for i in range(14):
        a = i / 14 * 6.283; r = rng.uniform(.4, .6); s.ball((math.cos(a) * r, -.1, .55 + math.sin(a) * r * .9), rng.uniform(.01, .026), mix(c, '#ffffff', .6), glow=1., k=.002)
    for i in range(3): R.move(f'tail{i}', 'bend', .3, .7 + i * .13, i * .3)
    R.move('core', 'sx', .04, .8).move('core', 'sy', .05, .8, .25).move('root', 'y', .07, .35).move('sparks', 'rot', .5, .07).move('sparks', 'y', .03, .3)
    return R


@art(0x6a5a9a)
def wraith():
    return ghost('wraith', '#6a5a9a')


def ghost(name, c, size=1.7, eyes='#a0f0ff', K=1., extra=None, hands='#c8c8e8'):
    R = Rig(name, size, 256 if K <= 1.2 else 190, az=.5); R.K = K
    for i, (x, sw) in enumerate(((.2, 1), (-.22, -1), (0, .4))):
        t = R.part(f'tatter{i}', 'robe', (x, .05, .55), CLOTH, bend=True, post=fade(.85)); t.bend([(x, .05, .6), (x + sw * .08, .1, .36), (x + sw * .05, .16, .14), (x + sw * .16, .2, -.02)], [.2, .15, .09, .01], shade(c, .6 + .12 * i), k=.05)
    ab = R.part('armB', 'robe', (.22, 0, 1.12), CLOTH); ab.bend([(.22, 0, 1.12), (.42, -.12, 1.0), (.5, -.32, 1.1)], [.1, .11, .14], shade(c, .75)); ab.ball((.51, -.4, 1.14), .11, '#0c0814', k=.02)
    for k in range(4): ab.bend([(.5 + (k - 1.5) * .03, -.36, 1.12), (.52 + (k - 1.5) * .06, -.48, 1.2), (.5 + (k - 1.5) * .07, -.58, 1.14)], [.022, .016, .004], hands, k=.008)
    b = R.part('robe', None, (0, 0, .4), CLOTH, res=130)
    b.skirt(.3, 1.2, .34, .2, c, folds=9, depth=.035, sy=.8, k=.05); b.ball((0, 0, 1.1), (.27, .19, .16), c, k=.08); b.ball((0, .0, .35), (.4, .34, .2), shade(c, .55), op='paint', k=.25)
    b.bend([(-.2, -.12, 1.12), (0, -.2, 1.02), (.2, -.12, 1.12)], [.02, .024, .02], '#d8b050', k=.006, metal=.8, rough=.3); b.ball((0, -.215, 1.01), .04, eyes, glow=.8, k=.004)
    h = R.part('head', 'robe', (0, 0, 1.2), CLOTH); h.ball((0, .02, 1.38), (.21, .21, .24), c, k=.06); h.limb((0, .1, 1.52), (0, .26, 1.6), .1, .02, c, k=.08); h.ball((0, -.18, 1.35), (.145, .14, .18), c, op='cut', k=.03); h.ball((0, -.06, 1.35), (.15, .1, .18), '#0a0612', k=.004)
    h.torus((0, -.13, 1.35), .15, .02, shade(c, 1.3), rot=(1.57, 0, 0), k=.02, sy=1.2)
    f = R.part('eyes', 'head', (0, -.15, 1.38))
    for sg in (-1, 1): f.ball((sg * .06, -.165, 1.38), (.032, .014, .018), eyes, glow=1., k=.003, rot=(0, sg * .35, 0))
    af = R.part('armF', 'robe', (-.22, 0, 1.12), CLOTH); af.bend([(-.22, 0, 1.12), (-.42, -.14, .98), (-.42, -.38, 1.02)], [.11, .12, .15], shade(c, 1.05)); af.ball((-.42, -.47, 1.04), .115, '#0c0814', k=.02)
    for k in range(4): af.bend([(-.42 + (k - 1.5) * .035, -.42, 1.03), (-.42 + (k - 1.5) * .07, -.56, 1.1), (-.42 + (k - 1.5) * .08, -.67, 1.02)], [.024, .018, .004], hands, k=.008)
    if extra: extra(R)
    for i in range(3): R.move(f'tatter{i}', 'bend', .3, .4 + .07 * i, i * .33)
    R.move('root', 'y', .06, .3).move('armF', 'rot', .1, .3).move('armB', 'rot', .1, .3, .3).move('head', 'rot', .04, .22).move('robe', 'sx', .02, .4)
    return R


@art(0x7a6a64)
def golem():
    return golem_('golem', '#8a7466')


def golem_(name, c, K=1., size=2.1, glow='#ffa040', moss=None, mat=STONE, r=.07, rough=.95, metal=0, gl=.8):
    R = Rig(name, size, 220 if K <= 1.2 else 180, az=.55); R.K = K
    d = shade(c, .75); rng = np.random.default_rng(3); kw = dict(rough=rough, metal=metal)
    def rock(m, p, h, col, rot=None): m.box(p, h, col, r=r, k=.03, rot=rot or tuple(rng.uniform(-.2, .2, 3)), **kw)
    ab = R.part('armB', 'torso', (.5, 0, 1.45), mat, bump=.008); rock(ab, (.58, 0, 1.3), (.17, .17, .24), d); rock(ab, (.66, -.12, .9), (.15, .16, .22), d); rock(ab, (.68, -.22, .56), (.22, .22, .2), d)
    lb = R.part('legB', None, (.24, 0, .55), mat, bump=.008); rock(lb, (.25, 0, .5), (.17, .17, .18), d); rock(lb, (.27, -.06, .16), (.21, .26, .16), d)
    lf = R.part('legF', None, (-.24, 0, .55), mat, bump=.008); rock(lf, (-.25, 0, .5), (.18, .18, .19), c); rock(lf, (-.28, -.08, .16), (.22, .28, .16), c)
    b = R.part('torso', None, (0, 0, .6), mat, res=130, bump=.01)
    rock(b, (0, 0, .78), (.28, .22, .16), d); rock(b, (0, .02, 1.25), (.5, .33, .36), c, (.12, 0, .05)); rock(b, (-.32, .06, 1.58), (.24, .24, .16), shade(c, 1.12)); rock(b, (.32, .06, 1.56), (.24, .24, .17), c); rock(b, (0, .2, 1.55), (.3, .2, .18), shade(c, 1.1))
    b.ball((0, -.33, 1.24), .13, '#2a1a1a', op='cut', k=.03); inlay(b, (0, -.27, 1.24), .1, glow, gl)
    for a in range(5):
        t = a / 5 * 6.283 + .3; p = [(math.cos(t) * q, -.345 + abs(q - .13) * .05, 1.24 + math.sin(t) * q * .9) for q in (.13, .2, .29)]; p[1] = (p[1][0] + .02, p[1][1], p[1][2] + .02); b.bend(p, [.016, .012, .004], glow, glow=gl, k=.004)
    h = R.part('head', 'torso', (0, -.1, 1.6), mat, bump=.006); rock(h, (0, -.2, 1.72), (.2, .19, .18), shade(c, 1.1), (.1, 0, 0)); h.box((0, -.37, 1.8), (.19, .06, .05), d, r=.03, k=.03, **kw); h.box((0, -.36, 1.62), (.15, .05, .06), d, r=.03, k=.03, **kw)
    for sg in (-1, 1): h.ball((sg * .085, -.385, 1.725), (.045, .03, .024), glow, glow=1., k=.004)
    af = R.part('armF', 'torso', (-.5, 0, 1.45), mat, bump=.008); rock(af, (-.6, 0, 1.3), (.19, .19, .25), c); rock(af, (-.68, -.14, .88), (.16, .17, .22), shade(c, .92)); rock(af, (-.68, -.28, .54), (.25, .25, .22), shade(c, 1.08))
    for k in range(3): rock(af, (-.68 + (k - 1) * .15, -.48, .48), (.065, .08, .12), c)
    if moss: R.extra('torso', tuft(b, 1400, .07, moss, 1, up=.5, zmin=1.3, spread=.7)); R.extra('head', tuft(h, 300, .06, moss, 2, up=.6, spread=.7)); R.extra('armF', tuft(af, 400, .06, moss, 2, up=.7, zmin=1.3, spread=.7))
    R.move('torso', 'y', .015, .3).move('armF', 'rot', .05, .3).move('armB', 'rot', -.05, .3).move('head', 'rot', .03, .2)
    return R


@art(0x8a5aa8)
def eye_():
    R = Rig('eye', 1.35, az=.45)
    c = '#8a5aa8'
    for i, (x, z, a) in enumerate(((.3, .5, .5), (-.3, .48, -.5), (.12, .4, .2), (-.12, .4, -.15), (0, .42, 0))):
        t = R.part(f'tent{i}', 'body', (x * .8, .1, .55), HIDE, bend=True); cc = shade(c, .65 + .08 * i)
        t.bend([(x * .8, .1, .6), (x * 1.1 + a * .1, .1, .38), (x * 1.0 + a * .25, .06, .18), (x * 1.3 + a * .4, 0, .04)], [.09, .07, .045, .008], cc)
        for q in range(4): t.ball((x * (.95 + .08 * q) + a * .06 * q, -.0, .5 - q * .11), .022 - q * .003, '#f0b0d0', k=.01)
    for i, x in enumerate((-.32, -.12, .12, .32)):
        s = R.part(f'stalk{i}', 'body', (x * .7, .05, 1.1), HIDE); p = (x * 1.35, 0, 1.42 - abs(x) * .4); s.bend([(x * .7, .05, 1.08), (x * 1.2, .06, 1.25 - abs(x) * .2), p], [.045, .03, .026], shade(c, .85)); eye(s, p, .06, '#f0c040', '#fff0e0', (x * .8, -1, .1), glow=.4)
    b = R.part('body', None, (0, 0, .8), HIDE, res=130, bump=.006); b.ball((0, .02, .84), (.42, .4, .4), c, k=.05)
    rng = np.random.default_rng(3)
    for i in range(18):
        a = rng.uniform(-3.1, 0); e = rng.uniform(-.9, 1.1); b.ball((math.cos(a) * math.cos(e) * .41, math.sin(a) * math.cos(e) * .39 + .02, .84 + math.sin(e) * .4), rng.uniform(.03, .06), shade(c, 1.2), k=.03)
    b.ball((0, -.36, .84), (.29, .2, .27), c, op='cut', k=.04); b.torus((0, -.29, .84), .28, .045, shade(c, .8), rot=(1.57, 0, 0), k=.04)
    f = R.part('eyeball', 'body', (0, -.2, .84)); eye(f, (0, -.17, .84), .26, '#f0a030', '#f8ece0', (-.1, -1, 0), slit=True, glow=.6)
    for i in range(9):
        a = i / 9 * 6.283 + .2; f.bend([(math.cos(a) * .22, -.29, .84 + math.sin(a) * .22), (math.cos(a + .15) * .17, -.36, .84 + math.sin(a + .15) * .17)], [.007, .003], '#c83a4a', k=.002)
    l = R.part('lid', 'body', (0, -.2, 1.08), HIDE); l.ball((0, -.2, .86), (.285, .27, .285), shade(c, 1.05), k=.01); l.ball((0, -.36, .68), (.5, .5, .33), c, op='cut', k=.02)
    for i in range(5): R.move(f'tent{i}', 'bend', .35, .33 + .04 * i, i * .2)
    for i in range(4): R.move(f'stalk{i}', 'rot', .13, .4 + .07 * i, i * .3)
    R.move('root', 'y', .06, .3).move('eyeball', 'x', .02, .17).move('lid', 'y', .03, .25)
    return R


@art(0xd04a2a)
def imp():
    R = Rig('imp', 1.4, az=.6)
    c = '#d0482c'; d = shade(c, .75)
    M1._bat(R, '#7a2a34')
    wf = R.parts.pop(); wb = R.parts[-1]
    for w in (wf, wb): w['parent'] = 'torso'
    t = R.part('tail', 'torso', (0, .12, .45), HIDE, bend=True); t.bend([(0, .1, .45), (0, .35, .3), (0, .55, .45), (0, .62, .66)], [.05, .035, .025, .02], d); t.limb((0, .62, .66), (0, .66, .8), .055, .004, '#5a1a20', flat=(0, .5))
    ab = R.part('armB', 'torso', (.16, 0, .72)); ab.bend([(.16, 0, .72), (.3, -.06, .58), (.34, -.24, .66)], [.05, .04, .04], d); ab.ball((.34, -.28, .68), .05, d)
    for sg, nm in ((1, 'legB'), (-1, 'legF')):
        l = R.part(nm, None, (sg * .1, 0, .4)); cc = d if sg > 0 else c; l.limb((sg * .1, 0, .42), (sg * .17, -.1, .26), .08, .05, cc); l.limb((sg * .17, -.1, .26), (sg * .16, .04, .1), .045, .035, cc); l.limb((sg * .16, .04, .1), (sg * .17, -.1, .03), .035, .03, cc)
        for q in (-.03, .03): l.limb((sg * .17 + q, -.1, .03), (sg * .17 + q * 1.6, -.19, .015), .024, .004, '#f0e0c0', k=.01)
    b = R.part('torso', None, (0, 0, .42), HIDE); b.ball((0, 0, .5), (.17, .15, .16), c, k=.06); b.ball((0, 0, .68), (.17, .12, .13), c, k=.08); b.ball((0, -.1, .55), (.12, .08, .16), '#f0a060', k=.08)
    b.skirt(.32, .44, .19, .16, '#4a2a34', folds=6, depth=.03)
    h = R.part('head', 'torso', (0, 0, .78), HIDE); h.ball((0, -.05, .95), (.19, .18, .165), c, k=.05); h.limb((0, -.1, .86), (0, -.17, .8), .1, .03, c, k=.05); h.ball((0, -.24, .92), (.028, .03, .024), d, k=.03)
    for sg in (-1, 1):
        h.bend([(sg * .11, -.04, 1.06), (sg * .2, -.03, 1.2), (sg * .16, -.1, 1.36)], [.05, .035, .006], '#e8d0a0', k=.02); h.limb((sg * .17, 0, .97), (sg * .36, .06, 1.06), .055, .006, c, k=.02, flat=(1, .5)); h.limb((sg * .15, -.18, 1.03), (sg * .04, -.235, .985), .024, .018, d, k=.01)
    h.bend([(-.09, -.205, .855), (0, -.225, .825), (.1, -.2, .87)], [.01, .015, .01], '#3a0a14', k=.005); teeth(h, [(-.04, -.218, .845), (.04, -.218, .842), (0, -.225, .838)], .011, h=2.4)
    f = R.part('face', 'head', (0, -.2, .95))
    for sg in (-1, 1): eye(f, (sg * .078, -.205, .955), .036, '#ffe050', '#ffe050', (sg * .4, -1, 0), slit=True, glow=.8)
    af = R.part('armF', 'torso', (-.16, 0, .72)); af.bend([(-.16, 0, .72), (-.32, .0, .6), (-.44, -.1, .72)], [.055, .042, .042], c); af.ball((-.46, -.13, .75), .052, c)
    fl = R.part('flame', 'armF', (-.46, -.14, .80), GEL, bend=True); fl.bend([(-.46, -.14, .85), (-.48, -.14, .98), (-.44, -.14, 1.14)], [.085, .06, .005], '#ff8a20', glow=.9); fl.ball((-.46, -.18, .86), .045, '#fff0a0', glow=1., k=.03)
    R.parts.append(wf)
    R.move('wingB', 'rot', .22, .9).move('wingF', 'rot', -.22, .9).move('root', 'y', .03, .9, .2).move('tail', 'bend', .35, .4).move('flame', 'bend', .3, 1.7).move('flame', 'sy', .12, 2.3).move('head', 'rot', .06, .45).move('armF', 'rot', .08, .45)
    return R


@art(0xc87a4a)
def harpy():
    R = Rig('harpy', 1.7, az=.55)
    c = '#c8743c'; sk = '#f0c8a8'
    def wing(sg):
        rows = []
        for i in range(13):
            t = i / 12; p = (sg * (.12 + .75 * t), .06, 1.12 + .28 * math.sin(t * 2.2)); a = -1.25 + 1.75 * t
            rows.append((p, (sg * math.cos(a) * .9, .12, math.sin(a) - .35 * (1 - t)), .42 + .28 * t, .06, [c, shade(c, .8), shade(c, 1.25)][i % 3]))
        for i in range(11):
            t = i / 10; p = (sg * (.1 + .68 * t), .03, 1.14 + .27 * math.sin(t * 2.2)); a = -1.2 + 1.5 * t; rows.append((p, (sg * math.cos(a), .06, math.sin(a) - .3), .26, .05, [shade(c, 1.35), '#f8d8a0'][i % 2]))
        return feathers(rows)
    w = R.part('wingB', 'torso', (.12, .05, 1.1), FUR); w.bend([(.1, .04, 1.1), (.45, .04, 1.34), (.86, .05, 1.42)], [.06, .05, .03], shade(c, .9)); R.extra('wingB', wing(1))
    t = R.part('tail', 'torso', (0, .1, .7), FUR); t.ball((0, .1, .68), .06, c); R.extra('tail', feathers([((0, .1, .7), ((i - 3) * .14, .5, -.7), .5, .05, [c, shade(c, 1.3)][i % 2]) for i in range(7)]))
    for sg, nm in ((1, 'legB'), (-1, 'legF')):
        l = R.part(nm, 'torso', (sg * .08, 0, .66), FUR); l.ball((sg * .1, 0, .58), (.09, .1, .15), c); l.limb((sg * .1, 0, .46), (sg * .12, -.03, .2), .035, .025, '#e8b040')
        for q in (-.07, 0, .07): l.bend([(sg * .12, -.03, .2), (sg * .12 + q, -.12, .15), (sg * .12 + q * 1.3, -.17, .06)], [.024, .018, .004], '#e8b040', k=.01)
        R.extra(nm, fur(l, 300, .1, [c, shade(c, 1.3)], 2, (0, .2, -1), where=lambda p: p[:, 2] > .46, wide=2))
    b = R.part('torso', None, (0, 0, .7), FUR); b.ball((0, 0, .78), (.13, .11, .16), c, k=.05); b.ball((0, -.01, 1.0), (.14, .1, .12), sk, k=.07); b.ball((0, -.03, .98), (.155, .1, .09), c, k=.02); b.limb((0, 0, 1.08), (0, 0, 1.18), .04, .04, sk)
    R.extra('torso', fur(b, 900, .1, [c, shade(c, 1.3), '#f8d8a0'], 3, (0, .1, -1), where=lambda p: p[:, 2] < 1.02, wide=2.2))
    hr = R.part('hair', 'head', (0, .04, 1.36), FUR, bend=True); hr.bend([(0, .04, 1.38), (.05, .2, 1.3), (0, .34, 1.1), (.05, .42, .9)], [.13, .12, .08, .01], '#5a2a3a'); R.extra('hair', fur(hr, 700, .16, ['#5a2a3a', '#7a3a4a', '#3a1a2a'], 4, (0, .7, -.6)))
    h = R.part('head', 'torso', (0, 0, 1.15)); h.ball((0, -.03, 1.3), (.12, .12, .135), sk, k=.03); h.ball((0, .03, 1.36), (.14, .13, .11), '#5a2a3a', k=.02); h.limb((0, -.14, 1.29), (0, -.17, 1.275), .015, .012, sk, k=.02)
    R.extra('head', feathers([((sg * .09, 0, 1.38), (sg * .8, .3, .9), .24, .035, [c, '#f8d8a0'][i % 2]) for sg in (-1, 1) for i in range(1)] + [((0, -.04, 1.44), ((i - 1) * .2, .3, 1), .22, .03, [c, '#f8d8a0', c][i]) for i in range(3)]))
    f = R.part('face', 'head', (0, -.14, 1.3))
    for sg in (-1, 1): f.ball((sg * .05, -.142, 1.315), (.026, .01, .018), '#ffd040', glow=.7, k=.002, rot=(0, sg * .3, 0)); f.ball((sg * .05, -.152, 1.315), .008, '#1a0a14', k=.002); f.limb((sg * .085, -.125, 1.35), (sg * .025, -.15, 1.335), .008, .006, '#5a2a3a', k=.002)
    f.ball((0, -.145, 1.23), (.025, .01, .009), '#a02a3a', k=.002)
    w = R.part('wingF', 'torso', (-.12, .02, 1.1), FUR); w.bend([(-.1, .0, 1.1), (-.45, .0, 1.34), (-.86, .02, 1.42)], [.06, .05, .03], c); R.extra('wingF', wing(-1))
    R.move('wingB', 'rot', .3, 1.1).move('wingF', 'rot', -.3, 1.1).move('root', 'y', .07, 1.1, .25).move('hair', 'bend', .18, .8).move('legF', 'rot', .1, 1.1, .4).move('legB', 'rot', .1, 1.1, .5).move('tail', 'rot', .1, 1.1)
    return R


@art(0x7a6a52)
def spider(name='spider', c='#7a5c48', mark='#e0a040', eyes='#e02a3a', extra=None):
    R = Rig(name, 1.25, az=.55); R.K = .9
    d = shade(c, .7)
    def leg(m, sg, i, cc):
        y0, y1, x1 = -.2 + i * .1, [-.62, -.22, .22, .62][i], [.72, .92, .92, .72][i]
        m.bend([(sg * .12, y0, .5), (sg * x1 * .6, (y0 + y1) / 2, .95), (sg * x1 * .95, y1, .5), (sg * x1 * 1.08, y1 * 1.12, 0)], [.05, .048, .032, .008], cc); m.ball((sg * x1 * .6, (y0 + y1) / 2, .95), .055, mark, k=.03)
    for sg, nm in ((1, 'B'), (-1, 'F')):
        if sg < 0: break
        for i in (3, 2, 1, 0): leg(R.part(f'leg{nm}{i}', None, (sg * .12, -.2 + i * .1, .5), HIDE), sg, i, d)
    a = R.part('abdomen', 'body', (0, .15, .55), FUR); a.ball((0, .46, .72), (.36, .42, .34), c, k=.05); 
    for z, x in ((.98, 0), (.9, -.16), (.9, .16), (.72, -.3)): a.ball((x, .3, z), (.07, .1, .06), mark, op='paint', k=.04)
    R.extra('abdomen', fur(a, 1800, .09, [c, d, shade(c, 1.25)], 1, (0, 1, .1)))
    b = R.part('body', None, (0, 0, .5), FUR); b.ball((0, -.1, .54), (.23, .28, .18), c, k=.05); b.ball((0, -.36, .52), (.17, .13, .14), shade(c, 1.1), k=.06)
    R.extra('body', fur(b, 800, .06, [c, d, shade(c, 1.25)], 2, (0, 1, .2)))
    f = R.part('face', 'body', (0, -.45, .55))
    for x, z, r in ((.055, .57, .046), (.13, .6, .03), (.05, .66, .026), (.12, .67, .02)):
        for sg in (-1, 1): f.ball((sg * x, -.46 + abs(x) * .3, z), r, eyes, glow=.5, rough=.08, k=.002); f.ball((sg * x - .01, -.46 + abs(x) * .3 - r, z + r * .4), r * .22, '#ffffff', glow=.9, k=.002)
    for sg in (-1, 1): f.bend([(sg * .07, -.44, .46), (sg * .09, -.56, .4), (sg * .04, -.58, .28)], [.05, .04, .005], '#3a2430', k=.02)
    for i in (3, 2, 1, 0): leg(R.part(f'legF{i}', None, (-.12, -.2 + i * .1, .5), HIDE), -1, i, shade(c, 1.1))
    if extra: extra(R)
    for i in range(4): R.move(f'legF{i}', 'rot', .05, .6, i * .27).move(f'legB{i}', 'rot', .05, .6, i * .27 + .5)
    R.move('body', 'y', .025, .6).move('abdomen', 'sy', .04, .8).move('abdomen', 'rot', .05, .4)
    return R


@art(0x9a7a5a)
def worm():
    R = Rig('worm', 2.7, 200, az=.7); R.K = 1.
    c = '#9a7450'; pts = [(0, .9, .2), (.05, .6, .9), (0, .15, 1.35), (0, -.3, 1.75)]
    g = R.part('dirt', None, (0, 0, 0), STONE, bump=.02); g.ball((0, .55, .05), (.95, .6, .22), '#6a5444', k=.1)
    rng = np.random.default_rng(2)
    for i in range(14): a = rng.uniform(-3.3, .2); g.box((math.cos(a) * .85, .5 + math.sin(a) * .55, .1), (rng.uniform(.08, .2),) * 3, mix('#7a6a5a', '#5a4638', rng.uniform(0, 1)), r=.03, rot=tuple(rng.uniform(-1, 1, 3)), k=.03)
    segs = [((0, .75, .3), .5), ((0, .72, .75), .47), ((0, .55, 1.15), .45), ((0, .25, 1.5), .45), ((0, -.1, 1.75), .47)]
    prev = None
    for i, (p, r) in enumerate(segs):
        m = R.part(f'seg{i}', prev, (0, p[1] + .1, p[2] - .2), HIDE, bump=.01); prev = f'seg{i}'
        m.ball(p, (r, r * .95, r * .75), shade(c, .8 + .08 * i), k=.05); m.ball((0, p[1] - r * .5, p[2] - r * .4), (r * .6, r * .5, r * .4), '#e0c090', k=.2)
        for a in range(7): t = -.2 + a / 6 * 3.5; m.limb((math.cos(t) * r * .95, p[1] + math.sin(t) * r * .5 , p[2] + abs(math.sin(t)) * r * .55), (math.cos(t) * r * 1.2, p[1] + math.sin(t) * r * .75 + .06, p[2] + abs(math.sin(t)) * r * .8 + .03), .07, .008, '#5a4a40', k=.02)
    h = R.part('head', prev, (0, -.1, 1.8), HIDE, res=130, bump=.008); h.ball((0, -.45, 1.88), (.52, .46, .5), c, k=.08); h.ball((0, -.9, 1.86), (.4, .42, .38), '#c03a4a', op='cut', k=.05); h.ball((0, -.42, 1.86), (.4, .16, .38), '#8a2038', k=.02); h.ball((0, -.55, 1.86), (.22, .1, .2), '#1a0610', k=.03)
    for ring, n, L in ((.4, 13, .24), (.28, 10, .16)):
        for i in range(n): a = i / n * 6.283; q = np.array([math.cos(a) * ring, -.62 if ring < .35 else -.8, 1.86 + math.sin(a) * ring * .95]); h.limb(q, q + np.array([-math.cos(a) * .13, -L * .6, -math.sin(a) * .13]), .045, .004, '#f4e8cc', k=.008, rough=.35)
    for k in range(4):
        m = R.part(f'mand{k}', 'head', (0, -.6, 1.86), HIDE); a = .785 + k * 1.571; q = np.array([math.cos(a) * .46, -.62, 1.86 + math.sin(a) * .44]); m.bend([q, q + np.array([math.cos(a) * .14, -.3, math.sin(a) * .14]), q + np.array([-math.cos(a) * .12, -.52, -math.sin(a) * .12])], [.13, .09, .01], shade(c, .7)); 
    for i in range(5): R.move(f'seg{i}', 'rot', .025, .3, i * .12)
    for k in range(4): R.move(f'mand{k}', 'rot', .1 * (1 if k in (0, 1) else -1), .6)
    R.move('head', 'rot', .06, .3, .6)
    return R


if __name__ == '__main__':
    main()
