"""A builder's box of parts shared by houses.py and rooms.py: boxes gathered by material, laid stones, shingled slopes, windows, small props."""
import math
import numpy as np
from sdf import *
from sdf import _rot
from studio import *
import studio as st

IRON, GOLD, LIT = '#3a3444', '#e0ac48', ['#ffb648', '#ffc860', '#ffa83c']


def mat(k):
    return {
        'wood': lambda: clay_mat('wood', noise=.16, noise_scale=5, bump=.7, bump_scale=22, streak=(1, 1, 5)),
        'woodx': lambda: clay_mat('woodx', noise=.16, noise_scale=5, bump=.6, bump_scale=22, streak=(1, 5, 5)),
        'plaster': lambda: clay_mat('plaster', noise=.10, noise_scale=4, bump=.5, bump_scale=18),
        'stone': lambda: clay_mat('stone', noise=.13, noise_scale=9, bump=.6, bump_scale=26),
        'tile': lambda: clay_mat('tile', noise=.13, noise_scale=7, bump=.35, bump_scale=30, spec=.35),
        'cloth': lambda: clay_mat('cloth', noise=.08, noise_scale=6, bump=.4, bump_scale=40),
        'shiny': lambda: clay_mat('shiny', noise=.06, noise_scale=6, bump=.08, spec=.6),
        'pane': lambda: clay_mat('pane', noise=.05, bump=0),
        'snow': lambda: clay_mat('snowm', noise=.04, noise_scale=3, bump=.2, bump_scale=14),
    }[k]()


BEV = dict(wood=.012, woodx=.012, plaster=.02, stone=.028, tile=.013, cloth=.01, shiny=.008, pane=.004, snow=.03)
CUBE = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], np.float32)
FACES = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]


class Kit:
    def __init__(self, seed=0):
        self.r = np.random.default_rng(seed); self.B = {}; self.O = []; self.C = {}; self.seed = seed

    def clay(self, m='shiny'):
        """a shared lump of clay for round things of this material"""
        return self.C.setdefault(m, Clay())

    def box(self, m, c, h, col, rot=None, basis=None, glow=0, rough=.8, metal=0, jit=.02):
        self.B.setdefault(m, []).append((c, h, col, _rot(rot) if rot is not None else basis, glow, rough, metal, jit)); return self

    def beam(self, a, b, t, col, m='wood', d=None, **kw):
        """a timber from a to b (in the x-z plane mostly), t = half thickness"""
        a, b = np.array(a, float), np.array(b, float); v = b - a; L = np.linalg.norm(v); v /= L
        o = np.array([0, 1, 0.]) if abs(v[1]) < .9 else np.array([1, 0, 0.])
        s = np.cross(o, v); s /= np.linalg.norm(s); o = np.cross(v, s)
        return self.box(m, (a + b) / 2, (t, d or t, L / 2), col, basis=np.stack([s, o, v], 1), **kw)

    def mesh(self, V, F, col, m='plaster', rough=.85, glow=0, smooth=False):
        self.O.append(add_mesh('m', np.array(V, np.float32), F, lin(rgb(col)) if isinstance(col, (str, np.ndarray)) and np.ndim(col) < 2 else col, rough, glow, mat=mat(m) if m != 'leaf' else st.leaf_mat(), smooth=smooth))

    def flush(self, res=170):
        for m, L in self.B.items():
            V, C, R = [], [], []
            for c, h, col, M, glow, rough, metal, jit in L:
                p = CUBE * np.array(h, np.float32)
                if jit: p = p + self.r.normal(size=p.shape) * jit * min(h)
                if M is not None: p = p @ np.asarray(M, np.float32).T
                V.append(p + np.array(c, np.float32)); C.append(np.tile(lin(rgb(col)), (8, 1))); R.append(np.tile([rough, glow, metal], (8, 1)))
            F = [tuple(8 * n + j for j in q) for n in range(len(L)) for q in FACES]
            V, C, R = np.vstack(V), np.vstack(C), np.vstack(R)
            ob = add_mesh(m, V, F, C, R[:, 0], R[:, 1], R[:, 2], mat(m), smooth=False, fix=True)
            md = ob.modifiers.new('b', 'BEVEL'); md.width = BEV[m]; md.segments = 2; md.limit_method = 'ANGLE'
            self.O.append(ob)
        for m, c in self.C.items():
            if c.ops: self.O.append(add_clay(m + 'c', c, res, mat(m)))
        self.B, self.C = {}, {}
        return self.O

    # ---------------------------------------------------------------- walls
    def stones(self, x0, x1, z0, z1, y, cols, holes=(), top=None, row=.17, d=.05, skip=0., big=(.17, .36)):
        """laid stones in a wall. holes: (x0,x1,z0,z1) left open. top(x): the wall's height there"""
        r = self.r; z = z0
        while z < z1 - .03:
            hz = min(row * r.uniform(.88, 1.12), z1 - z); x = x0
            while x < x1 - .02:
                q = r.uniform(*big); q = x1 - x if x1 - x - q < .09 else q
                zc = z + hz / 2; seg = [(x, x + q)]
                for a, b, c, e in holes:
                    if e > zc > c:
                        seg = [s for u, v in seg for s in ((u, min(v, a)), (max(u, b), v)) if s[1] - s[0] > .035]
                for u, v in seg:
                    if top and max(z + hz * .5 - top(u + .02), z + hz * .5 - top(v - .02)) > 0: continue
                    if r.random() < skip: continue
                    self.box('stone', ((u + v) / 2, y - r.uniform(0, .018), zc), ((v - u) / 2 - .007, d, hz / 2 - .007), shade(cols[r.integers(len(cols))], r.uniform(.9, 1.08)), (0, r.normal() * .02, 0), jit=.05)
                x += q
            z += hz

    # ---------------------------------------------------------------- roofs
    def slope(self, u0, u1, E, R, to3, cols, lim=None, curve=.12, n=10, wid=(.15, .23), sag=None, moss=0., rough=.7, thick=.017, style='tile', under=True, edge=(1, 1), beam=None, snow=None, ridge=True, scale=False):
        """a shingled slope: eave E=(d,z) up to ridge R=(d,z), curving like an old roof; u runs along the eave; to3(u,d,z) -> xyz; lim(s) -> (u0,u1)"""
        r = self.r; E, R = np.array(E, float), np.array(R, float); v = R - E; L = np.linalg.norm(v)
        nn = np.array([-v[1], v[0]]) / L
        if nn[1] < 0: nn = -nn
        M = (E + R) / 2 - nn * curve * L * .5
        lim = lim or (lambda s: (u0, u1)); sag = sag or (lambda u: 0.)
        bez = lambda s: (1 - s) ** 2 * E + 2 * s * (1 - s) * M + s * s * R
        dbz = lambda s: 2 * (1 - s) * (M - E) + 2 * s * (R - M)
        o3 = np.array(to3(0, 0, 0)); U = np.array(to3(1, 0, 0)) - o3

        def at(u, s, lift=0.):
            t = dbz(s); t = t / np.linalg.norm(t); nq = np.array([-t[1], t[0]]); nq = nq if nq[1] > 0 else -nq
            p = bez(s) + nq * lift
            return np.array(to3(u, p[0], p[1] + sag(u) * (.2 + .8 * s))), np.array(to3(0, *t)) - o3, np.array(to3(0, *nq)) - o3
        self.at = at
        base = np.mean([rgb(c) for c in cols], 0)
        if under:
            V, F = [], []
            nx, ns = 12, 7
            for i in range(nx + 1):
                for k in range(ns + 1):
                    a, b = lim(k / ns); V.append(at(a + .02 + (b - a - .04) * i / nx, k / ns, -.02)[0])
            for i in range(nx):
                for k in range(ns): q = i * (ns + 1) + k; F.append((q, q + ns + 1, q + ns + 2, q + 1))
            self.mesh(V, F, shade(cols[0], .5), 'plaster')
        if style == 'thatch':
            wm = max(b - a for a, b in (lim(0), lim(1)))
            m = int(1700 * wm * L); s = r.uniform(0, 1, m) ** .95; f = r.random(m); a = np.array([lim(q) for q in s]); u = a[:, 0] + (a[:, 1] - a[:, 0]) * f
            Vs = []; Cs = []
            step = (s * 5) % 1
            for i in range(m):
                p, t, nq = at(u[i], s[i], .02 + .11 * (1 - step[i]) * (.4 + .6 * r.random()))
                q = r.uniform(.12, .24); dn = -t + r.normal(size=3) * .09; w = U * .0085
                Vs += [p - w, p + w, p + dn * q + w * .6, p + dn * q - w * .6]
                Cs += [lin(np.clip(rgb(cols[r.integers(len(cols))]) * r.uniform(.72, 1.1) * (.62 + .45 * step[i] ** .6 + .12 * math.sin(u[i] * 3 + s[i] * 4)), 0, 1))] * 4
            self.mesh(Vs, np.arange(4 * m).reshape(m, 4), np.array(Cs), 'leaf', .9)
        else:
            h = L / n
            for k in range(n):
                s = (k + .42) / n; a, b = lim(min(1, s)); u = a - (k % 2) * .08 - r.uniform(0, .05)
                while u < b - .02:
                    q = r.uniform(*wid); x0, x1 = max(u, a), min(u + q, b); u += q
                    if x1 - x0 < .045: continue
                    if b - x1 < .05: x1 = b
                    c = shade(mix(base, cols[r.integers(len(cols))], .6), r.uniform(.86, 1.10) * (.82 + .28 * k / n))
                    if moss and math.sin(x0 * 1.9 + self.seed * 2) + math.sin(k * 1.1 + self.seed) + r.normal() * .8 > 2.1 - moss: c = mix(c, '#7c8c48', .45)
                    p, t, nq = at((x0 + x1) / 2, max(0, s + r.normal() * .01), .026 + r.uniform(0, .012))
                    M3 = np.stack([U, t, nq], 1) @ _rot((-.13 + r.normal() * .03, r.normal() * .025, r.normal() * .03))
                    if np.linalg.det(M3) < 0: M3 = np.stack([-U, t, nq], 1) @ _rot((-.13, 0, 0))
                    self.box('tile', p, ((x1 - x0) / 2 - .004, h * .68, thick), c, basis=M3, rough=rough, jit=.05)
                    if scale: self.box('tile', p - t * h * .66, ((x1 - x0) * .28, h * .16, thick), c, basis=M3, rough=rough, jit=.05)
        if ridge:
            a, b = lim(1.); u = a
            while u < b - .02:
                q = min(.2, b - u)
                p, t, nq = at(u + q / 2, 1., .02)
                zz = np.array([0, 0, 1.]); w = np.cross(U, zz)
                if style == 'thatch':
                    self.box('cloth', p + [0, 0, .02], (q / 2 + .02, .13, .06), shade(cols[1], r.uniform(.75, 1.)), basis=np.stack([U, w, zz], 1), jit=.12)
                else: self.box('tile', p + [0, 0, .02 + r.normal() * .006], (q / 2 + .012, .075, .042), shade(cols[1], r.uniform(.85, 1.15)), basis=np.stack([U, w, zz], 1) @ _rot((0, r.normal() * .05, 0)), rough=rough, jit=.05)
                u += q
        for e, on in zip((0, 1), edge):       # barge boards along the open ends
            if not on or beam is None: continue
            V, F = [], []
            for k in range(9):
                q = k / 8; u = lim(q)[e] + (.02 if e else -.02); q0 = at(u, q, .045)[0]; q1 = at(u, q, -.085)[0]
                o = U * .03; V += [q0 - o, q0 + o, q1 + o, q1 - o]
                if k: j = k * 4 - 4; F += [(j, j + 1, j + 5, j + 4), (j + 1, j + 2, j + 6, j + 5), (j + 2, j + 3, j + 7, j + 6), (j + 3, j, j + 4, j + 7)]
            F += [(0, 3, 2, 1), (32, 33, 34, 35)]
            self.mesh(V, F, beam, 'woodx', .8)
        if snow:
            wm = u1 - u0; nx, ns = max(10, int(wm * 26)), 34; ph = r.uniform(0, 6, 3); lo = snow
            low = lambda u: lo + .10 * math.sin(u * 2.6 + ph[0]) + .055 * math.sin(u * 6.3 + ph[1]) + .02 * math.sin(u * 15 + ph[2])
            V, F, C = [], [], []
            for i in range(nx + 1):
                for k in range(ns + 1):
                    f = k / ns; u = u0 + wm * i / nx; l0 = low(u); s = l0 + (1.0 - l0) * f; a, b = lim(s); u = min(max(u, a - .03), b + .03)
                    e = min(1, (1 - (1 - min(1, f * 5)) ** 2)) * (1 - .5 * (1 - min(1, min(u - a + .03, b + .03 - u) * 7)) ** 2)
                    h = (.03 + .10 * e + .018 * math.sin(u * 7 + s * 9 + ph[1]) + .02 * math.sin(u * 2.3 - s * 5 + ph[2])) if f > 0 else -.01
                    p = at(u, s, h * (1 - max(0, f - .75) * 4))[0]; p[2] += (h + .115) * max(0, f - .75) * 4; V.append(p); C.append(lin(mix('#8fa3cc', '#b9c6dc', min(1, .15 + f * 1.4 + .12 * math.sin(u * 4 + s * 7)))))
            for i in range(nx):
                for k in range(ns): q = i * (ns + 1) + k; F.append((q, q + ns + 1, q + ns + 2, q + 1))
            self.mesh(V, F, np.array(C), 'snow', .7, smooth=True)

    def peak(self, x, y, z, col, s=.085):
        self.box('wood', (x, y, z), (s, .035, s), col, (0, .785, 0)); self.box('wood', (x, y - .035, z), (s * .45, .02, s * .45), shade(col, 1.25), (0, .785, 0))

    # ---------------------------------------------------------------- openings and fittings
    def lantern(self, x, y, z, s=1., col='#ffc860', arm=0):
        self.box('pane', (x, y, z), (.05 * s, .05 * s, .075 * s), col, glow=2.0)
        self.box('wood', (x, y, z + .095 * s), (.075 * s, .075 * s, .018 * s), IRON); self.box('wood', (x, y, z + .125 * s), (.04 * s, .04 * s, .018 * s), IRON); self.box('wood', (x, y, z - .085 * s), (.06 * s, .06 * s, .014 * s), IRON)
        for a in (-1, 1): self.box('wood', (x + a * .052 * s, y - .05 * s, z), (.008 * s, .008 * s, .08 * s), IRON)
        if arm: self.box('wood', (x, y + arm / 2, z + .16 * s), (.013, arm / 2 + .01, .013), IRON)

    def window(self, x, z, ww, wh, y, frame, shut=None, box=None, arch=False, lit=LIT, glow=1., sill=True, bars=(1, 1), lattice=False):
        r = self.r
        n = 3
        for i in range(n):
            for j in range(n):
                self.box('pane', (x + (i - 1) * ww * .667, y - .02, z + (j - 1) * wh * .667), (ww * .325, .02, wh * .325), lit[r.integers(len(lit))], glow=glow * r.uniform(.8, 1.2) * (1.12 - .12 * j), rough=.2, jit=0)
        B = lambda c, h, **k: self.box('wood', c, h, frame, **k)
        B((x, y - .05, z - wh), (ww + .05, .045, .034)); B((x - ww, y - .05, z), (.034, .04, wh)); B((x + ww, y - .05, z), (.034, .04, wh))
        if lattice:
            for k in (-1, 0, 1):
                for s in (-1, 1):
                    a = .8; l = min(ww, wh) * (1.15 if k == 0 else .55)
                    self.box('wood', (x + k * ww * .62, y - .045, z + k * s * -wh * .0 + 0), (.007, .008, l), frame, (0, s * a, 0))
        else:
            for i in range(bars[0]): B((x + ((i + 1) / (bars[0] + 1) - .5) * 2 * ww, y - .05, z), (.014, .02, wh))
            for i in range(bars[1]): B((x, y - .05, z + ((i + 1) / (bars[1] + 1) - .5) * 2 * wh), (ww, .02, .014))
        if arch:
            for k in range(5):
                a = math.pi * (k + .5) / 5
                self.box('pane', (x + math.cos(a) * ww * .45, y - .018, z + wh + math.sin(a) * ww * .3), (ww * .3, .018, ww * .28), lit[1], glow=glow, jit=0)
            for k in range(8):
                a = math.pi * (k + .5) / 8; B((x + math.cos(a) * (ww + .01), y - .05, z + wh + math.sin(a) * (ww * .72)), (.036, .045, ww * .22), rot=(0, -a, 0))
            B((x, y - .05, z + wh + ww * .3), (.014, .02, ww * .34))
        else: B((x, y - .05, z + wh), (ww + .06, .05, .04))
        if shut is not None:
            for s in (-1, 1):
                for k in (-1, 1): self.box('wood', (x + s * (ww + .125) + k * .042, y - .045, z), (.038, .02, wh + .03), shade(shut, r.uniform(.86, 1.1)), (0, r.normal() * .008, 0))
                for q in (-.6, .6): self.box('wood', (x + s * (ww + .125), y - .07, z + q * wh), (.075, .012, .018), shade(shut, .7))
        if box:
            self.box('wood', (x, y - .15, z - wh - .09), (ww + .07, .08, .055), '#7a4a2c'); self.flowers(x - ww, x + ww, y - .16, z - wh - .02, box)
        elif sill: self.box('stone', (x, y - .08, z - wh - .055), (ww + .09, .08, .03), shade(frame, 1.35))

    def flowers(self, x0, x1, y, z, pal, n=None, sp=.07, size=.075):
        r = self.r; n = n or int(150 * (x1 - x0)) + 12
        P = np.stack([r.uniform(x0, x1, n), y + r.uniform(-sp, sp, n), z + r.uniform(-.06, .10, n)], -1)
        c = np.array([lin(rgb(pal[0] if q < .42 else pal[1] if q < .62 else '#4c8c38' if q < .85 else '#2c6430')) for q in r.random(n)])
        self.O.append(leaves('fl', P, np.tile([0, -.6, .8], (n, 1)), size, c, self.seed, 'petal', .7))

    def door(self, x, y, h, w, col, frame, step, arch=False, plank='z'):
        """h: height of the opening, w: half width"""
        r = self.r
        if arch:
            h2 = h - w * .75
            for k in range(7):
                a = math.pi * (k + .5) / 7
                self.box('stone', (x + math.cos(a) * (w + .06), y - .05, h2 + math.sin(a) * (w * .75 + .06)), (.075, .085, w * .27), shade(step, r.uniform(.85, 1.05)), (0, -a, 0), jit=.05)
            for s in (-1, 1): self.stones(x + s * (w + .06) - .08, x + s * (w + .06) + .08, 0, h2, y - .05, [step], d=.08, big=(.16, .17), row=.2)
        else:
            for s in (-1, 1): self.box('wood', (x + s * (w + .06), y - .06, h / 2), (.065, .08, h / 2 + .03), frame)
            self.box('wood', (x, y - .065, h + .06), (w + .18, .095, .07), shade(frame, 1.12))
        for k in range(5):
            q = (k - 2) * w * .4; hh = h if not arch else h - w * .75 + w * .75 * math.sqrt(max(0, 1 - (q / w) ** 2))
            self.box('wood', (x + q, y - .035, hh / 2 + .02), (w * .195, .035, hh / 2), shade(col, r.uniform(.82, 1.12)))
        for z in (.2, .72): self.box('shiny', (x - .03, y - .075, z * h), (w * .86, .012, .026), IRON, metal=.5, rough=.5)
        self.box('pane', (x, y - .06, h * .52 + .0), (w * .25, .02, w * .25), '#ffc258', glow=1.2, jit=0); self.box('wood', (x, y - .085, h * .52), (.012, .01, w * .26), frame); self.box('wood', (x, y - .085, h * .52), (w * .26, .01, .012), frame)
        self.clay().ball((x + w * .68, y - .10, h * .42), .036, GOLD, rough=.35, metal=.7)
        self.box('stone', (x, y - .16, .045), (w + .14, .13, .045), step); self.box('stone', (x, y - .30, .02), (w + .22, .13, .03), shade(step, .94))

    # ---------------------------------------------------------------- things against a wall
    def barrel(self, x, y, s=1., col='#9a6438'):
        for k in range(12):
            a = k / 12 * 6.283
            for z, R in ((.09, .19), (.24, .22), (.39, .22), (.53, .19)): self.box('wood', (x + math.cos(a) * R * s, y + math.sin(a) * R * s, z * s), (.02 * s, .06 * s, .085 * s), shade(col, .85 + .25 * ((k * 5) % 7) / 7), (0, 0, a))
        m = self.clay()
        for z, R in ((.10, .215), (.52, .215)): m.torus((x, y, z * s), R * s, .017 * s, IRON, metal=.6, rough=.45)
        m.ball((x, y, .57 * s), (.18 * s, .18 * s, .03 * s), shade(col, 1.25), k=.004)

    def pot(self, x, y, s, pal, col='#c0683c'):
        m = self.clay(); m.limb((x, y, .06 * s), (x, y, .22 * s), .10 * s, .15 * s, col, k=.004); m.torus((x, y, .25 * s), .15 * s, .022 * s, shade(col, 1.2), k=.004)
        r = self.r; n = 70; d = r.normal(size=(n, 3)); d[:, 2] = np.abs(d[:, 2]) + .4; d /= np.linalg.norm(d, axis=1, keepdims=True)
        c = np.array([lin(rgb(pal[0] if q < .35 else pal[1] if q < .5 else '#4c8c38' if q < .8 else '#2c6430')) for q in r.random(n)])
        self.O.append(leaves('pt', np.array([x, y, .28 * s]) + d * r.uniform(.05, .24, n)[:, None] * s, d, .10 * s, c, self.seed, 'leaf'))

    def logs(self, x, y, n=4, s=.07):
        m = self.clay('wood')
        for j in range(n):
            for i in range(n - j // 2):
                X = x + (i - n / 2 + .5 + (j % 2) * .5) * s * 2; m.limb((X, y - .13, s + j * s * 1.8), (X, y + .15, s + j * s * 1.8), s * .93, s * .93, shade('#7c5434', self.r.uniform(.8, 1.1)), k=.003); m.ball((X, y - .135 - s * .75, s + j * s * 1.8), (s * .75, .02, s * .75), '#d8a870', op='paint', k=.01)

    def crate(self, x, y, s=.2, col='#a87444'):
        self.box('wood', (x, y, s), (s * .94, s * .94, s * .94), shade(col, .6))
        for k in (-1, 0, 1):
            self.box('wood', (x, y - s, s + k * s * .62), (s, .015, s * .30), shade(col, self.r.uniform(.85, 1.1))); self.box('wood', (x + k * s * .62, y, 2 * s), (s * .32, s, .015), shade(col, self.r.uniform(.95, 1.2)))
        for k in (-1, 1): self.box('wood', (x + k * s * .86, y - s - .015, s), (s * .14, .018, s), shade(col, .75))

    def ivy(self, x, z0, z1, spread, y=-.08, pal=None, n=420, side=0):
        pal = pal or ['#234c2c', '#2f6c34', '#4c9040', '#80b04c']; r = self.r; t = r.random(n) ** .8
        w = spread * (.35 + .65 * np.sin(np.pi * np.clip(t * .8 + .15, 0, 1)))
        X = x + (np.clip(r.normal(size=n), -1.8, 1.8) * .5 + np.sin(t * 7 + self.seed) * .3) * w
        if side: X = np.where((X - x) * side > 0, 2 * x - X, X)
        P = np.stack([X, y - r.random(n) * .07, z0 + (z1 - z0) * t], -1)
        h = np.clip(t * .7 + r.normal(size=n) * .2, 0, .99)
        self.O.append(leaves('ivy', P, np.tile([0, -1, .4], (n, 1)), .08, lin(np.array([rgb(pal[int(v * 4)]) for v in h])), self.seed, 'leaf', .45))
