"""People: one storybook figure, dressed and aged per character. python people.py people [keys..] | heroes [keys..] | look <keys..>
Modelled facing -y (the viewer in 'front'), 1.5 units high; the character's own right hand is at -x."""
import sys, os, math, pickle, numpy as np
from sdf import *
from studio import *
from brush import *
import rigs

PI = math.pi
SKIN = '#f9cfa2'
CLOTH = dict(noise=.055, noise_scale=9., bump=.35, bump_scale=36.)
HAIRM = dict(noise=.075, noise_scale=14., bump=.5, bump_scale=30., streak=(1, 1, .35), spec=.5)
SKINM = dict(noise=.035, noise_scale=6., bump=0, sss=.12, spec=.3)

# hair, clothes, pants, boots, skin, accent, hat, hatcolour as in LOOKS (src/art/chars.ts); then how they are built
W = dict(fem=1)
P = {
  'kael': dict(hair='#a8461f', top='#3168d0', pants='#5a4632', accent='#f0c860', style='tousle', cape='#a03a2c', scarf='#c24a34', fit='tunic', pauldron='#c8ccd8', eye='#3a78d0'),
  'lyra': dict(hair='#f2c850', top='#8450c0', pants='#3a2a5a', accent='#f4d070', style='long', hat='wizard', hatc='#4a2f8c', fit='robe', eye='#4aa04a', short=1, **W),
  'tobin': dict(hair='#7a4e2a', top='#efe8d6', pants='#4a7a4a', accent='#f0c850', style='mop', hat='hooddown', hatc='#3f9a5a', cape='#3f9a5a', fit='robe', eye='#6a4a22', freckles=1, stole='#e8b840'),
  'vex': dict(hair='#2c2a3c', top='#24807c', pants='#2a3038', accent='#e0b050', style='pony', hat='bandana', hatc='#cc3636', fit='coat', eye='#c08a28', boots='#40281c', **W),
  'elder': dict(hair='#ecebf2', top='#7a5636', pants='#5a4632', accent='#d8c078', style='bun', fit='robe', old=1, shawl='#4c6a9a', **W),
  'man': dict(hair='#5a3a1a', top='#4f8a3a', pants='#4a3a2a', style='short', fit='tunic', stubble=1),
  'woman': dict(hair='#c87a3a', top='#c8506a', pants='#6a3a4a', accent='#fff4e8', style='updo', fit='dress', apron='#f4ecdc', **W),
  'girl': dict(hair='#e8c040', top='#4aa0d8', pants='#3a5a8a', style='pigtails', fit='dress', kid=1, **W),
  'boy': dict(hair='#2e1c12', top='#d8a040', pants='#4a3a2a', style='mop', fit='tunic', kid=1),
  'oldman': dict(hair='#d8d8e0', top='#6a7a5a', pants='#4a3a2a', accent='#a89070', style='balding', beard=.16, fit='tunic', old=1),
  'oldwoman': dict(hair='#c8c8d4', top='#6a5a8a', pants='#4a4a6a', style='bun', fit='dress', old=1, shawl='#a86a7a', **W),
  'merchant': dict(hair='#3a2a1a', top='#3a8a6a', pants='#5a4632', accent='#f0e0b0', style='short', hat='bandana', hatc='#2a6a4a', beard=.06, fit='tunic', apron='#8a5a38', wide=1.12),
  'guard': dict(hair='#5a3a1a', top='#b83a3a', pants='#4a4a5a', style='short', hat='helm', hatc='#a8adb8', fit='tunic', pauldron='#a8adb8', mail=1, wide=1.05),
  'sailor': dict(hair='#3a2a1a', top='#f0f0f0', pants='#2a3a7a', accent='#2a3a9a', style='short', hat='bandana', hatc='#2a3a9a', stripes='#3a52b0', fit='shirt', stubble=1),
  'priest': dict(hair='#d0d0d0', top='#f0ece4', pants='#c0c0d0', accent='#d0a030', style='bob', hat='hood', hatc='#e4e4f0', fit='robe', stole='#d0a030', **W),
  'innkeep': dict(hair='#8a4a2a', top='#d0b070', pants='#5a4632', accent='#ffffff', style='short', beard=.05, fit='shirt', apron='#f4f0e6', wide=1.18),
  'morvane': dict(hair='#b4a8d8', top='#3a2454', pants='#1a1024', skin='#d8c4cc', accent='#c0a8e0', style='sleek', hat='circlet', hatc='#c8c0dc', cape='#4a1a5a', fit='coat', eye='#c83058', boots='#1a1220', collar='#7a1c3c', mood='stern', gaunt=1, wide=.94),
  'king': dict(hair='#8a6a4a', top='#a02a3a', pants='#3a2a4a', accent='#f0d060', style='short', beard=.1, hat='crown', hatc='#f0c040', cape='#8a2030', fit='robe', stole='#f0e8d8', wide=1.1),
  'ansa': dict(hair='#e8783a', top='#4a3a34', pants='#2a2428', skin='#b8805a', accent='#f0a040', style='pony', fit='shirt', apron='#6a4030', **W),
  'brannoc': dict(hair='#9a9aa8', top='#6ab0a8', pants='#3a5a5a', accent='#f0f0e0', skin='#d8b090', style='short', beard=.08, fit='robe', stole='#f0f0e0'),
  'ravel': dict(hair='#2a1a1a', top='#7a4a5a', pants='#3a2a38', accent='#d8b070', style='short', hat='hood', hatc='#8a5a6a', cape='#6a4252', fit='coat', mood='grin', scarf='#c89a50'),
  'marine': dict(hair='#2a2a2a', top='#24303c', pants='#1a1e28', accent='#f0d050', style='short', hat='tricorn', hatc='#2c4a68', fit='coat', stubble=1, pauldron='#d8b050'),
  'ansel': dict(hair='#a8a8b8', top='#4a2a3a', pants='#2a2430', accent='#d8b050', boots='#18141c', style='sleek', fit='coat', old=.4, moustache=1, collar='#e8e0d4', mood='stern'),
  'hesper': dict(hair='#e0dce8', top='#4a6a8a', pants='#3a4a6a', accent='#f4f0f8', style='short', hat='hood', hatc='#8a9ab8', fit='dress', apron='#f4f0f8', old=.6, **W),
  'orla': dict(hair='#9a4a2a', top='#7a7468', pants='#3a3a48', skin='#c89068', accent='#e0a040', style='bob', hat='bandana', hatc='#d8a048', fit='shirt', scarf='#5a7a8a', apron='#6a5240', **W),
  'coachman': dict(hair='#4a3020', top='#5a4020', pants='#2a2018', accent='#c83a2a', style='short', hat='wide', hatc='#2a2430', fit='coat', scarf='#c83a2a', beard=.05),
  'elianne': dict(hair='#d8a8e0', top='#a88cd0', pants='#a898d0', skin='#e6d0e4', accent='#f4e8ff', style='long', hat='circlet', hatc='#f0d890', fit='dress', eye='#8a6ad0', glow=.06, **W),
  'sable9': dict(hair='#d8d8e8', top='#2a2030', pants='#18141f', accent='#9a4ac8', skin='#e8d0c8', boots='#100c14', style='long', fit='coat', cape='#3a2050', eye='#a050e0', mood='stern', ribbon='#8a3ad0', collar='#2a2030', **W),
  'marra9': dict(hair='#b8a8a0', top='#8a4a34', pants='#4a3430', accent='#e0b070', skin='#b8845c', style='bun', fit='dress', shawl='#c08a4a', old=.4, **W),
  'scout': dict(hair='#6a4a2a', top='#4a5a3a', pants='#3a3a30', accent='#b0a070', style='short', hat='hood', hatc='#5a6a48', cape='#4c5a3e', fit='tunic'),
  'morvane9': dict(hair='#b8aed0', top='#9a8468', pants='#4a4458', accent='#c8b088', skin='#d8c8c8', style='sleek', fit='robe', eye='#8a7a9a', old=.25, gaunt=1, mood='sad', shawl='#6a5a68'),
  'ghost': dict(hair='#8cb8dc', top='#6c9cc8', pants='#5878a8', skin='#b4d4ec', accent='#e8f8ff', style='sleek', fit='robe', eye='#2a5a98', glow=.10, gaunt=1, mood='sad', stole='#c8e4f8'),
}


def calm(col):
    """whites and near-whites (linear) are held down, so lit skin, silver hair and linen keep their modelling"""
    hi = col.max(1, keepdims=True); w = np.clip(col.min(1, keepdims=True) / np.maximum(hi, 1e-4) * 1.6 - .5, 0, 1)
    k = np.where(hi > .42, (.42 + (hi - .42) * .34) / np.maximum(hi, 1e-4), 1)
    return col * (1 - w + w * k)


class Fig:
    """collects clays per part, then bends/scales the lot into a child or a stooped elder"""
    def __init__(s, o):
        s.o = o; s.parts = {}
        s.kid = o.get('kid'); s.old = float(o.get('old', 0))

    def put(s, part, clay, res=90, mat=None):
        s.parts.setdefault(part, []).append((clay, res, mat or CLOTH))

    def warp(s, v, head=False):
        v = np.array(v, np.float32)
        if v.ndim == 1:
            return s.warp(v[None], head)[0]
        if s.kid:
            hz = 1.02
            z = v[:, 2]
            if head:
                v = (v - [0, 0, hz]) * .93 + [0, 0, hz]
                v[:, 2] -= .30 * 1.0
            else:
                v = v * np.array([.80, .80, .706], np.float32)
        if s.old:
            t = np.clip((v[:, 2] - .45), 0, None)
            tt = np.minimum(t, .55)
            v[:, 1] -= s.old * (.42 * tt * tt + (.42 * .55) * (t > .55) * (t - .55) * .55)
            v[:, 2] -= s.old * .10 * np.clip(t / .55, 0, 1)
        return v

    def build(s, q=1.):
        out = {}
        for part, L in s.parts.items():
            obs = []
            for i, (c, res, mat) in enumerate(L):
                v, f, col, r, g, m = c.mesh(int(res * q))
                v = s.warp(v, part in ('head', 'hair'))
                g = np.maximum(g, s.o.get('glow', 0))
                col = calm(col)
                obs.append(add_mesh(f'{part}{i}', v, f, col, r, g, m, clay_mat(**mat)))
            out[part] = obs
        return out


HZ = 1.235  # centre of the head


def head(F, o, detail=0):
    """the face: skin clay with everything on it painted, then hair and hat as clays of their own"""
    sk = o.get('skin', SKIN); hr = o['hair']; fem = o.get('fem'); old = F.old; kid = o.get('kid')
    m = Clay()
    m.limb((0, .015, .98), (0, .01, 1.12), .062 if fem else .072, .06, shade(sk, .86), k=.03)
    m.ball((0, 0, HZ + .012), (.200, .190, .196), sk, k=.03)
    jw = .104 if fem or kid else .122
    if o.get('gaunt'): jw = .092
    m.ball((0, -.048, HZ - .106), (jw, .124, .106 if not o.get('gaunt') else .122), sk, k=.09)
    m.ball((.198, .012, HZ - .02), (.030, .040, .052), shade(sk, .94), k=.015, mirror=True)
    m.ball((0, -.196, HZ - .040), (.021, .026, .022), shade(sk, 1.06), k=.028)
    # cheeks
    if not detail or 1:
        m.ball((.112, -.150, HZ - .066), (.050, .06, .034), mix(sk, '#f07060', (.42 if fem or kid else .25) * (.4 if o.get('mood') in ('stern', 'sad') else 1)), k=.05, op='paint', mirror=True)
    if o.get('gaunt'):
        m.limb((.150, -.12, HZ - .060), (.075, -.15, HZ - .135), .012, .004, shade(sk, .72), k=.030, op='paint', mirror=True, flat=(1, 6))
        m.ball((.083, -.165, HZ - .050), (.036, .05, .012), shade(sk, .70), k=.022, op='paint', mirror=True)
    # eyes: big, slightly tilted ovals set on the curve of the face
    ez = HZ - .008; ex = .083; ew = .036 if not old else .032; eh = .050 if not old else .036
    if kid: eh *= 1.06; ew *= 1.08
    mood = o.get('mood')  # stern | sad | grin | None (a small smile)
    if mood in ('stern', 'grin'): eh *= .64 if not fem else .72
    if mood == 'sad': eh *= .84
    iris = o.get('eye', '#5a3a20')
    P_ = lambda x, z, rx, rz, c, k=.006, glow=0: m.ball((x, -.165, z), (rx, .07, rz), c, k=k, op='paint', rough=.25, glow=glow, mirror=False)
    for s in (1, -1):
        P_(s * ex, ez, ew + .007, eh + .007, '#3a2028' if not old else shade(sk, .55), k=.005)     # lash rim
        P_(s * ex, ez - .004, ew, eh - .001, '#fffaf2')
        P_(s * ex * .985, ez - .004, ew * .88, eh * .92, shade(iris, .62))
        P_(s * ex * .985, ez - .014, ew * .66, eh * .60, shade(iris, 1.25))
        P_(s * ex * .985, ez - .002, ew * .42, eh * .50, '#140c18')
        P_(s * ex - .013, ez + .019, ew * .30, eh * .27, '#ffffff', k=.004, glow=.4)
        P_(s * ex + .011, ez - .022, ew * .17, eh * .15, '#ffffff', k=.004, glow=.2)
        # upper lid / lashes
        m.limb((s * (ex - ew * .80), -.180, ez + eh * .86), (s * (ex + ew * .1), -.176, ez + eh * 1.06), .0065, .0105, '#2a1820', k=.004, op='paint')
        m.limb((s * (ex + ew * .1), -.176, ez + eh * 1.06), (s * (ex + ew * (1.35 if fem else 1.1)), -.135, ez + eh * (.62 if fem else .55)), .0105, .010, '#2a1820', k=.004, op='paint')
    # brows
    bc = shade(hr, .72) if not old else shade(hr, .95)
    bz = ez + eh + .040
    tl = {'stern': -.026, 'grin': -.022, 'sad': .016}.get(mood, .006 if fem or kid else -.003); lf = {'stern': .004, 'grin': .008, 'sad': .0}.get(mood, .010)
    m.limb((ex - .038, -.187, bz + tl), (ex + .006, -.172, bz + lf), .0085, .0095 if fem else .012, bc, k=.006, op='paint', mirror=True)
    m.limb((ex + .006, -.172, bz + lf), (ex + .052, -.140, bz - .006 + (.012 if mood in ('stern', 'grin') else -.004 if mood == 'sad' else 0)), .0095 if fem else .012, .006, bc, k=.006, op='paint', mirror=True)
    # mouth: a small smile, with a lower lip
    mz = HZ - .108; mc = '#a83c44' if fem else mix(sk, '#7a2a2a', .75)
    pts = [(-.034, .010), (-.018, .001), (0, -.002), (.018, .001), (.034, .010)]
    if mood in ('stern', 'sad'): pts = [(-.030, -.0015), (-.015, .001), (0, .0015), (.015, .001), (.030, -.0025)]
    if mood == 'grin': pts = [(-.044, .006), (-.022, -.002), (0, -.003), (.024, .004), (.050, .020)]
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        m.limb((x0, -.165, mz + z0), (x1, -.165, mz + z1), .0065, .0065, mc, k=.005, op='paint', flat=(1, 8))
    m.ball((0, -.165, mz - .014), (.020, .05, .008), mix(sk, '#e06a6a', .5 if fem else .25), k=.010, op='paint')
    m.ball((0, -.200, HZ - .058), (.016, .02, .007), shade(sk, .72), k=.012, op='paint')
    if o.get('freckles'):
        for x, z in ((.10, -.052), (.125, -.062), (.085, -.068), (.110, -.080)):
            m.ball((x, -.16, HZ + z), (.006, .05, .006), shade(sk, .72), k=.005, op='paint', mirror=True)
    if o.get('stubble'):
        m.ball((0, -.09, HZ - .165), (.12, .13, .060), mix(sk, hr, .35), k=.05, op='paint')
    if old > .5:
        for z in (.028, .044):
            m.limb((-.05, -.175, HZ + .09 + z), (.05, -.175, HZ + .09 + z), .004, .004, shade(sk, .8), k=.008, op='paint', flat=(1, 8))
        m.limb((.060, -.17, HZ - .062), (.066, -.155, HZ - .110), .004, .004, shade(sk, .74), k=.010, op='paint', mirror=True, flat=(1, 8))
    F.put('head', m, 190, SKINM)

    hair(F, o)
    if o.get('beard'):
        b = Clay(); L = o['beard']; z = HZ
        c = hr
        b.ball((0, -.085, z - .165), (.130, .110, .062), c, k=.04)
        b.limb((.165, -.02, z - .05), (.115, -.10, z - .150), .032, .045, c, k=.04, mirror=True)
        for x in (-.06, -.02, .02, .06):
            b.limb((x, -.13, z - .16), (x * .55, -.135 - L * .15, z - .185 - L), .050, .012, shade(c, 1.05 if abs(x) < .03 else .92), k=.022)
        b.limb((.012, -.198, z - .076), (.075, -.165, z - .108), .019, .010, shade(c, 1.1), k=.012, mirror=True)
        b.ball((0, -.215, z - .108), (.036, .05, .014), c, k=.01, op='cut')
        F.put('head', b, 120, HAIRM)
    if o.get('moustache'):
        b = Clay(); b.limb((.008, -.200, HZ - .080), (.085, -.160, HZ - .094), .017, .006, hr, k=.01, mirror=True)
        F.put('head', b, 60, HAIRM)
    hat(F, o)


def hair(F, o):
    st = o['style']; c = o['hair']; lo, hi = shade(c, .72), shade(c, 1.22)
    hatted = o.get('hat') in ('hood', 'helm', 'bandana', 'wizard', 'wide', 'tricorn')
    z = HZ
    rng = np.random.default_rng(len(st) * 7)
    h = Clay()
    cap = lambda r=.018, dz=0: (h.ball((0, .022, z + .030 + dz), (.200 + r, .198 + r, .190 + r), c, k=.03))
    face_cut = lambda w=.170, top=.075, dz=0: h.ball((0, -.200, z - .070 + dz), (w, .165, .150 + top), c, k=.02, op='cut')

    def lock(a, b, c_, r0, r1, col, bow=.02, k=.018, n=1):
        a, b, c_ = (np.array(q, float) for q in (a, b, c_))
        h.bend([a, b, c_], [r0, (r0 + r1) * .62, r1], col, k=k)

    def bangs(spec):
        if o.get('hat') in ('bandana', 'helm'):
            return
        """(x at the root, x at the tip, tip height, thickness)"""
        for i, (x0, x1, zt, r) in enumerate(spec):
            y1 = -math.sqrt(max(.01, .205 ** 2 - min(abs(x1), .19) ** 2)) - .010
            lock((x0 * .6, -.06, z + (.13 if hatted else .205)), ((x0 + x1) * .52, y1 - (.004 if hatted else .012), z + (.105 if hatted else .135)), (x1, y1, z + zt), r, .008, (hi if i % 2 else c))
    if st == 'tousle':
        cap(.022); face_cut(.168, .07)
        bangs([(-.04, -.155, .015, .046), (-.02, -.095, .058, .044), (.03, -.02, .062, .046), (.07, .062, .050, .046), (.09, .145, .010, .046)])
        for x, y, zz, tx, ty, tz, r in [(-.06, -.02, .17, -.17, .02, .285, .075), (.02, -.02, .18, .06, .06, .325, .080), (.10, .0, .15, .215, .06, .235, .072), (0, .08, .16, -.02, .23, .275, .080),
                                       (-.11, .06, .11, -.245, .16, .150, .074), (.12, .08, .09, .245, .19, .110, .072), (-.06, .13, .06, -.13, .295, .045, .078), (.05, .14, .05, .08, .305, .020, .080),
                                       (-.02, .15, -.02, -.03, .265, -.115, .080), (-.11, .10, -.03, -.17, .185, -.150, .066), (.11, .10, -.03, .17, .185, -.150, .066)]:
            lock((x, y, z + zz), (x * .45 + tx * .55, y * .45 + ty * .55 + .012, z + zz * .4 + tz * .6 + .020), (tx, ty, z + tz), r, .006, hi if tz > .25 else c, k=.032)
        h.limb((.196, -.005, z + .05), (.200, -.030, z - .080), .046, .010, c, k=.02, mirror=True)
    elif st in ('short', 'balding'):
        cap(.012); face_cut(.165, .092)
        if st == 'balding':
            h.ball((0, -.04, z + .17), (.17, .19, .13), c, k=.03, op='cut')
        elif not hatted:
            for x, t in ((-.10, -.13), (-.03, -.06), (.04, .03), (.10, .12)):
                lock((x, .02, z + .20), (x * .9 + t * .1, -.10, z + .225), (t, -.185, z + .135), .055, .014, hi if x < 0 else c, k=.03)
        h.limb((.196, -.02, z + .05), (.192, -.030, z - .06), .026, .010, lo, k=.02, mirror=True)
        h.ball((0, .13, z - .06), (.15, .085, .10), lo, k=.05)
    elif st == 'mop':
        cap(.028); face_cut(.160, .055)
        for i in range(9):
            a = -1.25 + i * .31
            x = math.sin(a) * .225; y = -math.cos(a) * .225 + .02
            lock((x * .35, y * .3, z + .22), (x * .92, y * .96, z + .175), (x * 1.02, y * 1.02, z + (.075 if abs(a) < .8 else -.01) + .012 * (i % 2)), .058, .016, hi if i % 3 == 1 else c, k=.022)
        for a in (.0, .5, -.5, 1.0, -1.0):
            lock((math.sin(a) * .15, math.cos(a) * .15, z + .08), (math.sin(a) * .24, math.cos(a) * .235, z), (math.sin(a) * .20, math.cos(a) * .225, z - .13), .07, .018, lo if a else c, k=.03)
    elif st == 'sleek':
        cap(.026); face_cut(.158, .072)
        h.limb((0, -.186, z + .175), (0, -.200, z + .112), .034, .006, c, k=.02)  # widow's peak
        for i in range(9):
            t = (i - 4) / 4; x = t * .165; y0 = -math.sqrt(max(.004, .205 ** 2 - x * x)) * (1 - .35 * t * t)
            lock((x * .92, y0, z + .135 - .075 * t * t), (x * 1.12, y0 * .42, z + .232 - .085 * t * t), (x * 1.18, .13, z + .13 - .10 * t * t), .024, .022, [c, hi, c, lo][i % 4], k=.022)
        for s in (1, -1):
            h.bend([(s * .175, -.075, z + .075), (s * .222, -.045, z - .06), (s * .212, -.075, z - .19), (s * .226, -.06, z - .30)], [.036, .040, .026, .005], hi if s < 0 else c, k=.014)
        if hatted:
            h.ball((0, .10, z - .04), (.17, .10, .14), lo, k=.04)
        else:
            b = Clay()
            b.ball((0, .09, z - .02), (.18, .13, .17), c, k=.05)
            for i, x in enumerate((-.14, -.075, 0, .075, .14)):
                b.bend([(x * .7, .13, z + .05), (x * 1.18, .205, z - .15), (x * 1.05, .185, z - .34), (x * 1.3, .215, z - .47 - .03 * (i % 2))], [.075, .072, .052, .008], [c, hi, lo, c, hi][i], k=.025)
            F.put('hair', b, 110, HAIRM)
    elif st == 'bob':
        cap(.028); face_cut(.160, .055)
        bangs([(-.05, -.145, .035, .044), (-.02, -.075, .062, .044), (.03, .0, .066, .044), (.06, .080, .058, .044), (.09, .150, .025, .044)])
        for s in (1, -1): h.bend([(s * .17, -.02, z + .08), (s * .215, -.03, z - .06), (s * .165, -.07, z - .165)], [.065, .062, .02], c if s > 0 else hi, k=.03)
        h.bend([(0, .13, z + .05), (0, .18, z - .08), (0, .12, z - .17)], [.15, .15, .08], lo, k=.05)
    elif st == 'long':
        cap(.028); face_cut(.160, .060)
        bangs([(-.02, -.150, -.005, .048), (.0, -.092, .050, .042), (.03, -.030, .068, .040), (.05, .050, .062, .042), (.06, .115, .040, .044), (.07, .160, -.01, .046)])
        for s in (1, -1):
            h.bend([(s * .17, -.05, z + .07), (s * .222, -.075, z - .08), (s * .195, -.105, z - .24), (s * .215, -.10, z - .38)], [.050, .052, .040, .008], hi if s < 0 else c, k=.02)
            h.bend([(s * .19, .0, z + .05), (s * .232, -.01, z - .12), (s * .200, -.03, z - .31)], [.055, .052, .012], c, k=.02)
        b = Clay()
        b.ball((0, .10, z - .02), (.19, .13, .17), c, k=.05)
        for i, x in enumerate((-.15, -.085, -.02, .045, .11, .16)):
            b.bend([(x * .7, .13, z + .04), (x * 1.15, .205, z - .18), (x * 1.0 + .02, .185, z - .40), (x * 1.18 - .02, .215, z - .56 + .05 * (i % 2))], [.075, .078, .058, .010], [c, hi, c, lo, hi, c][i], k=.03)
        if o.get('ribbon'):
            rb = o['ribbon']; b.ball((0, .225, z - .02), (.045, .03, .035), rb, k=.004)
            for s in (1, -1):
                b.ball((s * .085, .235, z + .01), (.075, .022, .045), rb, k=.01, rot=(0, -s * .45, 0))
                b.bend([(s * .02, .24, z - .03), (s * .10, .275, z - .22), (s * .06, .30, z - .44), (s * .16, .31, z - .66)], [.030, .038, .036, .012], rb if s > 0 else shade(rb, .8), k=.008, flat=(1, .5))
        F.put('hair', b, 110, HAIRM)
    elif st in ('bun', 'updo'):
        cap(.018); face_cut(.165, .080)
        for s in (1, -1):
            lock((s * .01, -.08, z + .215), (s * .14, -.150, z + .130), (s * .200, -.06, z - .02), .050, .022, hi if s < 0 else c)
        if st == 'bun':
            h.ball((0, .13, z + .225), (.098, .095, .085), hi, k=.02); h.torus((0, .105, z + .180), .070, .018, lo, rot=(-.6, 0, 0), k=.01)
        else:
            h.ball((0, .20, z + .07), (.120, .100, .115), hi, k=.03)
            h.bend([(-.10, .14, z + .12), (0, .235, z + .17), (.11, .16, z + .09)], [.04, .05, .04], c, k=.02)
            for s in (1, -1): h.bend([(s * .195, -.05, z + .02), (s * .212, -.08, z - .09), (s * .190, -.09, z - .165)], [.022, .020, .006], c, k=.01)
    elif st == 'pigtails':
        cap(.022); face_cut(.160, .058)
        bangs([(-.05, -.140, .035, .044), (-.02, -.070, .062, .044), (.03, .0, .068, .044), (.06, .070, .060, .044), (.09, .140, .035, .044)])
        for s in (1, -1):
            h.ball((s * .222, .05, z + .06), (.034, .034, .034), '#e05050', k=.01)
            h.bend([(s * .235, .05, z + .06), (s * .325, .05, z + .0), (s * .310, .03, z - .15), (s * .335, .03, z - .23)], [.045, .072, .050, .010], hi if s < 0 else c, k=.02)
    elif st == 'pony':
        cap(.020); face_cut(.165, .075)
        bangs([(.05, -.155, .000, .046), (.06, -.095, .045, .044), (.07, -.020, .070, .042), (.08, .150, .02, .044)])
        for s in (1, -1): h.bend([(s * .185, -.05, z + .04), (s * .208, -.075, z - .09), (s * .178, -.10, z - .20)], [.032, .030, .006], c, k=.015)
        b = Clay()
        b.torus((0, .215, z + .115), .038, .018, o.get('accent', '#d8b050'), rot=(PI / 2, 0, 0), k=.006)
        b.bend([(0, .19, z + .12), (.015, .32, z + .11), (.0, .37, z - .06), (.03, .33, z - .25), (.0, .39, z - .40)], [.040, .066, .074, .050, .008], c, k=.02)
        b.bend([(.01, .24, z + .14), (.04, .36, z + .06), (.05, .36, z - .12), (.09, .36, z - .27)], [.03, .04, .036, .006], hi, k=.015)
        F.put('hair', b, 90, HAIRM)
    if o.get('hat') == 'hood':
        T = lambda f: (lambda p: f((p - np.array([0, -.012, z], np.float32)) / np.array([.90, .90, .88], np.float32) + np.array([0, 0, z], np.float32)) * .88)
        h.ops = [(T(q[0]), (q[1] - [0, 0, z]) * .95 + [0, -.03, z - .02], (q[2] - [0, 0, z]) * .95 + [0, .0, z + .02], *q[3:]) for q in h.ops]
        h.ops = [(f, a_.astype(np.float32), b_.astype(np.float32), *r_) for f, a_, b_, *r_ in h.ops]
        h.box((0, .28, z), (.5, .22, .5), c, op='cut', k=.01)
        h.box((0, 0, z - .40), (.5, .5, .18), c, op='cut', k=.01)
    F.put('head', h, 130, HAIRM)


def hat(F, o):
    t = o.get('hat'); c = o.get('hatc'); z = HZ; a = o.get('accent', '#f0d070')
    if not t or t == 'hooddown':
        return
    m = Clay()
    if t in ('wizard', 'wide'):
        def brim(p, z=z):
            r = np.sqrt(p[..., 0] ** 2 + (p[..., 1] / .92) ** 2)
            wave = .030 * np.sin(np.arctan2(p[..., 1], p[..., 0]) * 2 + .8) * (r / .36) ** 2
            zc = z + .155 + wave - .10 * (r / .36) ** 2 * np.where(p[..., 1] < 0, .75, 1) + p[..., 1] * -.20 + .012
            return np.maximum(np.abs(p[..., 2] - zc) - .013, r - (.375 if t == 'wizard' else .33)) * .8
        m.fn(brim, (-.4, -.4, z - .1), (.4, .4, z + .33), c, k=.02, rough=.85)
        if t == 'wizard':
            m.bend([(0, .02, z + .15), (0, .05, z + .28), (.03, .10, z + .41), (.10, .16, z + .48), (.18, .20, z + .45)], [.222, .155, .092, .052, .016], c, k=.04, rough=.85)
            m.ball((.185, .202, z + .44), .026, a, k=.006, rough=.3, metal=.5)
            m.torus((0, .022, z + .182), .206, .026, a, rot=(-.18, 0, 0), k=.006)
            m.ball((-.03, -.205, z + .215), (.042, .02, .042), '#fff0a0', k=.006, rough=.2, metal=.6)
        else:
            m.ball((0, .02, z + .19), (.19, .185, .13), c, k=.03); m.torus((0, .022, z + .165), .185, .02, o['accent'], rot=(.2, 0, 0), k=.005)
    elif t == 'hood':
        m.ball((0, .035, z + .025), (.255, .245, .250), c, k=.03)
        m.bend([(0, .10, z + .20), (0, .22, z + .23), (0, .30, z + .15)], [.12, .08, .02], c, k=.06)
        m.skirt(z - .32, z - .08, .245, .17, c, k=.08, sy=.85, folds=7, depth=.014, c=(0, .02))
        m.ball((0, -.200, z - .035), (.172, .22, .205), c, k=.02, op='cut')
        m.torus((0, -.125, z - .02), .185, .020, shade(o.get('accent', c), 1.0), rot=(PI / 2 + .12, 0, 0), k=.012, sy=1.13)
    elif t == 'helm':
        m.ball((0, .010, z + .045), (.236, .232, .222), c, k=.02, metal=.75, rough=.32)
        m.box((0, 0, z - .17), (.3, .3, .115), c, op='cut', k=.01)
        m.ball((0, -.23, z - .035), (.158, .15, .148), c, op='cut', k=.012)
        m.torus((0, .030, z - .045), .222, .017, shade(c, .8), k=.008, metal=.7, rough=.35)
        m.limb((0, -.215, z + .11), (0, -.236, z - .025), .017, .012, shade(c, 1.15), k=.008, metal=.7, rough=.3)
        m.bend([(0, -.17, z + .21), (0, 0, z + .285), (0, .17, z + .205)], [.016, .022, .016], shade(c, .85), k=.01, metal=.7, rough=.35)
        for i in range(5):
            y = -.06 + i * .07
            m.bend([(0, y * .6, z + .27), (0, y + .03, z + .37 - abs(i - 1.5) * .02), (0, y + .12, z + .36 - i * .035)], [.03, .034, .008], shade(o['top'], 1 + .1 * (i % 2)), k=.02, rough=.9)
    elif t == 'bandana':
        m.ball((0, .020, z + .052), (.236, .232, .206), c, k=.02, rough=.85)
        m.box((0, 0, z - .100), (.4, .4, .155), c, op='cut', k=.012, rot=(-.20, 0, 0))
        m.torus((0, .008, z + .062), .222, .020, shade(c, .85), rot=(-.20, 0, 0), k=.012, sy=.98)
        m.ball((.0, .245, z + .0), .032, shade(c, 1.1), k=.012)
        for s, l in ((1, .20), (-1, .15)):
            m.bend([(0, .245, z), (s * .05, .30, z - .07), (s * .045, .30, z - l)], [.022, .034, .016], c if s > 0 else shade(c, .85), k=.01, flat=(1, .5))
    elif t == 'circlet':
        m.torus((0, .012, z + .105), .232, .014, c, k=.004, metal=.85, rough=.22, sy=.97, rot=(.10, 0, 0))
        for i, hgt in ((-3, .05), (-2, .08), (-1, .10), (0, .15), (1, .10), (2, .08), (3, .05)):
            q = i * .33; x, y = math.sin(q) * .232, -math.cos(q) * .226 + .012; zz = z + .105 + .020 * math.cos(q)
            m.limb((x, y, zz), (x * 1.10, y * 1.10, zz + hgt), .016, .003, c, k=.008, metal=.85, rough=.22)
        m.ball((0, -.232, z + .128), (.020, .014, .026), o.get('eye', '#c03050'), k=.003, rough=.1, glow=.35)
    elif t == 'tricorn':
        m.ball((0, .02, z + .135), (.212, .205, .150), c, k=.02, rough=.8)
        def brim(p):
            x, y = p[..., 0], p[..., 1] - .02; r = np.sqrt(x * x + y * y) + 1e-6; q = np.arctan2(x, -y)
            up = .5 + .5 * np.cos(3 * q + PI)  # three sides turned up, points front and at the back corners
            zc = z + .105 + (np.clip(r - .20, 0, 1)) * (1.5 * up + .10)
            return np.maximum(np.abs(p[..., 2] - zc) - .016, r - (.335 - .06 * up)) * .55
        m.fn(brim, (-.36, -.34, z + .05), (.36, .38, z + .36), c, k=.012, rough=.8)
        m.fn(lambda p: np.abs(np.sqrt(p[..., 0] ** 2 + (p[..., 1] - .02) ** 2) - (.335 - .06 * (.5 + .5 * np.cos(3 * np.arctan2(p[..., 0], -(p[..., 1] - .02)) + PI)))) - .016, (-.36, -.34, z + .08), (.36, .38, z + .36), a, k=.006, op='paint', metal=.4)
        m.ball((-.17, -.16, z + .20), .030, a, k=.004, metal=.7, rough=.3)
    elif t == 'crown':
        m.torus((0, .01, z + .125), .205, .022, c, k=.004, metal=.85, rough=.25, sy=.97)
        for i in range(8):
            a2 = i / 8 * 2 * PI
            x, y = math.sin(a2) * .205, -math.cos(a2) * .2 + .01
            m.limb((x, y, z + .13), (x * 1.06, y * 1.06, z + .225), .026, .008, c, k=.012, metal=.85, rough=.25)
            m.ball((x * 1.06, y * 1.06, z + .232), .015, '#e04050' if i % 2 else '#50a0e0', k=.003, rough=.15)
    F.put('head', m, 130, CLOTH if not t == 'helm' else dict(noise=.08, noise_scale=8, bump=.15, bump_scale=30))


SH = (.172, .01, .945)   # shoulder
HAND = (.236, -.030, .545)


def body(F, o, weapon=False):
    c = o['top']; pc = o['pants']; bc = o.get('boots', '#4a3222'); a = o.get('accent', '#ece3c8'); sk = o.get('skin', SKIN)
    fem = o.get('fem'); fit = o['fit']; w = o.get('wide', 1.) * (.92 if fem else 1)
    long = fit in ('robe', 'dress')
    dk = shade(c, .72)
    # legs
    for s, n in ((-1, 'A'), (1, 'B')):
        L = Clay(); x = s * .082 * w
        L.limb((x, .0, .56), (x * 1.02, -.004, .30), .088, .066, pc, k=.03)
        L.limb((x * 1.02, -.004, .30), (x * 1.04, .008, .12), .066, .052, pc, k=.03)
        # boot, with a cuff and a sole
        L.limb((x * 1.03, .004, .25), (x * 1.04, .010, .07), .070, .062, bc, k=.008)
        L.ball((x * 1.10, -.052, .050), (.064, .112, .056), bc, k=.04)
        L.torus((x * 1.03, .003, .262), .064, .022, shade(bc, 1.22), k=.008)
        L.box((x * 1.10, -.040, .010), (.066, .118, .014), shade(bc, .5), r=.012, k=.006)
        L.box((x * 1.05, -.05, .115), (.075, .06, .012), shade(bc, 1.5), r=.01, k=.004, op='paint')
        F.put('leg' + n, L, 80)
    # torso
    T = Clay()
    T.limb((0, .012, .60), (0, .008, .90), .128 * w, .150 * w, c, k=.05, flat=(1, .74))
    T.ball((0, .010, .925), (.176 * w, .108, .085), c, k=.05)
    T.ball((0, .008, .56), (.150 * w, .118, .10), c, k=.05)
    if fem:
        T.ball((.058, -.072, .845), (.066, .055, .060), c, k=.045, mirror=True)
    # neck opening and collar
    T.ball((0, -.055, 1.02), (.070, .07, .075), sk, k=.012, op='paint')
    if fit in ('tunic', 'shirt', 'coat', 'dress'):
        T.torus((0, .005, 1.005), .078, .024, a if fit != 'coat' else dk, k=.012, rot=(.25, 0, 0))
    if fit == 'tunic':
        T.skirt(.395, .64, .198 * w, .135 * w, c, k=.03, sy=.80, folds=9, depth=.011)
        T.box((0, 0, .408), (.3, .3, .014), a, k=.006, op='paint')
        T.box((0, -.1, .84), (.013, .1, .12), a, k=.006, op='paint')
        for i in range(3):
            T.limb((-.028, -.115, .80 + i * .05), (.028, -.115, .825 + i * .05), .006, .006, a, k=.004, op='add')
    elif fit == 'coat':
        T.skirt(.265, .64, .225 * w, .135 * w, c, k=.03, sy=.84, folds=8, depth=.016)
        T.box((0, -.25, .42), (.050, .25, .20), c, k=.03, op='cut', rot=(0, 0, 0), taper=.6)
        T.box((0, 0, .280), (.3, .3, .013), a, k=.006, op='paint')
        T.box((0, -.1, .80), (.045, .1, .22), mix(a, '#fff4e0', .6), k=.008, op='paint', taper=-.5)
        T.limb((.030, -.120, .66), (.105, -.098, .985), .022, .034, dk, k=.012, mirror=True, flat=(1, .6))
        for z in (.70, .77, .84):
            T.ball((.068 + (z - .7) * .1, -.125, z), .013, a, k=.003, metal=.8, rough=.25, mirror=True)
    elif fit == 'shirt':
        T.ball((0, .008, .555), (.155 * w, .125, .055), pc, k=.012)
    if o.get('stripes'):
        for z in (.68, .75, .82, .89, .96):
            T.box((0, 0, z), (.3, .3, .015), o['stripes'], k=.006, op='paint')
    if o.get('mail'):
        T.box((0, -.1, .80), (.075, .1, .15), '#8a8f9c', k=.01, op='paint', rough=.4, metal=.6)
        T.box((0, -.12, .80), (.045, .05, .06), '#f0d070', k=.006, op='paint', metal=.5)
    # belt and buckle
    if not o.get('apron'):
        bz = .635
        bcol = '#5a3820' if not long else a
        T.torus((0, .009, bz), .134 * w, .023, bcol, k=.006, sy=.80 / 1.0)
        T.box((0, -.112, bz), (.032, .016, .027), '#f0c860', r=.008, k=.004, metal=.8, rough=.25)
        T.box((0, -.128, bz), (.017, .01, .013), bcol, r=.004, k=.003)
        if fit in ('tunic', 'coat'):
            T.ball((.118 * w, -.050, .575), (.050, .040, .055), shade('#7a4a2a', 1.0), k=.01)
            T.box((.118 * w, -.080, .592), (.048, .020, .020), '#5a3820', r=.01, k=.006)
    if o.get('apron'):
        T.box((0, -.095, .77), (.088 * w, .06, .115), o['apron'], k=.006, op='paint')
        A = Clay(); A.fn(lambda p: np.maximum(np.abs(np.sqrt((p[..., 0] / 1.0) ** 2 + ((p[..., 1] - .005) / .82) ** 2) - (.150 * w + (.66 - p[..., 2]) * .24)) - .009, np.maximum(np.maximum(.30 - p[..., 2], p[..., 2] - .655), np.maximum(p[..., 1] + .055, np.abs(p[..., 0]) - .145 * w))) * .8, (-.25, -.3, .28), (.25, 0, .67), o['apron'], k=.01, rough=.9)
        A.torus((0, .007, .650), .140 * w, .014, shade(o['apron'], .82), k=.006, sy=.80)
        F.put('robe' if long else 'torso', A, 80)
        T.limb((.088 * w, -.085, .87), (.075, -.02, 1.00), .012, .012, shade(o['apron'], .85), k=.004, mirror=True)
    if o.get('stole'):
        T.bend([(.070, .03, .995), (.080, -.075, .945), (.062, -.118, .78), (.058, -.118, .60)], [.026, .030, .030, .030], o['stole'], k=.006, mirror=True, flat=(1, .5))
    if o.get('scarf'):
        s = o['scarf']
        T.torus((0, -.002, .995), .100, .046, s, k=.02, rot=(.22, 0, 0), sy=.92)
        T.bend([(.05, -.10, .965), (.078, -.150, .87), (.070, -.150, .745)], [.036, .040, .022], shade(s, .92), k=.012, flat=(1, .5))
    if o.get('collar'):
        G = Clay(); cc = o['collar']
        G.fn(lambda p: np.maximum(np.maximum(np.abs(np.sqrt(p[..., 0] ** 2 + ((p[..., 1] - .03) / .92) ** 2) - (.098 + np.clip(p[..., 2] - .95, 0, 1) * .62)) - .012, .95 - p[..., 2]),
             np.maximum(p[..., 2] - (1.02 + np.clip(p[..., 1] + .10, 0, .3) * .62), -(p[..., 1] + .095))) * .8, (-.26, -.16, .94), (.26, .28, 1.24), c if cc == c else cc, k=.01, rough=.8)
        F.put('torso', G, 110)
    if o.get('shawl'):
        T.skirt(.74, 1.02, .245, .095, o['shawl'], k=.03, sy=.76, folds=8, depth=.012)
        T.box((0, 0, .752), (.4, .4, .014), shade(o['shawl'], 1.4), k=.006, op='paint')
        T.ball((0, -.115, .955), .024, '#f0d070', k=.004, metal=.7, rough=.25)
    if o.get('hat') == 'hooddown':
        T.torus((0, .035, .990), .118, .052, o['hatc'], k=.03, rot=(-.30, 0, 0), sy=1.05)
        T.ball((0, .135, .950), (.115, .072, .085), o['hatc'], k=.06)
        T.ball((0, -.110, .950), .022, '#f0d070', k=.004, metal=.7, rough=.25)
    if o.get('cape') and not o.get('scarf') and not o.get('hat') == 'hooddown':
        T.torus((0, .01, .975), .125, .036, shade(o['cape'], 1.1), k=.02, rot=(.12, 0, 0), sy=.82)
        T.ball((0, -.110, .965), .024, a, k=.004, metal=.8, rough=.25)
    if long:
        T.box((0, 0, .40), (.4, .4, .205), c, op='cut', k=.02)
    F.put('torso', T, 120)
    # a long skirt over the legs, its own part so it can swing
    if long:
        R = Clay()
        z0 = .30 if o.get('short') else (.09 if fit == 'robe' else .15)
        R.skirt(z0, .66, (.262 if fit == 'dress' else .245) * w, .126 * w, c, k=.03, sy=.82, folds=10, depth=.018)
        R.box((0, 0, z0 + .028), (.4, .4, .018), a, k=.006, op='paint')
        if fit == 'robe' and not o.get('stole'):
            R.box((0, -.2, z0 + .1), (.045, .2, .5), mix(c, a, .35), k=.012, op='paint', taper=.3)
        if o.get('stole'):
            R.bend([(.056, -.108, .64), (.075, -.150, .46), (.084, -.182, .32)], [.030, .032, .033], o['stole'], k=.006, mirror=True, flat=(1, .5))
            R.box((.084, -.182, .31), (.05, .06, .014), '#fff4c0', k=.005, op='paint', mirror=True)
        F.put('robe', R, 110)
    # arms, hanging a little forward
    for s, n in ((-1, 'A'), (1, 'B')):
        A = Clay(); x = lambda q: (s * q[0] * (w if q[0] < .2 else (w + 1) / 2), q[1], q[2])
        el = (.212, .018, .755)
        sl = c if not (fit == 'dress' and o.get('apron')) else mix(c, '#ffffff', .75)
        wide = fit == 'robe'
        A.ball(x((.166, .010, .938)), (.070, .070, .072), sl, k=.03)
        A.limb(x(SH), x(el), .064, .052, sl, k=.03)
        if wide:
            A.limb(x(el), x((.232, -.012, .625)), .052, .080, sl, k=.03)
            A.torus(x((.233, -.014, .617)), .070, .017, a, k=.008)
        elif o.get('kid') or o['fit'] == 'shirt':
            A.torus(x((.213, .016, .742)), .048, .018, shade(sl, 1.1), k=.008)
            A.limb(x(el), x((.232, -.018, .61)), .044, .036, sk, k=.02)
        else:
            A.limb(x(el), x((.230, -.014, .635)), .052, .044, sl, k=.03)
            g = '#6a4428' if fit in ('tunic', 'coat') else a
            A.limb(x((.224, -.002, .695)), x((.232, -.018, .605)), .052, .047, g, k=.006)
            A.torus(x((.223, -.001, .700)), .047, .012, shade(g, 1.35), k=.005)
        H = x(HAND)
        gl = sk
        A.ball(H, (.046, .050, .054), gl, k=.02)
        A.limb((H[0], H[1] - .012, H[2] - .02), (H[0] - s * .010, H[1] - .030, H[2] - .055), .034, .024, gl, k=.02)
        A.limb((H[0] - s * .025, H[1] - .025, H[2] + .01), (H[0] - s * .036, H[1] - .058, H[2] - .018), .019, .015, gl, k=.012)
        if o.get('pauldron') and (o.get('mail') or s < 0 or weapon):
            p = o['pauldron']
            A.ball(x((.182, .008, .960)), (.090, .088, .066), p, k=.008, metal=.75, rough=.3)
            A.ball(x((.200, .008, .915)), (.076, .080, .050), shade(p, .85), k=.006, metal=.75, rough=.3)
            A.torus(x((.185, .008, .932)), .080, .011, '#e8c060', k=.004, metal=.8, rough=.3)
        F.put('arm' + n, A, 90)
    if o.get('cape'):
        C = Clay(); cc = o['cape']; zb = .20 if not F.kid else .3

        def cloak(p):
            x, y, z = p[..., 0], p[..., 1], p[..., 2]
            t = np.clip((.985 - z) / (.985 - zb), 0, 1)
            half = .125 + .175 * t ** .8
            yy = .085 + .20 * t ** 1.1 - (x / half) ** 2 * .055 + .020 * np.sin(x * 34 + 1) * t
            d = np.abs(y - yy) - .013
            hem = zb + .018 * np.cos(x * 34)
            return np.maximum(np.maximum(d * .75, np.abs(x) - half), np.maximum(hem - z, z - .995))
        C.fn(cloak, (-.33, -.02, zb - .03), (.33, .36, 1.0), cc, k=.02, rough=.85)
        C.fn(lambda p: np.abs(p[..., 2] - (zb + .055 + .018 * np.cos(p[..., 0] * 34))) - .012, (-.33, -.02, zb), (.33, .36, zb + .1), mix(cc, a, .7), k=.006, op='paint')
        F.put('cape', C, 120)


def weapon(F, key):
    """held in the near hand (-x), pointing up and forward"""
    m = Clay(); hx, hy, hz = -HAND[0], HAND[1] - .012, HAND[2] - .012
    def along(d, t, off=(0, 0, 0)):
        return (hx + off[0], hy + d[0] * t + off[1], hz + d[1] * t + off[2])
    if key == 'kael':
        a = math.radians(38); d = (-math.cos(a), math.sin(a)); n = (math.sin(a), math.cos(a))
        rot = (-(PI / 2 - a) * -1, 0, 0)
        m.limb(along(d, -.09), along(d, .075), .018, .018, '#6a3a22', k=.004)
        m.ball(along(d, -.105), .030, '#f0c050', k=.006, metal=.8, rough=.25)
        m.limb((hx, hy + d[0] * .085 - n[0] * .10, hz + d[1] * .085 - n[1] * .10), (hx, hy + d[0] * .085 + n[0] * .10, hz + d[1] * .085 + n[1] * .10), .021, .021, '#f0c050', k=.004, metal=.8, rough=.25)
        m.ball(along(d, .085), (.032, .034, .034), '#e85030', k=.004, rough=.15, glow=.3)

        def blade(p):
            y, z = p[..., 1] - hy, p[..., 2] - hz
            t = y * d[0] + z * d[1]; q = y * n[0] + z * n[1]; x = p[..., 0] - hx
            wd = np.where(t < .66, .046 - .010 * np.clip(t / .66, 0, 1), .036 * np.clip((.80 - t) / .14, 0, 1))
            return np.maximum(np.maximum(np.abs(q) + np.abs(x) * 2.4 - wd, .09 - t), t - .80) * .55
        lo_ = np.minimum(along(d, .08), along(d, .82)) - .06; hi_ = np.maximum(along(d, .08), along(d, .82)) + .06
        m.fn(blade, lo_, hi_, '#dfe8f4', k=.002, metal=.55, rough=.22)
        m.limb(along(d, .10, (-.016, 0, 0)), along(d, .60, (-.012, 0, 0)), .008, .005, '#8fb4e8', k=.004, op='paint', glow=.15, flat=(0, 4))
    elif key == 'lyra':
        d = (-.10, .995)
        m.bend([along(d, -.50), along(d, -.1), along(d, .30, (0, -.012, 0)), along(d, .62)], [.018, .021, .021, .024], '#7a4a2c', k=.01)
        for s in (1, -1):
            c0 = along(d, .60)
            m.bend([c0, (hx, c0[1] + s * .085, c0[2] + .06), (hx, c0[1] + s * .080, c0[2] + .17), (hx, c0[1] + s * .030, c0[2] + .225)], [.022, .020, .016, .007], '#8a5632', k=.012)
        c0 = along(d, .735)
        m.ball(c0, (.050, .050, .074), '#58d8ff', k=.004, rough=.1, glow=.9)
        m.ball((c0[0] - .02, c0[1] + .012, c0[2] + .025), (.022, .022, .03), '#e8fcff', k=.02, op='paint', glow=1)
        m.torus(along(d, .575), .026, .010, '#f0c850', k=.003, metal=.8, rough=.25)
        m.torus(along(d, .08), .024, .009, '#f0c850', k=.003, metal=.8, rough=.25)
    elif key == 'tobin':
        a = math.radians(48); d = (-math.cos(a), math.sin(a))
        m.limb(along(d, -.12), along(d, .36), .019, .021, '#7a4c2c', k=.004)
        for t in (-.12, .06, .33): m.ball(along(d, t), .029, '#f0c850', k=.006, metal=.8, rough=.25)
        c0 = np.array(along(d, .44))
        m.ball(c0, .062, '#f4d880', k=.004, metal=.75, rough=.25)
        for i in range(6):
            q = i / 6 * 2 * PI; u = np.array([math.cos(q), math.sin(q) * a * 0 + math.sin(q) * math.sin(a), math.sin(q) * math.cos(a)])
            m.limb(c0 + u * .045, c0 + u * .108, .026, .012, '#fff0c0', k=.008, metal=.6, rough=.3)
        m.ball(c0 + np.array([-.045, 0, 0]), .032, '#fff6c0', k=.004, glow=.7, rough=.2)
    elif key == 'vex':
        a = math.radians(20); d = (-math.cos(a), math.sin(a)); n = (math.sin(a), math.cos(a))
        m.limb(along(d, -.07), along(d, .055), .017, .017, '#3a2430', k=.004)
        m.ball(along(d, -.082), .022, '#e0b050', k=.004, metal=.8, rough=.25)
        m.limb((hx, hy + d[0] * .065 - n[0] * .055, hz + d[1] * .065 - n[1] * .055), (hx, hy + d[0] * .065 + n[0] * .055, hz + d[1] * .065 + n[1] * .055), .014, .014, '#e0b050', k=.004, metal=.8, rough=.25)

        def blade(p):
            y, z = p[..., 1] - hy, p[..., 2] - hz
            t = y * d[0] + z * d[1]; q = y * n[0] + z * n[1] - t * t * .35; x = p[..., 0] - hx
            wd = .034 * np.clip((.42 - t) / .22, 0, 1) ** .6
            return np.maximum(np.maximum(np.abs(q) + np.abs(x) * 2 - wd, .07 - t), t - .42) * .55
        m.fn(blade, (hx - .05, hy - .45, hz - .05), (hx + .05, hy, hz + .32), '#dcecf0', k=.002, metal=.55, rough=.2)
    F.put('weapon', m, 150 if key != 'lyra' else 190, dict(noise=.05, noise_scale=8, bump=.1, bump_scale=30))


def figure(key, hero=False):
    o = P[key]
    F = Fig(o)
    head(F, o); body(F, o, hero)
    if hero:
        weapon(F, key)
        if key == 'vex':  # the other dagger
            G = Fig(o); weapon(G, key); c = G.parts['weapon'][0][0]
            q = [(lambda p, f=f: f(p * np.array([-1, 1, 1], np.float32)), np.array([-b[0], a[1], a[2]]), np.array([-a[0], b[1], b[2]]), *r) for f, a, b, *r in c.ops]
            c.ops = q; F.put('weaponB', c, 130, dict(noise=.05, noise_scale=8, bump=.1, bump_scale=30))
    return F


def shoot(key, hero=False, s=128, views=('front', 'back', 'side'), samples=8):
    reset()
    F = figure(key, hero); q = 1.2 if hero else .68
    obs = F.build(q)
    w = lambda p, h=False: tuple(float(x) for x in F.warp(np.array(p, np.float32), h))
    neck = w((0, .02, 1.05), True) if F.kid else w((0, .02, 1.05))
    piv = {'torso': w((0, 0, .60)), 'head': neck, 'armA': w((-SH[0], SH[1], SH[2])), 'armB': w(SH), 'legA': w((-.082, 0, .53)), 'legB': w((.082, 0, .53)),
           'robe': w((0, 0, .64)), 'cape': w((0, .07, .97)), 'weapon': w((-HAND[0], HAND[1], HAND[2])), 'weaponB': w(HAND),
           'hair': w((0, .13, HZ + .06), True) if o_style(key) != 'pony' else w((0, .20, HZ + .12), True)}
    par = {'torso': None, 'head': 'torso', 'hair': 'head', 'legA': None, 'legB': None, 'robe': None, 'cape': 'torso', 'weapon': 'armF', 'weaponB': 'armB'}
    order = {  # model part -> name in the rig, back to front
        'side': [('cape', 'cape'), ('weaponB', 'weaponB'), ('armB', 'armB'), ('legB', 'legB'), ('legA', 'legF'), ('robe', 'robe'), ('torso', 'torso'), ('hair', 'hair'), ('head', 'head'), ('armA', 'armF'), ('weapon', 'weapon')],
        'front': [('cape', 'cape'), ('hair', 'hair'), ('legA', 'legL'), ('legB', 'legR'), ('robe', 'robe'), ('torso', 'torso'), ('armA', 'armL'), ('armB', 'armR'), ('head', 'head')],
        'back': [('legB', 'legL'), ('legA', 'legR'), ('armB', 'armL'), ('armA', 'armR'), ('robe', 'robe'), ('torso', 'torso'), ('cape', 'cape'), ('head', 'head'), ('hair', 'hair')],
    }
    S, V = {}, {}
    for vn in views:
        az = {'front': 0, 'back': PI, 'side': 1.12}[vn]  # not quite side on, so the face shows
        light(key=2.7, sky=.85, rim=1.1, az=-az)
        parts = []
        for mp, rn in order[vn]:
            if mp not in obs:
                continue
            pa = 'torso' if mp in ('armA', 'armB') else par[mp]
            parts.append((rn, obs[mp], pa, piv[mp], {'bend': mp in ('cape', 'hair', 'robe')}))
        k = 2. if hero else 1.
        rig = key
        for i, pt in enumerate(parts):
            face = pt[0] == 'head'
            a, v = rigs.shoot(rig, vn, [pt], 'people' if not hero or vn != 'side' else 12, s, az, samples,
                              stroke=(1.05 if face else 1.7) * (1 if not hero else 1.55), detail=.6 if face else .4, edge=.30, broken=.02 if face else .05, contrast=1.05, sat=1.03, temp=.07)
            S.update(a); V.setdefault(vn, {'parts': [], 'size': 1.5})['parts'] += v['parts']
    return S, V


def o_style(k):
    return P[k]['style']


def cache(kind, key):
    d = '/tmp/people-cache'; os.makedirs(d, exist_ok=True)
    return f'{d}/{kind}-{key}.pkl'


if __name__ == '__main__':
    mode, keys = sys.argv[1], sys.argv[2:]
    hero = mode == 'heroes'
    if mode == 'pack':
        for kind, names in (('people', list(P)), ('heroes', ['kael', 'lyra', 'tobin', 'vex'])):
            if keys and kind not in keys: continue
            S, R = {}, {}
            for k in names:
                if os.path.exists(cache(kind, k)):
                    s_, v = pickle.load(open(cache(kind, k), 'rb')); S.update(s_); R[k] = {'views': v}
            if S: pack(kind, S, R, q=92)
        sys.exit()
    s = 256 if hero else 128
    views = [v for v in keys if v in ('front', 'back', 'side')] or ['front', 'back', 'side']
    keys = [k for k in keys if k not in views]
    for k in keys or (['kael', 'lyra', 'tobin', 'vex'] if hero else list(P)):
        S, V = shoot(k, hero, s, views)
        fn = cache('heroes' if hero else 'people', k)
        if len(views) < 3 and os.path.exists(fn):
            S0, V0 = pickle.load(open(fn, 'rb')); S = {**S0, **S}; V = {**V0, **V}
        pickle.dump((S, V), open(fn, 'wb'))
        print('done', k, flush=True)
