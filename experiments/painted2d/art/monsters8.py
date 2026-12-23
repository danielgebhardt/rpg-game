"""Ordinary foes that share a build but are modelled again in their own colours, gear and one feature that sets them apart.
(Beasts whose recolour is enough get their extra feature in mon_variants.py.)"""
from mon_lib import *
from monsters5 import *
from monsters7 import V, chain, lamp, armour, IRON, embers, seam
from monsters3 import figure as F
from monsters2 import ghost, golem_, wisp as wisp_, spider as spider_

ICE = dict(rough=.12, glow=.12)


def shards(m, P, col, w=.05, L=.3, flat=None, **kw):
    """crystals: list of (point, direction, scale)"""
    for p, d, k in P: p, d = V(*p), V(*d); d /= np.linalg.norm(d); m.limb(p, p + d * L * k * .7, w * k, w * k * .85, col, k=.004, **kw); m.limb(p + d * L * k * .7, p + d * L * k, w * k * .85, .004, shade(col, 1.2), k=.004, **kw)


def feat(R, name, parent, piv, mat=None, **kw): return R.part(name, parent, piv, mat or METAL, res=150, **kw)


SH = [((-.40, .08, 1.62), (-.5, 0, 1), 1.2), ((-.24, .14, 1.66), (-.1, .1, 1), 1.5), ((.36, .08, 1.62), (.5, 0, 1), 1.3), ((.22, .14, 1.68), (.2, .1, 1), 1.0), ((-.52, .02, 1.52), (-1, -.1, .5), .9), ((.52, .04, 1.52), (1, 0, .5), .8), ((0, .22, 1.72), (0, .2, 1), 1.3)]


def fire_top(R, p, n=3, h=.4, r=.1, col='#ff8a20', core='#fff0a0', parent='body', name='flames'):
    f = R.part(name, parent, p, GEL, bend=True); x, y, z = p
    for i in range(n): q = (i - (n - 1) / 2) * r * 1.3; flame(f, (x + q, y, z), h * (1 - .35 * abs(i - (n - 1) / 2) / max(1, n / 2)), r, col, core, .08)
    R.move(name, 'bend', .25, 1.3).move(name, 'sy', .12, 1.9)


def behind(R, before='head'): p = R.parts.pop(); R.parts.insert(next(i for i, q in enumerate(R.parts) if q['name'] == before), p); return R


@art(0x7a6a64)
def ashgolem(): R = golem_('ashgolem', '#7c6e6c'); embers(R, n=10, box=(.7, .6, .4, 2.0)); return R
@art(0x8a6a5a)
def irongolem():
    R = golem_('irongolem', '#8a6e60', mat=METAL, rough=.42, metal=.6, r=.035); m = feat(R, 'rivets', 'torso', (0, 0, 1.2))
    for x in (-.4, .4):
        for z in (1.02, 1.24, 1.46): m.ball((x, -.36, z), .045, '#d8c0a0', **IRON)
    m.limb((-.40, -.36, 1.50), (.40, -.36, 1.50), .025, .025, '#4a3c3a', **IRON); m.limb((-.40, -.37, .97), (.40, -.37, .97), .025, .025, '#4a3c3a', **IRON); m.limb((.24, .2, 1.6), (.26, .24, 2.0), .07, .08, '#5a4a48', **IRON); return behind(R)
@art(0x8ad8e8)
def crystalgolem():
    R = golem_('crystalgolem', '#4aa8c4', rough=.14, glow='#e0ffff', r=.03); m = feat(R, 'crystals', 'torso', (0, 0, 1.5), GEL); shards(m, SH, '#80e8ff', .09, .42, rough=.08, glow=.3); shards(m, [((-.05, -.28, 1.92), (-.2, 0, 1), .8), ((.08, -.24, 1.90), (.3, 0, 1), .6)], '#80e8ff', .07, .35, rough=.08, glow=.3); return behind(R)
@art(0x4a5a3a)
def thorngolem():
    R = golem_('thorngolem', '#6a5a48', glow='#c8f040', moss=['#4a7a34', '#6a9a3a', '#2f5a2a']); m = feat(R, 'thorns', 'torso', (0, 0, 1.3), HIDE)
    for P in ([(-.5, -.2, .8), (-.3, -.40, 1.05), (.1, -.40, .98), (.45, -.25, 1.2)], [(.48, -.2, .75), (.25, -.42, .9), (-.05, -.40, 1.5), (-.45, -.2, 1.65)]):
        m.bend(P, [.05, .045, .045, .03], '#3a5a2a')
        for i in range(3):
            for t in (.2, .6): q = V(*P[i]) * (1 - t) + V(*P[i + 1]) * t; m.limb(q, q + V(.05 * (-1) ** i, -.13, .06 * (1 if t < .5 else -1)), .03, .003, '#e0d0a0', k=.01)
    shards(m, SH, '#7a5a3a', .05, .32); return behind(R)
@art(0x3a3a4a)
def siegegolem():
    R = golem_('siegegolem', '#4c4c64', mat=METAL, rough=.45, metal=.5, r=.04, glow='#ff5030'); m = feat(R, 'spikes', 'torso', (0, 0, 1.5)); shards(m, SH, '#a0a4b8', .08, .40, **IRON); m.box((0, -.36, 1.02), (.46, .05, .06), '#8a6a40', r=.02, **IRON); return behind(R)
@art(0x8ac0e0)
def icegolem():
    R = golem_('icegolem', '#6cb0e4', rough=.12, glow='#d0f4ff', r=.05); m = feat(R, 'icicles', 'torso', (0, 0, 1.2), GEL)
    for x, z, L in ((-.36, .94, .3), (-.22, .92, .42), (-.08, .92, .26), (.08, .92, .38), (.22, .92, .5), (.36, .94, .28)): m.limb((x, -.30, z), (x, -.31, z - L), .045, .003, '#d8f4ff', **ICE)
    shards(m, SH, '#c0ecff', .08, .36, **ICE); return behind(R)
@art(0xe08a6a)
def coralgolem():
    R = golem_('coralgolem', '#8a7a80', glow='#60f0d8'); m = feat(R, 'coral', 'torso', (0, 0, 1.5), HIDE); rng = np.random.default_rng(3)
    for (p, d, k), col in zip(SH, ('#f07a5a', '#ff9a6a', '#e05a7a', '#f0c060', '#f07a5a', '#e05a7a', '#ff9a6a')):
        p = V(*p); d = V(*d); d /= np.linalg.norm(d); e = p + d * .22 * k; m.limb(p, e, .045, .038, col)
        for q in range(3): u = d + rng.normal(size=3) * .55; u /= np.linalg.norm(u); f = e + u * .17 * k; m.limb(e, f, .034, .026, col, k=.015); m.ball(f, .036, shade(col, 1.25), k=.01)
    for i in range(12): a = rng.uniform(-2.6, -.5); z = rng.uniform(.95, 1.55); m.torus((math.cos(a) * .46, -.12 + math.sin(a) * .24, z), .035, .016, '#e8dcc8', rot=(1.3, 0, 0), k=.01)
    return behind(R)
@art(0x6a6a78)
def gaoler():
    R = golem_('gaoler', '#686a80', mat=METAL, rough=.4, metal=.6, r=.035, glow='#ffa040'); m = feat(R, 'cage', 'torso', (0, 0, 1.24))
    for i in range(7): x = (i - 3) * .075; m.limb((x, -.36, 1.06), (x, -.36, 1.42), .014, .014, '#c0a060', **IRON)
    for z in (1.06, 1.42): m.limb((-.25, -.36, z), (.25, -.36, z), .024, .024, '#c0a060', **IRON)
    chain(m, (-.46, -.2, 1.55), (.46, -.2, 1.55), 15, .045, '#a8acc0', .32); shards(m, SH[:4], '#50526a', .06, .3, **IRON); return behind(R)
@art(0xa0502a)
def slaggolem():
    R = golem_('slaggolem', '#5a3e3c', glow='#ffa020', gl=1., r=.10); m = feat(R, 'seams', 'torso', (0, 0, 1.2), HIDE)
    for P in ([(-.42, -.30, 1.5), (-.34, -.35, 1.3), (-.42, -.33, 1.05)], [(.40, -.30, 1.5), (.30, -.35, 1.35), (.38, -.33, 1.1)], [(-.2, -.35, .98), (0, -.36, 1.03), (.2, -.35, .96)]): seam(m, P, .035, '#ff9020')
    fire_top(R, (0, .15, 1.72), 3, .42, .11, '#ff7a18', '#ffe080', 'torso'); R.parts.insert(4, R.parts.pop()); return R
@art(0x7a7a8a)
def anvilgolem():
    R = golem_('anvilgolem', '#747a94', mat=METAL, rough=.38, metal=.65, r=.03, glow='#ff9040'); m = feat(R, 'anvil', 'head', (0, -.2, 1.9)); c = '#4c5268'
    m.box((0, -.18, 1.94), (.13, .14, .06), c, r=.02, **IRON); m.box((0, -.16, 2.05), (.18, .26, .075), c, r=.02, k=.03, **IRON); m.limb((.10, -.16, 2.06), (.58, -.16, 2.10), .085, .008, c, k=.02, **IRON); m.box((-.24, -.16, 2.08), (.10, .15, .045), c, r=.02, **IRON); m.box((0, -.16, 2.13), (.20, .27, .014), '#c0c8dc', r=.005, **IRON); return R
@art(0x6a5a8a)
def glasssentinel():
    R = golem_('glasssentinel', '#7258b0', K=1.35, size=3.1, rough=.08, glow='#ffe0ff', r=.03); m = feat(R, 'crystals', 'torso', (0, .1, 1.5), GEL)
    P = [((sg * (.30 + .05 * i), .22, 1.45 + .04 * i), (sg * (.35 + .32 * i), .05, 1 - .22 * i), 1.6 - .12 * i) for sg in (-1, 1) for i in range(5)]; shards(m, P, '#b890ff', .10, .50, rough=.06, glow=.22); shards(m, SH, '#d8c0ff', .08, .3, rough=.06, glow=.22); R.parts.insert(0, R.parts.pop()); return R


@art(0x2a4a2a)
def thornmaw():  # a wood that learned to bite: one great trap on a trunk of briars
    R = Rig('thornmaw', 3.1, 170, az=.75); R.K = 1.3; c = '#4a7a38'; d = shade(c, .7); red = '#b83048'; rng = np.random.default_rng(6)
    def vine(nm, P, r, cc, ph):
        t = R.part(nm, None, P[0], HIDE, bend=True, res=130); t.bend(P, [r, r * .85, r * .6, .01], cc)
        for i in range(9): q = i / 9 * 3; j = min(2, int(q)); p = V(*P[j]) * (1 - q + j) + V(*P[j + 1]) * (q - j); a = rng.uniform(0, 6.28); t.limb(p, p + V(math.cos(a) * .13, -.06, math.sin(a) * .13), .032, .003, '#e0d0a0', k=.01)
        R.move(nm, 'bend', .25, .3, ph)
    vine('vineB1', [(.3, .3, .1), (.8, .5, .8), (.6, .6, 1.5), (1.0, .6, 2.0)], .11, d, 0); vine('vineB2', [(-.2, .5, .1), (-.6, .9, .9), (-.4, 1.0, 1.5), (-.8, 1.2, 1.9)], .11, d, .4)
    b = R.part('trunk', None, (0, .1, 0), HIDE, res=150, bump=.01); b.bend([(0, .15, .34), (0, .30, .55), (0, .10, .95), (0, -.05, 1.2)], [.42, .30, .26, .30], '#5a4a34', k=.06)
    for i in range(6): a = i * 1.05; b.bend([(math.cos(a) * .3, .15 + math.sin(a) * .3, .25), (math.cos(a) * .6, .15 + math.sin(a) * .55, .1), (math.cos(a) * .95, .15 + math.sin(a) * .85, .02)], [.15, .09, .015], '#4a3c2c')
    R.extra('trunk', tuft(b, 900, .10, ['#4a8a34', '#7ab04a', '#2f5a2c'], 1, up=-.2, spread=.8, where=lambda p: p[:, 2] > .25))
    def lobe(nm, sg):  # upper (+) and lower (-) half of the trap
        m = R.part(nm, 'trunk', (0, .1, 1.35), HIDE, res=160); z = 1.35; m.ball((0, -.35, z), (.58, .72, .52), c if sg > 0 else shade(c, .85), k=.02); m.box((0, -.4, z - sg * .55), (1, 1.2, .55), c, op='cut', k=.02); m.ball((0, -.38, z + sg * .02), (.50, .64, .40), red, op='cut', k=.02)
        m.ball((0, -.35, z + sg * .02), (.51, .65, .42), red, op='paint', k=.03, glow=.1)
        for i in range(15): a = -3.35 + i * .254; p = V(math.cos(a) * .55, -.35 + math.sin(a) * .69, z); m.limb(p, p + V(math.cos(a) * .10, math.sin(a) * .12, -sg * .30), .038, .004, '#f0e6c0', k=.008, rough=.4)
        for i in range(8): u = rng.uniform(-2.9, -.2); e = rng.uniform(.3, 1.1); m.limb((math.cos(u) * math.cos(e) * .56, -.35 + math.sin(u) * math.cos(e) * .7, z + sg * math.sin(e) * .5), (math.cos(u) * math.cos(e) * .74, -.35 + math.sin(u) * math.cos(e) * .9, z + sg * math.sin(e) * .68), .045, .004, '#c8d880', k=.015)
        return m
    lo = lobe('jaw', -1); up = lobe('maw', 1)
    g = R.part('tongue', 'jaw', (0, .0, 1.3), GEL, bend=True); g.bend([(0, .0, 1.32), (-.05, -.5, 1.22), (-.05, -.95, 1.12), (-.10, -1.15, .92)], [.12, .10, .07, .02], '#e05a80', rough=.15); R.parts.insert(-2, R.parts.pop()); up_ = R.parts[-1]
    e = R.part('eyes', 'maw', (0, -.4, 1.9))
    for x, y, z, r in ((-.24, -.62, 1.98, .085), (.20, -.66, 1.98, .085), (-.42, -.35, 1.98, .05), (-.02, -.60, 2.12, .05)): e.limb((x * .9, y + .12, z - .32), (x, y, z), .06, .05, d); eye(e, (x, y - .02, z), r, '#e8f040', '#f8ffd0', (x * .5, -1, 0), slit=True, glow=.8)
    def tilt(name, T):  # opens the trap: turns a part about the hinge
        q = next(p for p in R.parts if p['name'] == name)['clay']; c0 = V(0, .1, 1.35).astype(np.float32); s_, c_ = math.sin(T), math.cos(T)
        def spin(v): w = v - c0; return np.stack([w[..., 0], w[..., 1] * c_ + w[..., 2] * s_, -w[..., 1] * s_ + w[..., 2] * c_], -1).astype(np.float32) + c0
        q.ops = [((lambda p, f=f: f(spin(p))), np.array([-1.1, -1.8, .2], np.float32), np.array([1.1, 1., 3.], np.float32), *r_) for f, a_, b_, *r_ in q.ops]
    tilt('jaw', .36); tilt('maw', -.30); tilt('eyes', -.30)
    vine('vineF', [(-.35, 0, .1), (-.95, .1, .5), (-1.0, .0, 1.05), (-1.35, .1, 1.35)], .11, c, .7)
    R.move('jaw', 'rot', .06, .45).move('maw', 'rot', -.05, .45).move('tongue', 'bend', .3, .5).move('trunk', 'sy', .015, .3); return R


def helm_flat(h, c, g, eyes, M, lt, d): pass


@art(0xa06a4a)
def rustknight(): return F('rustknight', 1.75, plate='#a0623e', trim='#7a8a6a', head='helm', hat='none', eyes='#ffb040', weapon='sword', wcol='#9a7a60', off='shield', bulk=1.18, skin='#6a5048', metal=.45, scarf='#6a3a2a')
@art(0x8a8aa0)
def hollowarmor(): return F('hollowarmor', 1.75, plate='#8e92ac', trim='#5a5e78', head='helm', hat='none', eyes='#80c8ff', weapon='axe', bulk=1.32, skin='#2a2a3a', cape='#4a4e68')
@art(0x4a3a6a)
def duskguard(): return F('duskguard', 1.75, plate='#54407e', trim='#c0a050', head='helm', hair='#a070f0', eyes='#ff70ff', weapon='spear', off='shield', bulk=1.15, skin='#30244a')
@art(0x3a2a5a)
def duskblade(): return F('duskblade', 1.85, plate='#3e3062', trim='#a04860', head='helm', hat='horns', eyes='#ff5070', weapon='great', cape='#5a1c34', bulk=1.12, skin='#30244a', wcol='#a098c0')
@art(0x8aa8c8)
def hoarknight():
    R = F('hoarknight', 1.8, plate='#84a8cc', trim='#e0f0ff', head='helm', hat='horns', eyes='#c0f4ff', weapon='mace', wcol='#c8ecff', bulk=1.25, skin='#4a6a90', cape='#d0dcec', scarf='#e8eef8'); m = feat(R, 'ice', 'torso', (0, 0, 1.1), GEL)
    shards(m, [((-.26, .02, 1.18), (-.6, 0, 1), 1), ((-.20, .06, 1.20), (-.1, 0, 1), 1.2), ((.26, .02, 1.18), (.6, 0, 1), 1), ((-.1, -.14, .72), (0, -.1, -1), .8), ((.06, -.15, .72), (0, -.1, -1), 1.1), ((-.2, -.1, .72), (0, 0, -1), 1.)], '#d8f4ff', .04, .22, **ICE); return R
@art(0x7a7088)
def suitwalker(): return F('suitwalker', 1.85, plate='#827898', trim='#d0b070', head='helm', hair='#8a3a5a', eyes='#fff0c0', weapon='spear', bulk=1.05, skin='#2a2434', scarf='#8a3a5a', metal=.6)
@art(0xc8a050)
def bellwraith():
    R = F('bellwraith', 1.85, plate='#c49a48', trim='#7a4a34', head='helm', hat='none', eyes='#ffffff', weapon='mace', wcol='#e0b858', bulk=1.3, skin='#5a4030', robe='#5a3a5a'); R.parts = [p for p in R.parts]; h = next(p for p in R.parts if p['name'] == 'head'); h['clay'].ops = []; m = h['clay']; h['mat'] = METAL
    m.limb((0, 0, 1.20), (0, 0, 1.30), .23, .19, '#d0a450', k=.02, **GOLD); m.limb((0, 0, 1.30), (0, 0, 1.52), .19, .10, '#d0a450', k=.03, **GOLD); m.torus((0, 0, 1.19), .225, .026, '#f0d080', **GOLD); m.torus((0, 0, 1.37), .175, .012, '#8a5a30', **GOLD); m.torus((0, 0, 1.63), .05, .016, '#8a5a30', rot=(1.571, 0, .5), **GOLD); m.box((0, 0, 1.03), (.5, .5, .14), '#7a4a34', op='cut', k=.004)
    for sg in (-1, 1): m.ball((sg * .06, -.185, 1.30), (.026, .02, .034), '#fff0b0', glow=1., k=.004)
    return R
@art(0x4a4458)
def roadwarden(): return F('roadwarden', 1.85, plate='#4e4860', trim='#c8a050', head='helm', hat='wide', cloth='#3a3044', eyes='#ffd060', weapon='spear', off='lantern', bulk=1.15, skin='#2a2434', cape='#5a3a3a')
@art(0xb8c8dc)
def silverguard(): return F('silverguard', 1.8, plate='#b4bccc', trim='#6a80b0', head='helm', hair='#d8e4f8', eyes='#60b0ff', weapon='spear', off='shield', bulk=1.12, skin='#5a6a88', metal=.75, cape='#5a6a9a')
@art(0x9ac8c8)
def glassknight():
    R = F('glassknight', 1.8, plate='#7cc8c4', trim='#f0fff8', head='helm', hat='none', eyes='#ffffff', weapon='great', wcol='#c8fff4', wglow=.25, bulk=1.15, skin='#4a8a90', metal=.15); m = feat(R, 'shardcrown', 'torso', (0, .05, 1.1), GEL); shards(m, [((sg * .22, .05, 1.14), (sg * (.4 + .5 * i), .1, 1 - .3 * i), 1.3 - .25 * i) for sg in (-1, 1) for i in range(3)], '#b0f4ec', .05, .30, rough=.06, glow=.2); R.parts.insert(0, R.parts.pop()); return R
@art(0xd08a3a)
def forgeguard():
    R = F('forgeguard', 1.85, plate='#8a5a40', trim='#ffb040', head='helm', hat='none', eyes='#ffd040', weapon='mace', wcol='#ff9040', bulk=1.35, skin='#5a3a30', metal=.5); fire_top(R, (0, .02, 1.50), 3, .30, .07, parent='head', name='plume'); R.parts.insert(next(i for i, p in enumerate(R.parts) if p['name'] == 'head'), R.parts.pop()); m = feat(R, 'glowseam', 'torso', (0, 0, 1)); seam(m, [(-.10, -.20, 1.12), (0, -.225, 1.0), (.10, -.20, 1.12)], .03, '#ff9a30'); R.parts.insert(-4, R.parts.pop()); return R


def S(n, **k): return F(n, k.pop('size', 1.65), bone=True, head='skull', **k)
@art(0xe8e4d0)
def drowned():
    R = S('drowned', skin='#a8c4a4', cloth='#34587a', hat='bandana', scarf='#a83a3a', eyes='#70ffd0', weapon='sword', wcol='#8a9a88'); m = feat(R, 'weed', 'torso', (0, 0, 1.1), HIDE, bend=True)
    for x, L in ((-.14, .5), (-.05, .35), (.08, .6), (.16, .4)): m.bend([(x, -.08, 1.14), (x * 1.1 + .02, -.14, 1.14 - L * .5), (x * 1.1 - .02, -.13, 1.14 - L)], [.025, .034, .006], '#3a8a54', flat=(1, .6))
    R.move('weed', 'bend', .2, .5); return R
@art(0x5a5a6a)
def barrowknight(): return S('barrowknight', size=1.75, skin='#b0aaa0', cloth='#4a4a68', hat='helm', wcol='#6a6a80', trim='#a08850', eyes='#80a0ff', weapon='great', cape='#3a3a54')
@art(0xa898c8)
def bonemage(): return S('bonemage', size=1.75, skin='#d8cce0', cloth='#6a4aa0', robe='#5a3a90', hat='wide', trim='#e0b850', eyes='#ff80ff', weapon='staff', off='orb')
@art(0x7a8a9a)
def shademiner():
    R = S('shademiner', skin='#a8b0bc', cloth='#5a4a3a', hat='helm', wcol='#c8a040', trim='#8a6a30', eyes='#a0e0ff', off='lantern'); w = R.part('weapon', 'armF', (-.36, -.18, .74), METAL, res=170); w.limb((-.38, -.30, .45), (-.38, .02, 1.28), .02, .022, '#6a4a30', k=.004); w.bend([(-.38, -.36, 1.18), (-.38, -.14, 1.34), (-.38, .02, 1.32), (-.38, .20, 1.20), (-.38, .32, 1.02)], [.004, .035, .045, .035, .004], '#9aa0b0', k=.01, **STEEL)
    a = next(i for i, p in enumerate(R.parts) if p['name'] == 'armF'); R.parts.insert(a, R.parts.pop()); h = next(p for p in R.parts if p['name'] == 'head')['clay']; h.ball((0, -.17, 1.47), .04, '#fff0a0', glow=1., k=.004); return R
@art(0x5a8a8a)
def drownedmate(): return S('drownedmate', size=1.75, skin='#94b8b0', cloth='#2a4a5a', hat='wide', cape='#24404e', trim='#c8a050', eyes='#60ffe8', weapon='dagger', off='lantern', scarf='#a8583a')
@art(0x6aa0a0)
def drownedscribe(): return S('drownedscribe', size=1.7, skin='#b0c8bc', cloth='#4a8a88', robe='#3a7472', trim='#e0c870', eyes='#a0fff0', weapon='staff', scarf='#5aa09a')
@art(0x9a94b0)
def oathbreaker():
    R = S('oathbreaker', size=1.75, skin='#c8c0d0', cloth='#5a2c44', hat='helm', wcol='#8a7a50', trim='#c8a050', eyes='#ff5060', cape='#7a2a3a', off='shield'); w = R.part('weapon', 'armF', (-.36, -.18, .74), METAL, res=170); blade(w, (-.37, -.2, .74), (-.38, .02, 1.42), .05, '#a8a4b8', 0, '#a08040'); w.box((-.38, .02, 1.36), (.1, .2, .12), '#a8a4b8', op='cut', rot=(.7, 0, 0), k=.003); a = next(i for i, p in enumerate(R.parts) if p['name'] == 'armF'); R.parts.insert(a, R.parts.pop()); return R
@art(0xa89ab8)
def nightwatch():
    R = S('nightwatch', size=1.75, skin='#d0c4d8', cloth='#5a5080', cape='#3e3660', hat='helm', wcol='#6a608a', trim='#c0a860', eyes='#ffffff', weapon='spear', off='lantern'); return R


@art(0x4a6a8a)
def cutthroat(): return F('cutthroat', 1.65, cloth='#3f6896', leg='#4a3a34', head='mask', hat='bandana', scarf='#b83a3a', weapon='dagger', off='dagger', hair='#2a1a1a')
@art(0x7a3a7a)
def hexer(): return F('hexer', 1.7, cloth='#843c84', robe='#6a2c70', leg='#3a2434', head='hood', eyes='#a0ff80', eglow=1., weapon='staff', off='orb', trim='#d0b050', cape='#4a1e50')
@art(0x4a6a8a)
def gullcutthroat(): return F('gullcutthroat', 1.75, cloth='#2c3448', leg='#1e2028', trim='#d8d8e0', head='mask', scarf='#d8d8e0', hair='#1a1a20', cape='#1e2436', weapon='sword', wcol='#c8d0dc', off='dagger', hat='wide')
@art(0x3a5a7a)
def nettleguard(): return F('nettleguard', 1.75, cloth='#3a6494', leg='#e0d8c8', boot='#24242c', trim='#e8c050', head='bare', hat='top', hair='#6a4028', skin='#e8b890', weapon='spear', off='shield', scarf='#f0ece0', beard=None)


def pend(R, p, s=.8, parent='armB', name='lamp', lit='#ffd070'): m = feat(R, name, parent, p); lamp(m, (p[0], p[1], p[2] - .22 * s), s, 1., lit=lit); R.move(name, 'rot', .15, .5)


@art(0x8ad8e8)
def glasswraith():
    def x(R): m = feat(R, 'shards', 'robe', (0, 0, 1.1), GEL); shards(m, [((sg * .22, .02, 1.16), (sg * (.5 + .5 * i), .1, 1 - .35 * i), 1.3 - .2 * i) for sg in (-1, 1) for i in range(3)] + [((-.12, -.24, .72), (0, -.1, -1), 1.2), ((.05, -.26, .7), (0, -.1, -1), 1.5), ((.2, -.22, .74), (0, -.1, -1), 1.1)], '#c0f8ff', .05, .3, rough=.06, glow=.25)
    return ghost('glasswraith', '#58b4cc', extra=x)
@art(0x8a8a9a)
def moorwraith():
    def x(R):
        pend(R, (.51, -.42, 1.02), .9, lit='#a0ff90'); m = feat(R, 'antlers', 'head', (0, 0, 1.55), HIDE)
        for sg in (-1, 1): m.bend([(sg * .1, .02, 1.56), (sg * .24, .02, 1.72), (sg * .26, -.04, 1.94)], [.034, .028, .005], '#7a6a5a'); m.limb((sg * .22, .02, 1.70), (sg * .38, -.02, 1.80), .024, .004, '#7a6a5a'); m.limb((sg * .25, 0, 1.80), (sg * .16, -.08, 1.92), .02, .004, '#7a6a5a')
    return ghost('moorwraith', '#74748a', extra=x, eyes='#b0ff90')
@art(0x6a5aa8)
def sealshade():
    def x(R): m = feat(R, 'chains', 'robe', (0, 0, 1)); chain(m, (-.26, -.16, 1.12), (.28, -.20, .62), 13, .035, '#c8a860', .06); chain(m, (.26, -.16, 1.12), (-.28, -.20, .62), 13, .035, '#c8a860', .06); m.ball((0, -.29, .86), (.10, .03, .10), '#b03040', k=.004); m.torus((0, -.315, .86), .055, .010, '#ffd080', rot=(1.571, 0, 0), glow=.5)
    return ghost('sealshade', '#5c48a8', extra=x, eyes='#ffd080')
@art(0xa0c0dc)
def lostface():
    def x(R): m = feat(R, 'mirror', 'head', (0, -.2, 1.35)); m.ball((0, -.17, 1.35), (.15, .04, .20), '#c8a860', k=.004, **GOLD); m.ball((0, -.195, 1.35), (.12, .03, .165), '#d0e4f8', k=.004, rough=.05, metal=.5, glow=.25); [m.limb((-.06 + q, -.226, 1.28), (.02 + q, -.226, 1.44), .010, .006, '#ffffff', op='paint', k=.01, glow=.7) for q in (0, .04)]
    return ghost('lostface', '#88b0d4', extra=x, hands='#d8ecff')
@art(0xc0c0d8)
def palenurse():
    def x(R):
        m = feat(R, 'cap', 'head', (0, 0, 1.5), CLOTH); m.box((0, -.12, 1.60), (.15, .07, .07), '#e4e0e8', r=.03, rot=(.2, 0, 0)); m.box((0, -.185, 1.565), (.15, .02, .014), '#8a5ab0', r=.004); m.ball((0, -.20, 1.61), .024, '#8a5ab0', k=.004)
        a = feat(R, 'apron', 'robe', (0, -.2, 1), CLOTH); a.fn(lambda p: np.maximum(np.maximum(np.abs(np.sqrt(p[..., 0] ** 2 + (p[..., 1] / .8) ** 2) - (.37 - (p[..., 2] - .3) * .16)) - .016, np.abs(p[..., 0]) - .15), np.maximum(np.maximum(.38 - p[..., 2], p[..., 2] - .92), p[..., 1])) * .8, (-.2, -.45, .35), (.2, 0, .95), '#dcd8e4', k=.01)
    return ghost('palenurse', '#8c8cac', extra=x, eyes='#ff9ab0', hands='#e8dce8')
@art(0x3a8a90)
def wellvoice():
    def x(R):
        m = feat(R, 'drip', 'robe', (0, 0, .8), GEL, bend=True)
        for q, L in ((-.24, .4), (-.10, .55), (.06, .35), (.2, .5)): m.bend([(q, -.22, .8), (q, -.30, .8 - L * .6), (q, -.30, .8 - L)], [.02, .03, .045], '#90f0e0', rough=.06, glow=.2)
        w = feat(R, 'mouth', 'head', (0, -.15, 1.28)); w.ball((0, -.155, 1.27), (.05, .02, .07), '#a0fff0', glow=.8, k=.004); s = feat(R, 'stones', None, (0, 0, 0), STONE); rng = np.random.default_rng(1)
        for i in range(12): a = i / 12 * 6.283; s.box((math.cos(a) * .42, math.sin(a) * .34, .10), (.12, .08, .10), mix('#7a7c8c', '#5a5a70', rng.uniform(0, 1)), r=.03, rot=(0, 0, a + 1.571), k=.01, rough=.9)
    return ghost('wellvoice', '#34828c', extra=x, eyes='#a0fff0', hands='#90e8d8')
@art(0x3a7a8a)
def drownedkeeper():  # the lighthouse keeper: oilskin hood, great lamp, weed and barnacles
    def x(R):
        m = feat(R, 'lamp', 'armB', (.51, -.42, 1.06)); lamp(m, (.51, -.44, .74), 1.7, 1., lit='#b0fff0'); R.move('lamp', 'rot', .16, .45)
        h = feat(R, 'brim', 'head', (0, 0, 1.5), CLOTH); h.ball((0, -.02, 1.53), (.27, .30, .05), '#d0a040', k=.02, rot=(.15, 0, 0)); h.ball((0, .02, 1.60), (.19, .19, .14), '#d0a040', k=.03); h.torus((0, .01, 1.56), .19, .02, '#7a5a28', rot=(.12, 0, 0)); b = feat(R, 'beard', 'head', (0, -.14, 1.28), HIDE, bend=True)
        for i in range(7): q = (i - 3) * .045; b.bend([(q, -.17, 1.28), (q * 1.4, -.25, 1.10), (q * 1.7 + .02, -.24, .90 + abs(q) * 1.2)], [.035, .032, .005], ['#3a8a6a', '#5aa880', '#2a6a54'][i % 3], k=.01)
        R.move('beard', 'bend', .15, .4); w = feat(R, 'barnacles', 'robe', (0, 0, 1), HIDE); rng = np.random.default_rng(3)
        for i in range(16): a = rng.uniform(-2.8, -.3); z = rng.uniform(.4, 1.15); r = .36 - (z - .35) * .14; w.torus((math.cos(a) * r, math.sin(a) * r * .8, z), .03, .015, '#e0d8c4', rot=(1.571, 0, a + 1.571), k=.01)
    return ghost('drownedkeeper', '#2c7484', 3.0, '#d0fff0', K=1.7, extra=x, hands='#a8e0d0')
@art(0x8a6ab0)
def bellshade():  # a shade that lives in its own great bell
    def x(R):
        m = feat(R, 'bell', 'head', (0, 0, 1.6)); g = '#a8823c'; m.limb((0, .02, 1.45), (0, .02, 1.58), .40, .33, g, k=.02, **GOLD); m.limb((0, .02, 1.58), (0, .02, 1.86), .33, .18, g, k=.04, **GOLD); m.torus((0, .02, 1.43), .40, .04, '#d0a850', **GOLD); m.torus((0, .02, 1.66), .315, .016, '#6a4a28', **GOLD); m.torus((0, .02, 2.06), .08, .028, '#6a4a28', rot=(1.571, 0, .5), **GOLD); m.box((0, .02, 1.22), (.6, .6, .20), g, op='cut', k=.01)
        for i in range(3): m.limb((-.18 + i * .02, -.33 + i * .02, 1.60 + .05 * i), (-.12 + i * .02, -.32, 1.52 + .06 * i), .008, .004, '#3a2818', k=.003)
        R.move('bell', 'rot', .08, .5)
        for i, (px, pz) in enumerate(((-.42, -.52), (.51, -.44))): n = ('armF', 'armB')[i]; b = feat(R, f'handbell{i}', n, (px, pz, 1.0)); b.limb((px, pz, .96), (px, pz, .86), .035, .07, g, **GOLD); b.limb((px, pz, .86), (px, pz, .80), .07, .10, g, **GOLD); b.ball((px, pz, .75), .03, '#5a3a20'); R.move(f'handbell{i}', 'rot', .25, .8, .4 * i)
    return ghost('bellshade', '#6c4a9c', 3.0, '#ffd070', K=1.5, extra=x)
@art(0xa8c8e8)
def hoarwraith():  # the frozen chapel's ghost: a crown of ice and a swinging censer
    def x(R):
        m = feat(R, 'crown', 'head', (0, 0, 1.6), GEL); shards(m, [((math.sin(a) * .18, .02 - math.cos(a) * .18, 1.52), (math.sin(a) * .5, -math.cos(a) * .4, 1), 1.5 - .3 * abs(a)) for a in np.linspace(-1.8, 1.8, 9)], '#d8f6ff', .045, .30, **ICE)
        i_ = feat(R, 'icicles', 'robe', (0, 0, .7), GEL)
        for q in range(9): a = -2.9 + q * .33; i_.limb((math.cos(a) * .36, math.sin(a) * .30, .42), (math.cos(a) * .38, math.sin(a) * .32, .42 - .2 - .14 * (q % 2)), .04, .003, '#d8f6ff', **ICE)
        for sg in (-1, 1): shards(i_, [((sg * .24, .02, 1.18), (sg, 0, .8), 1.2), ((sg * .18, .06, 1.22), (sg * .4, 0, 1), 1.4)], '#d8f6ff', .05, .26, **ICE)
        c = feat(R, 'censer', 'armB', (.51, -.42, 1.08)); chain(c, (.51, -.44, 1.06), (.51, -.46, .72), 8, .024, '#c0c8dc', 0); c.ball((.51, -.46, .60), (.10, .10, .09), '#b8a068', **GOLD); c.ball((.51, -.46, .66), (.085, .085, .03), '#90e8ff', glow=1., k=.004); c.torus((.51, -.46, .62), .10, .014, '#e8d8a0', **GOLD); R.move('censer', 'rot', .28, .45)
    return ghost('hoarwraith', '#8cb4dc', 3.0, '#e8ffff', K=1.6, extra=x, hands='#e0f4ff')


def caged(c0='#c8a050', broken=False):
    def x(R):
        m = feat(R, 'cage', 'core', (0, 0, .5)); m.box((0, 0, .12), (.27, .27, .03), c0, r=.02, **GOLD); m.box((0, 0, .90), (.27, .27, .025), c0, r=.02, **GOLD); m.limb((0, 0, .92), (0, 0, 1.06), .20, .05, c0, k=.01, **GOLD); m.torus((0, 0, 1.17), .08, .018, c0, rot=(1.571, 0, .3), **GOLD)
        for i in range(4): a = i * 1.571 + .785; m.limb((math.cos(a) * .35, math.sin(a) * .35, .13), (math.cos(a) * .35, math.sin(a) * .35, .89), .018, .018, c0, **GOLD)
    return x
def W(n, c, **k): return wisp_(n, c, **k)
def ring_shards(col, **kw):
    def x(R): m = feat(R, 'ring', None, (0, 0, .5), GEL); shards(m, [((math.cos(a) * .36, -.1, .52 + math.sin(a) * .38), (math.cos(a), 0, math.sin(a)), 1.) for a in np.linspace(0, 6.283, 9)[:-1]], col, .045, .2, **kw); R.move('ring', 'rot', .4, .1)
    return x
@art(0xff9a4a)
def emberwisp(): return W('emberwisp', '#ff8a30', eyes='#5a1a08')
@art(0xf0d060)
def lanternwisp(): return W('lanternwisp', '#f4cc50', eyes='#5a3a08', extra=caged())
@art(0x4a3a7a)
def voidwisp(): return W('voidwisp', '#5a3aa0', body='#1c1034', eyes='#ff80ff')
@art(0x6a8ac8)
def lampwisp(): return W('lampwisp', '#5a88e0', extra=caged('#6a7898'))
@art(0x9ad8ff)
def frostwisp(): return W('frostwisp', '#80ccf8', extra=ring_shards('#d8f4ff', **ICE))
@art(0x3a3a6a)
def inkwisp(): return W('inkwisp', '#34346c', body='#141430', eyes='#a0c0ff')
@art(0xffe080)
def tombwisp(): return W('tombwisp', '#e8d890', eyes='#4a3a28', extra=ring_shards('#c8b060', **GOLD))
@art(0xffb040)
def stolenlamp(): return W('stolenlamp', '#ff9a28', eyes='#5a2a08', extra=caged('#a87a40'))
@art(0xe09030)
def oilwisp(): return W('oilwisp', '#c87818', body='#3a2414', eyes='#ffd060')
@art(0xffd060)
def sparkwisp():
    def x(R):
        m = feat(R, 'bolts', None, (0, 0, .5), GEL)
        for i in range(6): a = i * 1.047 + .3; D = V(math.cos(a), 0, math.sin(a)); N = V(-D[2], 0, D[0]); p = V(0, -.12, .52); q = [p + D * .36, p + D * .46 + N * .05, p + D * .50 - N * .04, p + D * .64]; [m.limb(u, w, .016, .012, '#fff080', glow=1., k=.002) for u, w in zip(q, q[1:])]
        R.move('bolts', 'rot', .5, .3).move('bolts', 'sx', .08, 2.)
    return W('sparkwisp', '#ffc838', eyes='#5a3a08', extra=x)


def back_sh(col, w=.06, L=.32, **kw):
    def x(R): m = feat(R, 'back', 'abdomen', (0, .4, .9), GEL); shards(m, [((0, .30, 1.0), (0, -.2, 1), 1.), ((-.12, .45, 1.03), (-.3, 0, 1), 1.3), ((.12, .5, 1.03), (.3, .1, 1), 1.2), ((-.24, .55, .92), (-.8, .2, .8), 1.), ((0, .66, 1.0), (0, .5, 1), 1.1)], col, w, L, **kw); R.parts.insert(next(i for i, p in enumerate(R.parts) if p['name'] == 'abdomen') + 1, R.parts.pop())
    return x
@art(0x7a6a52)
def tunnelspider(): return spider_('tunnelspider', '#7a5c48')
@art(0x3a2a4a)
def deepspider(): return spider_('deepspider', '#443058', '#e03a5a', '#ff50a0')
@art(0xb0d8f0)
def icespider(): return spider_('icespider', '#7ca8d0', '#e0f8ff', '#3060e0', back_sh('#d0f0ff', **ICE))
@art(0x7a9a4a)
def thornspider(): return spider_('thornspider', '#5c7a3c', '#d8e060', '#ff9030', back_sh('#8a6a40', .04, .34))
@art(0x4a7a80)
def wellcrawler(): return spider_('wellcrawler', '#3e6e78', '#90f0e0', '#a0ffe0')
@art(0x9ac0e8)
def shardspider(): return spider_('shardspider', '#6a6ab0', '#c0a0ff', '#ff70d0', back_sh('#c8b0ff', .08, .42, rough=.06, glow=.25))


if __name__ == '__main__':
    main()
