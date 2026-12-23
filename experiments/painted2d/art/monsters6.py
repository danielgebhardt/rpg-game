"""Named foes in human shape (and a horse, a throne and a choir)."""
from mon_lib import *
from monsters5 import *
from monsters3 import figure


def coatman(R, c, lining, trim, sh=.19, w=1., legc='#3a2c28', boot='#2a1e1a', waist=None, hem=.38, belly=0., split=True, torn=0., shirt='#e8dcc4', step=.08, sash=None):
    """a man in a long coat: legs, coat tails (bending), torso with lapels"""
    ct = R.part('coat', 'torso', (0, .08, 1.0), VEL, bend=True); ct.ball((0, .06, 1.02), .03, c)
    for sg in (1, -1): R.extra('coat', cloth([(sg * .17 * w, -.09, 1.05), (sg * .16 * w, .06, 1.05), (0, .13, 1.05)], [(sg * .30 * w, -.10, hem), (sg * .28 * w, .26, hem - .06), (sg * .01, .34, hem)], c, trim, lining, folds=2, depth=.028, torn=torn, tn=4, seed=sg + 2))
    legs(R, .10 * w, .98, legc, boot, .46, .088, step=step, spread=.02)
    t = R.part('torso', None, (0, 0, 1.0), VEL, res=130); t.ball((0, 0, 1.04), (.155 * w, .115, .12), waist or legc, k=.05); t.ball((0, -.01 - belly * .4, 1.27), (.19 * w, .135 + belly, .19), c, k=.08); t.limb((-.13 * w, 0, 1.41), (.13 * w, 0, 1.41), .075, .075, c, k=.05)
    t.box((0, -.16 - belly, 1.24), (.062 * w, .12, .19), shirt, k=.010, op='paint', taper=-.5)
    for sg in (-1, 1): t.limb((sg * .058 * w, -.13 - belly * 1.2, 1.08), (sg * .095 * w, -.095 - belly * .4, 1.42), .020, .036, shade(c, .8), k=.01, flat=(1, .6))
    for z in (1.12, 1.2, 1.28):
        for sg in (-1, 1): t.ball((sg * .10 * w, -.125 - belly * 1.15, z), .014, trim, k=.003, **GOLD)
    t.torus((0, -belly * .4, 1.05), .152 * w, .030, sash or '#4a2c1c', sy=.8 + belly * 1.2, k=.006)
    if not sash: t.box((0, -.13 - belly * 1.2, 1.05), (.036, .014, .03), trim, r=.006, **GOLD)
    R.move('coat', 'bend', .10, .35).move('torso', 'sy', .014, .35).move('head', 'rot', .03, .27)
    return t


def idle_arms(R, a=.05): R.move('armF', 'rot', a, .35).move('armB', 'rot', -a, .35, .2); return R


def pistol(m, p, d=(0, -1, .12)):
    p, d = np.array(p, float), np.array(d, float); d /= np.linalg.norm(d); m.limb(p + [0, 0, -.02], p + d * .05 + [0, 0, .04], .024, .02, '#6a3a22', k=.004); m.limb(p + d * .03 + [0, 0, .045], p + d * .30 + [0, 0, .045], .020, .017, '#a8a4b0', k=.004, **STEEL); m.torus(p + d * .30 + [0, 0, .045], .022, .008, '#e0b850', rot=(1.571, 0, 0), k=.003, **GOLD); m.ball(p + d * .02 + [0, 0, .075], .018, '#e0b850', k=.004, **GOLD)


@art(0x5a8a4a)
def nettle():  # a wide man in a long green coat, tricorn, spectacles, two pistols, the ledger on its chain
    R = Rig('nettle', 2.15, 215, az=.62); R.K = 1.12; c = '#4a8044'; g = '#e8c050'
    ab = arm(R, 'armB', (.27, 0, 1.38), (.40, -.06, 1.16), (.36, -.32, 1.18), .078, shade(c, .75), '#c8503a', '#e0a888', g); pistol(ab, (.36, -.40, 1.18), (.1, -1, .15))
    t = coatman(R, c, '#c89a40', g, w=1.42, belly=.10, waist='#d8b070', shirt='#e8c878', legc='#e0d4bc', boot='#2c2020', hem=.32)
    for sg in (-1, 1):
        t.ball((sg * .27, 0, 1.45), (.10, .10, .04), g, k=.006, **GOLD)
        for i in range(7): a = i * .9; t.limb((sg * .27 + math.cos(a) * .085, math.sin(a) * .085, 1.44), (sg * .28 + math.cos(a) * .10, math.sin(a) * .10, 1.37), .014, .010, g, k=.003, **GOLD)
    b = R.part('ledger', 'torso', (-.2, -.16, 1.04), HIDE); b.box((-.21, -.20, .86), (.10, .04, .13), '#8a3a2c', r=.012, rot=(0, .12, -.3), k=.003); b.box((-.212, -.205, .86), (.088, .044, .118), '#f0e4c4', r=.004, rot=(0, .12, -.3), k=.002); b.box((-.225, -.235, .87), (.05, .012, .05), g, r=.006, rot=(0, .12, -.3), k=.002, **GOLD)
    for i in range(5): b.torus((-.21 + .01 * i, -.17, 1.0 + .02 * i), .016, .005, g, rot=(1.2 * (i % 2), .5, 0), k=.002, **GOLD)
    R.move('ledger', 'rot', .08, .5)
    face(R, 1.68, .90, dict(hair='#c8602c', skin='#eab494', style='short', hat='tricorn', hatc='#2f5c34', eye='#5a7a30', accent=g, mood='grin', beard=.03), neck=1.45)
    def specs():
        m = Clay(); f = lambda x, z: (x * .90, -.185 * .90 - .012, 1.68 + z * .90)
        for sg in (-1, 1): m.torus(f(sg * .083, -.008), .050, .0065, '#e8c050', rot=(1.571, 0, sg * .35), k=.002, **GOLD); m.limb((sg * .12, -.155, 1.675), (sg * .185, -.01, 1.69), .005, .005, '#e8c050', k=.002, **GOLD)
        m.limb((-.03, -.19, 1.678), (.03, -.19, 1.678), .006, .006, '#e8c050', k=.002, **GOLD); m.bend([(-.12, -.05, 1.90), (-.2, .06, 2.02), (-.16, .22, 2.08)], [.02, .045, .006], '#f4f0e8', k=.006, flat=(0, .4)); return add_clay('specs', m, 170)
    R.extra('head', specs)
    a = arm(R, 'armF', (-.27, 0, 1.38), (-.44, .0, 1.16), (-.42, -.28, 1.10), .082, c, '#d0563e', '#eab494', g); pistol(a, (-.42, -.36, 1.10), (0, -1, .22))
    return idle_arms(R)


@art(0xa83a2a)
def merrow():  # captain of the Gull Cutthroats: crimson greatcoat, feathered tricorn, rapier, hook
    R = Rig('merrow', 2.3, 215, az=.68); R.K = 1.14; c = '#a82c2a'; g = '#e8c050'
    ab = R.part('armB', 'torso', (.19, 0, 1.40), VEL); ab.bend([(.19, 0, 1.40), (.32, -.05, 1.18), (.30, -.32, 1.22)], [.076, .066, .06], shade(c, .75)); ab.limb((.30, -.28, 1.21), (.30, -.37, 1.23), .062, .05, g, **GOLD); ab.bend([(.30, -.38, 1.23), (.30, -.50, 1.24), (.30, -.55, 1.34), (.30, -.47, 1.40), (.30, -.42, 1.35)], [.022, .021, .018, .014, .004], '#d0d4e0', **STEEL)
    coatman(R, c, '#3a2440', g, legc='#e0d4bc', boot='#2c2020', sash='#3a5a9a', step=.13, hem=.24)
    face(R, 1.68, .84, dict(hair='#3a2018', skin='#dca47e', style='sleek', hat='tricorn', hatc='#3a1c24', eye='#4a8a9a', accent=g, mood='grin', beard=.05), neck=1.45)
    def fe():
        m = Clay(); m.bend([(-.10, -.08, 1.88), (-.16, .12, 2.06), (-.10, .34, 2.06), (-.06, .46, 1.92)], [.02, .055, .05, .006], '#f0f0f4', k=.006, flat=(0, .4)); m.ball((-.13, -.10, 1.60), .016, g, k=.003, **GOLD); return add_clay('fe', m, 120, clay_mat(**FUR))
    R.extra('head', fe)
    arm(R, 'armF', (-.19, 0, 1.40), (-.36, .06, 1.22), (-.40, -.16, 1.12), .08, c, '#5a1c24', '#dca47e', g, mat=VEL)
    w = R.part('weapon', 'armF', (-.40, -.22, 1.10), METAL, res=200); blade(w, (-.40, -.22, 1.10), (-.44, -.02, 2.02), .030, '#d8dce8', 0, g, .12); w.ball((-.40, -.22, 1.13), (.06, .06, .05), g, k=.004, **GOLD); R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    return idle_arms(R)


@art(0x5a8a7a)
def gristle():  # captain of the Black Gull: a barrel of a man in oilskins, sou'wester, anchor on a chain
    R = Rig('gristle', 2.35, 210, az=.62); R.K = 1.16; c = '#4e8272'; g = '#c89a50'
    ab = arm(R, 'armB', (.29, 0, 1.38), (.44, -.02, 1.14), (.42, -.24, 1.00), .092, shade(c, .75), '#2a4640', '#c88e6c', None, hs=1.25)
    for i in range(7): ab.torus((.42, -.30 - .012 * i, .96 - i * .05), .026, .010, '#8a8f9c', rot=(1.571 * (i % 2), 0, .5), k=.002, **STEEL)
    t = coatman(R, c, '#2a3a3a', '#d8d0a8', w=1.55, belly=.08, legc='#3a4448', boot='#e0a83a', shirt='#c8b48a', hem=.40)
    t.torus((0, -.01, 1.47), .13, .05, '#d8a83a', k=.02, rot=(.2, 0, 0))
    face(R, 1.70, .92, dict(hair='#7a8488', skin='#c88e6c', style='short', hat='wide', hatc='#e0a83a', eye='#6a8a8a', accent='#8a6a2a', mood='stern', beard=.13, wide=1), neck=1.47)
    a = arm(R, 'armF', (-.29, 0, 1.38), (-.47, .04, 1.18), (-.48, -.18, 1.08), .10, c, '#2a4640', '#c88e6c', None, hs=1.3)
    w = R.part('weapon', 'armF', (-.48, -.26, 1.07), METAL, res=190); s = '#5c6474'
    w.limb((-.48, -.26, .92), (-.48, .10, 1.86), .032, .036, s, **STEEL); w.torus((-.48, -.29, .84), .055, .016, s, rot=(0, 1.571, 0), **STEEL); w.bend([(-.48, -.22, 2.02), (-.48, .06, 1.98), (-.48, .14, 1.93), (-.48, .28, 1.88), (-.48, .42, 1.66)], [.012, .05, .058, .05, .012], s, k=.01, **STEEL); w.limb((-.48, .39, 1.76), (-.48, .30, 1.62), .05, .004, s, **STEEL); w.limb((-.48, -.20, 1.96), (-.48, -.14, 1.84), .05, .004, s, **STEEL); w.limb((-.48, -.14, 1.10), (-.48, .08, 1.02), .022, .022, '#8a5a34', k=.004)
    R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    return idle_arms(R, .04)


def gown(R, c, trim, z1=1.12, r0=.42, r1=.13, z0=.03, folds=11, depth=.035, mat=VEL, name='skirt', y=0., **kw):
    r = R.part(name, 'torso', (0, y, 1.0), mat, res=150); r.skirt(z0, z1, r0, r1, c, folds=folds, depth=depth, sy=.84, c=(0, y), **kw)
    if trim: r.skirt(z0, z0 + .05, r0 + .012, r0 - .004, trim, folds=folds, depth=depth, sy=.84, k=.006, c=(0, y), **GOLD)
    R.move(name, 'sx', .02, .3); return r


@art(0x3a3450)
def wray():  # Madam Wray: the housekeeper who never stopped. High lace collar, bun, ring of keys, three cold candles
    R = Rig('wray', 2.3, 215, az=.64); R.K = 1.16; c = '#40365e'; lace = '#d8d4e0'
    for i, x in enumerate((-.26, -.05, .18)): m = R.part(f'mist{i}', 'skirt', (x, .1, .35), CLOTH, bend=True, post=fade(.7)); m.bend([(x, .1, .4), (x + .03, .16, .2), (x - .1, .26, .06), (x - .04, .40, .02)], [.17, .15, .10, .01], shade(c, .7 + .12 * i), k=.05); R.move(f'mist{i}', 'bend', .3, .3 + .05 * i, .3 * i)
    ab = arm(R, 'armB', (.16, 0, 1.40), (.29, -.03, 1.16), (.20, -.27, 1.10), .055, shade(c, .75), lace, '#b8b0c0', mat=VEL, puff=.45)
    ab.torus((.20, -.34, 1.02), .085, .010, '#c8a860', rot=(0, 1.2, .5), k=.003, **GOLD)
    for i in range(5): a = -.9 + i * .45; p = np.array([.20 + .03 * math.sin(a), -.34 + .085 * math.sin(a), 1.02 - .085 * math.cos(a)]); q = p + np.array([0, .05 * math.sin(a), -.13]); ab.limb(p, q, .008, .008, '#c8a860', k=.002, **GOLD); ab.box(q + [0, -.014, 0], (.006, .02, .016), '#c8a860', r=.003, k=.002, **GOLD)
    s = gown(R, c, None, z0=.10, r0=.38, r1=.10); s.fn(lambda p: np.maximum(np.maximum(np.abs(np.sqrt(p[..., 0] ** 2 + (p[..., 1] / .84) ** 2) - (.395 - (p[..., 2] - .1) * .275)) - .014, np.abs(p[..., 0]) - .15 - (1.0 - p[..., 2]) * .05), np.maximum(.20 - p[..., 2], np.maximum(p[..., 2] - 1.06, p[..., 1]))) * .8, (-.3, -.4, .18), (.3, 0, 1.08), lace, k=.01)
    t = R.part('torso', None, (0, 0, 1.0), VEL, res=130); t.limb((0, 0, 1.04), (0, 0, 1.36), .095, .125, c, k=.05, flat=(1, .8)); t.ball((0, 0, 1.41), (.155, .09, .06), c, k=.05); t.limb((0, 0, 1.42), (0, .0, 1.57), .062, .068, lace, k=.01); t.torus((0, 0, 1.575), .072, .014, '#f0ecf4', k=.004); t.torus((0, 0, 1.06), .104, .018, lace, sy=.85)
    for i in range(6): t.ball((0, -.095 - .003 * i, 1.13 + i * .05), .012, '#0c0814', k=.003, rough=.1)
    t.ball((0, -.08, 1.49), .022, '#7ab8ff', k=.003, glow=.6)
    face(R, 1.74, .78, dict(hair='#7c7890', skin='#c4bccb', style='bun', eye='#6a90c8', mood='stern', gaunt=1, fem=1, old=0.), neck=1.52)
    a = arm(R, 'armF', (-.16, 0, 1.40), (-.33, -.01, 1.17), (-.44, -.10, 1.26), .058, c, lace, '#c4bccb', mat=VEL, puff=.5)
    w = R.part('weapon', 'armF', (-.46, -.14, 1.28), METAL, res=190); g = '#d0b060'; x, y = -.46, -.15
    w.limb((x, y, 1.0), (x, y, 1.42), .018, .022, g, **GOLD); w.ball((x, y, 1.26), .032, g, **GOLD); w.limb((x, y, .98), (x, y, 1.02), .06, .02, g, **GOLD)
    for d, h in ((-.15, 1.50), (0, 1.58), (.15, 1.50)): w.bend([(x, y, 1.36), (x + d * .4, y + d * .5, 1.33), (x + d * .7, y + d, h - .07)], [.013, .012, .014], g, k=.006, **GOLD); w.limb((x + d * .7, y + d, h - .06), (x + d * .7, y + d, h - .04), .035, .03, g, **GOLD); w.limb((x + d * .7, y + d, h - .04), (x + d * .7, y + d, h + .08), .020, .019, '#f0ead8', k=.004)
    f = R.part('flames', 'weapon', (x, y, 1.6), GEL)
    for d, h in ((-.15, 1.50), (0, 1.58), (.15, 1.50)): flame(f, (x + d * .7, y + d, h + .13), .15, .032, '#4a90ff', '#e0f4ff')
    A = R.parts; k = next(i for i, p in enumerate(A) if p['name'] == 'armF'); A.append(A.pop(k)); R.move('flames', 'sy', .06, 1.9)
    return idle_arms(R)


@art(0x2e4a6a)
def paintedlord():  # stepping out of his gilt frame, half the paint run off his face
    R = Rig('paintedlord', 2.6, 200, az=.62); R.K = 1.16; c = '#2f5c90'; g = '#e0b04c'
    f = R.part('frame', None, (0, .4, 0), METAL, res=170); H = [(-.52, .42), (.52, .42)]
    f.box((0, .46, 1.12), (.50, .02, 1.04), '#3a2c3c', r=.004); f.box((0, .44, 1.2), (.48, .02, .9), '#5a4a58', k=.3, op='paint')
    for sg in (-1, 1): f.box((sg * .54, .42, 1.12), (.065, .05, 1.12), g, r=.03, **GOLD)
    for z in (.06, 2.18): f.box((0, .42, z), (.60, .05, .065), g, r=.03, **GOLD)
    for sg in (-1, 1):
        for z in (.06, 1.12, 2.18): f.ball((sg * .54, .38, z), (.11, .06, .11), g, k=.03, **GOLD); f.torus((sg * .54, .33, z), .06, .02, g, rot=(1.571, 0, 0), **GOLD)
    f.bend([(-.2, .4, 2.22), (0, .38, 2.36), (.2, .4, 2.22)], [.04, .07, .04], g, **GOLD)
    ab = arm(R, 'armB', (.18, 0, 1.40), (.30, .02, 1.17), (.20, -.16, 1.04), .068, shade(c, .78), '#e8dcc0', '#e8c8b0', g, mat=VEL)
    t = coatman(R, c, '#9a2c3c', g, legc='#e4d8c0', boot='#2a2028', shirt='#f0e4c8', step=.17, hem=.22); t.ball((0, -.12, 1.42), (.05, .05, .07), '#f0ece4', k=.02); t.ball((0, -.13, 1.35), (.045, .04, .05), '#e4dcd0', k=.02); t.limb((.16, -.08, 1.42), (-.13, -.12, 1.08), .026, .026, '#a02c3c', k=.006)
    face(R, 1.68, .83, dict(hair='#cfc4b4', skin='#ecccb4', style='sleek', eye='#3a6ac0', mood='stern'), neck=1.46)
    def run():
        m = Clay()
        for x, z0, z1, q in ((-.115, 1.68, 1.42, '#ecccb4'), (-.085, 1.60, 1.36, '#e8b098'), (-.045, 1.56, 1.46, '#3a6ac0'), (-.14, 1.75, 1.50, '#cfc4b4')): m.limb((x, -.155 + abs(x) * .4, z0), (x, -.165 + abs(x) * .3, z1), .014, .020, q, k=.006, rough=.15)
        return add_clay('run', m, 130)
    R.extra('head', run)
    arm(R, 'armF', (-.18, 0, 1.40), (-.35, -.01, 1.22), (-.33, -.30, 1.22), .072, c, '#e8dcc0', '#e8c8b0', g, mat=VEL)
    w = R.part('weapon', 'armF', (-.33, -.36, 1.22), METAL, res=200); blade(w, (-.33, -.36, 1.22), (-.40, -1.12, 1.60), .024, '#e4e8f4', .1, g, .10); R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    d = R.part('drips', None, (0, 0, 0), GEL)
    for x, y, q, k in ((-.3, -.1, c, .10), (.1, -.25, '#9a2c3c', .07), (-.05, .1, '#e0b04c', .06), (.3, .0, c, .09), (-.12, -.3, '#e8c8b0', .05)): d.ball((x, y, .008), (k, k, .016), q, k=.006, rough=.1)
    R.move('frame', 'rot', .006, .15); return idle_arms(R)


@art(0x7a3050)
def paintedlady():  # a wide gown of wet paint, piled hair, a fan of palette knives
    R = Rig('paintedlady', 2.6, 200, az=.6); R.K = 1.16; c = '#a83464'; g = '#e0b04c'; W = '#f0d0c0'
    ab = arm(R, 'armB', (.15, 0, 1.40), (.28, -.04, 1.20), (.36, -.24, 1.14), .052, W, None, W, None, mat=SKIN); ab.ball((.17, 0, 1.40), (.085, .08, .075), shade(c, .85), k=.02)
    s = gown(R, c, None, r0=.60, r1=.11, folds=9, depth=.05); s.torus((0, 0, .98), .13, .022, g, sy=.8, **GOLD)
    for i in range(16):
        a = -2.9 + i * .37; r = .60; q = [c, '#e06a90', '#5a2c80', g, '#e8d8e0'][i % 5]; s.limb((math.cos(a) * r * .60, math.sin(a) * r * .5, .52 + .1 * (i % 3)), (math.cos(a) * r * 1.0, math.sin(a) * r * .86, .05), .026, .042, q, k=.02, rough=.15)
        s.ball((math.cos(a) * r * 1.08, math.sin(a) * r * .92, .02), (.075, .075, .02), q, k=.02, rough=.12)
    t = R.part('torso', None, (0, 0, 1.0), VEL, res=130); t.limb((0, 0, 1.02), (0, -.01, 1.30), .088, .118, c, k=.05, flat=(1, .85)); t.ball((0, -.03, 1.33), (.125, .095, .07), c, k=.03); t.ball((0, 0, 1.41), (.14, .085, .055), W, k=.03); t.limb((0, 0, 1.42), (0, 0, 1.56), .042, .042, W, k=.02); t.torus((0, -.01, 1.50), .052, .012, g, **GOLD); t.ball((0, -.068, 1.47), .022, '#50c0a0', k=.003, glow=.3)
    for i in range(5): t.ball(((i - 2) * .05, -.105 + abs(i - 2) * .012, 1.385), (.032, .02, .02), '#f4e0e4', k=.008)
    face(R, 1.72, .80, dict(hair='#5a2438', skin=W, style='updo', eye='#c03a70', mood='stern', fem=1), neck=1.52)
    def up():
        m = Clay(); h = '#5a2438'
        for x, y, z, r in ((0, .04, 1.93, .13), (-.05, .06, 2.05, .11), (.05, .04, 2.13, .085), (.0, .05, 2.22, .06), (-.11, .03, 1.95, .07), (.11, .03, 1.97, .07)): m.ball((x, y, z), (r, r * .95, r * .8), h if z < 2.1 else shade(h, 1.2), k=.025)
        for q in range(6): a = q * 1.05; m.ball((math.cos(a) * .12, .04 + math.sin(a) * .11, 1.94 + .05 * (q % 2)), .022, ['#f0f0e8', g][q % 2], k=.003, rough=.2)
        m.ball((.066, -.150, 1.715), (.05, .03, .045), '#7a2a90', k=.01, rough=.15); m.limb((.066, -.168, 1.69), (.07, -.155, 1.56), .016, .012, '#7a2a90', k=.01, rough=.15)
        return add_clay('up', m, 150, clay_mat(**PP.HAIRM))
    R.extra('head', up)
    a = arm(R, 'armF', (-.15, 0, 1.40), (-.33, .02, 1.18), (-.42, -.12, 1.08), .054, W, None, W, None, mat=SKIN); a.ball((-.17, 0, 1.40), (.09, .085, .08), c, k=.02)
    w = R.part('fan', 'armF', (-.44, -.16, 1.08), METAL, res=200)
    for i in range(7):
        q = .75 + i * .32; d = np.array([0, -math.cos(q), math.sin(q)]); p = np.array([-.45 - .003 * i, -.17, 1.09]); w.limb(p, p + d * .16, .012, .012, '#8a4a2c', k=.003); w.limb(p + d * .17, p + d * .40, .020, .042, '#d8dce8', k=.003, flat=(0, .25), **STEEL); w.ball(p + d * .42, (.014, .05, .05), ['#e06a90', '#50b0c0', g, '#7a48c0'][i % 4], k=.02, rough=.15)
    R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]; R.move('fan', 'rot', .10, .6)
    return idle_arms(R)


@art(0x9aa0ff)
def hollowqueen():  # a queen of moths, all gown and empty dress: moon wings, a crown of feelers, no face but two moons
    R = Rig('hollowqueen', 3.0, 180, az=.5); R.K = 1.24; c = '#7c80e0'; pale = '#d8dcff'; dk = '#3a3a8c'
    def wing(nm, sg):
        w = R.part(nm, 'torso', (sg * .05, .10, 1.35), post=fade(.95)); w.ball((sg * .06, .1, 1.35), .05, dk)
        def f():
            out = []; k = 1. if sg < 0 else .82
            for (cx, cz, rx, rz, tl, ph) in ((.74, 1.86, .74, .42, .62, 0), (.60, .92, .56, .34, -.72, 1)):
                T = np.linspace(0, 6.283, 72, endpoint=False); V = [(sg * cx, .12, cz)]; C = [lin(rgb('#fff4d0'))]; ring = ((.16, '#fff4d0'), (.22, '#2c2c70'), (.30, '#fff0c0'), (.36, c), (.62, pale), (.82, c), (.95, dk), (1., '#20205a'))
                for r, q in ring:
                    for t in T:
                        rr = r * (1 + (.075 * math.sin(9 * t + ph) + .05 * math.sin(4 * t)) * r ** 2); x, z = math.cos(t) * rx * rr, math.sin(t) * rz * rr; V.append((sg * (cx + x * math.cos(tl) - z * math.sin(tl)), .12 + .09 * r, cz + x * math.sin(tl) + z * math.cos(tl))); C.append(lin(rgb(q)) * k * (1 - .10 * (math.sin(t * 14) > .6)))
                n = 72; F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
                for q in range(len(ring) - 1): F += [(1 + q * n + i, 1 + (q + 1) * n + i, 1 + (q + 1) * n + (i + 1) % n, 1 + q * n + (i + 1) % n) for i in range(n)]
                out.append(add_mesh('w', V, F, np.array(C), .5, .10, 0, leaf_mat()))
            return out
        R.extra(nm, f); R.move(nm, 'sx', .16, .55)
    wing('wingB', 1); wing('wingF', -1)
    for i, x in enumerate((-.2, 0, .2)): m = R.part(f'train{i}', 'skirt', (x, .12, .4), CLOTH, bend=True, post=fade(.85)); m.bend([(x, .12, .45), (x - .04, .2, .22), (x + .05, .34, .1), (x - .05, .55, .05)], [.16, .13, .08, .006], [dk, c, '#5a5cc0'][i], k=.04); R.move(f'train{i}', 'bend', .35, .3 + .04 * i, .3 * i)
    ab = arm(R, 'armB', (.12, 0, 1.44), (.30, -.05, 1.30), (.40, -.24, 1.42), .034, dk, None, '#b8bcf0', None); 
    s = gown(R, c, None, z0=.10, z1=1.2, r0=.36, r1=.075, folds=10, depth=.04); R.extra('skirt', feathers([((math.cos(a) * .08, math.sin(a) * .07, 1.12 - .24 * j), (math.cos(a) * (.40 + .05 * j), math.sin(a) * .4, -1), .42, .075, [pale, c, '#a0a4f0', dk][(i + j) % 4]) for j in range(3) for i, a in enumerate(np.linspace(0, 6.283, 13 + 3 * j)[:-1])]))
    t = R.part('torso', None, (0, 0, 1.15), VEL, res=120); t.limb((0, 0, 1.12), (0, 0, 1.36), .062, .092, dk, k=.04, flat=(1, .85)); t.ball((0, 0, 1.43), (.115, .08, .055), pale, k=.04); t.limb((0, 0, 1.44), (0, 0, 1.6), .032, .032, '#b8bcf0', k=.02); t.ball((0, -.08, 1.38), .034, '#fff4d0', glow=1., k=.004)
    R.extra('torso', fur(t, 900, .12, [pale, '#ffffff', '#b0b4f0'], 3, (0, .2, .6), where=lambda p: p[:, 2] > 1.38, wide=1.6))
    h = R.part('head', 'torso', (0, 0, 1.56), SKIN, res=120); h.ball((0, -.01, 1.74), (.118, .118, .135), '#c8ccf4', k=.03); h.ball((0, -.05, 1.655), (.062, .068, .055), '#c8ccf4', k=.05); h.ball((0, .04, 1.79), (.135, .125, .115), pale, k=.02)
    for sg in (-1, 1):
        h.ball((sg * .050, -.118, 1.738), (.036, .02, .030), '#1a1848', k=.004, rot=(0, sg * .4, 0)); h.ball((sg * .050, -.134, 1.738), (.016, .012, .016), '#fff4d0', glow=1., k=.003)
        h.bend([(sg * .05, -.02, 1.86), (sg * .16, -.05, 2.05), (sg * .34, -.06, 2.18), (sg * .42, -.06, 2.10)], [.018, .015, .010, .005], dk)
    def crown():
        rows = []
        for sg in (-1, 1):
            P = [np.array([sg * .05, -.02, 1.86]), np.array([sg * .16, -.05, 2.05]), np.array([sg * .34, -.06, 2.18]), np.array([sg * .42, -.06, 2.10])]
            for i in range(14): q = .25 + i / 14 * 2.7; j = min(2, int(q)); p = P[j] + (P[j + 1] - P[j]) * (q - j); d = P[j + 1] - P[j]; n = np.array([-d[2], 0, d[0]]); n /= np.linalg.norm(n); rows += [(p, n * e + d * 2, .11 * (1.1 - i / 20), .013, pale) for e in (-1, 1)]
        for i in range(7): a = (i - 3) * .28; rows.append(((math.sin(a) * .11, -.06, 1.85), (math.sin(a), -.1, math.cos(a) * 1.6), .20 - .02 * abs(i - 3), .022, ['#fff4d0', pale][i % 2]))
        return feathers(rows)()
    R.extra('head', crown); h.bend([(-.022, -.108, 1.655), (0, -.115, 1.652), (.022, -.108, 1.655)], [.005, .007, .005], '#5a3a78', k=.002)
    a = arm(R, 'armF', (-.12, 0, 1.44), (-.30, -.02, 1.28), (-.34, -.27, 1.36), .036, '#5a5cc0', None, '#c8ccf4', None); m = R.part('moon', 'armF', (-.34, -.36, 1.50), GEL); m.ball((-.34, -.38, 1.52), .085, '#fff4d0', glow=.9, k=.003); m.ball((-.31, -.44, 1.55), .075, '#a8a8f0', k=.01, op='paint')
    d = R.part('dust', None, (0, 0, 1.2), post=fade(.9)); rng = np.random.default_rng(3)
    for i in range(20): d.ball((rng.uniform(-1.1, 1.1), -.2, rng.uniform(.2, 2.3)), rng.uniform(.006, .016), '#fff4d0', glow=1., k=.002)
    R.move('dust', 'y', .10, .16).move('root', 'y', .05, .27).move('moon', 'y', .02, .5).move('head', 'rot', .03, .27)
    return idle_arms(R, .06)


@art(0xc8b8f0)
def mirrorqueen():  # hanging mirrors for a gown, an empty glass where the face should be, a crown of knives
    R = Rig('mirrorqueen', 3.0, 180, az=.5); R.K = 1.2; g = '#e8c860'; gl = '#a8bcec'; dk = '#5a5aa0'; M = dict(rough=.05, metal=.55); rng = np.random.default_rng(7)
    def shard(m, p, d, L, w, col, gw=0.): p, d = np.array(p, float), np.array(d, float); d /= np.linalg.norm(d); m.limb(p, p + d * L * .3, w * .5, w, col, k=.003, flat=(1, .3), glow=gw, **M); m.limb(p + d * L * .3, p + d * L, w, .004, shade(col, 1.12), k=.003, flat=(1, .3), glow=gw, **M)
    hl = R.part('halo', 'torso', (0, .22, 1.6), METAL, res=190)
    for i in range(9):
        a = i / 9 * 6.283 + .17; x, z = math.cos(a) * .62, 1.62 + math.sin(a) * .62; hl.ball((x, .22, z), (.115, .02, .15), g, k=.003, rot=(0, -a + 1.571, 0), **GOLD); hl.ball((x, .205, z), (.095, .02, .128), ['#d0e0ff', '#a8bcec', '#c8b0f0'][i % 3], k=.002, rot=(0, -a + 1.571, 0), **M); hl.limb((math.cos(a) * .40, .22, 1.62 + math.sin(a) * .40), (math.cos(a) * .48, .22, 1.62 + math.sin(a) * .48), .016, .02, g, k=.004, **GOLD)
    hl.torus((0, .23, 1.62), .40, .014, g, rot=(1.571, 0, 0), **GOLD); R.move('halo', 'rot', .22, .09)
    ab = R.part('armB', 'torso', (.15, 0, 1.44), GEL, res=130); ab.bend([(.15, 0, 1.44), (.30, -.05, 1.22), (.46, -.26, 1.30)], [.05, .036, .026], shade(gl, .8), **M)
    for q in range(4): shard(ab, (.46 + (q - 1.5) * .02, -.28, 1.30), ((q - 1.5) * .25, -1, .25 - .15 * abs(q - 1.5)), .30, .02, gl)
    s = R.part('skirt', 'torso', (0, 0, 1.05), GEL, res=190); s.skirt(.1, 1.1, .30, .08, dk, folds=8, depth=.03)
    for j in range(4):
        n = 8 + 3 * j
        for i in range(n): a = i / n * 6.283 + j * .3; r = .075 + .072 * j; shard(s, (math.cos(a) * r, math.sin(a) * r * .85, 1.06 - .22 * j), (math.cos(a) * .32, math.sin(a) * .28, -1), .42 + .05 * j, .062 + .012 * j, [gl, '#d4dcff', '#b8a4e8', '#8a9ce0'][(i + j) % 4])
    R.move('skirt', 'sx', .02, .3)
    t = R.part('torso', None, (0, 0, 1.05), GEL, res=150); t.limb((0, 0, 1.02), (0, 0, 1.32), .075, .11, dk, k=.03, flat=(1, .8), **M); t.ball((0, 0, 1.42), (.15, .09, .06), gl, k=.04, **M); t.limb((0, 0, 1.42), (0, 0, 1.60), .034, .034, gl, k=.02, **M); t.torus((0, 0, 1.05), .088, .018, g, sy=.85, **GOLD); t.ball((0, -.09, 1.30), (.05, .02, .07), '#e8f0ff', k=.004, glow=.4, **M)
    for sg in (-1, 1): [shard(t, (sg * .13, .0, 1.46), (sg * (1 + .3 * q), .1 * q, .9 - .55 * q), .26, .035, '#d4dcff') for q in range(3)]
    h = R.part('head', 'torso', (0, 0, 1.58), METAL, res=170); h.ball((0, 0, 1.80), (.165, .05, .22), g, k=.004, **GOLD); h.torus((0, -.035, 1.80), .17, .022, g, rot=(1.571, 0, 0), sy=1.3, **GOLD); h.ball((0, -.035, 1.80), (.135, .035, .19), '#c8dcff', k=.003, glow=.28, **M); h.limb((-.10, -.066, 1.72), (.05, -.066, 1.92), .02, .012, '#ffffff', op='paint', k=.02, glow=.8); h.limb((-.03, -.066, 1.68), (.09, -.066, 1.85), .008, .005, '#ffffff', op='paint', k=.01, glow=.7)
    for i in range(-4, 5): a = i * .30; p = np.array([math.sin(a) * .17, .0, 1.80 + math.cos(a) * .22]); shard(h, p, (math.sin(a) * .8, 0, math.cos(a) + .25), .34 - .035 * abs(i), .026, '#e4ecff')
    for i, (x, r) in enumerate(((-.17, .028), (.17, .028))): h.ball((x, -.05, 1.80), r, '#e060a0', k=.003, rough=.1)
    af = R.part('armF', 'torso', (-.15, 0, 1.44), GEL, res=130); af.bend([(-.15, 0, 1.44), (-.33, -.02, 1.24), (-.40, -.30, 1.34)], [.054, .038, .028], gl, **M)
    for q in range(4): shard(af, (-.40 + (q - 1.5) * .02, -.32, 1.34), ((q - 1.5) * .25, -1, .5 - .15 * abs(q - 1.5)), .34, .022, '#d4dcff')
    R.move('root', 'y', .04, .25).move('head', 'rot', .03, .3); return idle_arms(R, .06)


@art(0xb8c8e0)
def oathglass():  # Ser Aldric in the mirror: a tall bearded knight, cloak and sun, both hands on the pommel, blade to the ground
    R = Rig('oathglass', 2.5, 205, az=.6); R.K = 1.18; c = '#8ca4cc'; g = '#f0e4b0'; M = dict(rough=.14, metal=.35); W = '#4a6cb0'
    cp = R.part('cape', 'torso', (0, .1, 1.45), bend=True); cp.ball((0, .1, 1.45), .02, W); R.extra('cape', cloth([(-.24, .06, 1.48), (0, .15, 1.5), (.24, .06, 1.48)], [(-.50, .34, .08), (-.05, .62, .10), (.40, .38, .08)], W, g, '#6a8cd0', folds=5, depth=.04, bulge=.05)); R.move('cape', 'bend', .10, .25)
    ab = arm(R, 'armB', (.23, 0, 1.42), (.33, -.12, 1.16), (.08, -.33, 1.12), .085, shade(c, .8), shade(c, .9), '#7a90b8', g, mat=METAL, kw=M, glove='#7a90b8', hs=1.2)
    legs(R, .11, .98, c, '#a4b8dc', .52, .10, kw=M, step=.05)
    t = R.part('torso', None, (0, 0, 1.0), METAL, res=140); t.ball((0, 0, 1.08), (.155, .12, .12), c, k=.05, **M); t.ball((0, -.01, 1.30), (.21, .155, .19), '#b4c8e8', k=.08, **M); t.skirt(.74, 1.06, .235, .15, W, folds=7, depth=.02, rough=.7, metal=0); t.torus((0, 0, 1.06), .158, .026, '#6a4a34', sy=.8)
    t.ball((0, -.155, 1.31), .058, g, k=.005, glow=.35, **GOLD); t.torus((0, -.155, 1.31), .092, .010, g, rot=(1.571, 0, 0), k=.004, **GOLD)
    for i in range(12): a = i * .5236; t.limb((math.cos(a) * .062, -.16, 1.31 + math.sin(a) * .062), (math.cos(a) * .088, -.155, 1.31 + math.sin(a) * .088), .010, .003, g, k=.003, **GOLD)
    face(R, 1.72, .84, dict(hair='#c4ccdc', skin='#c8d0e4', style='sleek', eye='#4a80c8', mood='sad', beard=.11), neck=1.48)
    a = arm(R, 'armF', (-.23, 0, 1.42), (-.36, -.12, 1.17), (-.08, -.36, 1.17), .092, '#a4b8dc', '#b4c8e8', '#8ca4cc', g, mat=METAL, kw=M, glove='#8ca4cc', hs=1.2); a.ball((-.25, 0, 1.47), (.13, .14, .10), '#b4c8e8', k=.01, **M); a.torus((-.25, 0, 1.44), .13, .014, g, rot=(0, .4, 0), **GOLD); a.ball((-.24, 0, 1.53), (.09, .10, .06), '#c8d8f4', k=.01, **M)
    w = R.part('weapon', None, (0, -.42, 1.1), METAL, res=220); blade(w, (0, -.42, 1.04), (0, -.42, .02), .062, '#dcecff', .22, g, .16, fuller='#ffffff')
    k = R.parts.pop(); R.parts.insert(next(i for i, p in enumerate(R.parts) if p['name'] == 'armB'), k); R.parts.insert(next(i for i, p in enumerate(R.parts) if p['name'] == 'armF'), R.parts.pop(next(i for i, p in enumerate(R.parts) if p['name'] == 'weapon'))); q = next(i for i, p in enumerate(R.parts) if p['name'] == 'armB'); R.parts.insert(next(i for i, p in enumerate(R.parts) if p['name'] == 'weapon'), R.parts.pop(q))
    e = R.part('glint', None, (0, 0, 1.2), GEL, post=fade(.8)); rng = np.random.default_rng(2)
    for i in range(9): x, z = rng.uniform(-.6, .6), rng.uniform(.2, 2.1); e.box((x, -.45, z), (.02, .008, .035), '#e8f4ff', r=.003, rot=(0, rng.uniform(-1, 1), 0), glow=.7, k=.002)
    R.move('glint', 'y', .05, .2).move('torso', 'sy', .014, .28).move('head', 'rot', .02, .2).move('armF', 'rot', .012, .28).move('armB', 'rot', .012, .28); return R


@art(0xd0d0e0)
def palechoir():  # five grey singers in one long shroud, mouths open; a candle that gives no light
    R = Rig('palechoir', 2.8, 190, az=.42); R.K = 1.25; c = '#9c9cb8'
    seats = [(.36, .22, 1.62, 1), (-.36, .22, 1.58, 3), (0, .26, 1.86, 0), (.20, -.02, 1.34, 4), (-.22, -.04, 1.38, 2)]
    for i, (x, y, z, k) in enumerate(seats):
        cc = shade(c, .74 + .07 * i); b = R.part(f'singer{i}', None, (x * .9, y, .5), VEL, res=140); b.skirt(.05 if i < 3 else .02, z - .2, .34, .10, cc, folds=8, depth=.035, c=(x, y)); b.ball((x, y, z - .22), (.17, .12, .08), cc, k=.06)
        b.ball((x, y + .02, z + .02), (.155, .15, .19), cc, k=.05); b.ball((x, y - .13, z + .0), (.105, .10, .135), cc, op='cut', k=.02); b.ball((x, y - .03, z + .0), (.10, .10, .13), '#ccc8d8', k=.004)
        for sg in (-1, 1): b.ball((x + sg * .040, y - .118, z + .025), (.024, .02, .020), '#1c1630', k=.006); b.limb((x + sg * .040, y - .122, z + .005), (x + sg * .046, y - .108, z - .06), .006, .004, '#5a5a90', k=.004, op='paint')
        o = .034 if k % 2 else .042; b.ball((x, y - .112, z - .055), (.024, .02, o), '#1c1024', k=.006)
        R.move(f'singer{i}', 'sy', .022, .32, i * .2).move(f'singer{i}', 'rot', .02, .21, i * .23)
    s = R.part('shroud', None, (0, 0, .6), VEL, res=150); s.skirt(.0, .92, .66, .40, c, folds=12, depth=.05, sy=.62); s.ball((0, -.02, .92), (.44, .26, .09), c, k=.08)
    for i, x in enumerate((-.44, -.14, .18, .46)): t = R.part(f'tatter{i}', 'shroud', (x, -.05, .2), CLOTH, bend=True, post=fade(.8)); t.bend([(x, .0, .25), (x + .04, .04, .1), (x - .05, .12, .03), (x + .02, .3, .01)], [.14, .11, .07, .005], shade(c, .8), k=.04); R.move(f'tatter{i}', 'bend', .3, .3 + .04 * i, .25 * i)
    R.parts.append(R.parts.pop(next(i for i, p in enumerate(R.parts) if p['name'] == 'shroud')))
    h = R.part('hands', 'shroud', (0, -.36, 1.0), SKIN, res=120); 
    for sg in (-1, 1): h.bend([(sg * .24, -.22, .92), (sg * .16, -.36, .98), (sg * .03, -.42, 1.04)], [.085, .06, .035], shade(c, 1.1)); h.ball((sg * .022, -.43, 1.07), (.03, .035, .05), '#ccc8d8', k=.01)
    h.limb((0, -.45, 1.06), (0, -.45, 1.30), .032, .030, '#e8e4d8', k=.004); h.limb((0, -.45, 1.3), (0, -.45, 1.33), .005, .004, '#2a2030', k=.002); h.bend([(0, -.45, 1.33), (.02, -.45, 1.42), (-.03, -.45, 1.52), (.03, -.45, 1.62)], [.012, .02, .016, .003], '#5a5470', k=.004)
    R.move('shroud', 'sx', .015, .32); return R


@art(0x4a3a78)
def firstkeeper():  # a crowned skeleton king on a floating throne of bells, a broken dawn disc behind
    R = Rig('firstkeeper', 3.4, 170, az=.55); R.K = 1.36; g = '#e8c058'; c = '#54409a'; bn = '#d8ccb0'
    d = R.part('disc', None, (0, .5, 1.62), METAL, res=190); d.torus((0, .5, 1.62), .62, .045, g, rot=(1.571, 0, 0), **GOLD); d.torus((0, .5, 1.62), .46, .018, g, rot=(1.571, 0, 0), **GOLD)
    for i in range(16):
        a = i / 16 * 6.283 + .1; L = [.34, .20][i % 2] * (1 if i not in (3, 4, 9) else .35); d.limb((math.cos(a) * .66, .5, 1.62 + math.sin(a) * .66), (math.cos(a) * (.66 + L), .5, 1.62 + math.sin(a) * (.66 + L)), .055, .004 if i not in (3, 4, 9) else .045, '#ffd870', glow=.35, k=.006, flat=(1, .5))
    R.move('disc', 'rot', .5, .045)
    def bell(m, p, s, q=g): x, y, z = p; m.limb((x, y, z), (x, y, z - .10 * s), .05 * s, .085 * s, q, k=.01, **GOLD); m.limb((x, y, z - .10 * s), (x, y, z - .17 * s), .085 * s, .13 * s, q, k=.01, **GOLD); m.torus((x, y, z - .17 * s), .125 * s, .016 * s, shade(q, 1.2), **GOLD); m.ball((x, y, z - .20 * s), .035 * s, '#6a4a2a', k=.003, **STEEL)
    th = R.part('throne', None, (0, .2, .7), STONE, res=170); th.box((0, .30, 1.30), (.36, .07, .62), '#5a4a78', r=.04); th.box((0, .05, .72), (.40, .32, .08), '#4a3c68', r=.03); th.limb((-.36, .30, 1.9), (-.36, .30, 2.08), .05, .004, g, **GOLD); th.limb((.36, .30, 1.9), (.36, .30, 2.08), .05, .004, g, **GOLD); th.limb((0, .30, 1.9), (0, .30, 2.2), .07, .004, g, **GOLD)
    for sg in (-1, 1): th.box((sg * .38, .02, .92), (.05, .28, .045), '#6a588c', r=.02); th.box((sg * .38, -.22, .82), (.04, .04, .1), '#5a4a78', r=.02)
    bl = R.part('bells', 'throne', (0, 0, .66), METAL, res=190)
    for i, (x, y, z, s) in enumerate(((-.34, -.2, .62, 1.0), (-.12, -.26, .56, 1.25), (.13, -.26, .60, 1.0), (.36, -.18, .55, 1.2), (-.22, .1, .5, 1.4), (.22, .1, .46, 1.3), (0, -.1, .42, 1.6))): bl.limb((x, y, .68), (x, y, z), .010, .010, '#8a7a90', k=.002); bell(bl, (x, y, z), s, [g, '#c89a48', '#d8b070'][i % 3])
    R.move('bells', 'rot', .05, .6)
    ab = R.part('armB', 'torso', (.2, 0, 1.50), HIDE, res=140); ab.bend([(.2, 0, 1.5), (.36, -.06, 1.30), (.40, -.24, 1.18)], [.10, .10, .12], shade(c, .8)); ab.limb((.40, -.24, 1.16), (.42, -.40, 1.24), .02, .018, bn); ab.ball((.42, -.43, 1.25), .04, bn, k=.01); ab.limb((.42, -.44, .45), (.42, -.44, 2.05), .018, .020, '#6a4a34', k=.004); ab.ball((.42, -.44, 2.14), .075, '#ffe080', glow=.8, k=.004)
    for i in range(10): a = i * .6283; ab.limb((.42, -.44 + math.cos(a) * .085, 2.14 + math.sin(a) * .085), (.42, -.44 + math.cos(a) * .16, 2.14 + math.sin(a) * .16), .018, .003, g, **GOLD)
    t = R.part('torso', None, (0, 0, .85), VEL, res=150); t.ball((0, .0, 1.02), (.24, .20, .22), c, k=.08); t.limb((0, .02, 1.1), (0, .02, 1.48), .17, .19, c, k=.06, flat=(1, .75)); t.ball((0, 0, 1.52), (.24, .13, .08), '#e8e0f0', k=.03); t.ball((0, -.30, .84), (.24, .20, .14), c, k=.12); t.box((0, -.16, 1.28), (.055, .06, .24), g, k=.01, op='paint', metal=.6); t.ball((0, -.155, 1.44), .035, '#ffe080', glow=.6, k=.004)
    rb = R.part('robe', 'torso', (0, -.32, .84), VEL, bend=True); rb.ball((0, -.36, .8), .02, c); R.extra('robe', cloth([(-.24, -.36, .90), (0, -.50, .92), (.24, -.36, .90)], [(-.28, -.36, .22), (0, -.50, .14), (.28, -.36, .22)], c, g, None, folds=4, depth=.03, torn=.25, tn=7)); R.move('robe', 'bend', .12, .3)
    h = R.part('head', 'torso', (0, -.02, 1.58), HIDE, res=150); h.ball((0, -.01, 1.80), (.135, .145, .135), bn, k=.03); h.box((0, -.08, 1.68), (.07, .06, .05), bn, r=.025, k=.03)
    for sg in (-1, 1): h.ball((sg * .052, -.14, 1.79), (.040, .05, .042), '#1a0c24', op='cut', k=.01); h.ball((sg * .052, -.10, 1.79), (.04, .03, .04), '#1a0c24', k=.002); h.ball((sg * .052, -.128, 1.787), .016, '#ffe080', glow=1., k=.002)
    h.ball((0, -.145, 1.735), (.014, .02, .02), '#1a0c24', op='paint', k=.004)
    for i in range(6): h.box((-.045 + i * .018, -.138, 1.672), (.007, .012, .02), '#f4e8cc', r=.003, k=.002)
    b = [(-.05, -.12), (.0, -.13), (.05, -.12)]
    for x, y in b: h.limb((x, y, 1.65), (x * .6, y - .02, 1.40), .035, .005, '#e8e4ec', k=.02)
    h.torus((0, 0, 1.88), .14, .024, g, **GOLD)
    for i in range(9): q = i * .698; h.limb((math.sin(q) * .14, -math.cos(q) * .14, 1.88), (math.sin(q) * .165, -math.cos(q) * .165, 2.04 if i % 2 else 2.10), .026, .004, g, k=.006, **GOLD); h.ball((math.sin(q) * .155, -math.cos(q) * .155, 1.885), .014, ['#e04860', '#60a8f0'][i % 2], k=.002, rough=.1)
    af = R.part('armF', 'torso', (-.2, 0, 1.50), HIDE, res=140); af.bend([(-.2, 0, 1.5), (-.40, -.04, 1.34), (-.42, -.26, 1.36)], [.11, .11, .13], shade(c, 1.12)); af.torus((-.42, -.28, 1.36), .125, .016, g, rot=(1.45, 0, 0), **GOLD); af.limb((-.42, -.26, 1.36), (-.43, -.42, 1.42), .022, .02, bn); af.ball((-.43, -.45, 1.43), .042, bn, k=.01); af.limb((-.43, -.46, 1.40), (-.43, -.46, 1.56), .02, .02, '#6a4a34', k=.004); 
    hb = R.part('handbell', 'armF', (-.43, -.46, 1.42), METAL, res=140); bell(hb, (-.43, -.47, 1.36), 1.5); R.move('handbell', 'rot', .25, .6); R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    R.move('root', 'y', .05, .22).move('torso', 'sy', .012, .3).move('head', 'rot', .03, .2); return idle_arms(R, .04)


if __name__ == '__main__':
    main()
