"""People-shaped foes, from one adjustable figure, and the ones built on it."""
from mon_lib import *
from monsters2 import ghost, golem_


def figure(name, size=1.7, K=1., s=256, skin='#e0b090', cloth='#4a5a7a', trim='#c8a050', leg='#4a3a3a', boot='#3a2a24', plate=None, robe=None, cape=None, head='bare', hair='#3a2a2a',
           hat=None, eyes='#ffffff', eglow=0., weapon=None, off=None, wcol='#c8d0dc', wglow=0., bulk=1., mat=CLOTH, az=.62, bone=False, scarf=None, belt='#5a3a24', metal=.75, beard=None):
    """head: bare|hood|helm|skull|mask|crown. weapon/off: sword|great|axe|staff|scythe|dagger|mace|spear|lantern|shield|orb|book|bow|needle"""
    R = Rig(name, size, s, az=az); R.K = K
    B = bulk; body = plate or cloth; bm = METAL if plate else mat; mt = metal if plate else 0; ro = .34 if plate else .8; dk = shade(body, .72)
    kw = dict(metal=mt, rough=ro)
    if cape:
        c = R.part('cape', 'torso', (0, .12, 1.12), CLOTH, bend=True); c.skirt(.12, 1.12, .33 * B, .15, cape, folds=8, depth=.035, sy=.35, c=(0, .17)); c.ball((0, .12, 1.08), (.22 * B, .08, .07), cape, k=.05)

    def held(m, kind, P, sg):
        P = np.array(P, float); f = lambda x, y, z: tuple(P + np.array([x, y, z]))
        if kind in ('sword', 'great', 'dagger'):
            L, w = {'sword': (.62, .04), 'great': (.95, .065), 'dagger': (.3, .028)}[kind]
            t = -.55 if sg < 0 else -.25
            d = np.array([0, -math.sin(t) * .0 + .42, .9]) if sg < 0 else np.array([0, -.35, .92]); d /= np.linalg.norm(d); rx = -math.atan2(d[1], d[2])
            m.limb(P - d * .1, P + d * .05, .02, .02, belt, k=.004); m.ball(P - d * .12, .03, trim, metal=.8, rough=.3, k=.004)
            m.box(P + d * .07, (.02, .12 if kind != 'dagger' else .06, .018), trim, r=.008, rot=(rx, 0, 0), metal=.8, rough=.3, k=.004)
            m.box(P + d * (.08 + L / 2), (.012, w, L / 2), wcol, r=.006, rot=(rx, 0, 0), metal=.5, rough=.28, glow=wglow, k=.003); m.box(P + d * (.08 + L * 1.02), (.01, w * .72, w * .72), wcol, r=.004, rot=(rx + .785, 0, 0), metal=.5, rough=.28, glow=wglow, k=.004)
        elif kind == 'axe':
            m.limb(f(0, 0, -.35), f(0, .05, .62), .022, .022, belt, k=.004); m.box(f(0, -.1, .5), (.018, .13, .16), wcol, r=.01, metal=.6, rough=.3, k=.02); m.ball(f(0, .02, .74), .1, wcol, op='cut', k=.01); m.ball(f(0, -.0, .28), .09, wcol, op='cut', k=.01)
        elif kind == 'mace':
            m.limb(f(0, 0, -.12), f(0, .08, .45), .02, .022, belt, k=.004); m.ball(f(0, .1, .54), .1, wcol, metal=.7, rough=.3, k=.01)
            for a in range(8): m.limb(f(0, .1 + math.cos(a * .785) * .08, .54 + math.sin(a * .785) * .08), f(0, .1 + math.cos(a * .785) * .16, .54 + math.sin(a * .785) * .16), .03, .004, wcol, metal=.7, rough=.3, k=.004)
        elif kind in ('staff', 'scythe', 'spear'):
            z0 = -P[2] + .03; m.limb(f(0, 0, z0), f(0, 0, .75), .02, .024, '#5a4030' if kind != 'spear' else '#6a4a30', k=.004)
            if kind == 'staff': m.torus(f(0, 0, .86), .1, .022, trim, rot=(0, 1.571, 0), metal=.8, rough=.3); m.ball(f(0, 0, .86), .065, eyes, glow=1., k=.003)
            elif kind == 'spear': m.limb(f(0, 0, .74), f(0, 0, 1.0), .05, .003, wcol, metal=.6, rough=.3, k=.004, flat=(0, .4)); m.ball(f(0, 0, .72), .035, trim, k=.004)
            else: m.bend([f(0, .06, .74), f(0, -.18, .84), f(0, -.42, .76), f(0, -.6, .55)], [.06, .06, .045, .004], wcol, metal=.6, rough=.28, k=.01, flat=(0, .3), glow=wglow)
        elif kind == 'lantern':
            m.torus(f(0, -.02, -.06), .05, .009, trim, rot=(0, 1.57, 0), metal=.8, k=.003); m.box(f(0, -.02, -.13), (.07, .07, .015), trim, metal=.8, rough=.3, k=.004); m.ball(f(0, -.02, -.22), (.058, .058, .08), '#ffd070', glow=1., k=.003); m.box(f(0, -.02, -.31), (.07, .07, .018), trim, metal=.8, rough=.3, k=.004)
            for a in range(4): m.limb(f(math.cos(a * 1.57 + .78) * .075, -.02 + math.sin(a * 1.57 + .78) * .075, -.31), f(math.cos(a * 1.57 + .78) * .075, -.02 + math.sin(a * 1.57 + .78) * .075, -.13), .008, .008, trim, metal=.8, k=.003)
        elif kind == 'shield':
            m.ball(f(.02, -.1, .02), (.2, .035, .27), body, rot=(0, 0, .5), k=.004, metal=.5, rough=.35); m.torus(f(.02, -.1, .02), .215, .02, trim, rot=(1.571, 0, .5), sy=1.25, metal=.85, rough=.28); m.ball(f(0, -.14, .02), .06, trim, metal=.85, rough=.25, k=.01)
        elif kind == 'orb': m.ball(f(0, -.05, .14), .08, eyes, glow=1., k=.003); m.ball(f(0, -.05, .14), .055, '#ffffff', glow=1., k=.05, op='paint')
        elif kind == 'book': m.box(f(0, -.06, .06), (.13, .03, .17), cloth, r=.01, rot=(-.5, 0, 0), k=.003); m.box(f(0, -.055, .075), (.12, .035, .155), '#f0e4c4', r=.004, rot=(-.5, 0, 0), k=.002)

    a = R.part('armB', 'torso', (.2 * B, 0, 1.08), bm)
    ab = [(.21 * B, 0, 1.08), (.31 * B, -.03, .86), (.31 * B, -.2, .76)]
    if bone: a.limb(ab[0], ab[1], .03, .026, shade(skin, .8), k=.01); a.limb(ab[1], ab[2], .026, .024, shade(skin, .8), k=.01)
    else: a.bend(ab, [.08 * B, .065 * B, .055 * B] if not robe else [.08, .09, .11], dk, **kw)
    a.ball((.31 * B, -.25, .76), .05, shade(skin, .85), k=.01)
    if plate: a.ball((.24 * B, 0, 1.12), (.12 * B, .13 * B, .1), dk, **kw)
    if off: held(a, off, (.31 * B, -.27, .76), 1)
    for sg, nm in ((1, 'legB'), (-1, 'legF')):
        l = R.part(nm, None, (sg * .09 * B, 0, .64), bm if plate else mat); k = .75 if sg > 0 else 1.; lc = shade(plate or leg, k) if k < 1 else (plate or leg)
        if bone:
            l.limb((sg * .09, 0, .64), (sg * .1, -.03, .35), .035, .026, shade(skin, k) if k < 1 else skin, k=.01); l.ball((sg * .1, -.03, .35), .038, shade(skin, .9 * k), k=.01); l.limb((sg * .1, -.03, .35), (sg * .1, .0, .06), .026, .024, shade(skin, .95 * k), k=.01); l.ball((sg * .1, -.06, .035), (.045, .1, .035), shade(skin, .9 * k), k=.02)
        else:
            l.limb((sg * .09 * B, 0, .66), (sg * .1 * B, -.02, .36), .085 * B, .062 * B, lc, **kw); l.limb((sg * .1 * B, -.02, .36), (sg * .1 * B, 0, .08), .062 * B, .05 * B, lc if plate else shade(boot, k) if k < 1 else boot, **kw)
            l.ball((sg * .1 * B, -.05, .05), (.06 * B, .13, .055), lc if plate else shade(boot, k) if k < 1 else boot, **kw)
            if plate: l.ball((sg * .1 * B, -.05, .37), .068 * B, shade(trim, k) if k < 1 else trim, metal=.85, rough=.3, k=.01)
    if robe:
        r = R.part('skirt', 'torso', (0, 0, .72), CLOTH, bend=False, res=120); r.skirt(.03, .8, .36 * B, .15 * B, robe, folds=9, depth=.03, sy=.8); r.box((0, -.2, .42), (.05, .1, .36), shade(robe, 1.3), r=.02, k=.02, rot=(-.22, 0, 0)); r.skirt(.03, .075, .375 * B, .365 * B, trim, folds=9, depth=.03, sy=.8, k=.01, metal=.5, rough=.4)
    t = R.part('torso', None, (0, 0, .68), bm if not bone else HIDE, res=110)
    if bone:
        t.limb((0, .02, .66), (0, .02, 1.14), .03, .03, skin); t.ball((0, 0, .68), (.11, .07, .06), skin, k=.03)
        for i in range(5): t.torus((0, -.01, .84 + i * .058), .105 + .012 * min(i, 2), .016, skin, sy=.72, rot=(.12, 0, 0), k=.006)
        t.limb((-.18, 0, 1.12), (.18, 0, 1.12), .024, .024, skin, k=.01)
        if cloth: t.skirt(.42, .7, .17, .12, cloth, folds=7, depth=.03)
    else:
        t.ball((0, 0, .74), (.155 * B, .115 * B, .11), body, k=.06, **kw); t.ball((0, -.01, .98), (.2 * B, .14 * B, .17), body, k=.1, **kw)
        t.limb((-.15 * B, 0, 1.09), (.15 * B, 0, 1.09), .08 * B, .08 * B, body, k=.05, **kw)
        if plate:
            t.box((0, -.135 * B, .98), (.012, .012, .15), trim, r=.006, k=.01, metal=.85, rough=.3); t.skirt(.52, .74, .2 * B, .16 * B, dk, folds=8, depth=.015, **kw); t.torus((0, 0, 1.13), .1 * B, .025, trim, metal=.85, rough=.3, sy=.85)
        elif not robe: t.skirt(.5, .76, .19 * B, .15 * B, body, folds=6, depth=.02)
        t.torus((0, 0, .75), .155 * B, .024, belt, sy=.76); t.box((0, -.13 * B, .75), (.035, .015, .03), trim, metal=.85, rough=.3, r=.008)
    if scarf: t.torus((0, 0, 1.16), .1, .045, scarf, sy=.9, k=.02)
    t.limb((0, 0, 1.12), (0, 0, 1.2), .045, .045, skin if head in ('bare', 'mask', 'crown') else dk, k=.02)
    h = R.part('head', 'torso', (0, 0, 1.18), {'helm': METAL, 'hood': CLOTH}.get(head, HIDE if head == 'skull' else SKIN), res=110)
    if hair and head in ('bare', 'mask', 'crown'):
        hh = hair
    if head in ('bare', 'mask', 'crown'):
        h.ball((0, -.02, 1.34), (.12, .125, .14), skin, k=.03); h.ball((0, -.08, 1.27), (.075, .07, .06), skin, k=.04); h.limb((0, -.14, 1.335), (0, -.165, 1.31), .016, .016, skin, k=.02)
        for sg in (-1, 1): h.ball((sg * .12, 0, 1.33), (.018, .03, .035), skin, k=.01)
        h.ball((0, .03, 1.39), (.142, .135, .125), hair, k=.01); h.ball((0, .06, 1.3), (.13, .1, .12), hair, k=.03); h.bend([(-.1, -.09, 1.44), (0, -.135, 1.45), (.1, -.09, 1.41)], [.04, .045, .03], hair, k=.02)
        if beard: h.ball((0, -.11, 1.235), (.075, .055, .08), beard, k=.03); h.limb((0, -.11, 1.2), (0, -.12, 1.08), .05, .012, beard, k=.03)
        else: h.ball((0, -.142, 1.258), (.028, .01, .008), shade(skin, .6), k=.004)
        for sg in (-1, 1):
            h.ball((sg * .048, -.135, 1.35), (.022, .012, .015), '#fdf6ea' if not eglow else eyes, glow=eglow, k=.003); h.ball((sg * .048, -.146, 1.35), (.01, .006, .013), '#1a1220' if not eglow else '#ffffff', k=.002, glow=eglow); h.limb((sg * .075, -.125, 1.385), (sg * .02, -.145, 1.375), .008, .007, hair, k=.003)
        if head == 'mask': h.ball((0, -.06, 1.27), (.115, .095, .065), scarf or cloth, k=.01)
        if head == 'crown':
            h.torus((0, 0, 1.45), .125, .018, trim, metal=.9, rough=.25)
            for i in range(9): q = i / 9 * 6.283; h.limb((math.cos(q) * .125, math.sin(q) * .125, 1.45), (math.cos(q) * .145, math.sin(q) * .145, 1.56 if i % 2 else 1.6), .02, .004, trim, metal=.9, rough=.25, k=.006)
    elif head == 'hood':
        h.ball((0, .02, 1.36), (.165, .165, .18), cloth, k=.05); h.limb((0, .1, 1.45), (0, .22, 1.5), .08, .02, cloth, k=.06); h.ball((0, -.15, 1.33), (.115, .12, .135), cloth, op='cut', k=.02); h.ball((0, -.04, 1.33), (.11, .09, .13), skin if not eglow else '#0c0814', k=.004); h.ball((0, 0, 1.2), (.17, .14, .08), cloth, k=.04)
        for sg in (-1, 1): h.ball((sg * .045, -.125, 1.345), (.024, .012, .014), eyes, glow=max(eglow, .15), k=.003, rot=(0, sg * .3, 0))
    elif head == 'helm':
        h.ball((0, 0, 1.35), (.145, .155, .165), plate, k=.03, **kw); h.box((0, -.03, 1.27), (.12, .125, .09), plate, r=.05, k=.03, **kw); h.box((0, -.15, 1.355), (.1, .05, .014), '#0a0810', r=.005, op='cut', k=.004); h.ball((0, -.07, 1.355), (.105, .07, .03), '#0a0810', k=.003)
        for sg in (-1, 1): h.ball((sg * .045, -.142, 1.355), (.022, .01, .011), eyes, glow=1., k=.002)
        for i in range(4): h.ball((-.045 + i * .03, -.16, 1.25), .008, '#0a0810', op='paint', k=.004)
        h.box((0, -.155, 1.29), (.01, .02, .06), trim, r=.005, metal=.85, rough=.3, k=.006); h.torus((0, 0, 1.43), .13, .014, trim, metal=.85, rough=.3)
        if hat != 'none': h.bend([(0, -.05, 1.5), (0, .12, 1.6), (0, .3, 1.5), (0, .36, 1.3)], [.03, .05, .05, .01], hair, k=.01, flat=(0, .6))
    elif head == 'skull':
        h.ball((0, .01, 1.37), (.125, .14, .125), skin, k=.03); h.box((0, -.07, 1.27), (.065, .06, .05), skin, r=.025, k=.03)
        for sg in (-1, 1): h.ball((sg * .05, -.135, 1.355), (.038, .05, .04), '#140a14', op='cut', k=.01); h.ball((sg * .05, -.09, 1.355), (.038, .03, .038), '#140a14', k=.002); h.ball((sg * .05, -.12, 1.352), .014, eyes, glow=1., k=.002); h.ball((sg * .095, -.06, 1.3), (.03, .05, .022), skin, k=.02)
        h.ball((0, -.135, 1.31), (.014, .02, .022), '#140a14', op='paint', k=.004)
        for i in range(6): h.box((-.045 + i * .018, -.13, 1.262), (.007, .012, .02), '#fff4dc', r=.003, k=.002)
        if hat == 'helm': h.ball((0, .02, 1.42), (.15, .16, .12), wcol, k=.01, metal=.7, rough=.4); h.torus((0, 0, 1.4), .15, .015, trim, metal=.8)
    if hat == 'wide': h.torus((0, 0, 1.44), .15, .055, cloth, k=.02, sy=1); h.ball((0, 0, 1.46), (.24, .24, .025), cloth, k=.02); h.limb((0, .02, 1.48), (0, .08, 1.7), .12, .03, cloth, k=.04)
    if hat == 'horns' :
        for sg in (-1, 1): h.bend([(sg * .1, 0, 1.44), (sg * .24, .0, 1.52), (sg * .24, -.05, 1.7)], [.045, .035, .004], '#e8d8b8', k=.01)
    if hat == 'bandana': h.ball((0, .02, 1.41), (.146, .14, .11), scarf or '#c83a3a', k=.006); h.bend([(0, .15, 1.4), (.04, .25, 1.36), (.02, .33, 1.26)], [.035, .035, .008], scarf or '#c83a3a')
    if hat == 'top': h.ball((0, .02, 1.44), (.2, .2, .018), cloth, k=.004); h.limb((0, .02, 1.45), (0, .03, 1.68), .12, .135, cloth, k=.005); h.torus((0, .02, 1.48), .125, .018, trim)
    f = R.part('armF', 'torso', (-.21 * B, 0, 1.08), bm)
    fb = [(-.21 * B, 0, 1.08), (-.33 * B, .0, .87), (-.36 * B, -.14, .75)]
    if bone: f.limb(fb[0], fb[1], .032, .028, skin, k=.01); f.limb(fb[1], fb[2], .028, .025, skin, k=.01)
    else: f.bend(fb, [.085 * B, .068 * B, .058 * B] if not robe else [.085, .095, .115], shade(body, 1.08), **kw)
    f.ball((-.36 * B, -.18, .74), .052, skin, k=.01)
    if plate: f.ball((-.25 * B, 0, 1.13), (.13 * B, .14 * B, .11), shade(body, 1.1), **kw); f.torus((-.26 * B, 0, 1.09), .12 * B, .014, trim, rot=(0, .5, 0), metal=.85, rough=.3)
    if weapon:
        w = R.part('weapon', 'armF', (-.36 * B, -.18, .74), METAL, res=170); held(w, weapon, (-.36 * B - .02, -.2, .74), -1)
        R.parts.insert(-1, R.parts.pop())
        R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    R.move('torso', 'sy', .014, .32).move('head', 'rot', .025, .22).move('armF', 'rot', .05, .32).move('armB', 'rot', -.05, .32, .1)
    if cape: R.move('cape', 'bend', .12, .3)
    if robe: R.move('skirt', 'sx', .02, .32)
    return R


F = figure


@art(0xa06a4a)
def knight(): return F('knight', 1.75, plate='#a8765a', trim='#d8b060', head='helm', hair='#b03030', eyes='#ffb040', weapon='sword', off='shield', bulk=1.18, skin='#6a5048')
@art(0xe8e4d0)
def skeleton(): return F('skeleton', 1.65, bone=True, skin='#ece2c4', cloth='#7a3a3a', head='skull', hat='helm', eyes='#70e0ff', weapon='sword', wcol='#a8a098', off='shield')
@art(0x4a6a8a)
def bandit(): return F('bandit', 1.65, cloth='#4a6a90', leg='#4a3a34', head='mask', hat='bandana', scarf='#b83a3a', weapon='dagger', off='dagger', hair='#2a1a1a')
@art(0x2a4a5a)
def adept(): return F('adept', 1.7, cloth='#2a5468', robe='#24465a', trim='#8ac8c0', head='hood', eyes='#80f0ff', eglow=1., weapon='staff')
def _silver(n, **k): return F(n, 1.85, K=1.08, s=240, skin='#d8e8f8', cloth='#b8d0e8', leg='#90a8c8', boot='#7890b0', trim='#ffffff', hair='#eef6ff', eyes='#80e0ff', eglow=.8, mat=METAL, **k)
@art(0xb8d0e8)
def silverkael(): return _silver('silverkael', weapon='sword', cape='#a0b8d8')
@art(0xb8d0e8)
def silverlyra(): return _silver('silverlyra', robe='#a8c0dc', weapon='staff', hat='wide')
@art(0xb8d0e8)
def silvertobin(): return _silver('silvertobin', head='hood', robe='#c8dcf0', weapon='mace')
@art(0xb8d0e8)
def silvervex(): return _silver('silvervex', weapon='dagger', off='dagger', hat='bandana', scarf='#90b0d8')
@art(0x8ac8e8)
def glassguard(): return F('glassguard', 1.8, plate='#90c8e8', trim='#ffffff', head='helm', hair='#ffffff', eyes='#ffffff', weapon='spear', bulk=1.1)
@art(0xc8d8e8)
def yeti():
    return beast('yeti', '#c4d6ee', 2.7, K=1.25, horns=True, face='#6a8ab8')


def beast(name, c, size, K=1.2, horns=False, face='#c89878', s=180, eyes='#60d0ff', cols=None):
    """a big shaggy brute on two legs, long arms"""
    R = Rig(name, size, s, az=.55); R.K = K; d = shade(c, .72); cols = cols or [c, shade(c, 1.25), shade(c, .82)]
    fl = lambda n, m, k, sd: R.extra(n, fur(m, k, .2, cols, sd, (0, .2, -1), wide=1.5))
    def arm(nm, sg, cc):
        a = R.part(nm, 'torso', (sg * .45, 0, 1.55), FUR); a.bend([(sg * .42, 0, 1.55), (sg * .68, -.05, 1.1), (sg * .66, -.3, .7)], [.22, .19, .17], cc); a.ball((sg * .66, -.38, .56), (.17, .17, .15), face, k=.05)
        for k in range(4): a.limb((sg * .66 + (k - 1.5) * .09, -.48, .5), (sg * .66 + (k - 1.5) * .11, -.58, .36), .045, .005, '#2a2a3a', k=.01)
        R.extra(nm, fur(a, 1100, .2, cols, 3, (0, .1, -1), where=lambda p: p[:, 2] > .68, wide=1.5))
    arm('armB', 1, d)
    for sg, nm in ((1, 'legB'), (-1, 'legF')):
        l = R.part(nm, None, (sg * .24, 0, .6), FUR); l.limb((sg * .24, 0, .62), (sg * .27, -.02, .16), .21, .16, d if sg > 0 else c); l.ball((sg * .28, -.12, .09), (.17, .27, .1), face, k=.04); fl(nm, l, 800, 4)
    b = R.part('torso', None, (0, 0, .7), FUR, res=120); b.ball((0, 0, .85), (.36, .3, .32), c, k=.1); b.ball((0, .02, 1.35), (.5, .38, .4), c, k=.15); b.ball((0, .15, 1.6), (.4, .32, .26), c, k=.15); fl('torso', b, 3600, 1)
    h = R.part('head', 'torso', (0, -.15, 1.6), FUR); h.ball((0, -.3, 1.68), (.25, .24, .26), c, k=.06); h.ball((0, -.46, 1.66), (.17, .1, .17), face, k=.04); h.ball((0, -.52, 1.57), (.12, .09, .08), face, k=.04)
    R.extra('head', fur(h, 900, .16, cols, 2, (0, .6, -.8), where=lambda p: (p[:, 1] > -.44) , wide=1.5))
    f = R.part('face', 'head', (0, -.5, 1.68))
    for sg in (-1, 1): f.ball((sg * .075, -.545, 1.7), (.036, .02, .026), eyes, glow=1., k=.003); f.limb((sg * .14, -.51, 1.765), (sg * .03, -.565, 1.735), .03, .024, shade(face, .6), k=.01)
    f.bend([(-.09, -.575, 1.54), (0, -.61, 1.555), (.09, -.575, 1.54)], [.014, .02, .014], '#1a1020', k=.004); teeth(f, [(-.06, -.6, 1.54), (.06, -.6, 1.54)], .022, down=False, h=3.4)
    if horns:
        hn = R.part('horns', 'head', (0, -.3, 1.85), STONE, res=130)
        for sg in (-1, 1): hn.bend([(sg * .18, -.28, 1.82), (sg * .45, -.22, 1.9), (sg * .62, -.35, 2.1), (sg * .52, -.48, 2.3)], [.09, .08, .055, .006], '#a8e0f8', k=.02, rough=.25, glow=.12)
    arm('armF', -1, c)
    R.move('torso', 'sy', .025, .3).move('armF', 'rot', .06, .3).move('armB', 'rot', -.06, .3).move('head', 'rot', .04, .25)
    return R


if __name__ == '__main__':
    main()
