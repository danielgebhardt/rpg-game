"""Extra features for foes that borrow another creature's body: each function adds parts to an empty Rig that has the body's own
scale and camera, `after` says which of the body's parts they are drawn on top of. Used by mon_variants.py."""
from mon_lib import *
from monsters5 import flame, GOLD, STEEL
from monsters7 import V, chain, lamp, IRON, seam
from monsters8 import shards, ICE

KITS = {}


def kit(*ids):
    def d(f):
        for i in ids: KITS[i] = f
        return f
    return d


def P(R, name, parent, piv, after=None, mat=None, **kw): R.after[name] = after; return R.part(name, parent, piv, mat or METAL, res=kw.pop('res', 150), **kw)
def fl(R, name, parent, p, after, h, r, n=3, col='#ff8a20', core='#fff0a0', dy=0, dx=1.):
    f = P(R, name, parent, p, after, GEL, bend=True)
    for i in range(n): q = i - (n - 1) / 2; flame(f, (p[0] + q * r * 1.3 * dx, p[1] + q * dy, p[2]), h * (1 - .22 * abs(q)), r, col, core, .08)
    R.move(name, 'bend', .25, 1.2).move(name, 'sy', .1, 1.8)


# hounds: body y -.5 (head) to .5 (rump), back at z .98
def collar(m, c, spikes=8, spike='#c8ccd8'):
    A = V(0, -.44, .98); m.torus(A, .19, .035, c, rot=(.75, 0, 0), **IRON)
    for i in range(spikes): a = i / spikes * 6.283; u = V(math.cos(a), math.sin(a) * math.cos(.75), math.sin(a) * math.sin(.75)); m.limb(A + u * .20, A + u * .31, .026, .003, spike, k=.004, **IRON)
@kit('cinderhound')
def _(R):
    for i, y in enumerate((-.40, -.18, .06, .30)): fl(R, f'mane{i}', 'body', (0, y, 1.10 - .05 * i), 'mane', .36 - .05 * i, .075, 2, dy=.10)
    m = P(R, 'cracks', 'body', (0, 0, .8), 'body'); seam(m, [(-.20, -.10, .90), (-.215, .02, .80), (-.18, .12, .86)], .016, '#ffa030'); seam(m, [(-.19, .30, .88), (-.20, .38, .76), (-.18, .46, .82)], .016, '#ffa030')
@kit('duskhound', 'shadewolf', 'valewolf', 'snowwolf', 'legionhound', 'blackhound')
def _(R):
    i = R.id
    if i == 'legionhound': m = P(R, 'collar', 'body', (0, -.44, 1.), 'mane'); collar(m, '#a03040')
    if i == 'blackhound': m = P(R, 'collar', 'body', (0, -.44, 1.), 'mane'); collar(m, '#8a8c98', 0); chain(m, (-.10, -.58, .84), (-.16, -.16, .55), 9, .032, '#a8aab8', .05)
    if i == 'duskhound': shards(P(R, 'spines', 'body', (0, 0, 1), 'mane', GEL), [((0, y, .98), (0, .5, 1), 1.3 - .25 * abs(y)) for y in (-.40, -.22, -.04, .14, .32, .48)], '#a070ff', .035, .26, rough=.2, glow=.35)
    if i == 'shadewolf':
        f = P(R, 'shade', 'body', (0, .2, .9), 'tail', GEL, bend=True, post=fade(.7))
        for y, z in ((-.1, 1.0), (.15, .98), (.38, .92), (.5, .8)): f.bend([(0, y, z - .1), (.02, y + .18, z + .08), (0, y + .42, z + .12), (0, y + .60, z + .26)], [.09, .08, .05, .005], '#5a3a90', k=.05, glow=.12)
        R.move('shade', 'bend', .25, .5)
    if i == 'snowwolf': shards(P(R, 'ice', 'body', (0, 0, 1), 'mane', GEL), [((sg * .1, y, .97), (sg * .4, .5, 1), .8) for sg in (-1, 1) for y in (-.3, -.05, .2)], '#d8f4ff', .035, .2, **ICE)
    if i == 'valewolf':
        m = P(R, 'roses', 'mane', (0, -.4, 1), 'mane', HIDE); m.bend([(-.16, -.52, .82), (-.23, -.38, .98), (-.12, -.26, 1.18), (.05, -.2, 1.2)], [.018, .018, .018, .012], '#3a5a34')
        for q in ((-.20, -.50, .88), (-.24, -.34, 1.03), (-.13, -.26, 1.19)): m.ball(q, .055, '#a82848', k=.01); m.torus(q, .035, .012, '#e05878', rot=(.6, .9, 0), k=.004)
@kit('kelpie')
def _(R):
    m = P(R, 'weed', 'body', (0, -.2, 1.05), 'mane', HIDE, bend=True)
    for i, y in enumerate(np.linspace(-.52, .3, 10)): sg = -1 if i % 3 else 1; m.bend([(0, y, 1.12 - max(0, y + .4) * .22), (sg * .16, y + .06, 1.02), (sg * .24, y + .10, .76), (sg * .21, y + .16, .52 + .07 * (i % 3))], [.035, .045, .035, .006], ['#2f8a5a', '#58b070', '#1f6a50'][i % 3], flat=(1, .6), k=.01)
    R.move('weed', 'bend', .2, .5); f = P(R, 'fin', 'body', (0, .1, .95), 'body', HIDE)
    for i in range(6): y = -.15 + i * .11; f.limb((0, y, .90), (0, y + .14, 1.24 - abs(i - 2) * .05), .035, .006, '#78e0c8', k=.03, glow=.15)
    for sg in (-1, 1): e = P(R, f'earfin{sg}', 'head', (sg * .13, -.5, 1.2), 'head', HIDE); [e.limb((sg * .13, -.52, 1.2), (sg * (.26 + .03 * j), -.36 + .02 * j, 1.40 - .10 * j), .028, .004, '#78e0c8', k=.025, glow=.15) for j in range(4)]
@kit('nightmare')
def _(R):
    fl(R, 'mane0', 'mane', (0, -.42, 1.14), 'mane', .52, .10, 2, '#a040ff', '#ffc0ff', dy=.12); fl(R, 'mane1', 'mane', (0, -.10, 1.02), 'mane', .42, .09, 3, '#8030e0', '#f0a0ff', dy=.12); fl(R, 'tailfire', 'tail', (0, .95, .72), 'tail', .5, .09, 2, '#a040ff', '#ffc0ff', dy=.1)
    h = P(R, 'horns', 'head', (0, -.5, 1.3), 'head')
    for sg in (-1, 1): h.bend([(sg * .09, -.50, 1.28), (sg * .20, -.36, 1.46), (sg * .19, -.50, 1.66), (sg * .11, -.66, 1.72)], [.045, .042, .028, .004], '#d8c8b0')
    for nm, sg, y in (('legF', -1, .46), ('armF', -1, -.36)): fl(R, 'hoof' + nm, nm, (sg * .16, y, .10), nm, .20, .055, 2, '#a040ff', '#ffc0ff', dy=.09)
@kit('hollowfang')
def _(R):
    b = '#e8dcc0'; h = P(R, 'skull', 'head', (0, -.6, 1.15), 'head'); h.ball((0, -.59, 1.19), (.17, .18, .15), b, k=.04); h.limb((0, -.68, 1.16), (0, -.97, 1.08), .105, .062, b, k=.05)
    for sg in (-1, 1): h.ball((sg * .105, -.74, 1.20), (.05, .06, .05), '#140a14', op='cut', k=.01); h.ball((sg * .085, -.72, 1.20), .026, '#ff4040', glow=1., k=.003); h.bend([(sg * .11, -.48, 1.28), (sg * .24, -.30, 1.40), (sg * .30, -.38, 1.58)], [.04, .035, .004], b)
    teeth(h, [(-.05, -.95, 1.03), (.05, -.95, 1.03), (-.075, -.86, 1.04), (-.085, -.78, 1.05), (.07, -.86, 1.04)], .02, h=4.5)
    r = P(R, 'ribs', 'body', (0, 0, .8), 'body')
    for i in range(5): y = -.12 + i * .11; r.bend([(0, y, .99), (-.20, y + .02, .92), (-.225, y + .02, .74), (-.12, y - .02, .60)], [.02, .024, .022, .006], b, k=.008)
    for i in range(9): r.ball((0, -.36 + i * .11, 1.03 - i * .012), (.035, .035, .045), b, k=.01)
@kit('frostjaw')
def _(R):
    shards(P(R, 'icemane', 'mane', (0, -.35, 1.05), 'mane', GEL), [((math.cos(a) * .16, -.36 + .10 * j, .98 + math.sin(a) * .16), (math.cos(a), .6, math.sin(a) + .3), 1.2 - .2 * j) for j in range(3) for a in np.linspace(.0, 3.1, 7)], '#c8f0ff', .045, .36, **ICE)
    shards(P(R, 'icejaw', 'jaw', (0, -.62, 1.05), 'jaw', GEL), [((sg * .06, -.72 - .09 * j, 1.0), (sg * .6, -.7, .5 - .9 * (j % 2)), 1.) for sg in (-1, 1) for j in range(3)], '#e0f8ff', .035, .22, **ICE)
    t = P(R, 'icespine', 'body', (0, .2, .95), 'body', GEL); shards(t, [((0, y, .94), (0, .6, 1), 1.) for y in (.05, .2, .35, .5)], '#c8f0ff', .05, .34, **ICE)


# toads: 3 units wide, eyes at z 1.6
@kit('bogking')
def _(R):
    m = P(R, 'crown', 'head', (0, -.45, 1.7), 'head'); g = '#e0b040'; m.torus((0, -.42, 1.72), .30, .055, g, rot=(.15, 0, 0), **GOLD)
    for i in range(7): a = i * .898 + .2; p = V(math.cos(a) * .30, -.42 + math.sin(a) * .30, 1.74); m.limb(p, p * V(1.12, 1.06, 1) + V(0, 0, .30), .06, .012, g, k=.02, **GOLD); m.ball(p * V(1.12, 1.06, 1) + V(0, 0, .31), .04, '#c83048', k=.004, rough=.1)
    w = P(R, 'weed', 'body', (0, .3, 1.8), 'body', HIDE, bend=True)
    for i in range(12): a = -2.8 + i * .28; w.bend([(math.cos(a) * .5, .35 + math.sin(a) * .4, 1.85), (math.cos(a) * .95, .35 + math.sin(a) * .85, 1.5), (math.cos(a) * 1.08, .35 + math.sin(a) * .95, 1.0 + .1 * (i % 3))], [.07, .075, .01], ['#3a7a3a', '#6a9a3a', '#2a5a34'][i % 3], flat=(1, .6), k=.02)
    R.move('weed', 'bend', .08, .3)
@kit('tidemaw')
def _(R):
    f = P(R, 'fins', 'body', (0, .5, 1.8), 'body', HIDE, bend=True)
    for i in range(8): y = -.1 + i * .17; f.limb((0, y, 1.75 - abs(i - 2) * .06), (0, y + .28, 2.62 - abs(i - 2.5) * .16), .07, .012, '#58c8d8', k=.09, glow=.12)
    R.move('fins', 'bend', .08, .4); b = P(R, 'barnacles', 'body', (0, .3, 1.2), 'body', HIDE); rng = np.random.default_rng(4)
    for i in range(22): a, e = rng.uniform(-3.2, -.2), rng.uniform(.25, 1.2); p = V(math.cos(a) * math.cos(e) * 1.02, .3 + math.sin(a) * math.cos(e), 1.05 + math.sin(e) * .95); r = rng.uniform(.05, .10); b.torus(p, r, r * .5, '#e4dcc8', rot=(1.2 * math.sin(a), 1.2 * math.cos(a), 0), k=.02)
    l = P(R, 'lure', 'head', (0, -.5, 1.65), 'lids', HIDE, bend=True); l.bend([(0, -.45, 1.6), (0, -.6, 2.2), (0, -1.15, 2.35), (0, -1.35, 2.05)], [.06, .04, .03, .025], '#3a7a8a'); l.ball((0, -1.36, 1.98), .11, '#c0fff0', glow=1., k=.01); R.move('lure', 'rot', .06, .4)
    t = P(R, 'fangs', 'jaw', (0, -.7, 1), 'jaw'); teeth(t, [(math.cos(a) * .72, -.72 + math.sin(a) * .52, 1.08) for a in np.linspace(-2.9, -.2, 9)], .05, down=False, h=3.4)
@kit('cindertoad')
def _(R): [fl(R, f'fire{i}', 'body', p, 'body', .5, .13, 2) for i, p in enumerate(((-.3, .1, 1.95), (.2, .5, 2.0), (-.4, .8, 1.7)))]


# slimes: dome 1 wide, .8 high
@kit('smolder', 'magmite', 'slagslime')
def _(R):
    m = P(R, 'crust', 'body', (0, 0, .4), 'body', STONE); rng = np.random.default_rng(2)
    for a, e in ((-2.7, .5), (-2.2, 1.1), (-.7, .55), (-1.2, 1.2), (-3.1, .15), (-.25, .2), (-.6, 1.05)): m.box((math.cos(a) * math.cos(e) * .47, math.sin(a) * math.cos(e) * .45, .33 + math.sin(e) * .38), (.085, .08, .05), '#4a3438', r=.045, rot=(rng.uniform(-.5, .5), e, a), k=.01, rough=.95)
    if R.id != 'slagslime': fl(R, 'flame', 'body', (0, 0, .66), 'body', .42 if R.id == 'smolder' else .28, .11, 3)
    if R.id == 'smolder': fl(R, 'flameL', 'body', (-.40, 0, .42), 'body', .30, .08, 2); fl(R, 'flameR', 'body', (.42, 0, .42), 'body', .30, .08, 2); [m.bend([(sg * .22, -.10, .66), (sg * .42, -.10, .82), (sg * .38, -.16, 1.04)], [.06, .05, .005], '#4a3438') for sg in (-1, 1)]
@kit('brinegel')
def _(R): m = P(R, 'shell', 'body', (0, 0, .7), 'body'); [m.torus((.0 + i * .035, -.06, .72 + i * .045), .10 - i * .022, .05 - i * .010, ['#f0c8b0', '#e09a80'][i % 2], rot=(0, .6, 0), k=.02) for i in range(4)]; [m.limb((-.30, -.36, .28), (-.30 + math.cos(a) * .10, -.38, .28 + math.sin(a) * .10), .03, .012, '#ff8a50', k=.02) for a in np.linspace(.3, 5.35, 5)]
@kit('saltslime')
def _(R): shards(P(R, 'salt', 'body', (0, 0, .6), 'body', GEL), [((-.12, -.02, .62), (-.4, 0, 1), 1.), ((.10, 0, .66), (.2, 0, 1), 1.3), ((.28, 0, .54), (.8, 0, 1), .9), ((-.32, 0, .48), (-1, 0, .8), 1.)], '#f0f0ff', .07, .26, rough=.2, glow=.1)
@kit('bogslime')
def _(R): m = P(R, 'lily', 'body', (0, 0, .72), 'body', HIDE); m.ball((.02, -.02, .76), (.24, .22, .02), '#4a8a3a', k=.004); m.limb((.02, 0, .77), (.30, -.24, .77), .03, .06, '#4a8a3a', op='cut'); [m.limb((-.02, 0, .78), (-.02 + math.cos(a) * .10, math.sin(a) * .09, .90), .02, .032, '#f0a0c0', k=.004) for a in np.linspace(0, 5.6, 8)]; m.ball((-.02, 0, .82), .04, '#ffe070')
@kit('abyssgel', 'gloommite')
def _(R): m = P(R, 'lure', 'body', (0, 0, .75), 'body', HIDE, bend=True); m.bend([(0, 0, .72), (0, -.06, 1.02), (-.02, -.32, 1.10), (-.02, -.46, .98)], [.035, .022, .016, .014], '#2a3a6a'); m.ball((-.02, -.47, .93), .06, '#a0ffe8' if R.id == 'abyssgel' else '#d090ff', glow=1., k=.004); R.move('lure', 'rot', .10, .4)
@kit('inkling')
def _(R): m = P(R, 'quill', 'body', (.1, 0, .7), 'body', HIDE, bend=True); m.limb((.08, 0, .60), (.30, .02, 1.16), .012, .006, '#e8e0f0'); m.ball((.23, .02, .98), (.055, .012, .20), '#8a8ac8', rot=(0, .37, 0), k=.004); R.move('quill', 'rot', .08, .4)


@kit('hedgeling')
def _(R):
    m = P(R, 'hedge', 'cap', (0, 0, .75), 'cap', HIDE); m.ball((0, 0, .84), (.50, .48, .30), '#3a6a34', k=.05); m.ball((0, 0, .60), (.6, .6, .13), '#3a6a34', op='cut', k=.04); R.extra('hedge', tuft(m, 1900, .09, ['#4a8a3a', '#6aaa48', '#2f6a34', '#8ac058'], 1, up=.2, spread=.8))
    f = P(R, 'blossom', 'cap', (0, 0, .9), 'hedge', HIDE)
    for a, e in ((-2.5, .4), (-1.5, .5), (-.8, .9), (-2.0, 1.0), (-.6, .3)): f.ball((math.cos(a) * math.cos(e) * .53, math.sin(a) * math.cos(e) * .51, .84 + math.sin(e) * .33), .045, '#ffd0dc', k=.004)
@kit('gloomcap')
def _(R): m = P(R, 'sprouts', 'cap', (0, 0, .9), 'cap'); [(m.limb((x, y, z), (x, y, z + h), .018, .016, '#d0c8f0'), m.ball((x, y, z + h), (r, r, r * .6), '#80a0ff', glow=.7, k=.01)) for x, y, z, h, r in ((-.24, -.1, 1.0, .16, .08), (-.02, 0, 1.08, .24, .11), (.22, -.04, 1.02, .14, .07))]


# bats: body z .3-1.1, head at y -.1
def bathorns(m, c, L=1.): [m.bend([(sg * .12, -.08, 1.0), (sg * .24, -.06, 1.16), (sg * .20, -.16, 1.16 + .20 * L)], [.045, .038, .004], c) for sg in (-1, 1)]
@kit('gravewing')
def _(R):
    m = P(R, 'horns', 'head', (0, -.05, .98), 'ears'); bathorns(m, '#e8dcc0', 1.5); m.bend([(-.10, -.10, 1.05), (0, -.12, 1.16), (.10, -.10, 1.05)], [.04, .05, .04], '#e8dcc0')
    r = P(R, 'ribs', 'body', (0, 0, .6), 'body')
    for i in range(4): z = .70 - i * .085; [r.bend([(0, -.235 + i * .012, z), (sg * .12, -.23 + i * .012, z + .03), (sg * .20, -.13, z + .06)], [.016, .018, .006], '#e8dcc0', k=.006) for sg in (-1, 1)]
@kit('scorchbat', 'slagbat')
def _(R): fl(R, 'crest', 'head', (0, 0, 1.0), 'ears', .34, .07, 3)
@kit('rimebat')
def _(R): shards(P(R, 'ice', 'head', (0, 0, 1.0), 'ears', GEL), [((x, -.04, 1.0), (x * 2.4, 0, 1), 1.2 - 2 * abs(x)) for x in (-.14, -.05, .05, .14)], '#d8f4ff', .04, .26, **ICE)
@kit('seabat')
def _(R): m = P(R, 'fin', 'head', (0, 0, 1.0), 'ears', HIDE); [m.limb((0, -.06 + .05 * i, 1.0), (0, .04 + .09 * i, 1.30 - .04 * i), .03, .005, '#80e8e0', k=.03, glow=.15) for i in range(4)]


# goblins: head at z ~1, 1.25 units
@kit('hobgoblin')
def _(R):
    m = P(R, 'hornhelm', 'head', (0, 0, 1.1), 'head'); m.ball((0, .02, 1.08), (.215, .205, .15), '#6a6c7c', k=.01, **IRON); m.ball((0, -.04, .95), (.3, .3, .11), '#6a6c7c', op='cut', k=.01); m.torus((0, .01, 1.075), .205, .024, '#c89a40', sy=.95, rot=(.12, 0, 0), **GOLD)
    for sg in (-1, 1): m.bend([(sg * .17, .02, 1.12), (sg * .33, .0, 1.18), (sg * .36, -.04, 1.38)], [.05, .042, .005], '#e8dcc0')
@kit('rimegoblin')
def _(R): shards(P(R, 'ice', 'head', (0, 0, 1.1), 'head', GEL), [((x, 0, 1.14), (x * 2, .1, 1), 1.3 - 2.5 * abs(x)) for x in (-.16, -.08, 0, .08, .16)], '#d8f4ff', .045, .26, **ICE)
@kit('ghoul', 'paleghoul', 'chainghoul')
def _(R):
    if R.id == 'chainghoul': m = P(R, 'chain', 'torso', (0, 0, .6), 'scarf'); chain(m, (-.18, -.16, .72), (.18, -.18, .42), 8, .032, '#a8aab8', .04); m.torus((0, 0, .73), .15, .034, '#5a5c68', sy=.9, **IRON); chain(m, (.02, -.20, .70), (.10, -.24, .30), 7, .032, '#a8aab8', 0)
    m = P(R, 'shaggy', 'head', (0, 0, 1.1), 'head', HIDE, bend=True); c = {'ghoul': '#2a3a2a', 'paleghoul': '#c8c8dc', 'chainghoul': '#4a2a3a'}[R.id]; m.ball((0, .04, 1.09), (.215, .20, .13), c, k=.03)
    for i in range(9): a = math.pi * (1.02 + i / 8 * .96); x, y = math.cos(a) * .19, .02 + math.sin(a) * -.0; sg = 1 if x > 0 else -1; m.bend([(x * .7, .02, 1.17), (x * 1.15, .0, 1.02), (x * 1.3 + .02 * (i % 2), .03, .72 + .05 * (i % 3))], [.045, .04, .005], c)


# crabs: shell top z ~.9
@kit('saltjaw')
def _(R): shards(P(R, 'salt', 'shell', (0, .1, .7), 'shell', GEL), [((-.25, 0, .72), (-.6, 0, 1), 1.2), ((-.05, .05, .82), (-.1, 0, 1), 1.7), ((.16, .05, .8), (.4, 0, 1), 1.4), ((.32, .05, .66), (1, 0, .8), 1.), ((-.38, .02, .56), (-1, 0, .5), .9), ((.05, -.1, .8), (.1, -.5, 1), 1.)], '#f4f0ff', .09, .34, rough=.15, glow=.15)
@kit('reefking')
def _(R):
    m = P(R, 'coral', 'shell', (0, .1, .7), 'shell', HIDE); rng = np.random.default_rng(5)
    for i, (x, z, L) in enumerate(((-.34, .62, .26), (-.18, .78, .34), (.18, .8, .36), (.34, .66, .24))):
        c = ['#f07a5a', '#ff9ab0', '#f0c060', '#e05a7a'][i]; p = V(x, .06, z); d = V(x * 1.6, 0, 1); e = p + d * L * .6; m.limb(p, e, .05, .04, c); [(m.limb(e, e + u, .034, .026, c, k=.012), m.ball(e + u, .034, shade(c, 1.2), k=.01)) for u in (V(-.10, 0, .13), V(.02, 0, .19), V(.12, 0, .10))]
    k = P(R, 'crown', 'shell', (0, 0, .9), 'coral'); k.torus((0, .06, .95), .16, .032, '#e8b840', **GOLD); [k.limb((math.cos(a) * .16, .06 + math.sin(a) * .16, .96), (math.cos(a) * .19, .06 + math.sin(a) * .19, 1.17), .035, .006, '#e8b840', k=.01, **GOLD) for a in np.linspace(0, 5.4, 7)]; k.ball((0, -.11, .955), .032, '#30b0c0', rough=.1, k=.003)
@kit('mooncrab')
def _(R): m = P(R, 'pearl', 'shell', (0, 0, .85), 'shell'); m.ball((0, .02, .95), .17, '#e0e4ff', glow=.35, rough=.1); m.torus((0, .02, .86), .16, .04, '#6a6a98', k=.03)
@kit('grottocrab', 'reefcrab', 'covecrab')
def _(R):
    m = P(R, 'growth', 'shell', (0, 0, .8), 'shell', HIDE); rng = np.random.default_rng(len(R.id)); c = {'grottocrab': '#e0dcc8', 'reefcrab': '#ff8a70', 'covecrab': '#e8c060'}[R.id]
    if R.id == 'covecrab': m.ball((-.05, -.02, .92), (.16, .12, .14), '#7a4a2a', k=.02); m.torus((-.05, -.02, .94), .15, .018, c, **GOLD); m.limb((-.05, -.13, .92), (-.05, -.15, .92), .035, .035, c, **GOLD)
    else: [m.torus((rng.uniform(-.34, .34), rng.uniform(-.16, -.02), .74 + rng.uniform(-.1, .1)), .045, .024, c, rot=(.7, 0, 0), k=.01) for _ in range(12)]


@kit('ironjaw')
def _(R):  # an iron ring for a mouth, steel mandibles, riveted bands down its body
    m = P(R, 'jawring', 'head', (0, -.1, 1.8), 'head'); m.torus((0, -.80, 1.86), .49, .09, '#7c8298', rot=(1.571, 0, 0), **IRON)
    for i in range(10): a = i * .628 + .3; m.ball((math.cos(a) * .50, -.90, 1.86 + math.sin(a) * .50), .045, '#d0a868', k=.004, **IRON)
    for k in range(4):
        b = P(R, f'blade{k}', f'mand{k}', (0, -.6, 1.86), f'mand{k}'); a = .785 + k * 1.571; u = V(math.cos(a), 0, math.sin(a)); q = V(0, -.62, 1.86) + u * .47; b.bend([q + V(0, -.12, 0) + u * .08, q + u * .18 + V(0, -.34, 0), q - u * .20 + V(0, -.68, 0)], [.15, .11, .006], '#a8b0c4', **STEEL)
    for i, (y, z, r) in enumerate(((.72, .75, .47), (.55, 1.15, .45), (.25, 1.5, .45))):
        b = P(R, f'band{i}', f'seg{i + 1}', (0, y, z), f'seg{i + 1}'); b.torus((0, y, z), r * .98, .075, '#6c7288', sy=.97, **IRON)
        for q in range(9): a = -math.pi * (.02 + q / 8 * .96); b.ball((math.cos(a) * r * 1.13, y + math.sin(a) * r * 1.10, z), .035, '#d0a868', k=.004, **IRON)
@kit('slagworm')
def _(R):
    for i, (y, z, r) in enumerate(((.72, .75, .47), (.55, 1.15, .45), (.25, 1.5, .45), (-.1, 1.75, .47))):
        b = P(R, f'seam{i}', f'seg{i + 1}', (0, y, z), f'seg{i + 1}'); b.bend([(math.cos(a) * r * .98, y + math.sin(a) * r * .95, z - .02 + .05 * math.sin(a * 7)) for a in np.linspace(-3.0, -.1, 9)], [.03] * 9, '#ffa028', glow=1., k=.004)
    fl(R, 'fire', 'head', (0, -.35, 2.30), 'head', .55, .13, 3)
@kit('rockworm')
def _(R):
    for i, (y, z, r) in enumerate(((.72, .75, .47), (.55, 1.15, .45), (.25, 1.5, .45), (-.1, 1.75, .47))):
        b = P(R, f'rocks{i}', f'seg{i + 1}', (0, y, z), f'seg{i + 1}', STONE); rng = np.random.default_rng(i)
        for a in (-3.0, -2.5, 2.7, .2, 1.2, 2.0): b.box((math.cos(a) * r * .95, y + math.sin(a) * r * .8, z + .12 + abs(math.sin(a)) * .15), (rng.uniform(.10, .18), .12, rng.uniform(.10, .17)), mix('#7a7480', '#8a7868', rng.uniform(0, 1)), r=.04, rot=tuple(rng.uniform(-.7, .7, 3)), k=.02, rough=.95)
@kit('gloamheart')
def _(R):
    m = P(R, 'thorns', 'body', (0, 0, .8), 'stalk3')
    for i in range(12):
        a = i * .5236 + .2; u = V(math.cos(a), .15, math.sin(a)); w = V(-math.sin(a), 0, math.cos(a)); q = V(0, 0, .80); m.bend([q + u * .34, q + u * .52 + w * .05, q + u * .68 + w * .16], [.06, .045, .004], '#4a2a5a')
    c = P(R, 'veins', 'body', (0, 0, .8), 'body')
    for a in (2.4, 3.0, 3.6, .2, .8, 5.6): seam(c, [(math.cos(a) * .26, -.30, .80 + math.sin(a) * .26), (math.cos(a + .2) * .34, -.20, .80 + math.sin(a + .2) * .34), (math.cos(a) * .40, -.06, .80 + math.sin(a) * .40)], .018, '#ff4080')
@kit('frozeneye', 'prismeye', 'dreameye', 'archiveeye', 'gloomeye')
def _(R):
    if R.id in ('frozeneye', 'prismeye'):
        cs = ['#d8f4ff'] * 9 if R.id == 'frozeneye' else ['#ff90c0', '#ffd070', '#90ffb0', '#80d0ff', '#c090ff'] * 2; m = P(R, 'shards', 'body', (0, 0, .8), 'stalk3', GEL)
        for i in range(9): a = i * .698 + .35; shards(m, [((math.cos(a) * .36, .03, .80 + math.sin(a) * .36), (math.cos(a), 0, math.sin(a)), 1.)], cs[i], .055, .26, rough=.08, glow=.2)
    elif R.id == 'dreameye': m = P(R, 'moon', None, (0, 0, .8), 'stalk3'); m.torus((0, .05, .80), .56, .045, '#f0d880', rot=(1.571, 0, 0), glow=.35); m.ball((.24, .05, .92), (.52, .2, .52), '#f0d880', op='cut', k=.01); R.move('moon', 'rot', .12, .15)
    elif R.id == 'archiveeye': m = P(R, 'pages', None, (0, 0, .8), 'stalk3', CLOTH); [m.box((math.cos(a) * .60, .02, .80 + math.sin(a) * .50), (.10, .008, .13), '#e8dcc0', r=.004, rot=(0, a * 1.7, .3)) for a in np.linspace(.3, 6., 6)]; R.move('pages', 'rot', .2, .12)
    else: m = P(R, 'smoke', 'body', (0, .1, 1.1), 'tent4', GEL, bend=True, post=fade(.6)); [m.bend([(x, .1, 1.0), (x * 1.4 + .06, .1, 1.30), (x * 1.3 - .05, .1, 1.62)], [.11, .08, .008], '#5a3a80') for x in (-.26, 0, .26)]; R.move('smoke', 'bend', .2, .4)


@kit('frostimp')
def _(R): shards(P(R, 'ice', 'head', (0, 0, 1.05), 'head', GEL), [((x, 0, 1.08), (x * 3, .1, 1), 1.2 - 2.5 * abs(x)) for x in (-.12, -.04, .04, .12)], '#d8f4ff', .04, .26, **ICE)
@kit('grooms')
def _(R):
    m = P(R, 'tophat', 'head', (0, 0, 1.5), 'head', CLOTH); m.ball((0, 0, 1.50), (.27, .27, .02), '#2c2438', k=.003); m.limb((0, 0, 1.50), (0, .01, 1.80), .155, .185, '#2c2438', k=.01, flat=None); m.torus((0, 0, 1.535), .16, .022, '#b03048', k=.003); m.ball((-.08, -.16, 1.56), .045, '#f0e8f0', k=.004)
    t = P(R, 'tie', 'torso', (0, -.1, 1.15), 'torso', CLOTH); [t.limb((0, -.17, 1.14), (sg * .12, -.17, 1.17), .012, .05, '#b03048', k=.004) for sg in (-1, 1)]; t.ball((0, -.175, 1.14), .026, '#d84058'); [t.ball((0, -.18, 1.04 - i * .08), .016, '#e0b850', **GOLD) for i in range(3)]
@kit('glassvulture')
def _(R): shards(P(R, 'glass', 'head', (0, 0, 1.4), 'hair', GEL), [((0, .02 + .03 * i, 1.36 - .05 * i), (0, .5 + .25 * i, 1), 1.) for i in range(4)], '#c0f4f0', .045, .3, rough=.06, glow=.2)
@kit('siren')
def _(R): m = P(R, 'tiara', 'head', (0, -.1, 1.4), 'face'); [m.limb((0, -.10, 1.38), (math.sin(a) * .17, -.12, 1.38 + math.cos(a) * .17), .014, .028, '#ffd8e0', k=.01) for a in np.linspace(-1.1, 1.1, 6)]; m.ball((0, -.15, 1.38), .028, '#e8fff8', glow=.4, k=.003)
