"""The story's villains and named foes, each modelled on its own (these replace the first versions in monsters3/4)."""
from mon_lib import *
import people as PP
from people import HZ

VEL = dict(noise=.12, noise_scale=6., bump=.45, bump_scale=34., spec=.2)
GOLD = dict(metal=.85, rough=.28)
STEEL = dict(metal=.7, rough=.32)


def face(R, z, sc, o, parent='torso', y=0., neck=None, name='head', mat=None):
    """a head from people.py (same painted eyes as the heroes), put on a taller body; long hair becomes its own bending part"""
    F = PP.Fig(o); PP.head(F, o)
    def obs(part):
        def f():
            out = []
            for i, (c, res, m) in enumerate(F.parts[part]):
                v, fa, col, r, g, me = c.mesh(res)
                v = (v - np.array([0, 0, HZ], np.float32)) * sc + np.array([0, y, z], np.float32)
                out.append(add_mesh(f'{part}{i}', v, fa, PP.calm(col), r, np.maximum(g, o.get('glow', 0)), me, clay_mat(**(mat or m))))
            return out
        return f
    pv = (0, y + .02, neck or z - .2 * sc)
    if 'hair' in F.parts:
        R.part('hair', name, (0, y + .12 * sc, z + .02 * sc), bend=True); R.extra('hair', obs('hair')); R.move('hair', 'bend', .07, .3, .1)
    R.part(name, parent, pv); R.extra(name, obs('head'))
    return R


def tri(t): return abs((t % 1) * 2 - 1)


def cloth(top, bot, col, edge=None, lining=None, nu=64, nv=30, folds=6, depth=.03, torn=0., tn=9, bulge=0., seed=0, glow=0., stars=0, mat=None, twist=0.):
    """a hanging sheet between two edges (lists of points); torn = how ragged the hem is, bulge pushes it back (+y) in the middle"""
    def f():
        T, B = np.array(top, float), np.array(bot, float); u = np.linspace(0, 1, nu); v = np.linspace(0, 1, nv)
        ip = lambda P, q: np.stack([np.interp(q, np.linspace(0, 1, len(P)), P[:, k]) for k in range(3)], -1)
        rng = np.random.default_rng(seed); jag = np.array([tri(x * tn + seed * .37) ** .7 * (.55 + .45 * math.sin(x * 23 + seed)) for x in u]) if torn else np.zeros(nu)
        V, C = [], []
        a, b = ip(T, u), ip(B, u); base = lin(rgb(col)); e = lin(rgb(edge)) if edge is not None else None
        for j, q in enumerate(v):
            w = q * (1 - torn * np.clip(jag, 0, 1)); s = np.sin(u * folds * 6.283 + twist * q)
            p = a * (1 - w[:, None]) + b * w[:, None]; p[:, 1] += bulge * np.sin(w * 3.14) + depth * s * (.3 + q); p[:, 0] += depth * .5 * np.cos(u * folds * 6.283) * q
            V.append(p); c = base * (.78 + .30 * s[:, None] * .5 + .12)
            if e is not None and q > .93: c = np.tile(e, (nu, 1))
            C.append(c)
        V, C = np.vstack(V), np.clip(np.vstack(C), 0, 1)
        i = np.arange((nv - 1) * nu).reshape(nv - 1, nu)[:, :-1].ravel()
        o = [add_mesh('cloth', V, np.stack([i, i + 1, i + nu + 1, i + nu], 1), C, .85, glow, 0, mat and clay_mat(**mat) or clay_mat(**VEL))]
        if lining is not None:
            W = V.copy(); W[:, 1] -= .012; W[:, 0] -= .006; o.append(add_mesh('lining', W, np.stack([i, i + 1, i + nu + 1, i + nu], 1), np.tile(lin(rgb(lining)), (len(W), 1)) * (.55 + .6 * np.linspace(0, 1, len(W))[:, None]), .8, 0, 0, clay_mat(**VEL)))
        if stars:
            m = Clay()
            for k in rng.integers(0, len(V), stars): m.ball(V[k] + [-.012, -.012, 0], rng.uniform(.004, .011), '#e8d8ff', glow=1., k=.002)
            o.append(add_clay('stars', m, 170))
        return o
    return f


def arm(R, nm, sh, el, ha, r, col, cuff=None, skin='#e0b090', trim=None, mat=CLOTH, glove=None, hand=True, hs=1., puff=0, parent='torso', kw={}):
    a = R.part(nm, parent, sh, mat); a.ball(sh, r * (1.15 + puff), col, k=.03, **kw); a.bend([sh, el, ha], [r, r * .86, r * .74], col, **kw)
    e, h = np.array(el, float), np.array(ha, float); d = (h - e) / np.linalg.norm(h - e)
    if cuff is not None: a.limb(h - d * r * 2.6, h - d * r * .2, r * .92, r * 1.12, cuff, k=.01, **kw)
    if trim is not None:
        c0 = (h - d * r * .25).astype(np.float32); D = d.astype(np.float32); m0 = r * 1.3
        def ring(p): q = p - c0; t = q @ D; return np.maximum(np.abs(t) - .016, np.abs(np.linalg.norm(q - t[..., None] * D, axis=-1) - r * .98) - .016)
        a.fn(ring, c0 - m0, c0 + m0, trim, k=.004, **GOLD)
    if hand:
        c = skin if glove is None else glove; a.ball(h + d * .045 * hs, .046 * hs, c, k=.01)
        for q in range(3): a.limb(h + d * .06 * hs + np.array([(q - 1) * .026, 0, -.004]) * hs, h + d * .115 * hs + np.array([(q - 1) * .032, 0, .004]) * hs, .018 * hs, .012 * hs, c, k=.008)
    return a


def legs(R, w, z, col, boot, bootz=.42, r=.085, parent=None, spread=0., kw={}, step=.07):
    for sg, nm in ((1, 'legB'), (-1, 'legF')):
        f = (lambda c: shade(c, .72)) if sg > 0 else (lambda c: c); y = -step * sg  # the near foot back, the far foot forward, so both show
        l = R.part(nm, parent, (sg * w, 0, z), CLOTH if not kw else METAL); x = sg * (w + spread)
        l.limb((sg * w, 0, z), (x, y * .6 - .02, z * .52), r, r * .78, f(col), **kw); l.limb((x, y * .6 - .02, z * .52), (x, y, .08), r * .8, r * .62, f(col), **kw)
        l.limb((x, y * .8 - .008, bootz), (x, y, .08), r * .92, r * .74, f(boot), k=.006, **kw); l.ball((x, y - .055, .05), (r * .82, .13, .052), f(boot), k=.03, **kw); l.torus((x, y * .75, bootz), r * .86, .016, shade(boot, 1.3), k=.006, **kw)


def flame(m, p, h, r, col='#b050ff', core='#f8e0ff', lean=0.):
    x, y, z = p; m.bend([(x, y, z), (x - .02, y + lean * .4, z + h * .45), (x + .015, y + lean, z + h)], [r, r * .72, .004], col, glow=.95, k=.02); m.ball((x - .01, y - r * .45, z + .01), (r * .55, r * .55, r * .8), core, glow=1., k=.03, op='add')


def lantern(m, p, s, trim='#c8a050', lit='#ffd070', glow=1.):
    f = lambda x, y, z: tuple(np.array(p, float) + np.array([x, y, z]) * s)
    m.torus(f(0, 0, .16), .05 * s, .010 * s, trim, rot=(1.571, 0, .6), k=.003, **GOLD); m.limb(f(0, 0, .04), f(0, 0, .11), .085 * s, .02 * s, trim, k=.004, **GOLD); m.box(f(0, 0, -.27), (.075 * s, .075 * s, .02 * s), trim, k=.004, **GOLD)
    m.ball(f(0, 0, -.11), (.062 * s, .062 * s, .10 * s), lit, glow=glow, rough=.15, k=.003)
    for a in range(4): q = a * 1.571 + .5; m.limb(f(math.cos(q) * .072, math.sin(q) * .072, -.26), f(math.cos(q) * .072, math.sin(q) * .072, .04), .009 * s, .009 * s, trim, k=.003, **GOLD)


def blade(m, a, b, w, col, glow=0., guard='#d0b060', grip=.16, thick=.012, fuller=None):
    """a sword from the hand a to the tip b, flat to the viewer"""
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); L = np.linalg.norm(b - a); n = np.cross(d, [-.58, -.81, 0]); n /= np.linalg.norm(n); t = np.cross(d, n)
    def f(p):
        q = p - a.astype(np.float32); s = q @ d; h = np.abs(q @ n); k = np.abs(q @ t); ww = w * np.clip((L - s) / (w * 2.6), 0, 1) ** .8 * (1 - .18 * np.clip(s / L, 0, 1))
        return np.maximum(np.maximum(h + k * w / thick * .5 - ww, .05 - s), s - L) * .35
    m.fn(f, np.minimum(a, b) - w - .02, np.maximum(a, b) + w + .02, col, k=.002, glow=glow, metal=.45, rough=.25)
    if fuller: m.limb(a + d * .08, a + d * L * .7, w * .2, w * .12, fuller, op='paint', k=.004, glow=max(glow, .3), flat=None)
    m.limb(a - d * grip * .6, a + d * .05, .018, .018, '#3a2430', k=.004); m.ball(a - d * grip * .68, .028, guard, k=.004, **GOLD); m.limb(a + d * .055 - n * w * 2.1, a + d * .055 + n * w * 2.1, .018, .018, guard, k=.006, **GOLD)


def dusk(a, k=.4, tint=(.8, .62, 1.25)):
    """a thing made of shadow: see-through, and darker than any light makes it"""
    def f(q): q.c[..., 3] *= a; q.c[..., :3] = np.clip(q.c[..., :3] * k * np.array(tint, np.float32), 0, 1)
    return f


def pool(R, c='#0a0414', r=.6, tendrils=5, h=.5, seed=0):
    """a shadow that isn't quite the shape of its owner"""
    s = R.part('shadow', None, (0, .1, 0), GEL, post=dusk(.88)); s.ball((0, .06, .0), (r, r * .85, .035), c, k=.03, rough=.6)
    for i in range(9): a = i * .7 + seed; s.limb((math.cos(a) * r * .8, math.sin(a) * r * .7 + .06, .01), (math.cos(a) * r * 1.22, math.sin(a) * r * 1.1 + .06, .006), .05, .004, c, k=.05, rough=.6)
    R.move('shadow', 'sx', .07, .23)
    for i in range(tendrils):
        x = (i / max(1, tendrils - 1) - .5) * 1.5 * r; y = .3 + .06 * (i % 2); q = h * (.7 + .3 * ((i * 7) % 5) / 4)
        t = R.part(f'wisp{i}', 'shadow', (x, y, 0), GEL, bend=True, post=dusk(.85, .55)); t.bend([(x, y, .0), (x + .08, y + .05, q * .4), (x - .04, y + .12, q * .75), (x + .06, y + .2, q)], [.075, .055, .03, .004], mix(c, '#4a18a0', .22), rough=.7); R.move(f'wisp{i}', 'bend', .35, .3 + .05 * i, i * .21)


# ------------------------------------------------------------------ Lord Morvane, three times
MV = dict(hair='#b4a8d8', skin='#d8c4cc', style='sleek', hat='circlet', hatc='#c8c0dc', eye='#c83058', mood='stern', gaunt=1)


def morv(name, size, K, s, mode):
    R = Rig(name, size, s, az=.72); R.K = K
    war, sh = mode == 'war', mode == 'shadow'
    coat = '#1c1030' if sh else '#3a2160'; dk = shade(coat, .62); trim = '#8a50e0' if sh else '#c8bce8' if not war else '#d8b868'; line = '#5a1ab0' if sh else '#8a1c3c'; N = '#241238'
    if sh:  # the wyrm in him, only just there
        w = R.part('wyrm', None, (0, .5, .8), GEL, post=dusk(.86, .75), res=150); c = '#34107a'
        w.bend([(0, .55, .5), (.1, .9, 1.3), (.05, .75, 2.0), (0, .35, 2.3)], [.34, .26, .2, .17], c); w.limb((0, .3, 2.32), (0, -.12, 2.18), .17, .08, c, k=.06); w.limb((0, .25, 2.2), (0, -.08, 2.02), .1, .04, c, k=.03)
        for sg in (-1, 1): w.bend([(sg * .1, .42, 2.42), (sg * .16, .7, 2.6), (sg * .16, .95, 2.58)], [.06, .04, .004], c); None
        P, T = [], []
        for hub, ring in (((-.45, .75, 2.35), [(-.05, .6, 1.5), (-.38, .8, 1.35), (-.55, .9, 1.62), (-.82, .95, 1.25), (-.9, .95, 1.62), (-1.25, 1.0, 1.45), (-1.12, 1.0, 1.85), (-1.42, 1.0, 2.05), (-.95, .9, 2.32), (-.45, .75, 2.35)]), ((.62, .55, 2.55), [(.1, .6, 1.6), (.5, .6, 1.45), (.62, .6, 1.75), (.95, .55, 1.4), (1.0, .55, 1.8), (1.35, .5, 1.7), (1.2, .5, 2.05), (1.5, .45, 2.35), (1.0, .5, 2.45), (.62, .55, 2.55)])):
            n = len(P); P += [hub] + ring; T += [(n, n + 1 + i, n + 2 + i) for i in range(len(ring) - 1)]
            for tip in ring[1:8:2]: w.bend([hub, tuple((np.array(hub) + np.array(tip)) / 2 + np.array([0, 0, .06])), tip], [.035, .024, .006], c, k=.01)
        R.extra('wyrm', membrane(P, T, c, shade(c, .7), glow=.05)); R.move('wyrm', 'y', .05, .2).move('wyrm', 'rot', .03, .17)
    pool(R, '#0a0416', .62, 5, .62 if not sh else 1.0)
    # the cape: long, torn, blown back
    cp = R.part('cape', 'torso', (0, .1, 1.5), bend=True); cp.ball((0, .12, 1.5), .02, coat)
    R.extra('cape', cloth([(-.23, .06, 1.52), (0, .16, 1.56), (.23, .06, 1.52)], [(-.62, .55, .06), (-.1, .95, .10), (.42, .62, .04)], '#2a1248' if not sh else '#180a2c', None, line, folds=5, depth=.045, torn=.42 if not sh else .5, tn=10, bulge=.10, seed=3, stars=0 if not war else 60))
    if sh:
        e = R.part('wyrmeyes', 'wyrm', (0, .3, 2.3), GEL); [e.ball((sg * .125, .12, 2.39), (.045, .055, .028), '#ff50ff', glow=1., k=.003) for sg in (-1, 1)]; R.parts.insert(1, R.parts.pop())
    R.move('cape', 'bend', .16, .27).move('cape', 'rot', .02, .27, .2)
    legs(R, .09, .98, N if not war else '#4a3a68', '#140c1e' if not war else '#4a3a68', .5, .08, kw={} if not war else STEEL)
    # far arm: a keeper's lantern gone dead (in the last fight and as a shadow it burns), or a thin sceptre
    ab = arm(R, 'armB', (.2, 0, 1.46), (.33, -.06, 1.2), (.36, -.30, 1.14), .066, dk, '#241238', '#b8a8b8' if not sh else '#2a1440', trim)
    if war or sh: lantern(ab, (.36, -.36, .96), .95, '#8a80a0' if war else '#6a4a9a', '#4a3a6a' if war else '#ff80ff', .15 if war else 1.)
    else:
        ab.limb((.36, -.35, .55), (.36, -.35, 1.72), .016, .018, '#2a1c3a', k=.004); ab.torus((.36, -.35, 1.84), .095, .014, '#c8c0dc', rot=(0, 1.571, .5), **STEEL)
        for q in range(5): a = q * 1.257 + .3; ab.limb((.36, -.35 + math.cos(a) * .095, 1.84 + math.sin(a) * .095), (.36, -.35 + math.cos(a) * .17, 1.84 + math.sin(a) * .17), .014, .003, '#c8c0dc', **STEEL)
        ab.ball((.36, -.35, 1.84), .052, '#e060ff', glow=1., k=.003)
    # the long coat, open at the front
    r = R.part('skirt', 'torso', (0, 0, 1.0), VEL, res=140); r.skirt(.10, 1.1, .33, .135, coat, folds=9, depth=.032, sy=.86); r.box((0, -.32, .42), (.075, .3, .46), coat, op='cut', k=.03, taper=.75, r=.01); r.skirt(.10, .135, .335, .33, trim, folds=9, depth=.032, sy=.86, k=.006)
    r.box((0, -.32, .42), (.085, .32, .48), coat, op='cut', k=.012, taper=.75, r=.01); r.skirt(.12, .9, .24, .12, '#140a20', k=.01, sy=.7)
    t = R.part('torso', None, (0, 0, 1.0), VEL if not war else METAL, res=140)
    if war:
        p = '#5c4a8a'; t.ball((0, 0, 1.12), (.14, .11, .14), p, k=.06, **STEEL); t.ball((0, -.01, 1.34), (.2, .145, .19), p, k=.08, **STEEL); t.skirt(.86, 1.06, .2, .145, shade(p, .8), folds=8, depth=.02, **STEEL)
        t.ball((0, -.15, 1.30), (.105, .06, .055), '#1a0618', op='cut', k=.012); inlay(t, (0, -.095, 1.30), (.10, .035, .05), '#ff5ad8', .9)
        teeth(t, [((i - 2.5) * .032, -.152, 1.348 - abs(i - 2.5) * .006) for i in range(6)], .014, h=2.6); teeth(t, [((i - 2) * .034, -.150, 1.254 + abs(i - 2) * .006) for i in range(5)], .013, down=False, h=2.4)
        t.torus((0, -.135, 1.30), .108, .012, trim, rot=(1.571, 0, 0), k=.006, **GOLD); t.torus((0, 0, 1.02), .148, .022, trim, sy=.8, **GOLD)
    else:
        t.limb((0, 0, 1.04), (0, 0, 1.36), .118, .158, coat, k=.05, flat=(1, .76)); t.ball((0, 0, 1.42), (.195, .115, .09), coat, k=.05); t.box((0, -.12, 1.26), (.05, .06, .2), '#1a0e28', k=.012, op='paint', taper=-.4)
        for z in (1.08, 1.17, 1.26, 1.35):
            for sg in (-1, 1): t.ball((sg * (.06 + (z - 1.08) * .1), -.112, z), .013, trim, k=.003, **STEEL)
        t.torus((0, 0, 1.03), .124, .018, '#1a0e24', sy=.8); t.ball((0, -.1, 1.03), .026, trim, k=.004, **STEEL); t.limb((.05, -.1, 1.38), (.19, -.05, 1.46), .012, .012, trim, k=.006, **STEEL)
    # the high collar stands behind the head
    cl = R.part('collar', 'torso', (0, .02, 1.5), VEL, res=120)
    cl.fn(lambda p: np.maximum(np.maximum(np.abs(np.sqrt(p[..., 0] ** 2 + ((p[..., 1] - .02) / .95) ** 2) - (.088 + np.clip(p[..., 2] - 1.48, 0, 1) * .42)) - .013, 1.47 - p[..., 2]), np.maximum(p[..., 2] - (1.56 + np.clip(p[..., 1] + .10, 0, .3) * .62), -(p[..., 1] + .085))) * .7, (-.3, -.12, 1.44), (.3, .3, 1.9), line, k=.01, rough=.8)
    R.parts.insert(-2, R.parts.pop())
    o = dict(MV)
    if war: o.update(hatc='#2a2040', eye='#ff50c0')
    if sh: o.update(skin='#4a3068', hair='#2a1648', hatc='#7a48d0', eye='#ff70ff')
    face(R, 1.76, .82, o, neck=1.56)
    if war:  # a taller crown, of black glass
        def cr():
            m = Clay()
            for i in range(-4, 5): q = i * .36; x, y = math.sin(q) * .19, -math.cos(q) * .185 + .01; m.limb((x, y, 1.85), (x * 1.28, y * 1.28, 2.12 - .035 * abs(i) + .05 * (i % 2)), .03, .003, '#30205a', k=.006, rough=.06, flat=None)
            return add_clay('crown', m, 130, clay_mat(**GEL))
        R.extra('head', cr)
    if sh:  # half a pale face is left
        def half(q):
            h, w = q.c.shape[:2]; x = np.arange(w)[None, :] - q.ax; y = np.arange(h)[:, None] - (q.ay - 1.72 * q.s * .99); k = q.s
            m = np.clip((x / k - .125 + .02 * np.sin(y / k * 60)) / .012, 0, 1) * np.clip((q.c[..., :3].mean(-1) - .16) / .1, 0, 1) * (np.abs(y / k) < .135) * (x / k < .24)
            q.c[..., :3] = q.c[..., :3] * (1 - m[..., None]) + np.clip(q.c[..., :3] * 1.0 + np.array([.34, .28, .32]), 0, .88) * m[..., None]
        R.parts[-1]['post'] = half
    # near arm
    if war or sh:
        a = arm(R, 'armF', (-.2, -.01, 1.46), (-.36, .0, 1.22), (-.36, -.24, 1.12), .07, shade(coat, 1.12) if sh else '#5c4a8a', '#241238' if sh else '#7a66b0', '#d8c4cc' if war else '#5a3a80', trim, kw=STEEL if war else {}, mat=METAL if war else VEL)
        w = R.part('weapon', 'armF', (-.36, -.30, 1.11), METAL, res=200); blade(w, (-.36, -.30, 1.11), (-.36, .16, 2.12) if war else (-.36, .10, 1.98), .062 if war else .045, '#b088ff' if war else '#c8b0ff', .45, trim, .2, fuller='#ffffff')
        R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
        if war:
            for sg, nm in ((-1, 'armF'), (1, 'armB')):
                q = next(p for p in R.parts if p['name'] == nm)['clay']; q.ball((sg * .23, 0, 1.50), (.125, .13, .095), '#5c4a8a', k=.01, **STEEL); q.torus((sg * .23, 0, 1.475), .125, .013, trim, rot=(0, -sg * .4, 0), **GOLD)
                for k in range(3): q.limb((sg * (.2 + .07 * k), .02, 1.56 - .03 * k), (sg * (.24 + .13 * k), .06, 1.76 - .09 * k), .03, .003, '#30205a', k=.008, rough=.1)
    else:
        a = arm(R, 'armF', (-.2, -.01, 1.46), (-.36, -.02, 1.22), (-.36, -.32, 1.16), .07, shade(coat, 1.15), '#241238', '#d8c4cc', trim, mat=VEL)
        f = R.part('fire', 'armF', (-.36, -.42, 1.24), GEL, bend=True); flame(f, (-.36, -.43, 1.28), .30, .07); flame(f, (-.33, -.36, 1.26), .20, .045); f.ball((-.36, -.43, 1.25), .055, '#c070ff', glow=1., k=.03)
        R.move('fire', 'bend', .25, 1.4).move('fire', 'sy', .1, 2.1)
    R.move('torso', 'sy', .012, .25).move('head', 'rot', .02, .2).move('armF', 'rot', .05, .25).move('armB', 'rot', -.03, .25, .2).move('skirt', 'sx', .02, .27)
    return R


@art(0x4a1a5a)
def sorcerer(): return morv('sorcerer', 2.6, 1.22, 205, 'coat')
@art(0x4a1a5a)
def morvane(): return morv('morvane', 2.6, 1.22, 205, 'coat')
@art(0x4a1a5a)
def morvane_gate(): return morv('morvane_gate', 2.6, 1.22, 205, 'coat')
@art(0x4a2460)
def keepermorvane(): return morv('keepermorvane', 3.1, 1.42, 180, 'war')
@art(0x5a2a80)
def morvaneshadow(): return morv('morvaneshadow', 3.3, 1.26, 180, 'shadow')


@art(0x2a2a3a)
def sable():
    R = Rig('sable', 2.35, 215, az=.78); R.K = 1.18; c = '#2c2640'; v = '#7a34c8'; st = '#4a4468'
    # long sash ribbons, streaming back
    for i, (z, ln, h) in enumerate(((1.02, 1.05, .34), (.98, .8, -.05))):
        r = R.part(f'ribbon{i}', 'torso', (0, .1, z), VEL, bend=True); r.ball((0, .1, z), .02, v); R.extra(f'ribbon{i}', cloth([(-.05, .08, z), (-.05, .5, z + h * .8), (-.08, ln, z + h * .55), (0, ln + .3, z + h)][::-1], [(-.05, .08, z - .09), (-.05, .5, z + h * .8 - .13), (-.08, ln, z + h * .55 - .15), (0, ln + .42, z + h - .10)][::-1], [v, '#9a4ae8'][i], nu=60, nv=6, folds=3, depth=.02)); R.move(f'ribbon{i}', 'bend', .30, .55, i * .3)
    ct = R.part('coat', 'torso', (0, .08, 1.0), VEL, bend=True); ct.ball((0, .1, 1.0), .03, c)
    for sg in (1, -1): R.extra('coat', cloth([(sg * .14, -.04, 1.03), (sg * .11, .08, 1.04), (0, .11, 1.04)], [(sg * .30, .18, .34), (sg * .22, .46, .22), (sg * .03, .50, .32)], c, v, '#4a2080', folds=2, depth=.03, torn=.12, tn=3, seed=sg + 2))
    ab = arm(R, 'armB', (.17, 0, 1.40), (.28, -.12, 1.18), (.22, -.42, 1.10), .056, shade(c, .75), st, trim=v, glove='#1a1626', mat=VEL); blade(ab, (.22, -.49, 1.09), (.16, -1.12, 1.02), .034, '#c8c0e8', .1, v, .12, fuller='#b080ff')
    legs(R, .085, .98, '#201a2c', st, .56, .078, step=.16, spread=.03, kw={})
    for nm, sg in (('legB', 1), ('legF', -1)):
        q = next(p for p in R.parts if p['name'] == nm)['clay']; y = -.16 * sg; q.ball((sg * .115, y * .6 - .075, .52), (.05, .035, .06), v if sg < 0 else shade(v, .7), k=.006, **STEEL)
    t = R.part('torso', None, (0, 0, 1.0), VEL, res=130); t.limb((0, 0, 1.0), (0, 0, 1.12), .105, .098, c, flat=(1, .8)); t.ball((0, -.01, 1.29), (.150, .11, .13), c, k=.07); t.ball((0, 0, 1.39), (.17, .09, .06), c, k=.05); t.ball((.055, -.085, 1.30), (.062, .05, .06), st, k=.03, mirror=True, **STEEL); t.ball((0, -.02, 1.02), (.125, .10, .08), c, k=.05)
    t.limb((0, -.105, 1.18), (0, -.12, 1.4), .008, .008, v, k=.004, glow=.3); t.torus((0, 0, 1.04), .118, .032, v, sy=.85, k=.01); t.limb((-.15, -.05, 1.4), (.09, -.12, 1.1), .014, .014, '#c8c0e8', k=.004, **STEEL)
    t.fn(lambda p: np.maximum(np.maximum(np.abs(np.sqrt(p[..., 0] ** 2 + (p[..., 1] - .01) ** 2) - (.074 + np.clip(p[..., 2] - 1.42, 0, 1) * .4)) - .012, 1.41 - p[..., 2]), np.maximum(p[..., 2] - (1.50 + p[..., 1] * .5), -(p[..., 1] + .075))) * .8, (-.2, -.1, 1.39), (.2, .2, 1.62), st, k=.01)
    face(R, 1.68, .80, dict(hair='#cfc8e6', skin='#ecd2c8', style='pony', eye='#a050f0', accent=v, mood='stern', fem=1), neck=1.48)
    def rib():
        m = Clay()
        for s in (1, -1): m.ball((s * .07, .21, 1.79), (.065, .02, .04), '#8a3ad8', k=.01, rot=(0, -s * .5, 0)); m.bend([(s * .02, .2, 1.77), (s * .08, .38, 1.72), (s * .02, .55, 1.58), (s * .08, .75, 1.6)], [.022, .032, .03, .008], '#8a3ad8' if s < 0 else '#6a28b0', k=.006, flat=(0, .4))
        return add_clay('rib', m, 120, clay_mat(**VEL))
    R.extra('hair', rib); R.move('hair', 'bend', .16, .5)
    a = arm(R, 'armF', (-.17, -.01, 1.40), (-.34, .10, 1.28), (-.40, -.10, 1.10), .06, c, st, trim=v, glove='#241e34', mat=VEL); a.ball((-.19, 0, 1.43), (.09, .10, .07), st, k=.008, **STEEL); a.torus((-.19, 0, 1.41), .088, .010, v, rot=(0, .4, 0))
    w = R.part('weapon', 'armF', (-.40, -.16, 1.07), METAL, res=200); blade(w, (-.40, -.16, 1.07), (-.44, .80, 1.62), .046, '#d0c8f0', .12, v, .16, fuller='#b070ff'); R.parts[-2], R.parts[-1] = R.parts[-1], R.parts[-2]
    R.move('coat', 'bend', .16, .45).move('torso', 'sy', .014, .4).move('head', 'rot', .025, .35).move('armF', 'rot', .06, .4).move('armB', 'rot', -.05, .4, .2)
    return R


if __name__ == '__main__':
    main()
