"""Dragons, great birds, and the odd ones of the later chapters."""
from mon_lib import *
from monsters3 import figure, beast
from monsters2 import golem_, ghost
import monsters as M1


def dragon(name, c, size, K=1.2, s=190, belly='#f0c878', glow='#ffb040', horn='#e8d8b0', fur_=None, glass=False, fire=True, wingc=None, claws=False, spikes=True):
    R = Rig(name, size, s, az=.85); R.K = K
    d = shade(c, .72); mt = GEL if glass else HIDE; ro = .15 if glass else .55
    wc = wingc or mix(c, '#5a1a2a', .45)
    def wing(nm, sg):
        w = R.part(nm, 'body', (sg * .2, .1, 1.05), mt, res=130); S_ = (sg * .2, .1, 1.05); E = (sg * .75, .35, 1.75); T = [(sg * 1.75, .6, 1.75), (sg * 1.65, .7, 1.25), (sg * 1.25, .7, .95), (sg * .75, .6, .85)]
        w.limb(S_, E, .085, .06, c if sg < 0 else d, rough=ro); w.limb(E, (E[0], E[1], E[2] + .2), .05, .005, horn)
        for t in T: w.bend([E, tuple((np.array(E) + np.array(t)) / 2 + np.array([sg * .06, 0, .1])), t], [.045, .03, .01], c if sg < 0 else d, k=.02, rough=ro)
        ring = []
        for i in range(4):
            ring.append(T[i]); nx = T[i + 1] if i < 3 else (sg * .2, .35, .8); ring.append(tuple((np.array(T[i]) + np.array(nx)) / 2 * .82 + np.array(E) * .18))
        ring.append((sg * .2, .35, .8)); P = [S_, E] + ring
        R.extra(nm, membrane(P, [(1, 2 + i, 3 + i) for i in range(len(ring) - 1)] + [(1, len(P) - 1, 0)], wc if sg < 0 else shade(wc, .75), shade(wc, .7), glow=.15 if glass else 0))
    wing('wingB', 1)
    t = R.part('tail', 'body', (0, .5, .6), mt, bend=True); t.bend([(0, .5, .62), (0, 1.0, .38), (0, 1.45, .3), (0, 1.8, .5)], [.24, .17, .1, .02], c, rough=ro); t.limb((0, 1.76, .47), (0, 1.98, .66), .1, .005, horn, flat=(0, .3))
    def leg(nm, sg, y, cc, front=False):
        l = R.part(nm, 'body', (sg * .24, y, .62), mt); l.ball((sg * .27, y, .55), (.16, .24, .25), cc, k=.06, rough=ro); l.limb((sg * .29, y + .08, .4), (sg * .3, y + (.1 if not front else -.02), .16), .11, .08, cc, rough=ro); l.ball((sg * .3, y - .08, .08), (.11, .18, .08), cc, k=.05, rough=ro)
        for q in (-.07, 0, .07): l.limb((sg * .3 + q, y - .2, .07), (sg * .3 + q * 1.2, y - .34, .02), .035, .004, horn, k=.01, rough=.3)
    leg('legBB', 1, .4, d); leg('armB', 1, -.3, d, True)
    b = R.part('body', None, (0, .1, .3), mt, res=130, bump=0 if glass else .005, bump_scale=10); b.ball((0, .3, .72), (.33, .46, .34), c, k=.1, rough=ro); b.ball((0, -.18, .8), (.33, .38, .38), c, k=.12, rough=ro); b.ball((0, -.3, .7), (.22, .32, .3), belly, k=.08, rough=ro)
    if spikes:
        for i in range(6): y = .6 - i * .19; b.limb((0, y, .98 + .1 * math.sin(i)), (0, y + .1, 1.2 + .1 * math.sin(i)), .05, .004, horn, k=.015, flat=(0, .5))
    n = R.part('neck', 'body', (0, -.35, .95), mt); n.bend([(0, -.25, .95), (0, -.5, 1.25), (0, -.52, 1.55), (0, -.68, 1.78)], [.25, .19, .15, .14], c, rough=ro)
    for i in range(6): tt = i / 5; n.ball((0, -.45 - .1 * math.sin(tt * 3) - .09 + .02 * i - .1 * tt, .95 + .75 * tt), (.13 - .008 * i, .07, .1), belly, k=.045)
    if spikes:
        for z, y in ((1.2, -.32), (1.42, -.38), (1.62, -.4)): n.limb((0, y, z), (0, y + .15, z + .1), .04, .004, horn, k=.012, flat=(0, .5))
    j = R.part('jaw', 'head', (0, -.72, 1.72), mt); j.limb((0, -.72, 1.7), (0, -1.12, 1.56), .11, .06, belly, flat=(2, .6), rough=ro); j.limb((0, -.76, 1.735), (0, -1.08, 1.61), .07, .04, '#c03a4a', k=.01, flat=(2, .5), glow=.15); teeth(j, [(sg * .055, -.86 - i * .09, 1.71 - i * .035) for sg in (-1, 1) for i in range(3)], .018, down=False, h=3)
    h = R.part('head', 'neck', (0, -.66, 1.8), mt, res=120); h.ball((0, -.72, 1.86), (.18, .2, .17), c, k=.05, rough=ro); h.limb((0, -.82, 1.84), (0, -1.2, 1.74), .13, .085, c, k=.06, rough=ro); h.ball((0, -1.2, 1.78), (.075, .06, .05), shade(c, 1.15), k=.04)
    for sg in (-1, 1):
        h.bend([(sg * .11, -.62, 1.98), (sg * .18, -.42, 2.12), (sg * .2, -.16, 2.12)], [.06, .045, .004], horn, k=.02, rough=.35); h.limb((sg * .15, -.62, 1.84), (sg * .28, -.4, 1.88), .05, .004, horn, k=.02, rough=.35); h.limb((sg * .14, -.76, 1.97), (sg * .07, -.98, 1.89), .035, .025, d, k=.02); h.ball((sg * .04, -1.25, 1.8), .016, '#1a0a10', op='paint', k=.008)
    teeth(h, [(sg * .07, -.92 - i * .085, 1.735 - i * .012) for sg in (-1, 1) for i in range(4)], .018, h=3)
    f = R.part('face', 'head', (0, -.85, 1.9))
    for sg in (-1, 1): eye(f, (sg * .125, -.83, 1.905), .042, glow, glow, (sg * 1., -1, .1), slit=True, glow=.9)
    leg('legF', -1, .42, c); leg('armF', -1, -.32, shade(c, 1.05), True)
    if claws:
        for q in (0,): pass
    if fire:
        fl = R.part('embers', 'body', (0, 0, 1), post=fade(.9)); rng = np.random.default_rng(1)
        for i in range(12): fl.ball((rng.uniform(-.8, .6), rng.uniform(-1.2, .8), rng.uniform(.5, 2.1)), rng.uniform(.01, .024), glow, glow=1., k=.002)
        R.move('embers', 'y', .08, .17)
    wing('wingF', -1)
    R.move('wingB', 'rot', .16, .4).move('wingF', 'rot', -.16, .4).move('tail', 'bend', .3, .3).move('neck', 'rot', .05, .3).move('head', 'rot', .06, .3, .2).move('jaw', 'rot', .07, .45).move('body', 'sy', .016, .4)
    return R


@art(0xa04a3a)
def drake(): return dragon('drake', '#a84a38', 2.0, K=.95, s=230)
@art(0xb83a1a)
def pyreclaw(): return dragon('pyreclaw', '#c0401e', 3.0, K=1.45, s=165, belly='#ffb040', glow='#ffe040', horn='#3a2a2a', wingc='#5a1a14')
@art(0x3a2a5a)
def wyrm(): return dragon('wyrm', '#4a3478', 3.4, K=1.6, s=150, belly='#a080d0', glow='#ff60ff', horn='#d8c8f0', wingc='#7a2a8a')
@art(0x8ae0d0)
def glasswyrm(): return dragon('glasswyrm', '#80dcd0', 3.2, K=1.5, s=160, belly='#f0fff8', glow='#ffffff', horn='#d8f0ff', wingc='#a0e8f8', glass=True)


@art(0x5a7ad8)
def griffin():
    R = Rig('griffin', 3.0, 165, az=.85); R.K = 1.45
    c = '#5474cc'; lt = '#c8dcff'; gold = '#f0c050'; d = shade(c, .72)
    def wing(nm, sg):
        k = 1. if sg < 0 else .75
        def f():
            rows = []
            for i in range(15): t = i / 14; p = (sg * (.18 + 1.0 * t), .15 + .1 * t, 1.05 + .75 * math.sin(t * 1.8)); a = -1.0 + 1.6 * t; rows.append((p, (sg * math.cos(a), .25, math.sin(a) - .3 * (1 - t)), .6 + .3 * t, .075, shade([c, shade(c, .8), '#3a50a0'][i % 3], k)))
            for i in range(13): t = i / 12; p = (sg * (.16 + .92 * t), .12, 1.08 + .74 * math.sin(t * 1.8)); a = -.95 + 1.45 * t; rows.append((p, (sg * math.cos(a), .15, math.sin(a) - .3), .4, .065, shade([shade(c, 1.35), lt][i % 2], k)))
            for i in range(10): t = i / 9; p = (sg * (.16 + .8 * t), .09, 1.12 + .72 * math.sin(t * 1.8)); a = -.9 + 1.4 * t; rows.append((p, (sg * math.cos(a), .1, math.sin(a) - .3), .22, .055, shade([lt, '#ffffff'][i % 2], k)))
            return feathers(rows)()
        w = R.part(nm, 'body', (sg * .2, .1, 1.05), FUR); w.bend([(sg * .15, .1, 1.05), (sg * .7, .15, 1.62), (sg * 1.18, .22, 1.8)], [.1, .08, .04], c if sg < 0 else d); R.extra(nm, f)
    wing('wingB', 1)
    t = R.part('tail', 'body', (0, .55, .75), FUR, bend=True); t.bend([(0, .5, .75), (0, .85, .8), (0, 1.15, .6), (0, 1.4, .7)], [.06, .045, .04, .03], c); t.ball((0, 1.45, .72), (.07, .13, .08), gold); R.extra('tail', fur(t, 300, .22, [gold, '#fff0a0'], 1, (0, 1, .3), where=lambda p: p[:, 1] > 1.3))
    def leg(nm, sg, y, cc, front):
        l = R.part(nm, 'body', (sg * .18, y, .75), FUR); l.ball((sg * .2, y, .65), (.13, .2, .23), cc, k=.06)
        if front:
            l.limb((sg * .2, y, .5), (sg * .21, y - .04, .14), .06, .045, gold)
            for q in (-.08, 0, .08): l.bend([(sg * .21, y - .04, .12), (sg * .21 + q, y - .18, .09), (sg * .21 + q * 1.3, y - .27, .01)], [.045, .035, .004], gold, k=.01)
        else: l.limb((sg * .2, y + .1, .5), (sg * .21, y + .16, .28), .08, .055, cc); l.limb((sg * .21, y + .16, .28), (sg * .21, y + .06, .06), .055, .05, cc); l.ball((sg * .21, y - .02, .05), (.08, .14, .055), shade(cc, 1.2), k=.03)
        R.extra(nm, fur(l, 450, .14, [cc, shade(cc, 1.25)], 2, (0, .4, -1), where=lambda p: p[:, 2] > .42, wide=1.8))
    leg('legBB', 1, .42, d, False); leg('armB', 1, -.32, d, True)
    b = R.part('body', None, (0, .1, .3), FUR, res=120); b.ball((0, .35, .8), (.24, .4, .27), c, k=.1); b.ball((0, -.2, .9), (.29, .34, .34), c, k=.12); R.extra('body', fur(b, 2600, .16, [c, shade(c, 1.2), shade(c, .82)], 3, (0, 1, -.4), wide=1.6))
    n = R.part('neck', 'body', (0, -.3, 1.0), FUR); n.bend([(0, -.25, .95), (0, -.48, 1.25), (0, -.55, 1.5)], [.28, .22, .16], lt); R.extra('neck', fur(n, 1500, .22, [lt, '#ffffff', '#a0b8f0'], 4, (0, .7, -1), wide=1.8))
    h = R.part('head', 'neck', (0, -.55, 1.5), FUR); h.ball((0, -.62, 1.62), (.17, .19, .165), '#f0f4ff', k=.04); h.bend([(0, -.74, 1.63), (0, -.92, 1.63), (0, -1.02, 1.5)], [.1, .075, .006], gold, k=.02, rough=.35); h.limb((0, -.76, 1.555), (0, -.92, 1.53), .06, .02, shade(gold, .75), k=.01)
    R.extra('head', lambda: [fur(h, 700, .14, ['#ffffff', lt], 5, (0, 1, .1), where=lambda p: p[:, 1] > -.72, wide=1.6)(), feathers([((sg * .08, -.52, 1.74), (sg * .25, .75, .75 - i * .3), .4 - .05 * i, .045, [c, '#3a50a0', lt][i]) for sg in (-1, 1) for i in range(3)])()])
    f = R.part('face', 'head', (0, -.7, 1.66))
    for sg in (-1, 1): eye(f, (sg * .105, -.725, 1.665), .036, '#ffd840', '#ffd840', (sg * 1., -1, 0), glow=.9, pr=.4); f.limb((sg * .14, -.68, 1.725), (sg * .06, -.8, 1.69), .025, .015, lt, k=.004)
    leg('legF', -1, .45, c, False); leg('armF', -1, -.34, c, True); wing('wingF', -1)
    s = R.part('sparks', None, (0, 0, 1), post=fade(.95)); rng = np.random.default_rng(3)
    for i in range(5):
        p = np.array([rng.uniform(-1.2, .8), rng.uniform(-.9, .6), rng.uniform(.9, 2.2)]); pts = [p]
        for k in range(4): pts.append(pts[-1] + np.array([rng.uniform(-.1, .1), rng.uniform(-.1, .1), -.11]))
        for a, q in zip(pts, pts[1:]): s.limb(a, q, .009, .007, '#fff8a0', glow=1., k=.002)
    R.move('wingB', 'rot', .2, .5).move('wingF', 'rot', -.2, .5).move('tail', 'bend', .35, .35).move('neck', 'rot', .04, .3).move('head', 'rot', .06, .3, .2).move('body', 'sy', .018, .5).move('sparks', 'y', .1, .9)
    return R


@art(0x3a6a6a)
def kraken():
    R = Rig('kraken', 3.0, 170, az=.45); R.K = 1.4
    c = '#3e7a78'; d = shade(c, .7)
    def tent(nm, x, y, h, lean, cc, ph):
        t = R.part(nm, None, (x, y, .1), HIDE, bend=True, res=120); P = [(x, y, 0), (x + lean * .3, y, h * .4), (x + lean * .1, y - .1, h * .75), (x + lean * .6, y - .15, h), (x + lean * 1.0, y - .15, h * .86)]; t.bend(P, [.17, .14, .1, .06, .012], cc)
        for i in range(8): q = i / 8; j = min(3, int(q * 4)); e = q * 4 - j; p = np.array(P[j]) * (1 - e) + np.array(P[j + 1]) * e; t.ball(p + np.array([-lean * .06, -.12 + .08 * q, 0]), .05 * (1.1 - q), '#f0b8a0', k=.01)
        R.move(nm, 'bend', .28, .27 + ph * .05, ph)
    tent('tent0', .75, .3, 1.7, .4, d, .1); tent('tent1', -.65, .35, 1.9, -.4, d, .5)
    w = R.part('water', None, (0, 0, 0), GEL, post=fade(.6)); w.ball((0, 0, .0), (1.2, .7, .1), '#5ac0c8', k=.02, rough=.1)
    b = R.part('body', None, (0, 0, .2), HIDE, res=130, bump=.008, bump_scale=7); b.ball((0, .1, .75), (.55, .5, .6), c, k=.1); b.ball((0, .25, 1.35), (.5, .48, .55), c, k=.2); b.ball((0, .35, 1.8), (.26, .28, .3), shade(c, 1.1), k=.25); b.ball((0, -.3, .45), (.42, .3, .3), '#9ac8b0', k=.2)
    rng = np.random.default_rng(1)
    for i in range(22): a = rng.uniform(-3.1, 0); z = rng.uniform(.9, 1.9); b.ball((math.cos(a) * .45, .2 + math.sin(a) * .42, z), rng.uniform(.03, .08), '#f0b8a0', k=.04, op='add' if i % 2 else 'paint')
    f = R.part('eyes', 'body', (0, -.3, .95))
    for sg in (-1, 1): eye(f, (sg * .27, -.27, .95), .15, '#ffd040', '#ffd040', (sg * .4, -1, .1), slit=False, glow=.7, pr=.4); f.ball((sg * .28, -.28, 1.05), (.17, .14, .08), d, k=.01)
    m = R.part('jaw', 'body', (0, -.4, .6), HIDE); m.ball((0, -.5, .55), (.16, .12, .13), '#3a2a34', k=.01, rough=.25); m.limb((0, -.55, .62), (0, -.68, .48), .09, .01, '#4a3844', rough=.25)
    for i, x in enumerate((-.3, -.12, .1, .28)): t = R.part(f'beard{i}', 'body', (x, -.4, .5), HIDE, bend=True); t.bend([(x, -.4, .5), (x * 1.3, -.55, .25), (x * 1.8, -.6, .06), (x * 2.4, -.55, .03)], [.09, .07, .05, .01], shade(c, 1.1)); R.move(f'beard{i}', 'bend', .3, .4, i * .22)
    tent('tent2', .95, -.25, 1.1, .5, c, .3); tent('tent3', -.95, -.2, 1.35, -.5, c, .75)
    R.move('body', 'sy', .025, .3).move('body', 'sx', .02, .3, .5).move('eyes', 'y', .012, .3).move('water', 'sx', .04, .2)
    return R


def straw(name, cloth, groom=False):
    R = figure(name, 1.75, skin='#d8b060', cloth=cloth, leg='#5a4630', head='hood' if not groom else 'bare', hat='wide' if not groom else 'top', hair='#2a2430', eyes='#ffb040', eglow=1., trim='#c84a3a', off='scythe' if not groom else None, scarf='#c84a3a' if not groom else '#f0f0f0')
    for nm in ('armF', 'armB'):
        sg = -1 if nm == 'armF' else 1; R.extra(nm, lambda sg=sg: feathers([((sg * .35, -.18, .75), (math.cos(i) * .5, -.7 + math.sin(i) * .4, -.7 + .1 * (i % 3)), .2, .012, ['#e8c860', '#c8a040'][i % 2]) for i in range(16)])())
    return R


@art(0x5a6a4a)
def scarecrow(): return straw('scarecrow', '#5e7048')


def shardy(name, c, size, n=7, K=1., s=220, core='#ffffff', eyes='#2a4a8a'):
    R = Rig(name, size, s, az=.45); R.K = K; rng = np.random.default_rng(4)
    for i in range(n):
        a = i / n * 6.283 + .3; p = np.array([math.cos(a) * .42, .05, .8 + math.sin(a) * .42]); dr = np.array([math.cos(a), 0, math.sin(a)])
        q = R.part(f'shard{i}', 'core', tuple(p), GEL, post=fade(.9)); L = rng.uniform(.28, .45); w = rng.uniform(.07, .11)
        q.limb(p, p + dr * L * .45, w * .4, w, mix(c, '#ffffff', .1 * (i % 4)), k=.004, rough=.08, flat=(1, .4)); q.limb(p + dr * L * .45, p + dr * L, w, .004, mix(c, '#ffffff', .1 * (i % 4) + .2), k=.004, rough=.08, flat=(1, .4))
        R.move(f'shard{i}', 'x', .025, .3, i / n).move(f'shard{i}', 'y', .025, .3, i / n + .25)
    b = R.part('core', None, (0, 0, .8), GEL); b.box((0, 0, .8), (.24, .2, .34), c, r=.03, rot=(.2, .785, .3), k=.01, rough=.08); b.box((0, -.05, .8), (.2, .2, .2), shade(c, 1.3), r=.02, rot=(.5, .6, .8), k=.01, rough=.08); b.ball((0, -.2, .8), .2, core, op='paint', k=.25, glow=.6)
    f = R.part('face', 'core', (0, -.28, .82))
    for sg in (-1, 1): f.ball((sg * .09, -.29, .85), (.03, .015, .055), eyes, k=.003, rough=.1, rot=(0, sg * .25, 0))
    R.move('root', 'y', .06, .35).move('core', 'rot', .06, .25)
    return R


@art(0xb8d8f0)
def mirrorling(): return shardy('mirrorling', '#a8d0f4', 1.4)
@art(0x6ad0c0)
def gaffersfolly():
    R = shardy('gaffersfolly', '#5cd0bc', 2.6, 11, K=1.75, s=170, core='#ffe0a0', eyes='#7a2a3a'); return R


@art(0x6a2a34)
def codex():
    R = Rig('codex', 2.6, 180, az=.45); R.K = 1.5; c = '#7c2c3a'; rng = np.random.default_rng(2)
    for i, (x, z, h) in enumerate(((.5, 1.3, .35), (-.5, 1.4, .3), (.3, 1.6, .25), (-.2, 1.65, .3))):
        t = R.part(f'ink{i}', 'cover', (x * .5, .05, .95), GEL, bend=True); t.bend([(x * .5, .05, .9), (x * 1.3, .1, 1.15), (x * 1.2, .05, z), (x * 1.8, 0, z + .1)], [.08, .07, .05, .006], '#2a1c44', rough=.12)
        R.move(f'ink{i}', 'bend', .3, .33 + .04 * i, i * .27)
    b = R.part('cover', None, (0, 0, .7), HIDE, res=130)
    for sg in (-1, 1): b.box((sg * .36, -.06, .78), (.38, .035, .46), c, r=.02, rot=(0, 0, sg * .35), k=.004); b.box((sg * .36, -.12, .79), (.34, .05, .41), '#f0e2bc', r=.015, rot=(0, 0, sg * .35), k=.003)
    for sx in (-1, 1):
        for z in (.34, 1.22): b.box((sx * .7, -.2, z), (.06, .04, .06), '#e0b850', r=.015, metal=.85, rough=.3, rot=(0, 0, sx * .35), k=.004)
    for sg in (-1, 1):
        for i in range(7): b.limb((sg * .14, -.12, 1.1 - i * .1), (sg * (.45 + .1 * (i % 3)), -.23, 1.1 - i * .1), .014, .014, '#4a2a3a', k=.002)
    f = R.part('eye', 'cover', (0, -.15, .8)); eye(f, (0, -.12, .82), .2, '#c03050', '#f8f0dc', (-.1, -1, 0), slit=True, glow=.6); f.torus((0, -.2, .82), .2, .035, c, rot=(1.571, 0, 0), k=.01)
    j = R.part('jaw', 'cover', (0, -.1, .45), HIDE); teeth(j, [((i - 4) * .1, -.24 + abs(i - 4) * -.004, .42) for i in range(9)], .035, h=2.6)
    pg = R.part('pages', None, (0, 0, 1.2), CLOTH)
    for i in range(8): a = i / 8 * 6.283; pg.box((math.cos(a) * 1.0, -.1, .85 + math.sin(a) * .85), (.1, .02, .13), '#f4e8c8', r=.008, rot=tuple(rng.uniform(-.7, .7, 3)), k=.002)
    R.move('root', 'y', .05, .3).move('pages', 'rot', .12, .15).move('jaw', 'y', .03, .6).move('eye', 'x', .02, .2).move('cover', 'rot', .025, .22)
    return R


@art(0x3a5a34)
def briarheart():
    R = Rig('briarheart', 2.9, 170, az=.45); R.K = 1.5; c = '#40683a'; rng = np.random.default_rng(5)
    def vine(nm, pts, r, cc, ph, front=False):
        t = R.part(nm, None, pts[0], HIDE, bend=True, res=120); t.bend(pts, [r, r * .8, r * .6, .01], cc)
        P = np.array(pts)
        for i in range(10): q = i / 10 * (len(P) - 1); j = int(q); p = P[j] + (P[j + 1] - P[j]) * (q - j); a = rng.uniform(0, 6.28); t.limb(p, p + np.array([math.cos(a) * .12, -.05, math.sin(a) * .12]), .03, .003, '#d8c090', k=.01)
        R.extra(nm, lambda: leaves('l', np.repeat(P[1:].astype(np.float32), 5, 0) + rng.normal(size=((len(P) - 1) * 5, 3)).astype(np.float32) * .08, np.tile([-.4, -.8, .4], ((len(P) - 1) * 5, 1)), .15, np.array([lin(rgb(x)) for x in ('#4a8a3a', '#7ab04a', '#2f5a34')])[rng.integers(0, 3, (len(P) - 1) * 5)], 4, spread=.7))
        R.move(nm, 'bend', .2, .3, ph)
    vine('vineB1', [(.3, .2, .1), (.8, .2, .7), (.6, .1, 1.3), (1.0, 0, 1.6)], .1, shade(c, .8), 0); vine('vineB2', [(-.3, .2, .1), (-.75, .2, .8), (-.5, .1, 1.4), (-.9, 0, 1.75)], .1, shade(c, .8), .4)
    r = R.part('roots', None, (0, 0, 0), HIDE)
    for i in range(7): a = i / 7 * 6.283; r.bend([(0, 0, .35), (math.cos(a) * .35, math.sin(a) * .3, .2), (math.cos(a) * .7, math.sin(a) * .5, .02)], [.16, .1, .02], '#5a4a38')
    b = R.part('heart', None, (0, 0, .8), HIDE); b.ball((-.13, -.02, .98), (.27, .24, .26), '#c02848', k=.08, glow=.25, rough=.3); b.ball((.14, -.02, .98), (.25, .24, .25), '#c02848', k=.08, glow=.25, rough=.3); b.limb((0, -.02, .9), (0, 0, .5), .27, .06, '#a01c3c', k=.12, glow=.2, rough=.3); b.ball((0, -.2, .9), .2, '#ff7080', op='paint', k=.25, glow=.8)
    cg = R.part('cage', None, (0, 0, .8), HIDE, res=130)
    for i in range(6): a = -2.9 + i * .55; cg.bend([(math.cos(a) * .2, math.sin(a) * .16, .25), (math.cos(a) * .46, math.sin(a) * .42, .75), (math.cos(a) * .34, math.sin(a) * .3, 1.25), (math.cos(a + .4) * .1, math.sin(a + .4) * .1, 1.5)], [.06, .05, .045, .02], shade(c, .9 + .05 * i))
    ro = R.part('roses', 'cage', (0, 0, 1.4))
    def rose():
        rows = []
        for (x, y, z), sc in (((0, -.1, 1.5), 1.3), ((-.38, -.25, 1.2), .8), ((.36, -.2, 1.0), .8), ((-.3, -.32, .55), .7)):
            for i in range(18): a = i * 2.4; e = .2 + i / 18 * 1.2; rows.append(((x, y, z), (math.cos(a) * math.cos(e), -.6 + math.sin(a) * math.cos(e) * .5, math.sin(a) * math.cos(e) * .8 + .3), .2 * sc * (1.1 - i / 26), .08 * sc, ['#e03a5a', '#a01838', '#ff7a90'][i % 3]))
        return feathers(rows)()
    ro.ball((0, -.1, 1.5), .06, '#a01838'); R.extra('roses', rose)
    vine('vineF', [(-.35, -.3, .1), (-.95, -.4, .45), (-.95, -.4, .95), (-1.3, -.4, 1.15)], .1, c, .7); vine('vineF2', [(.35, -.3, .1), (.9, -.4, .35), (.95, -.4, .8), (1.25, -.4, .95)], .09, c, .2)
    R.move('heart', 'sx', .05, 1.1).move('heart', 'sy', .05, 1.1).move('roses', 'rot', .05, .25)
    return R


@art(0x2e2a3a)
def gallowscrow():
    R = Rig('gallowscrow', 2.6, 170, az=.7); R.K = 1.45; c = '#3c3654'; d = shade(c, .75)
    def wing(sg):
        rows = []
        for i in range(14): t = i / 13; p = (sg * (.15 + .75 * t), .1, .95 + .55 * math.sin(t * 1.9)); a = -1.2 + 1.7 * t; rows.append((p, (sg * math.cos(a), .2, math.sin(a) - .3), .5 + .25 * t, .06, [c, '#2a2644', '#5a5080'][i % 3]))
        for i in range(11): t = i / 10; p = (sg * (.15 + .7 * t), .07, .98 + .54 * math.sin(t * 1.9)); a = -1.1 + 1.5 * t; rows.append((p, (sg * math.cos(a), .1, math.sin(a) - .3), .3, .055, ['#564c80', '#6a60a0'][i % 2]))
        return feathers(rows)
    w = R.part('wingB', 'body', (.15, .1, .95), FUR); w.bend([(.12, .1, .95), (.5, .12, 1.4), (.9, .14, 1.5)], [.07, .05, .03], d); R.extra('wingB', wing(1))
    t = R.part('tail', 'body', (0, .4, .6), FUR); t.ball((0, .38, .62), .08, c); R.extra('tail', feathers([((0, .35, .62), ((i - 3) * .12, 1, -.35), .65, .07, [c, '#5a5080'][i % 2]) for i in range(7)]))
    for sg, nm in ((1, 'legB'), (-1, 'legF')):
        l = R.part(nm, None, (sg * .1, .1, .45), HIDE); l.limb((sg * .1, .1, .5), (sg * .12, .05, .08), .04, .03, '#8a7a60')
        for q in (-.09, 0, .09): l.bend([(sg * .12, .05, .07), (sg * .12 + q, -.08, .06), (sg * .12 + q * 1.3, -.18, .01)], [.03, .024, .004], '#8a7a60', k=.01)
    b = R.part('body', None, (0, .1, .5), FUR); b.ball((0, .12, .75), (.25, .36, .28), c, k=.08); b.ball((0, -.12, .9), (.22, .24, .26), c, k=.12); R.extra('body', fur(b, 1800, .18, [c, '#5a5080', '#2a2644'], 1, (0, .8, -.8), wide=1.9))
    n = R.part('noose', 'head', (0, -.2, 1.1), CLOTH); n.torus((0, -.24, 1.1), .19, .03, '#c8a870', rot=(.35, 0, 0)); n.bend([(-.05, -.42, 1.02), (-.08, -.46, .8), (-.05, -.44, .6)], [.03, .03, .035], '#c8a870')
    h = R.part('head', 'body', (0, -.2, 1.05), FUR); h.limb((0, -.18, 1.0), (0, -.28, 1.25), .18, .15, c); h.ball((0, -.32, 1.32), (.17, .18, .165), c, k=.05); h.bend([(0, -.44, 1.32), (0, -.66, 1.3), (0, -.85, 1.18)], [.095, .07, .005], '#6a6478', k=.02, rough=.35); h.limb((0, -.46, 1.245), (0, -.72, 1.17), .055, .008, '#4a4458', k=.01, rough=.35)
    R.extra('head', fur(h, 900, .15, [c, '#5a5080', '#2a2644'], 2, (0, 1, .15), where=lambda p: p[:, 1] > -.42, wide=1.7))
    f = R.part('face', 'head', (0, -.4, 1.36))
    for sg in (-1, 1): eye(f, (sg * .11, -.42, 1.36), .038, '#ff3a3a', '#ff3a3a', (sg, -1, 0), glow=1., pr=.35)
    w = R.part('wingF', 'body', (-.15, .05, .95), FUR); w.bend([(-.12, .05, .95), (-.5, .06, 1.4), (-.9, .08, 1.5)], [.07, .05, .03], c); R.extra('wingF', wing(-1))
    R.move('wingB', 'rot', .2, .6).move('wingF', 'rot', -.2, .6).move('head', 'rot', .08, .4).move('noose', 'rot', .08, .4, .2).move('body', 'y', .02, .6).move('tail', 'rot', .06, .4)
    return R


@art(0x2c1c44)
def livingdark(): return dark('livingdark', '#40285e', 1.6, 1.)
@art(0x241430)
def lampeater(): return dark('lampeater', '#3a2050', 3.0, 1.85, lamps=True)


def dark(name, c, size, K, lamps=False):
    R = Rig(name, size, 230 / max(1, K * .72), az=.4); R.K = K; rng = np.random.default_rng(6)
    for i in range(6):
        x = (i - 2.5) * .22; t = R.part(f'wisp{i}', 'body', (x, .1, .9), GEL, bend=True, post=fade(.85)); h = 1.45 - abs(x) * .7 + .1 * (i % 2); t.bend([(x, .1, .7), (x * 1.3 + .05, .12, 1.0), (x * 1.2 - .06, .1, h - .15), (x * 1.6 + .05, .08, h)], [.18, .13, .07, .005], shade(c, .8 + .1 * (i % 3)), rough=.5); R.move(f'wisp{i}', 'bend', .28, .4 + .05 * i, i * .2)
    b = R.part('body', None, (0, 0, 0), GEL, res=120); b.ball((0, 0, .55), (.5, .38, .5), c, k=.15, rough=.45); b.ball((0, 0, .1), (.65, .5, .13), shade(c, .8), k=.2, rough=.45)
    for i in range(7): a = i / 7 * 6.28; b.ball((math.cos(a) * .6, math.sin(a) * .45, .05), (.16, .14, .06), shade(c, .8), k=.1)
    m = R.part('mouth', 'body', (0, -.3, .5)); m.ball((0, -.3, .45), (.3, .12, .15), '#0a0410', k=.004)
    if lamps:
        for i in range(5): m.ball(((i - 2) * .1, -.4, .43 + .03 * (i % 2)), .03, '#ffc850', glow=1., k=.003)
    teeth(m, [((i - 3.5) * .07, -.4 + abs(i - 3.5) * .012, .55 - abs(i - 3.5) * .012) for i in range(8)], .02, h=3.4, col='#e8e0f8'); teeth(m, [((i - 3) * .075, -.4 + abs(i - 3) * .012, .35 + abs(i - 3) * .012) for i in range(7)], .018, down=False, h=3, col='#e8e0f8')
    f = R.part('eyes', 'body', (0, -.35, .8))
    for x, z, r in ((-.17, .76, .055), (.17, .76, .055), (-.3, .88, .03), (.3, .88, .03), (0, .92, .035)): f.ball((x, -.34 + abs(x) * .25, z), (r, r * .5, r * .7), '#ff80ff' if not lamps else '#ffd060', glow=1., k=.003, rot=(0, (.4 if x > 0 else -.4 if x < 0 else 0), 0))
    if lamps:
        l = R.part('lamps', 'body', (0, 0, 1.0), METAL, res=150)
        for x, z in ((-.62, .95), (.62, 1.05), (-.45, 1.35), (.4, 1.45)): l.limb((x * .7, 0, z + .05), (x, -.1, z + .12), .012, .01, '#a08850'); l.box((x, -.12, z + .05), (.06, .06, .012), '#c8a050', metal=.8); l.ball((x, -.12, z - .03), (.045, .045, .06), '#ffd070', glow=1., k=.003); l.box((x, -.12, z - .11), (.06, .06, .012), '#c8a050', metal=.8)
        R.move('lamps', 'rot', .05, .4)
    R.move('body', 'sy', .04, .4).move('body', 'sx', .03, .4, .5).move('mouth', 'sy', .12, .5).move('eyes', 'y', .015, .4)
    return R


def clock(name, c, size, K, s, boss=False):
    R = Rig(name, size, s, az=.4); R.K = K; d = shade(c, .7); mt = dict(metal=.8, rough=.32)
    for sg, nm in ((1, 'legB'), (-1, 'legF')): l = R.part(nm, None, (sg * .16, 0, .32), METAL); l.limb((sg * .16, 0, .35), (sg * .22, -.06, .18), .035, .03, d, **mt); l.limb((sg * .22, -.06, .18), (sg * .2, 0, .04), .03, .03, d, **mt); l.ball((sg * .2, -.06, .04), (.07, .12, .04), c, **mt)
    k = R.part('key', 'body', (0, .3, .75), METAL); k.limb((-.3, .2, .8), (-.52, .3, .86), .025, .025, d, **mt); k.torus((-.6, .32, .98), .08, .025, c, rot=(1.57, 0, 0), **mt); k.torus((-.62, .34, .8), .08, .025, c, rot=(1.57, 0, 0), **mt)
    ab = R.part('armB', 'body', (.36, 0, .8), METAL); ab.limb((.36, 0, .8), (.55, -.08, .62), .035, .03, d, **mt); ab.limb((.55, -.08, .62), (.62, -.2, .8), .03, .03, d, **mt); ab.ball((.62, -.22, .82), .05, c, **mt)
    b = R.part('body', None, (0, 0, .4), METAL, res=130); b.ball((0, .02, .78), (.42, .26, .42), c, k=.02, **mt); b.torus((0, -.17, .78), .36, .05, shade(c, 1.2), rot=(1.571, 0, 0), k=.01, **mt)
    for sg in (-1, 1): b.ball((sg * .24, 0, 1.22), (.14, .13, .11), shade(c, 1.15), **mt); b.limb((sg * .24, 0, 1.1), (sg * .2, 0, 1.0), .02, .02, d, **mt)
    b.ball((0, -.17, .78), (.34, .07, .34), '#fbf2dc', k=.004, rough=.4)
    for i in range(12): a = i / 12 * 6.283; b.box((math.sin(a) * .28, -.24, .78 + math.cos(a) * .28), (.01, .01, .035 if i % 3 == 0 else .02), '#3a2a3a', r=.003, rot=(0, a, 0), k=.002)
    for sg in (-1, 1): b.ball((sg * .12, -.238, .86), (.045, .018, .055), '#2a1a34', k=.003, rough=.1); b.ball((sg * .12, -.255, .87), .013, '#ffb040' if boss else '#ffffff', glow=1., k=.002)
    h1 = R.part('hand1', 'body', (0, -.25, .78), METAL, res=60); h1.limb((0, -.262, .78), (0, -.262, 1.0), .016, .004, '#3a2a4a', k=.003)
    h2 = R.part('hand2', 'body', (0, -.25, .78), METAL, res=60); h2.limb((0, -.27, .78), (.14, -.27, .7), .02, .005, '#a02a3a', k=.003); h2.ball((0, -.275, .78), .03, '#a02a3a')
    if boss:
        for i, x in enumerate((-.7, .7)): g = R.part(f'pend{i}', 'body', (x, .05, 1.2), METAL); g.limb((x, .05, 1.25), (x, .05, .55), .012, .012, d, **mt); g.ball((x, .05, .5), (.12, .05, .12), shade(c, 1.2), **mt); R.move(f'pend{i}', 'rot', .3, .5, i * .5)
        cr = R.part('crown', 'body', (0, 0, 1.3), METAL)
        for i in range(9): a = i / 9 * 6.283; cr.limb((math.cos(a) * .5, .1, .85 + math.sin(a) * .5), (math.cos(a) * .66, .1, .85 + math.sin(a) * .66), .07, .05, d, k=.01, **mt)
        R.parts.insert(0, R.parts.pop()); R.move('crown', 'rot', .2, .1)
    af = R.part('armF', 'body', (-.36, 0, .8), METAL); af.limb((-.36, 0, .8), (-.55, -.08, .6), .038, .032, c, **mt); af.limb((-.55, -.08, .6), (-.6, -.26, .74), .032, .03, c, **mt); af.ball((-.6, -.3, .78), .055, shade(c, 1.2), **mt)
    if boss: af.limb((-.6, -.3, .5), (-.6, -.3, 1.45), .02, .02, '#3a2a4a'); af.limb((-.6, -.3, 1.4), (-.6, -.3, 1.7), .08, .004, '#e8e0f0', flat=(1, .3), **mt)
    R.move('hand1', 'rot', 1.2, .12).move('hand2', 'rot', .5, .07).move('body', 'rot', .04, .9).move('key', 'sy', .4, .6).move('armF', 'rot', .1, .9).move('armB', 'rot', -.1, .9)
    return R


@art(0xc09848)
def clockling(): return clock('clockling', '#cca04c', 1.25, .9, 240)
@art(0xa88840)
def stoppedhour(): return clock('stoppedhour', '#b89448', 3.0, 1.9, 150, True)
@art(0x2a6a70)
def answerer(): return ghost('answerer', '#2c747c', 2.8, '#a0ffe8', K=1.6, hands='#90e0d0')
@art(0x7a5a48)
def gatebreaker(): return golem_('gatebreaker', '#86604a', K=1.35, size=2.7, glow='#ff7030')
@art(0x4a4450)
def sootmother(): return dark('sootmother', '#524a5c', 2.7, 1.65, lamps=True)
@art(0xb84a22)
def slagfather(): return golem_('slagfather', '#7a3a2a', K=1.5, size=3.0, glow='#ffb030', gl=1., r=.12)
@art(0x8a4a3a)
def oldbellows(): return golem_('oldbellows', '#96503c', K=1.3, size=2.6, glow='#ff9030', mat=METAL, rough=.4, metal=.6, r=.14)
@art(0xc86a3a)
def kilnling():
    R = golem_('kilnling', '#d0744a', K=.62, size=1.25, glow='#ffe070', r=.14, rough=.6); R.s = 256; return R


@art(0x7ac8b8)
def glassstag():
    R = Rig('glassstag', 2.0, 210, az=1.0); R.K = 1.05; c = '#78ccbc'; d = shade(c, .75); g = dict(rough=.1)
    t = R.part('tail', 'body', (0, .55, .95), GEL); t.limb((0, .52, .95), (0, .68, .85), .07, .02, '#e8fff8', **g)
    def leg(nm, sg, y, cc): l = R.part(nm, 'body', (sg * .13, y, .8), GEL); l.ball((sg * .13, y, .78), (.09, .14, .17), cc, k=.05, **g); l.limb((sg * .13, y + .02, .68), (sg * .13, y - .03, .36), .06, .032, cc, **g); l.limb((sg * .13, y - .03, .36), (sg * .13, y + .02, .06), .032, .026, cc, **g); l.ball((sg * .13, y, .04), (.04, .06, .04), '#3a5a6a', k=.01, **g)
    leg('legBB', 1, .4, d); leg('armB', 1, -.3, d)
    b = R.part('body', None, (0, 0, .6), GEL); b.ball((0, .25, .9), (.2, .36, .2), c, k=.08, **g); b.ball((0, -.2, .93), (.2, .28, .24), c, k=.1, **g); b.ball((-.12, 0, .9), .15, '#fff0a0', op='paint', k=.3, glow=.4)
    h = R.part('head', 'body', (0, -.35, 1.1), GEL); h.bend([(0, -.3, 1.0), (0, -.48, 1.25), (0, -.52, 1.45)], [.17, .11, .09], c, **g); h.ball((0, -.58, 1.52), (.09, .12, .09), c, k=.04, **g); h.limb((0, -.64, 1.5), (0, -.82, 1.42), .07, .045, '#d8fff4', k=.03, **g)
    for sg in (-1, 1): h.limb((sg * .07, -.5, 1.58), (sg * .22, -.42, 1.62), .04, .005, c, flat=(1, .5), **g); h.ball((sg * .075, -.64, 1.54), .022, '#1a2a3a', k=.003, **g)
    a = R.part('antlers', 'head', (0, -.5, 1.6), GEL, res=150)
    for sg in (-1, 1):
        a.bend([(sg * .04, -.52, 1.58), (sg * .22, -.42, 1.85), (sg * .4, -.4, 2.0), (sg * .4, -.5, 2.25)], [.035, .03, .024, .004], '#fff0b0', glow=.35, **g)
        for p, q in (((.14, -.46, 1.74), (.08, -.62, 1.98)), ((.24, -.42, 1.87), (.22, -.5, 2.16)), ((.38, -.4, 1.98), (.58, -.4, 2.12)), ((.41, -.45, 2.1), (.52, -.5, 2.3))): a.limb((sg * p[0], p[1], p[2]), (sg * q[0], q[1], q[2]), .024, .003, '#fff0b0', glow=.35, k=.01, **g)
    leg('legF', -1, .42, c); leg('armF', -1, -.32, c)
    R.move('head', 'rot', .05, .3).move('tail', 'rot', .3, .9).move('body', 'y', .012, .5).move('armF', 'rot', .04, .3)
    return R




if __name__ == '__main__':
    main()
