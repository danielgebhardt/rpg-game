"""Clay in code: smooth-blended shapes (signed distance fields) turned into coloured meshes for Blender.

m = Clay()
m.ball((0,0,1), .3, '#cc8866')                      sphere or ellipsoid (radius may be a triple)
m.limb((0,0,0),(0,0,1), .1, .06, col)               capsule with two radii
m.box(c, half, col, r=.02, rot=(rx,ry,rz))          rounded box
m.cone / m.torus / m.bend (a chain of points)       ...
every shape takes k= (how softly it melts into what is there), op='add'|'cut'|'paint' (paint = colour only),
rough=, glow=, and mirror=True (repeats it at -x).
Axes: x right, y away from the viewer, z up. Units: 1 = one map tile. Characters face -y in 'front'.
"""
import numpy as np
from skimage.measure import marching_cubes


def rgb(c):
    if isinstance(c, str):
        c = c.lstrip('#')
        c = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    elif isinstance(c, int):
        c = [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]
    return np.array(c[:3], np.float32)


def lin(c):
    c = np.asarray(c, np.float32)
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def mix(a, b, t):
    return rgb(a) * (1 - t) + rgb(b) * t


def shade(c, f):
    """darker (<1, drifting to violet) or lighter (>1, drifting to warm)"""
    c = rgb(c)
    if f < 1:
        return np.clip(c * f * (1 - (1 - f) * np.array([.25, .3, -.05])), 0, 1)
    return np.clip(c + (1 - c) * (f - 1) * np.array([1.05, 1, .85]), 0, 1)


def _rot(e):
    x, y, z = e
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(np.float32)


class Clay:
    def __init__(self):
        self.ops = []

    def _add(self, f, lo, hi, col, k, op, rough, glow, mirror, metal=0.):
        self.ops.append((f, np.array(lo, np.float32), np.array(hi, np.float32), lin(rgb(col)), k, op, rough, glow, metal))
        if mirror:
            g = lambda p: f(p * np.array([-1, 1, 1], np.float32))
            self.ops.append((g, np.array([-hi[0], lo[1], lo[2]], np.float32), np.array([-lo[0], hi[1], hi[2]], np.float32), lin(rgb(col)), k, op, rough, glow, metal))
        return self

    def ball(self, c, r, col, k=.03, op='add', rough=.7, glow=0, mirror=False, rot=None, metal=0):
        c = np.array(c, np.float32)
        r = np.array([r] * 3 if np.isscalar(r) else r, np.float32)
        R = None if rot is None else _rot(rot)
        m = float(r.max())

        def f(p):
            q = p - c
            if R is not None:
                q = q @ R
            k0 = np.linalg.norm(q / r, axis=-1)
            k1 = np.linalg.norm(q / (r * r), axis=-1)
            return np.where(k0 < 1e-4, -r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-6))
        return self._add(f, c - m, c + m, col, k, op, rough, glow, mirror, metal)

    def limb(self, a, b, ra, rb, col, k=.03, op='add', rough=.7, glow=0, mirror=False, metal=0, flat=None):
        """flat=(axis, factor): squash the cross-section along an axis"""
        a, b = np.array(a, np.float32), np.array(b, np.float32)
        ba = b - a
        L2 = max(1e-9, float(ba @ ba))
        sc = np.ones(3, np.float32)
        if flat:
            sc[flat[0]] = 1 / flat[1]

        def f(p):
            q = p - a
            t = np.clip((q @ ba) / L2, 0, 1)
            d = q - t[..., None] * ba
            n = np.linalg.norm(d * sc, axis=-1)
            r = ra + (rb - ra) * t
            return (n - r) * (1 if not flat else min(1, flat[1]) ** .5)
        m = max(ra, rb)
        return self._add(f, np.minimum(a, b) - m, np.maximum(a, b) + m, col, k, op, rough, glow, mirror, metal)

    def bend(self, pts, radii, col, k=.03, **kw):
        """a smooth chain through points (Catmull-Rom), radii interpolated"""
        P = np.array(pts, np.float32)
        n = len(P)
        R = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii)
        Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
        out, rr = [], []
        for i in range(n - 1):
            p0, p1, p2, p3 = Q[i:i + 4]
            for t in np.linspace(0, 1, 5)[:-1]:
                out.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
                rr.append(R[i] + (R[i + 1] - R[i]) * t)
        out.append(P[-1]); rr.append(R[-1])
        for i in range(len(out) - 1):
            self.limb(out[i], out[i + 1], rr[i], rr[i + 1], col, k=k if i == 0 else .008, **kw)
        return self

    def box(self, c, h, col, r=.02, rot=None, k=.01, op='add', rough=.7, glow=0, mirror=False, metal=0, taper=0):
        """taper: how much narrower (x,y) the top is, 0..1"""
        c, h = np.array(c, np.float32), np.array(h, np.float32)
        R = None if rot is None else _rot(rot)
        m = float(np.linalg.norm(h))
        M = np.full(3, m) if R is not None else h

        def f(p):
            q = p - c
            if R is not None:
                q = q @ R
            if taper:
                s = 1 - taper * np.clip((q[..., 2] + h[2]) / (2 * h[2]), 0, 1)
                q = np.stack([q[..., 0] / s, q[..., 1] / s, q[..., 2]], -1)
            d = np.abs(q) - (h - r)
            return (np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - r) * (1 - taper * .5)
        return self._add(f, c - M, c + M, col, k, op, rough, glow, mirror, metal)

    def torus(self, c, R0, r, col, rot=None, k=.01, op='add', rough=.6, glow=0, mirror=False, metal=0, sy=1):
        c = np.array(c, np.float32)
        R = None if rot is None else _rot(rot)

        def f(p):
            q = p - c
            if R is not None:
                q = q @ R
            a = np.sqrt(q[..., 0] ** 2 + (q[..., 1] / sy) ** 2) - R0
            return np.sqrt(a * a + q[..., 2] ** 2) - r
        m = R0 * max(1, sy) + r
        return self._add(f, c - m, c + m, col, k, op, rough, glow, mirror, metal)

    def skirt(self, z0, z1, r0, r1, col, k=.03, sy=.8, folds=0, depth=.02, c=(0, 0), **kw):
        """a cone of cloth from z0 (bottom, radius r0) up to z1 (radius r1), with folds round it"""
        kw = {**dict(op='add', rough=.8, glow=0, mirror=False, metal=0), **kw}

        def f(p):
            x, y, z = p[..., 0] - c[0], (p[..., 1] - c[1]) / sy, p[..., 2]
            t = np.clip((z - z0) / (z1 - z0), 0, 1)
            r = r0 + (r1 - r0) * t ** .8
            if folds:
                r = r + depth * np.sin(np.arctan2(y, x) * folds) * (1 - t)
            d = (np.sqrt(x * x + y * y) - r) * .8
            e = np.maximum(z0 - z, z - z1)
            return np.maximum(d, e)
        m = max(r0, r1) + depth
        return self._add(f, (c[0] - m, c[1] - m, z0), (c[0] + m, c[1] + m, z1), col, k, kw['op'], kw['rough'], kw['glow'], kw['mirror'], kw['metal'])

    def fn(self, f, lo, hi, col, k=.02, op='add', rough=.7, glow=0, mirror=False, metal=0):
        return self._add(f, lo, hi, col, k, op, rough, glow, mirror, metal)

    # ------------------------------------------------------------------
    def bounds(self):
        A = [o for o in self.ops if o[5] == 'add']
        lo = np.min([o[1] - o[4] for o in A], 0) - .04
        hi = np.max([o[2] + o[4] for o in A], 0) + .04
        return lo, hi

    def mesh(self, res=110, bump=0., bump_scale=8., seed=0):
        """-> verts, faces, colour (linear), rough, glow, metal. res = cells along the longest side"""
        lo, hi = self.bounds()
        h = float((hi - lo).max()) / res
        n = np.maximum(4, np.ceil((hi - lo) / h).astype(int) + 1)
        ax = [lo[i] + h * np.arange(n[i], dtype=np.float32) for i in range(3)]
        D = np.full(n, 1e3, np.float32)
        for f, a, b, col, k, op, *_ in self.ops:
            if op == 'paint':
                continue
            pad = k + 3 * h
            i0 = np.clip(((a - pad - lo) / h).astype(int), 0, n - 1)
            i1 = np.clip(((b + pad - lo) / h).astype(int) + 2, 1, n)
            if (i1 <= i0).any():
                continue
            G = np.stack(np.meshgrid(*[ax[i][i0[i]:i1[i]] for i in range(3)], indexing='ij'), -1).astype(np.float32)
            d = f(G).astype(np.float32)
            s = tuple(slice(i0[i], i1[i]) for i in range(3))
            cur = D[s]
            if op == 'add':
                u = np.clip(.5 + .5 * (cur - d) / k, 0, 1)
                D[s] = np.where(cur > 99, d, cur * (1 - u) + d * u - k * u * (1 - u))
            else:
                u = np.clip(.5 - .5 * (cur + d) / k, 0, 1)
                D[s] = cur * (1 - u) - d * u + k * u * (1 - u)
        if bump:
            from scipy.ndimage import gaussian_filter, zoom
            rng = np.random.default_rng(seed)
            g = rng.normal(size=tuple(np.maximum(3, ((hi - lo) * bump_scale).astype(int) + 3)))
            nz = zoom(g, np.array(n) / np.array(g.shape), order=2)[:n[0], :n[1], :n[2]]
            D[:nz.shape[0], :nz.shape[1], :nz.shape[2]] += (nz * bump).astype(np.float32)
        D = np.minimum(D, 1)
        if not (D.min() < 0):
            raise ValueError('nothing solid here')
        D = np.pad(D, 1, constant_values=1)
        v, fa, _, _ = marching_cubes(D, 0)
        v = (v - 1) * h + lo
        v = v.astype(np.float32)
        return (v, fa) + self.colour(v)

    def colour(self, v):
        N = len(v)
        d0 = np.full(N, 1e3, np.float32)
        C = np.zeros((N, 3), np.float32)
        M = np.zeros((N, 3), np.float32)
        for f, a, b, col, k, op, rough, glow, metal in self.ops:
            pad = k + .05
            w = ((v > a - pad) & (v < b + pad)).all(1)
            if not w.any():
                continue
            d = f(v[w]).astype(np.float32)
            if op == 'cut':
                u = np.clip(.5 - .5 * (d + d0[w]) / max(k, .004), 0, 1)
            elif op == 'paint':
                u = np.clip(.5 - d / max(k, .002), 0, 1)
            else:
                kk = max(k, .003)
                u = np.where(d0[w] > 99, 1, np.clip(.5 + .5 * (d0[w] - d) / kk, 0, 1))
                d0[w] = np.where(d0[w] > 99, d, d0[w] * (1 - u) + d * u - kk * u * (1 - u))
            u = u[:, None]
            C[w] = C[w] * (1 - u) + col * u
            M[w] = M[w] * (1 - u) + np.array([rough, glow, metal], np.float32) * u
        return C, M[:, 0], M[:, 1], M[:, 2]
