"""Battle backdrops and the title scene: layered painted landscapes, far to near.

Everything is painted into float arrays at half size (720 x 900) from noise, light and Blender-rendered trees and rocks,
brushed, then enlarged; the ground and the near framing are done at full size or close to it.
"""
import sys, math, time, json, os
import numpy as np, cv2
from sdf import *
from studio import *
from brush import *
from brush import _aniso
import trees, cave

W, H, HZ = 720, 900, 405     # half size


def C(h):
    return rgb(h)


def ramp(cols, t):
    """colours along t (0..1, any shape)"""
    L = np.array([C(c) for c in cols], np.float32)
    x = np.clip(t, 0, .9999) * (len(L) - 1)
    i = x.astype(int); f = (x - i)[..., None]
    f = f * f * (3 - 2 * f)
    return (L[i] * (1 - f) + L[i + 1] * f).astype(np.float32)


def fbm(h, w, cell, seed=0, oct=5, gain=.5, sx=1.):
    """noise in about -1..1; sx > 1 stretches it sideways"""
    o = np.zeros((h, w), np.float32); a = 1.; t = 0
    ww = int(w / sx) + 4
    for i in range(oct):
        c = max(1.5, cell / 2 ** i)
        n = noise(h, ww, c, seed * 13 + i)
        o += a * (cv2.resize(n, (int(ww * sx) + 1, h))[:, :w] if sx != 1 else n[:, :w]); t += a; a *= gain
    return o / t


YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)


def grid(h, w):
    return np.mgrid[0:h, 0:w].astype(np.float32)


def brushed(img, a=None, r=4, seed=0, along=None, detail=.25, broken=.06):
    """brush pass over an rgb layer"""
    h, w = img.shape[:2]
    a = np.ones((h, w), np.float32) if a is None else a
    lum = cv2.GaussianBlur(img, (0, 0), 1.5).mean(-1)
    gx, gy = cv2.Sobel(lum, cv2.CV_32F, 1, 0), cv2.Sobel(lum, cv2.CV_32F, 0, 1)
    J = [cv2.GaussianBlur(z, (0, 0), 6) for z in (gx * gx, gx * gy, gy * gy)]
    phi = .5 * np.arctan2(2 * J[1], J[0] - J[2]) + np.pi / 2
    an = np.clip(np.sqrt((J[0] - J[2]) ** 2 + 4 * J[1] ** 2) / (J[0] + J[2] + 1e-5), 0, 1)
    if along is not None:
        phi = np.full_like(phi, along) + noise(h, w, 30, seed) * .25; an = np.full_like(an, .8)
    nz = np.dstack([noise(h, w, 9, seed + k) for k in range(3)]) * .3 + noise(h, w, 11, seed + 7)[..., None] * .8
    v = np.clip(img * (1 + nz * broken) + nz * broken * .1, 0, 1).astype(np.float32)
    out = _aniso(v, a.astype(np.float32), phi.astype(np.float32), an.astype(np.float32), r, np.empty_like(v))
    return out * (1 - detail) + img * detail


def over(dst, c, a):
    """lay colour c with coverage a on dst (h,w,4 premultiplied)"""
    if a.ndim == 2:
        a = a[..., None]
    a = np.clip(a, 0, 1)
    dst[..., :3] = dst[..., :3] * (1 - a) + np.asarray(c, np.float32) * a
    dst[..., 3:] = dst[..., 3:] * (1 - a) + a


def blank(h=H, w=W):
    return np.zeros((h, w, 4), np.float32)


def stamp(dst, p, x, y, k=1., tint=None, haze=None, hz=0., flip=False, light=1.):
    """put a Picture's anchor at x,y, scaled k. haze: colour mixed in by hz"""
    c = p.c
    if flip:
        c = c[:, ::-1]
    ax = (c.shape[1] - p.ax if flip else p.ax) * k; ay = p.ay * k
    im = c.copy(); im[..., :3] *= im[..., 3:]
    im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    x0, y0 = int(round(x - ax)), int(round(y - ay))
    h, w = im.shape[:2]
    X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(dst.shape[1], x0 + w), min(dst.shape[0], y0 + h)
    if X1 <= X0 or Y1 <= Y0:
        return
    q = im[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; a = np.clip(q[..., 3:], 0, 1); col = q[..., :3] * light
    if tint is not None:
        col = col * C(tint) * 1.6
    if haze is not None:
        col = col * (1 - hz) + C(haze) * a * hz
    d = dst[Y0:Y1, X0:X1]
    d[..., :3] = d[..., :3] * (1 - a) + col; d[..., 3:] = d[..., 3:] * (1 - a) + a


def soft(x, y, rx, ry, p=2.):
    return np.exp(-(((XX - x) / rx) ** 2 + ((YY - y) / ry) ** 2) ** (p / 2))


def rays(cx, cy, ang, spread, n=7, seed=0, h=H, w=W):
    """light shafts fanning from a point: angle in radians from straight down"""
    Y, X = grid(h, w)
    a = np.arctan2(X - cx, Y - cy + 1e-3)
    r = np.random.default_rng(seed)
    o = np.zeros((h, w), np.float32)
    for _ in range(n):
        c, s = ang + r.uniform(-spread, spread), r.uniform(.012, .05)
        o += np.exp(-((a - c) / s) ** 2) * r.uniform(.4, 1)
    d = np.hypot(X - cx, Y - cy)
    return o / 1.8 * np.exp(-d / (h * .55)) * np.clip(d / 60, 0, 1)


def ridge(base, amp, cell, seed, oct=5, gain=.5, w=W, sharp=0):
    """a skyline: y of the top per x"""
    n = np.zeros(w, np.float32); a = 1.; t = 0
    r = np.random.default_rng(seed)
    for i in range(oct):
        c = max(2, cell / 2 ** i)
        g = r.normal(size=int(w / c) + 4)
        v = np.interp(np.arange(w) / c, np.arange(len(g)), g) if sharp else cv2.resize(g[None].astype(np.float32), (int(len(g) * c), 1), interpolation=cv2.INTER_CUBIC)[0][:w]
        n += a * v; t += a; a *= gain
    return base - amp * n / t


def hill(dst, top, cols, seed, light=(-.5, -.8), depth=170, tex=24, rough=.35, haze=None, hz=0., streak=2.):
    """a mass of land under a skyline: lit where it faces the light, hazier toward its foot"""
    h, w = dst.shape[:2]
    Y, X = grid(h, w)
    d = Y - top[None, :]
    a = np.clip(d + .5, 0, 1)
    f = fbm(h, w, tex, seed, 5, .55, streak)
    sl = np.gradient(cv2.GaussianBlur(top[None].astype(np.float32), (0, 0), 6)[0])
    fx = cv2.Sobel(cv2.GaussianBlur(f, (0, 0), 1.5), cv2.CV_32F, 1, 0)
    t = .62 - d / depth * .55 + f * rough + np.clip(sl * light[0] * -1, -.3, .3)[None] - fx * .8
    c = ramp(cols, np.clip(t, 0, 1))
    if haze:
        k = np.clip(hz + np.clip(d / depth, 0, 1) * .35, 0, 1)[..., None]
        c = c * (1 - k) + C(haze) * k
    over(dst, c, a)


def clouds(dst, y, hgt, col, shadow, seed, amt=.5, cell=120, sx=2.4):
    h, w = dst.shape[:2]
    Y, X = grid(h, w)
    f = fbm(h, w, cell, seed, 6, .55, sx)
    f2 = cv2.warpAffine(f, np.float32([[1, 0, 5], [0, 1, 7]]), (w, h), borderMode=cv2.BORDER_REPLICATE)
    env = np.exp(-((Y - y) / hgt) ** 2)
    a = np.clip((f - (.35 - amt * .6)) * 2.4, 0, 1) * env
    lit = np.clip(.55 + (f - f2) * 2.2 - (Y - y) / hgt * .25, 0, 1)
    c = C(shadow) * (1 - lit[..., None]) + C(col) * lit[..., None]
    over(dst, c, a * .92)


def ground(cols, seed, y0=HZ, far=None, tex=42, streak=3.2, shade_near=.55, spot=(.5, .42), spotk=.3, path=None, patch=None, crack=0, tiles=None, spotcol='#fff0c0'):
    """the fighters' ground, 1440 x (1800-2*y0), in perspective: detail grows toward the viewer; a pool of light where they stand"""
    h, w = (H - y0) * 2, W * 2
    Y, X = grid(h, w)
    v = np.clip(Y / h, 0, 1)                       # 0 far .. 1 near
    z = 1 / (v * 1.25 + .10)                       # distance
    u = (X - w / 2) * z / 150
    vv = z * 9
    def tx(cell, s, asp=1.):
        g = fbm(512, 512, cell, s, 5, .55)
        g = np.tile(g + 0, (1, 1))
        # mirror-wrap for seamless tiling
        g = np.vstack([np.hstack([g, g[:, ::-1]]), np.hstack([g[::-1], g[::-1, ::-1]])])
        return cv2.remap(g, ((u * 60 * asp + 777) % 1023).astype(np.float32), ((vv * 60) % 1023).astype(np.float32), cv2.INTER_LINEAR)
    f = tx(tex * 2, seed) * .6 + tx(tex / 2, seed + 1) * .4
    f = f * np.clip(v * 3 + .3, 0, 1)
    t = .56 - v * shade_near * .5 + f * (.34 if tiles is None else .19)
    c = ramp(cols, np.clip(t, 0, 1))
    if patch is not None:
        q = tx(tex * 1.4, seed + 8)
        k = np.clip((q - .02) * 5 + f * .8, 0, 1)[..., None] * .85
        c = c * (1 - k) + ramp(patch, np.clip(.5 - v * .22 + f * .5 + tx(tex / 3, seed + 9) * .3, 0, 1)) * k
    if crack:
        q = np.abs(tx(tex * 1.1, seed + 11)); g2 = np.abs(np.gradient(q, axis=0)) + np.abs(np.gradient(q, axis=1))
        k = np.clip(1 - q / (.012 + g2 * 1.1), 0, 1) * np.clip(v * 4, 0, 1)
        c = c * (1 - k * crack)[..., None]
    if path is not None:
        # a worn track wandering off to the horizon
        mid = w * (.5 + .16 * np.sin(v * 4.2 + .6) * (1 - v) ** .7 + .05)
        wd = w * (.012 + .17 * v ** 1.15)
        k = np.clip((1 - np.abs(X - mid) / wd) * 2.2 + f * 1.1, 0, 1)[..., None] * .8
        c = c * (1 - k) + ramp(path, np.clip(.55 - v * .25 + tx(tex * .6, seed + 3) * .6, 0, 1)) * k
    if tiles is not None:
        # flagstones, or planks, in perspective
        cu, cv, jt = tiles
        a1, b1 = u * cu, vv * cv
        a1 = a1 + (np.floor(b1) % 2) * .5
        da, db = np.abs(a1 - np.round(a1)), np.abs(b1 - np.round(b1))
        ga, gb = np.gradient(a1, axis=1), np.abs(np.gradient(b1, axis=0))
        ln = np.maximum(1 - da / (.035 + 1.2 * np.abs(ga)), 1 - db / (.04 + 1.0 * gb))
        fadeq = np.clip(1 - gb * 2.2, 0, 1)
        idv = np.sin(np.floor(a1 + .5) * 12.9 + np.floor(b1 + .5) * 78.2) * 43758.5
        idv = idv - np.floor(idv)
        c = c * (1 + (idv[..., None] - .5) * jt * fadeq[..., None]) * (1 - np.clip(ln, 0, 1) * fadeq * .55)[..., None]
        hl = np.clip(1 - np.abs(b1 - np.round(b1) - .07) / .05, 0, 1) * fadeq
        c = c + C(spotcol) * hl[..., None] * .07
    sp = np.exp(-(((X / w - spot[0]) / .42) ** 2 + ((v - spot[1]) / .33) ** 2))[..., None]
    c = c * (1 + sp * spotk) + C(spotcol) * sp * spotk * .22
    if far is not None:
        k = np.exp(-v / .10)[..., None] * .85
        c = c * (1 - k) + C(far) * k
    edge = np.clip(np.abs(X / w - .5) * 2.1 - .45, 0, 1)[..., None] ** 1.5 * (.25 + .5 * v[..., None])
    c = c * (1 - edge * .75) + c * np.array([.35, .3, .55], np.float32) * edge * .75
    c = brushed(np.clip(c, 0, 1), None, 5, seed, along=0., detail=.3, broken=.05)
    a = np.clip((Y - 10 - fbm(1, w, 60, seed + 5)[0][None] * 9) / 16, 0, 1)
    return np.dstack([c * a[..., None], a]).astype(np.float32), v


_cache = {}


def flat(o):
    return [q for x in o for q in flat(x)] if isinstance(o, (list, tuple)) else [o]


def pic(key, build, s=128, view=8, kw=None):
    """a Blender subject, painted; kept for this run and on disk between runs"""
    if key in _cache:
        return _cache[key]
    os.makedirs('/tmp/bdcache', exist_ok=True)
    p = f'/tmp/bdcache/{key}.npz'
    if os.path.exists(p):
        z = np.load(p); q = Picture(z['c'], z['n'], z['g'], float(z['ax']), float(z['ay']), float(z['s']))
    else:
        reset(); light(key=2.8, sky=.7, rim=1.6)
        q = trim(paint(render(flat(build()), view, s, samples=16), stroke=3, seed=len(key), **(kw or {})))
        np.savez(p, c=q.c, n=q.n, g=q.g, ax=q.ax, ay=q.ay, s=q.s)
    _cache[key] = q
    return q


def blades(n, seed, cols, h=.3, r=.6, flowers=()):
    """a clump of tall grass seen from the side"""
    def b():
        rng = np.random.default_rng(seed)
        P = np.stack([rng.normal(size=n) * r * .4, rng.normal(size=n) * r * .16, np.zeros(n)], 1).astype(np.float32)
        L = np.array([lin(rgb(c)) for c in cols])
        V, F, K = [], [], []
        for i in range(n):
            x, y, _ = P[i]; hh = h * rng.uniform(.5, 1.2); bend = rng.normal() * .35 + x * .3; wd = rng.uniform(.006, .013)
            pts = [(x + bend * hh * t * t, y, hh * t * (1 - .15 * t) + .3 * (y + .1)) for t in (0, .35, .7, 1)]
            k = len(V); base = L[rng.integers(len(L))]
            for j, q in enumerate(pts):
                ww = wd * (1 - j / 3.2)
                V += [(q[0] - ww, q[1], q[2]), (q[0] + ww, q[1], q[2])]; K += [base * (.62 + .6 * j / 3)] * 2
            F += [(k + 2 * j, k + 2 * j + 1, k + 2 * j + 3, k + 2 * j + 2) for j in range(3)]
        o = [add_mesh('bl', np.array(V), F, np.clip(np.array(K), 0, 1), .7, 0, 0, leaf_mat(), smooth=False)]
        if flowers:
            m = Clay()
            for i in range(14):
                x, hh = rng.normal() * r * .4, h * rng.uniform(.6, 1.15); c = flowers[rng.integers(len(flowers))]
                m.ball((x, -.08, hh), (.024, .02, .02), c, k=.004)
                for a in range(5):
                    m.ball((x + math.cos(a * 1.257) * .026, -.085, hh + math.sin(a * 1.257) * .024), .017, c, k=.004)
                m.ball((x, -.11, hh), .012, '#ffe080', k=.003)
            o.append(add_clay('fl', m, 160))
        return o
    return b


def glowdots(dst, pts, col, r, k):
    for x, y, q in pts:
        g = soft(x, y, r * q, r * q, 1.3)[..., None] * k
        dst[..., :3] += C(col) * g * dst[..., 3:]


# ------------------------------------------------------------------ files

def save(name, layers, w=1440, h=1800, hz=HZ * 2):
    """layers: (premultiplied rgba at any scale, depth, y at full size, add)"""
    J = {'w': w, 'h': h, 'horizon': hz, 'layers': []}
    full = np.zeros((h, w, 3), np.float32)
    for i, (im, depth, y, add) in enumerate(layers):
        k = w / im.shape[1]
        im = im if k == 1 else cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
        rng = np.random.default_rng(i)
        im = np.clip(im, 0, 1)
        a = im[..., 3]
        rows = np.where(a.max(1) > .01)[0]
        if len(rows) and rows[0] > 8:
            y += int(rows[0]); im = im[rows[0]:]; a = a[rows[0]:]
        if a.min() > .995:
            out = im[..., :3] + rng.normal(size=im.shape[:2] + (1,)) * .004
        else:
            out = np.dstack([im[..., :3] / np.maximum(a, 1e-3)[..., None], a])
            low = a < .02
            if low.any():
                c = fill(out[..., :3], a, 6); out[..., :3][low] = c[low]
        f = f'{name}-{i}.webp'
        write(out.astype(np.float32), f'{OUT}/{f}', 88)
        d = full[y:y + im.shape[0]]; q = im[:d.shape[0]]
        d[:] = np.clip(d + q[..., :3], 0, 1) if add else d * (1 - q[..., 3:]) + q[..., :3]
        J['layers'].append({'img': f, 'depth': depth, 'y': int(y), 'h': int(im.shape[0]), **({'add': True} if add else {})})
    json.dump(J, open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))
    cv2.imwrite(f'/tmp/{name}.jpg', np.clip(cv2.resize(full, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)[..., ::-1] * 255, 0, 255).astype(np.uint8))
    print(name, 'ok', len(layers), flush=True)


def blurred(l, r):
    return cv2.GaussianBlur(l, (0, 0), r)


# ------------------------------------------------------------------ outdoors

def outdoors(name, sky, sun, sunpos, cloud, ranges, hills, tree, treehaze, gcols, gfar, near, seed=1, rayk=.4, grass=None, flowers=(), motes=None, stars=False, frame=True, treeline=26, spot='#fff0c0', extra=None, path=None, gkw=None, spotk=.3, gn=900):
    L = []
    s = blank()
    c = ramp(sky, np.clip(YY / (HZ + 20) + fbm(H, W, 160, seed, 4, .5, 3) * .05, 0, 1))
    if stars:
        r = np.random.default_rng(3)
        for _ in range(260):
            x, y = r.integers(2, W - 2), int(r.uniform(0, HZ * .8)); c[y, x] += r.uniform(.2, .9) * (1 - y / HZ)
    over(s, c, np.ones((H, W)))
    if cloud:
        for i in range(3):
            clouds(s, HZ * (.18 + .26 * i), 60 + 12 * i, cloud[0], cloud[1], seed + i, .42 - .05 * i, 130 - 30 * i)
    if sun:
        g = soft(sunpos[0], sunpos[1], 210, 190, 1.1)[..., None]
        s[..., :3] = s[..., :3] * (1 - g * .75) + C(sun) * g * .85
        s[..., :3] += soft(sunpos[0], sunpos[1], 22, 22, 3)[..., None] * .8
    s[..., :3] = brushed(np.clip(s[..., :3], 0, 1), None, 6, seed, detail=.2, broken=.02)
    L.append((s, 0, 0, False))
    m = blank()
    for i, (base, amp, cell, cols, hzc, hz) in enumerate(ranges):
        hill(m, ridge(HZ + base, amp, cell, seed * 7 + i, 6, .46, sharp=1), cols, seed + i, depth=amp * 2.2, tex=26, rough=.5, haze=hzc, hz=hz, streak=.7)
    m[..., :3] = brushed(m[..., :3] / np.maximum(m[..., 3:], 1e-3), m[..., 3], 3.5, seed) * m[..., 3:]
    L.append((m, .15, 0, False))
    r = np.random.default_rng(seed)
    b = blank()
    for i, (base, amp, cell, cols, hzc, hz) in enumerate(hills):
        top = ridge(HZ + base, amp, cell, seed * 11 + i, 3, .4)
        lay = blank()
        hill(lay, top, cols, seed + 20 + i, depth=110, tex=20, rough=.32, haze=hzc, hz=hz, streak=4)
        lay[..., :3] = brushed(lay[..., :3] / np.maximum(lay[..., 3:], 1e-3), lay[..., 3], 3.5, seed, along=0.) * lay[..., 3:]
        if tree:
            # woods along the crest, clumped
            for _ in range(treeline - i * 6):
                x = r.uniform(-20, W + 20)
                if fbm(1, W, 90, seed + i, 2)[0][int(np.clip(x, 0, W - 1))] < -.15:
                    continue
                y = top[int(np.clip(x, 0, W - 1))] + r.uniform(2, 20 + 14 * i)
                stamp(lay, tree[r.integers(len(tree))], x, y, (.10 + .07 * i) * r.uniform(.8, 1.3), haze=treehaze, hz=np.clip(hz + .22 - .1 * i, 0, .8), flip=r.random() < .5)
        b[..., :3] = b[..., :3] * (1 - lay[..., 3:]) + lay[..., :3]; b[..., 3:] = b[..., 3:] * (1 - lay[..., 3:]) + lay[..., 3:]
        # mist lying between the hills
        k = np.exp(-((YY - (HZ + base + 34)) / 16) ** 2) * np.clip(.5 + fbm(H, W, 90, seed + 30 + i, 4, .5, 4), 0, 1) * .55
        over(b, C(hzc), k * (b[..., 3] > .5))
    if extra:
        extra(b)
    L.append((b, .4, 0, False))
    g, v = ground(gcols, seed, HZ + 6, far=gfar, spotcol=spot, spotk=spotk, path=path, **(gkw or {}))
    gh = g.shape[0]
    if grass:
        for q in np.sort(r.random(gn) ** 1.5):
            x, y = r.uniform(-40, 1480), 14 + q * (gh - 10)
            mid = abs(x / 1440 - .5) < .40
            if q > .10 and mid and r.random() < .5:
                continue
            if fbm(1, 1600, 160, int(q * 9), 2)[0][int(x + 60)] < -.25:
                continue
            stamp(g, grass[((r.integers(2) * 2) if mid and q > .2 else r.integers(4)) % len(grass)], x, y, .24 + q * (.55 if mid else 1.0), light=1.12 - q * .4, flip=r.random() < .5, haze=gfar, hz=max(0, .4 - q * 3))
    L.append((g, 1, (HZ + 6) * 2, False))
    if rayk:
        a = rays(sunpos[0], sunpos[1] - 40, .5 if sunpos[0] < W / 2 else -.5, .55, 9, seed)
        L.append((np.dstack([a[..., None] * C(sun) * rayk, a * rayk]).astype(np.float32), .7, 0, True))
    if frame and near:
        f = blank()
        near(f, r)
        L.append((blurred(f, 2.2), 1.35, 0, False))
    save(f'bg-{name}', L)


def oaks(cols=None, tag='g', n=3):
    return [pic(f'oak{tag}{i}', lambda i=i: trees.oak(i, cols, leafsize=.075, n=6500), 160) for i in range(n)]


def tufts(tag, cols, flowers=()):
    o = []
    for i in range(4):
        p = pic(f'tuftb{tag}{i}', blades(230, i + 3, cols, .3, .8, flowers if i % 2 else ()), 150, 8, dict(edge=0))
        h = p.c.shape[0]; y = np.arange(h)[:, None]
        X = np.arange(p.c.shape[1])[None]
        cut = p.ay + 12 - noise(1, p.c.shape[1], 9, i)[0][None] * 7 - ((X / p.c.shape[1] - .5) * 2) ** 2 * 26
        c = p.c.copy(); c[..., 3] *= np.clip((cut - y) / 22, 0, 1)
        o.append(Picture(c, p.n, p.g, p.ax, p.ay, p.s))
    return o


def bough(cols, tag, seed=5):
    """a leafy branch reaching in from the left, near the eye"""
    def b():
        rng = np.random.default_rng(seed)
        m = Clay()
        m.bend([(-1.6, 0, .75), (-.9, 0, .72), (-.2, 0, .5), (.5, 0, .42)], [.12, .09, .05, .02], '#3a2a28', k=.03)
        bl = []
        for x, z, r in [(-1.5, .95, .4), (-1.1, .6, .34), (-.75, .85, .36), (-.35, .52, .3), (0, .62, .26), (.3, .4, .22), (.55, .45, .16), (-1.45, .4, .3)]:
            bl.append(((x, rng.uniform(-.1, .1), z), r))
        return [add_clay('br', m, 110, clay_mat(**trees.BARK)), trees.crown(bl, 4200, rng, cols, .1, seed)]
    return pic(f'bough{tag}', b, 200)


def field():
    G = [['#1d4a2a', '#3a7a34', '#6fae3e', '#c8d858'], ['#24532c', '#4a8a38', '#8fbc48', '#e8e070']]
    tr = oaks()
    tu = tufts('g', ['#2f7a34', '#5a9e3a', '#a8c84a', '#e0d870'], ['#fff4e8', '#ff9ab0', '#ffd048', '#b8a0ff'])
    bg = bough(['#0c2a1c', '#164a28', '#2f7030', '#7aa83c'], 'g')

    def near(f, r):
        stamp(f, bg, 170, 120, .95, light=.95)
        stamp(f, bg, W - 90, 50, .8, light=.9, flip=True)
        for x in range(-10, W + 30, 34):
            e = abs(x / W - .5) * 2
            if e > .5:
                stamp(f, tu[r.integers(4)], x, H + 24 - e * 22, 1.0 + e * .5, light=.42)
    outdoors('field', ['#3f7fd0', '#7fb4e8', '#cfe0ea', '#ffe6b4', '#ffd898'], '#fff0c4', (190, 215), ('#fffaf0', '#a8b8dc'),
             [(-120, 190, 150, ['#6a86b8', '#8aa4cc', '#dfe4ee'], '#d8e2ee', .42), (-78, 90, 110, ['#4a7a94', '#6a9aa0', '#b4ccb0'], '#e0e4d8', .34)],
             [(-62, 34, 210, G[1], '#dfe6c4', .46), (-30, 30, 250, G[1], '#eae8b0', .26), (4, 16, 260, G[0], '#dcdc98', .08)],
             tr, '#c8d8c0', ['#1b4a30', '#35703a', '#62963e', '#a6b850', '#ecd478'], '#ecd890', near, 1, .5, tu, path=['#6a5038', '#a07c50', '#dcbc84'], spot='#ffe0a0')


def forest():
    tr = oaks(['#0e3a2c', '#1c5e38', '#3f8a3c', '#9cc458'], 'f')
    tu = tufts('f', ['#1c5a34', '#357a38', '#6aa040', '#b8cc60'], ['#d8f0ff', '#e8d0ff'])
    bg = bough(['#08201c', '#0e3a28', '#1c5a30', '#4a8a3a'], 'f', 8)

    def trunk(i):
        def b():
            rng = np.random.default_rng(i + 70)
            m = Clay()
            m.bend([(0, 0, -.1), (rng.uniform(-.08, .08), 0, 1.6), (rng.uniform(-.1, .1), 0, 3.4), (rng.uniform(-.2, .2), 0, 5.2)], [.32, .22, .2, .18], '#5a4a44', k=.05)
            for a in rng.uniform(0, 6.28, 7):
                m.limb((0, 0, .25), (math.cos(a) * .55, math.sin(a) * .4, -.08), .13, .04, '#4a3c3a', k=.14)
            for z in (2.4, 3.3):
                s = rng.choice([-1, 1]); m.bend([(0, 0, z), (s * .6, 0, z + .5), (s * 1.3, 0, z + .7)], [.09, .06, .02], '#4a3c3a', k=.08)
            return cave.rocky('trunk', m, 190, .012, 9, i, .5, tufts=1500)
        return pic(f'trunk{i}', b, 130)
    T = [trunk(i) for i in range(4)]

    def mid(b):
        r = np.random.default_rng(8)
        for d in range(4):
            for x in np.linspace(-20, W + 20, 9 - d * 2) + r.uniform(-30, 30, 9 - d * 2):
                if d > 1 and abs(x / W - .5) < .26:
                    continue
                stamp(b, T[r.integers(4)], x, HZ + 6 + d * 10, .45 + d * .24, haze=['#b8dca8', '#86bc90', '#4f8c70', '#2c5c50'][d], hz=[.8, .6, .4, .2][d], flip=r.random() < .5)
            k = np.exp(-((YY - (HZ - 6 + d * 12)) / 34) ** 2) * np.clip(.5 + fbm(H, W, 100, d + 50, 4, .5, 4) * .8, 0, 1) * (.6 - d * .13)
            over(b, C(['#e0f4b8', '#b8e0a0', '#88c090', '#5c9880'][d]), k)

    def near(f, r):
        stamp(f, T[1], -18, H * .62, 1.5, light=.34); stamp(f, T[2], W + 26, H * .58, 1.6, light=.32, flip=True)
        stamp(f, bg, 210, 90, 1.0, light=.6); stamp(f, bg, W - 170, 60, .95, light=.55, flip=True)
        for x in range(-10, W + 30, 34):
            e = abs(x / W - .5) * 2
            if e > .5:
                stamp(f, tu[r.integers(4)], x, H + 20 - e * 24, 1.0 + e * .5, light=.4)
    outdoors('forest', ['#2f7a62', '#6ab488', '#c8e8a0', '#f4f8c0'], '#f4ffc0', (330, 60), None,
             [(-60, 70, 60, ['#3a8468', '#5aa47c', '#a8d490'], '#d0ecb0', .5)],
             [(0, 16, 170, ['#14402c', '#2c6a38', '#6a9c44', '#c0d460'], '#d0ecb0', .25)],
             tr, '#a8d4a0', ['#143c2c', '#256038', '#4a8a40', '#8cb450', '#d8e078'], '#c4e090', near, 2, .75, tu, extra=mid, spot='#f0ffb0')


# ------------------------------------------------------------------ under the earth and indoors

def cavern():
    rocks = [pic(f'crock{i}', lambda i=i: cave.rock(i + 30, .7, .55, 7, .6, 900), 170) for i in range(3)]
    st = [pic(f'cstal{i}', lambda i=i: cave.stalag(i), 220) for i in range(4)]
    mu = [pic(f'cmush{i}', lambda i=i: cave.mush(i, [('#38f0c8', '#0c7a78'), ('#58e8ff', '#1a5aa0'), ('#8cff9a', '#1c8a50')][i], 4 + i, 1.5), 260, 14) for i in range(3)]
    fe = [pic(f'cfern{i}', lambda i=i: cave.ferns(i, ('#0e3c3c', '#1f7060', '#58b890'), 11, .5, .42), 200, 12) for i in range(2)]
    cl = [pic(f'ccliff{i}', lambda i=i: cave.cliff(i), 200, 10) for i in range(4)]
    r = np.random.default_rng(5)
    L = []
    s = blank()
    # the great hall: light falls through a hole high on the left
    d = np.hypot((XX - 270) / 300, (YY - 200) / 330)
    c = ramp(['#b8f4dc', '#5cb0b0', '#2c6a80', '#173a58', '#0c1c38', '#080f24'], np.clip(d * .62 + fbm(H, W, 90, 3, 5, .55) * .09, 0, 1))
    over(s, c, np.ones((H, W)))
    # far walls: ribs of rock
    for k, (col, x0) in enumerate([('#2a6478', 90), ('#1c4a62', 40)]):
        f = fbm(H, W, 70, 9 + k, 5, .55, .35)
        side = np.minimum(XX, W - XX)
        a = np.clip((x0 + 90 - side + f * 95 + np.clip(150 - YY, 0, 150) * .9) / 26, 0, 1)
        t = .5 + fbm(H, W, 26, 14 + k, 4, .55, .5) * .7
        over(s, ramp([shade(col, .62), col, shade(col, 1.25)], np.clip(t, 0, 1)), a * .9)
    s[..., :3] = brushed(np.clip(s[..., :3], 0, 1), None, 5, 1)
    L.append((s, 0, 0, False))
    m = blank()
    # hanging and standing stone in haze
    for i in range(26):
        q = i / 26
        x = r.uniform(-10, W + 10)
        k = r.uniform(.5, 1.5) * (.6 + q * .6)
        up = r.random() < .62
        z = st[r.integers(4)]
        fl = Picture(z.c[::-1].copy(), z.n, z.g, z.ax, z.c.shape[0] - z.ay, z.s)
        if up:
            if 170 < x < 380 and k > .8: continue
            stamp(m, fl, x, r.uniform(-20, 40) + 10, k * 1.35, haze='#2f7484', hz=.75 - q * .45, light=.6)
        else:
            if abs(x / W - .5) < .3: k *= .5
            stamp(m, z, x, HZ + 14, k * .75, haze='#3c8a90', hz=.72 - q * .45, light=.75)
    for i, (x, k) in enumerate([(-10, 1.25), (95, .85), (W - 80, .95), (W + 10, 1.35)]):
        stamp(m, cl[i], x, HZ + 30, k, haze='#1f5468', hz=.42, light=.8)
    k = np.exp(-((YY - HZ) / 46) ** 2) * np.clip(.55 + fbm(H, W, 110, 33, 4, .5, 4) * .8, 0, 1)
    over(m, C('#5ab0ac'), k * .55)
    L.append((m, .3, 0, False))
    g, v = ground(['#16203a', '#2c3c50', '#4c5c6c', '#7c8c90', '#b8ccb8'], 3, HZ + 6, far='#4a9898', spot=(.42, .36), spotk=.42, spotcol='#b0ffe0', patch=['#10282e', '#1c4840', '#2f6c4c', '#5c9c60'], crack=.6)
    gh = g.shape[0]
    Y, X = grid(gh, 1440)
    # a still pool, far right, mirroring the hall
    f = fbm(gh, 1440, 120, 21, 4, .5, 2.5)
    pool = np.clip((1 - (((X - 1090) / 330) ** 2 + ((Y - 128) / 74) ** 2) + f * .35) * 7, 0, 1)
    rip = np.sin(Y * .5 + f * 9) * .5 + .5
    pc = ramp(['#0c2c44', '#1f6a7c', '#7ce0d0'], np.clip(.42 + f * .3 + rip * .06 - (Y - 128) / 420, 0, 1))
    rim = np.clip(1 - np.abs(pool - .5) * 2, 0, 1)[..., None]
    g[..., :3] = g[..., :3] * (1 - pool[..., None]) + pc * pool[..., None] + rim * C('#a0fff0') * .12
    pts = []
    for i in range(90):
        q = r.random() ** 1.3
        x, y = r.uniform(-20, 1460), 26 + q * (gh - 60)
        if abs(x / 1440 - .47) < .36 and q > .12 or pool[int(min(y, gh - 1)), int(np.clip(x, 0, 1439))] > .1:
            continue
        kind = r.random(); k = .35 + q * 1.0
        if kind < .4: stamp(g, rocks[r.integers(3)], x, y, k * .9, haze='#4a9898', hz=max(0, .35 - q * 2), light=.9, flip=r.random() < .5)
        elif kind < .7: stamp(g, fe[r.integers(2)], x, y, k * .9)
        else:
            stamp(g, mu[r.integers(3)], x, y, k * .8); pts.append((x, y - 50 * k, 90 + 120 * k))
    for x, y, q in pts:
        gl = np.exp(-(((X - x) / q) ** 2 + ((Y - y) / (q * .7)) ** 2) ** .7)[..., None]
        g[..., :3] += gl * C('#30d8b0') * .34 * g[..., 3:]
    L.append((g, 1, (HZ + 6) * 2, False))
    a = rays(255, -60, .12, .24, 9, 4)
    dust = (fbm(H, W, 60, 71, 4) * .4 + .8)
    a = a * dust
    L.append((np.dstack([a[..., None] * C('#b8ffe4') * .8, a * .8]).astype(np.float32), .6, 0, True))
    f = blank()
    stamp(f, cl[0], -52, H * .50, 1.15, light=.42); stamp(f, cl[1], -78, H * .86, 1.15, light=.36); stamp(f, cl[2], W + 58, H * .44, 1.15, light=.42, flip=True); stamp(f, cl[3], W + 84, H * .84, 1.2, light=.36)
    for x, k in ((20, .8), (W - 40, .9), (110, .5), (W - 140, .55)):
        z = st[int(x) % 4]; stamp(f, Picture(z.c[::-1].copy(), z.n, z.g, z.ax, z.c.shape[0] - z.ay, z.s), x, -10, k * 1.3, light=.25)
    stamp(f, fe[0], 40, H + 10, 1.1, light=.5); stamp(f, fe[1], W - 40, H + 14, 1.2, light=.38); stamp(f, mu[0], 104, H + 8, .42, light=.9); stamp(f, mu[1], W - 110, H + 10, .46, light=.9)
    L.append((blurred(f, 2.2), 1.35, 0, False))
    save('bg-cave', L)


def _bare(seed, col='#4a3a3a', kind='dead'):
    """a leafless tree, crooked"""
    def b():
        rng = np.random.default_rng(seed)
        m = Clay()

        def grow(p, d, l, r, n):
            q = p + d * l
            m.limb(tuple(p), tuple(q), r, r * .72, shade(col, rng.uniform(.85, 1.15)), k=.03)
            if n:
                for _ in range(2 + (rng.random() < .4)):
                    e = d + np.array([rng.normal() * .75, rng.normal() * .4, rng.uniform(-.15, .35)]); grow(q, e / np.linalg.norm(e), l * rng.uniform(.6, .85), r * .66, n - 1)
        grow(np.array([0, 0, -.05]), np.array([rng.uniform(-.15, .15), 0, 1.]), .55, .11, 4)
        for a in rng.uniform(0, 6.28, 5):
            m.limb((0, 0, .1), (math.cos(a) * .26, math.sin(a) * .2, -.05), .07, .02, col, k=.08)
        return [add_clay('dead', m, 150, clay_mat(**trees.BARK))]
    return b


def _pine(seed, cols, snow=False):
    def b():
        rng = np.random.default_rng(seed)
        P, N, K = [], [], []
        L = [lin(rgb(c)) for c in cols]
        m = Clay(); m.limb((0, 0, 0), (0, 0, 2.2), .08, .02, '#4a3630')
        for i in range(9):
            z = .35 + i * .22; r = .62 * (1 - i / 9.6)
            for _ in range(int(900 * r + 60)):
                a = rng.uniform(0, 6.28); q = rng.uniform(.15, 1) ** .6 * r
                P.append((math.cos(a) * q, math.sin(a) * q, z + .26 * (1 - q / r) - .10 * q)); N.append((math.cos(a) * .5, math.sin(a) * .5, 1))
                k = min(.999, max(0, .25 + q / r * .5 + rng.normal() * .15)) * (len(L) - 1); j = int(k); K.append(L[j] * (1 - k + j) + L[j + 1] * (k - j))
        return [add_clay('t', m, 80), leaves('n', np.array(P, np.float32), np.array(N, np.float32), .13, np.array(K), seed, 'leaf', .35)]
    return b


def framer(items, light=.4, under=None):
    """near(f, r): things looming at both edges; items: (Picture, x, y, scale, flip)"""
    def near(f, r):
        for p, x, y, k, fl in items:
            stamp(f, p, x, y, k, light=light, flip=fl)
        if under:
            for x in range(-10, W + 30, 34):
                e = abs(x / W - .5) * 2
                if e > .5:
                    stamp(f, under[r.integers(len(under))], x, H + 24 - e * 22, 1.0 + e * .5, light=light * 1.05)
    return near


def snow():
    p = [pic(f'spine{i}', _pine(i, ['#1c4450', '#4a8490', '#c8e0ee', '#ffffff']), 150) for i in range(3)]
    rk = [pic(f'srockb{i}', lambda i=i: cave.rock(i + 50, .6, .5, 6, 0, 0, '#a4b4d4'), 150) for i in range(2)]
    outdoors('snow', ['#2c4478', '#6a8cc4', '#c0d0ec', '#ffe4dc', '#ffd8c0'], '#ffe8d8', (520, 250), ('#fff4f0', '#8c9cc8'),
             [(-120, 190, 140, ['#5a74a8', '#8ca8d0', '#f4f8ff'], '#dfe4f2', .32), (-70, 80, 100, ['#5c7cac', '#98b4d8', '#f0f6ff'], '#e8e4ee', .3)],
             [(-58, 34, 210, ['#7c98c8', '#b8cce8', '#f4f8ff'], '#eee4ea', .4), (-26, 28, 250, ['#6c8cc0', '#b0c8e8', '#ffffff'], '#e4e2ee', .2), (6, 14, 260, ['#6484bc', '#a8c4e8', '#ffffff'], '#dce4f4', .08)],
             p, '#d4deee', ['#5470ac', '#84a0d0', '#b8cee8', '#e8f0fa', '#fffaf4'], '#f4e8e8',
             framer([(p[0], 10, H * .60, 1.9, False), (p[1], W - 6, H * .52, 1.7, True), (rk[0], 60, H + 6, 1.6, False), (rk[1], W - 50, H + 10, 1.8, True)], .5), 4, .3, None, spot='#fff0e0', treeline=30, spotk=.08)


def ash():
    t = [pic(f'adead{i}', _bare(i, '#2c2028'), 150) for i in range(3)]
    rk = [pic(f'arock{i}', lambda i=i: cave.rock(i + 50, .6, .5, 7, 0, 0, '#4a3840'), 150) for i in range(3)]

    def lava(b):
        f = fbm(H, W, 60, 91, 5, .55, 5)
        k = np.clip(1 - np.abs(f) * 16, 0, 1) * np.clip((YY - HZ + 34) / 30, 0, 1)
        b[..., :3] += k[..., None] * C('#ff7020') * b[..., 3:]
    outdoors('ash', ['#1c0c20', '#5a1c2c', '#b83c24', '#f47c34', '#ffb858'], '#ffb050', (470, 300), ('#d8584a', '#281420'),
             [(-110, 210, 170, ['#2a1424', '#54242c', '#a84c38'], '#c85434', .30), (-60, 80, 80, ['#241420', '#4c2028', '#a04834'], '#c0502e', .22)],
             [(-44, 40, 150, ['#20121c', '#402028', '#8c4434'], '#c85a30', .3), (-6, 22, 190, ['#1c1018', '#3c2028', '#7c4438'], '#b04c2c', .14)],
             t, '#9c4430', ['#1c1420', '#382830', '#5c444a', '#8c6458', '#d8906c'], '#d07040',
             framer([(t[0], 0, H * .58, 2.0, False), (t[1], W - 4, H * .5, 1.9, True), (rk[0], 40, H + 8, 1.7, False), (rk[1], W - 40, H + 12, 1.9, True)], .4), 6, .4, rk, treeline=16, gn=110, gkw=dict(crack=.5), extra=lava, spot='#ffb070')


def moor():
    t = [pic(f'mdead{i}', _bare(i + 10, '#38343c'), 150) for i in range(3)]
    tu = tufts('m', ['#3a3c30', '#5c5a3c', '#8c8050', '#b8a878'], ['#c8a0e0', '#e0c8f0'])
    outdoors('moor', ['#1c2044', '#4a4a78', '#8c7ca0', '#d0a8b0', '#e8c4b0'], '#f0d0d8', (200, 240), ('#c8b0c8', '#3c3a60'),
             [(-84, 80, 160, ['#3a3c5c', '#5c5a7c', '#9088a4'], '#b0a0b8', .5)],
             [(-50, 30, 220, ['#30344c', '#50505c', '#84806c'], '#b8a4b8', .5), (-18, 22, 240, ['#2c3038', '#4c4c40', '#807850'], '#a898ac', .3), (8, 12, 260, ['#282c30', '#48483a', '#78704a'], '#988ca4', .12)],
             t, '#8c84a0', ['#22242c', '#3a3c34', '#5c5a40', '#8c8258', '#c8b080'], '#b8a0b4',
             framer([(t[0], 10, H * .6, 2.1, False), (t[2], W - 8, H * .52, 2.0, True)], .36, tu), 8, .3, tu, treeline=12, spot='#f0d8f0', path=['#2c3040', '#4c5468', '#98a0b4'])


def vale():
    K = ['#5a2420', '#a84424', '#e08830', '#ffd060']
    t = oaks(K, 'v'); tu = tufts('v', ['#6a5a2c', '#a07c34', '#d0a040', '#f0d070'], ['#ffb0a0', '#fff0d0'])
    bg = bough(['#3a1418', '#7a2c1c', '#c86424', '#f0a840'], 'v', 6)
    outdoors('vale', ['#1c2450', '#54407c', '#b0627c', '#f09468', '#ffc87c'], '#ffd890', (500, 260), ('#ffc0a0', '#54386c'),
             [(-110, 160, 150, ['#40386c', '#6a4c7c', '#c08090'], '#d88878', .4), (-64, 70, 100, ['#4c3458', '#84485c', '#d08468'], '#e0906c', .3)],
             [(-50, 32, 210, ['#5c3030', '#a05c38', '#e8a850'], '#f0a468', .4), (-20, 26, 240, ['#4c3028', '#8c5830', '#dca048'], '#e09858', .2), (8, 13, 260, ['#402c24', '#7c5830', '#d0a048'], '#d09050', .06)],
             t, '#e09868', ['#30241c', '#5c4428', '#907038', '#c8a048', '#ffd878'], '#f0a860',
             lambda f, r: (stamp(f, bg, 170, 120, .95, light=.85), stamp(f, bg, W - 90, 60, .85, light=.8, flip=True), [stamp(f, tu[r.integers(4)], x, H + 20 - abs(x / W - .5) * 44, 1.4, light=.45) for x in list(range(0, 180, 34)) + list(range(W - 180, W + 20, 34))]), 9, .5, tu, spot='#ffd890', path=['#4c3828', '#8c6844', '#d0a474'])


def kiln():
    p = [pic(f'kpine{i}', _pine(i + 4, ['#5a3c64', '#a86c80', '#f0b8a0', '#fff0dc']), 150) for i in range(2)]
    rk = [pic(f'krock{i}', lambda i=i: cave.rock(i + 60, .6, .55, 7, 0, 0, '#a88878'), 150) for i in range(3)]
    tu = tufts('k', ['#8c6c5c', '#b89474', '#e0c098'], ['#ffe0c0', '#ffa890'])

    def cone(b):
        # Mount Kiln, smoking
        x0 = 505; d = YY - (HZ - 190) - np.abs(XX - x0) * .92 - 10 * fbm(H, W, 30, 5)
        top = np.clip((YY - (HZ - 158)) / 3, 0, 1)
        a = np.clip(d / 2, 0, 1) * top * (YY < HZ + 30)
        lay = blank(); t = .55 - (XX - x0) / 420 + fbm(H, W, 30, 8, 5, .55, .5) * .5
        c = ramp(['#54344c', '#8c5a5c', '#e0a080'], np.clip(t, 0, 1)); hz = np.clip((YY - HZ + 170) / 200, 0, 1)[..., None] * .5
        over(lay, c * (1 - hz) + C('#f0b088') * hz, a)
        lay[..., :3] += (np.exp(-((XX - x0) / 34) ** 2 - ((YY - HZ + 158) / 12) ** 2))[..., None] * C('#ff8030') * lay[..., 3:]
        sm = np.exp(-((XX - x0 - (HZ - 158 - YY) * .35) / (16 + np.clip(HZ - 158 - YY, 0, 400) * .28)) ** 2) * np.clip((HZ - 156 - YY) / 10, 0, 1) * np.clip(.6 + fbm(H, W, 40, 12, 5), 0, 1) * np.clip(YY / 160, 0, 1)
        o = lay.copy(); over(o, C('#c89094'), sm * .7)
        b[..., :3] = o[..., :3] * (1 - b[..., 3:]) + b[..., :3]; b[..., 3:] = o[..., 3:] * (1 - b[..., 3:]) + b[..., 3:]
    outdoors('kiln', ['#3c2c60', '#80507c', '#d07c74', '#f8b078', '#ffdca0'], '#ffd8a0', (190, 280), ('#ffd0b8', '#6c4470'),
             [(-80, 90, 90, ['#5c4068', '#94607a', '#e0a490'], '#eca88c', .4)],
             [(-48, 34, 170, ['#6c4c58', '#a87c70', '#f0c8a0'], '#f4bc94', .4), (-10, 22, 210, ['#64484c', '#a07c68', '#ecc89c'], '#eab48c', .16)],
             p, '#ecb09c', ['#4c3844', '#7c5c58', '#b08c74', '#dcbc98', '#fff0d0'], '#f4c49c',
             framer([(p[0], 0, H * .6, 1.9, False), (p[1], W, H * .52, 1.8, True), (rk[0], 40, H + 8, 1.7, False), (rk[1], W - 40, H + 12, 1.8, True)], .45), 10, .4, tu, extra=cone, treeline=14, spot='#ffe0b0')


# ------------------------------------------------------------------ halls

def column(col, kind, seed=1):
    def b():
        m = Clay(); c = rgb(col)
        if kind == 'timber':
            return [boxes('t', [((0, 0, 2.4), (.17, .17, 2.5), col), ((0, -.02, 4.5), (1.7, .19, .17), shade(col, .85)), ((.45, 0, 3.98), (.09, .1, .72), shade(col, .9), (0, .75, 0)), ((-.45, 0, 3.98), (.09, .1, .72), shade(col, .9), (0, -.75, 0)), ((0, 0, .1), (.27, .27, .14), '#5c5a66')], clay_mat(**cave.WOOD), .02, .03, seed)]
        n = {'round': 14, 'thin': 0, 'square': 0, 'glass': 6}[kind]
        r = .3 if kind != 'thin' else .13
        m.box((0, 0, .14), (r + .2, r + .2, .15), shade(col, .8), r=.04); m.box((0, 0, .36), (r + .1, r + .1, .09), shade(col, .95), r=.03)
        if kind in ('round', 'glass'):
            f = lambda p: np.maximum((np.sqrt(p[..., 0] ** 2 + p[..., 1] ** 2) - r + .022 * np.cos(np.arctan2(p[..., 1], p[..., 0]) * n)) * .9, np.maximum(.3 - p[..., 2], p[..., 2] - 4.2))
            m.fn(f, (-r - .1, -r - .1, .3), (r + .1, r + .1, 4.2), col)
        elif kind == 'thin':
            for a in range(4):
                m.limb((math.cos(a * 1.571 + .78) * .12, math.sin(a * 1.571 + .78) * .12, .3), (math.cos(a * 1.571 + .78) * .12, math.sin(a * 1.571 + .78) * .12, 4.2), .085, .085, col, k=.02)
        else:
            m.box((0, 0, 2.2), (r, r, 2.0), col, r=.05)
            for z in (1.2, 2.4, 3.6):
                m.box((0, 0, z), (r + .03, r + .03, .05), shade(col, 1.15), r=.02)
        m.box((0, 0, 4.2), (r + .1, r + .1, .1), shade(col, 1.05), r=.03); m.box((0, 0, 4.4), (r + .22, r + .22, .13), shade(col, .9), r=.04)
        # the springing of the arches
        for s in (-1, 1):
            m.bend([(s * .1, 0, 4.45), (s * .42, 0, 5.2), (s * .95, 0, 5.7), (s * 1.6, 0, 5.92)], [.22, .17, .15, .14], shade(col, .92), k=.06)
        return cave.rocky('col', m, 210, .008, 10, seed, 0)
    return pic(f'col{kind}{rgb(col)[0]:.3f}{rgb(col)[2]:.3f}', b, 110)


def hall(name, wall, col, kind, haze, floor, lamp, tiles, seed=1, window=None, rayc=None, rayk=.5, moss=None, props=(), motif=None, gfar=None, spot='#ffe8c0', lampy=.38):
    """a vast room: rows of columns going away into haze, tall windows at the end, a floor with light on it"""
    cp = column(col, kind)
    r = np.random.default_rng(seed)
    L = []
    s = blank()
    d = np.hypot((XX - W * .5) / 330, (YY - HZ * .62) / 380)
    over(s, ramp([haze, wall[2], wall[1], wall[0]], np.clip(d * .85 + fbm(H, W, 80, seed, 5) * .08, 0, 1)), np.ones((H, W)))
    if window:
        # lancet windows of light in the end wall
        for i, x in enumerate((-88, 0, 88)):
            hw, top = (30 if i == 1 else 21), HZ - (300 if i == 1 else 235)
            dx = np.abs(XX - W / 2 - x)
            arch = np.clip((YY - top) / (hw * 2.6), 0, 1) ** .5 * hw
            a = np.clip((arch - dx) / 1.5, 0, 1) * (YY < HZ - 74) * (YY > top)
            g = ramp(window, np.clip((YY - top) / 230 + fbm(H, W, 22, 5 + i, 3) * .25, 0, 1))
            lead = np.maximum(np.clip(1 - np.abs(((XX - W / 2 - x) / 14 + .5) % 1 - .5) * 14 / 1.3, 0, 1), np.clip(1 - np.abs((YY / 30) % 1 - .5) * 30 / 1.3, 0, 1))
            over(s, g * (1 - lead[..., None] * .55), a)
            s[..., :3] += np.exp(-(dx / (hw * 2.6)) ** 2 - ((YY - top - 110) / 150) ** 2)[..., None] * C(window[-1]) * .30
    if motif:
        motif(s)
    s[..., :3] = brushed(np.clip(s[..., :3], 0, 1), None, 4, seed)
    L.append((s, 0, 0, False))
    for lay, rows in ((0, (0, 1, 2)), (1, (3, 4))):
        m = blank()
        for q in rows:
            t = q / 4
            k = .52 + .78 * t ** 1.3
            off = 96 + 250 * t ** 1.05
            hz = .78 * (1 - t) ** 1.1 + .06
            y = HZ + 6 + 60 * t ** 1.6
            for sgn in (-1, 1):
                for j in range(3 if q < 2 else 2 if q < 3 else 1):
                    stamp(m, cp, W / 2 + sgn * (off + j * (120 + 110 * t)), y, k * 1.02, haze=haze, hz=hz, light=.85, flip=sgn > 0)
            over(m, C(haze), np.exp(-((YY - y + 4) / (18 + 16 * t)) ** 2) * np.clip(.5 + fbm(H, W, 100, seed + q, 4, .5, 4), 0, 1) * (.5 - .3 * t))
            if lamp and q in (1, 3):
                for sgn in (-1, 1):
                    x = W / 2 + sgn * (off - 8); yy = y - 210 * k
                    m[..., :3] += (soft(x, yy, 5 + 8 * t, 9 + 14 * t, 2) * 1.2 + soft(x, yy, 60 + 60 * t, 70 + 70 * t, 1.2) * .5)[..., None] * C(lamp) * np.maximum(m[..., 3:], .0)
        L.append((m, .22 + .33 * lay, 0, False))
    g, v = ground(floor, seed, HZ + 6, far=gfar or haze, tiles=tiles, tex=34, spotcol=spot, spot=(.48, .4), spotk=.24, shade_near=.6)
    gh = g.shape[0]
    Y, X = grid(gh, 1440)
    if window:
        # the windows' light lying on the floor
        for x in (-1, 0, 1):
            k = np.exp(-((X - 720 - x * (170 + v * 420)) / (50 + 110 * v)) ** 2) * np.exp(-((v - .22) / .22) ** 2)
            g[..., :3] += k[..., None] * C(window[-1]) * .22 * g[..., 3:]
    for p, n in props:
        for _ in range(n):
            q = r.random() ** 1.3; sgn = r.choice([-1, 1])
            x = 720 + sgn * r.uniform(.33 + .02 * q, .53) * 1440; y = 34 + q * (gh - 70); k = .4 + q * 1.0
            sh = np.exp(-((X - x) / (70 * k)) ** 2 - ((Y - y) / (18 * k)) ** 2)[..., None]
            g[..., :3] *= 1 - sh * .5
            stamp(g, p, x, y, k, haze=haze, hz=max(0, .3 - q), light=.95, flip=r.random() < .5)
    L.append((g, 1, (HZ + 6) * 2, False))
    if rayc:
        a = rays(W * .5 - 150, -120, .28, .32, 9, seed) * (fbm(H, W, 60, 71, 4) * .4 + .85)
        L.append((np.dstack([a[..., None] * C(rayc) * rayk, a * rayk]).astype(np.float32), .6, 0, True))
    f = blank()
    stamp(f, cp, -26, H * .98, 2.5, light=.32); stamp(f, cp, W + 30, H * .94, 2.5, light=.3, flip=True)
    L.append((blurred(f, 2.6), 1.35, 0, False))
    save(f'bg-{name}', L)


def prop(key, f, s=170):
    return pic('p' + key, f, s, 14)


def tower():
    hall('tower', ['#1c2444', '#48587c', '#8ca0c0'], '#98a0b4', 'round', '#c4d4e8', ['#30364c', '#585e70', '#8c8e94', '#c4beb0'], '#ffa850', (.62, .5, .3), 2, ['#5c8cd0', '#b8d8f4', '#fff4dc'], '#fff0d0', .6, props=[(prop('rub', cave.rubble), 7), (prop('ston', lambda: cave.rock(3, .4, .3, 5, .4, 200)), 5)], spot='#fff0d0')


def keep():
    hall('keep', ['#0c0818', '#281c40', '#54407c'], '#5c5078', 'square', '#7c5ca8', ['#140f22', '#2c2440', '#4c4264', '#84709c'], '#b070ff', (.55, .45, .35), 3, ['#3c2070', '#8c50c8', '#e0b0ff'], '#c8a0ff', .5, props=[(prop('rub', cave.rubble), 6)], spot='#d8b8ff')


def crypt():
    hall('crypt', ['#080c18', '#1c2840', '#40587c'], '#64748c', 'thin', '#5c80a8', ['#10162a', '#283448', '#4c5c74', '#8ca0b4'], '#70b0ff', (.6, .45, .3), 4, None, '#a8d0ff', .6, props=[(prop('grave', cave.grave), 9), (prop('moss', lambda: cave.mossy(1)), 6)], spot='#c0dcff')


def manor():
    hall('manor', ['#180a14', '#401c2c', '#7c3c44'], '#7c4c3c', 'square', '#a85c50', ['#24120f', '#50281c', '#84482c', '#c88850'], '#ffb458', (.9, .22, .28), 5, ['#2c3064', '#7c70b0', '#e8d0d8'], '#ffdca8', .4, spot='#ffd8a0')


def dusk():
    hall('dusk', ['#05030c', '#1c1030', '#4c2868'], '#40345c', 'glass', '#7c3c9c', ['#0a0714', '#1e1830', '#3c3054', '#7c5c94'], '#c070ff', (.5, .4, .3), 6, ['#501878', '#b84cd0', '#ffc0f0'], '#e0a0ff', .6, spot='#e0b0ff')


def forge():
    def mouth(s):
        # the great furnace at the end of the hall
        x, y = W / 2, HZ - 96
        a = np.clip((74 - np.hypot(XX - x, (YY - y) * (np.where(YY < y, 1, .0)))) / 2, 0, 1) * (np.abs(XX - x) < 74) * (YY < HZ - 20)
        over(s, ramp(['#fff8c0', '#ffc040', '#ff6a18', '#a02410'], np.clip(np.hypot(XX - x, YY - HZ + 40) / 130 + fbm(H, W, 26, 4, 4) * .3, 0, 1)), a)
        s[..., :3] += soft(x, y + 30, 210, 190, 1.3)[..., None] * C('#ff6a20') * .45
    hall('forge', ['#140808', '#3c1a14', '#7c3820'], '#5c4038', 'square', '#c05c2c', ['#180e0e', '#382420', '#644434', '#b07c50'], '#ff8030', (.55, .45, .3), 7, None, '#ffb060', .5, props=[(prop('rub', cave.rubble), 6)], motif=mouth, spot='#ffc080')


def mirror():
    gm = [pic(f'gem{i}', lambda i=i: [cave.gem((x, y, 0), rr, hh, '#a8dcf4', (tx, ty, 0), glow=.08) for x, y, rr, hh, tx, ty in [(0, 0, .16, 1.1, 0, .05 + i * .1), (-.2, -.05, .1, .6, .1, -.35), (.2, -.04, .11, .7, .1, .4), (.06, -.18, .07, .35, .4, .1)]], 190, 12) for i in range(2)]
    hall('mirror', ['#0c1430', '#284870', '#6ca0c8'], '#90b8d8', 'glass', '#a0d0ec', ['#142040', '#345480', '#6c94bc', '#c4e4f4'], None, (.45, .4, .35), 8, ['#4c80c0', '#a8dcf8', '#ffffff'], '#e0f4ff', .7, props=[(gm[0], 9), (gm[1], 9)], spot='#e0f4ff')


def deep():
    st = [pic(f'dfern{i}', lambda i=i: cave.ferns(i + 8, ('#0c3c44', '#1c8078', '#70e0b0'), 13, .45, .6), 200, 12) for i in range(2)]
    hall('deep', ['#04121c', '#0c3c48', '#2c848c'], '#5c8c88', 'round', '#4cb0ac', ['#08242c', '#1c4c50', '#40807c', '#90c8b4'], None, (.6, .5, .3), 9, None, '#a0fff0', .5, props=[(st[0], 12), (st[1], 10), (prop('rub', cave.rubble), 5), (prop('mush', lambda: cave.mush(1, ('#58e8ff', '#1a5aa0'), 5, 1.2), 200), 7)], spot='#b0fff0')


def mine():
    hall('mine', ['#0a0a12', '#282430', '#50485c'], '#6a4a34', 'timber', '#6c6474', ['#16141a', '#302a2c', '#5c5048', '#98846c'], '#ffa850', None, 11, None, '#ffd8a0', .5, props=[(prop('ore', cave.ore), 8), (prop('rub', cave.rubble), 6), (prop('cart', cave.cart), 2)], spot='#ffdca8')


# ------------------------------------------------------------------ the title

def title():
    global H, YY, XX
    old = H
    H = 1200; hz = 780
    YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
    try:
        r = np.random.default_rng(2)
        L = []
        s = blank(H, W)
        c = ramp(['#070a24', '#101a4c', '#2c3478', '#6c4c94', '#c87098', '#ffa880', '#ffdc9c'], np.clip(YY / (hz - 6), 0, 1) ** 1.12 + fbm(H, W, 220, 2, 4, .5, 3) * .04)
        for _ in range(520):
            x, y = r.uniform(3, W - 3), r.random() ** 1.5 * hz * .72
            q = r.random() ** 4; k = (1 - y / (hz * .75)) * (.35 + q)
            yy, xx = int(y), int(x)
            c[yy, xx] += k
            if q > .55:
                c[yy - 1:yy + 2, xx - 1:xx + 2] += k * .3
        # the milky way
        mw = np.exp(-((YY - 330 + (XX - 360) * .55) / 95) ** 2) * np.clip(.55 + fbm(H, W, 90, 5, 6, .6), 0, 1.4)
        c = c + mw[..., None] * C('#8078d8') * .22
        over(s, c, np.ones((H, W)))
        for y, hh, a, cl, sh in ((420, 70, .22, '#7c70c0', '#1c2058'), (560, 70, .36, '#f0a0a8', '#4c3c80'), (665, 48, .42, '#ffd4a0', '#a05c84')):
            clouds(s, y, hh, cl, sh, int(y), a, 150, 3)
        g = np.exp(-(((XX - 470) / 330) ** 2 + ((YY - hz + 40) / 200) ** 2) ** .62)[..., None]
        s[..., :3] = s[..., :3] * (1 - g * .5) + C('#ffe4a8') * g * .72
        s[..., :3] = brushed(np.clip(s[..., :3], 0, 1), None, 3, 1, detail=.5, broken=.015)
        L.append((s, 0, 0, False))
        m = blank(H, W)
        for i, (b, am, ce, co, hc, hq) in enumerate([(-86, 150, 130, ['#3c3474', '#6c5490', '#f0a49c'], '#f0a898', .42), (-40, 90, 100, ['#2c2c68', '#54488c', '#d08c98'], '#d8929c', .34)]):
            hill(m, ridge(hz + b, am, ce, 31 + i, 6, .48, sharp=1), co, 5 + i, light=(.5, -.8), depth=am * 2, tex=24, rough=.45, haze=hc, hz=hq, streak=.7)
        m[..., :3] = brushed(m[..., :3] / np.maximum(m[..., 3:], 1e-3), m[..., 3], 3, 1) * m[..., 3:]
        L.append((m, .15, 0, False))
        tr = oaks(['#141c3c', '#24385c', '#4c5c74', '#c89c8c'], 't')
        b = blank(H, W); pts = []
        house = pic('thouse2', lambda: [boxes('h', [((0, 0, .3), (.42, .3, .3), '#a89cb0'), ((0, -.17, .80), (.5, .30, .03), '#5c3c5c', (.72, 0, 0)), ((0, .17, .80), (.5, .30, .03), '#5c3450', (-.72, 0, 0)), ((.24, .1, 1.05), (.06, .06, .18), '#5c506c'), ((-.15, -.3, .32), (.1, .02, .1), '#ffc050', dict(glow=1.2)), ((.18, -.3, .22), (.09, .02, .2), '#5a3428')], None, .01)], 160, 14)
        for i, (bb, am, ce, co, hc, hq) in enumerate([(-22, 34, 210, ['#2c3468', '#54508c', '#d09c94'], '#e8a898', .5), (26, 34, 240, ['#1c2c54', '#3c4c70', '#a88c84'], '#b88ca0', .3), (84, 26, 260, ['#1c2c58', '#3c4c74', '#8c7c8c'], '#a07ca4', .26)]):
            top = ridge(hz + bb, am, ce, 55 + i, 3, .4); lay = blank(H, W)
            hill(lay, top, co, 60 + i, depth=150, tex=22, rough=.3, haze=hc, hz=hq, streak=4)
            lay[..., :3] = brushed(lay[..., :3] / np.maximum(lay[..., 3:], 1e-3), lay[..., 3], 3.5, 2, along=0.) * lay[..., 3:]
            for _ in range(44 - i * 8):
                x = r.uniform(-20, W + 20); y = top[int(np.clip(x, 0, W - 1))] + r.uniform(0, 44)
                if i == 2 and 215 < x < 590 and y > top[int(x)] + 4: continue
                stamp(lay, tr[r.integers(3)], x, y, (.07 + .06 * i) * r.uniform(.8, 1.3), haze=hc, hz=max(.08, hq - .05), flip=r.random() < .5)
            if i == 2:
                # Brindle asleep in the valley, windows lit, a lane winding in
                yy0 = hz + 150
                lane = np.exp(-((XX - (420 + 46 * np.sin((YY - yy0) / 34.))) / (3 + np.clip(YY - yy0 + 60, 0, 200) * .06)) ** 2) * np.clip((YY - yy0 + 50) / 20, 0, 1) * (YY < yy0 + 130)
                over(lay, C('#a8889c'), lane * .5 * lay[..., 3])
                for x, y, k in sorted([(300, 0, .3), (356, -8, .27), (468, -6, .28), (520, 8, .32), (330, 34, .38), (400, 14, .34), (480, 44, .42), (548, 50, .4), (268, 42, .36), (388, 64, .46)], key=lambda t: t[1]):
                    yy = yy0 + y; stamp(lay, house, x, yy, k, haze=hc, hz=.10, light=1.0, flip=x % 4 == 0); pts.append((x + (14 if x % 4 == 0 else -14) * k * 1.6, yy - 50 * k, k * 2.2))
                for x, y, q in pts:
                    lay[..., :3] += (np.exp(-np.hypot(XX - x, YY - y) / (3.2 * q)) * .9 + np.exp(-np.hypot(XX - x, YY - y) / (17 * q)) * .33)[..., None] * C('#ffb850') * lay[..., 3:]
            b[..., :3] = b[..., :3] * (1 - lay[..., 3:]) + lay[..., :3]; b[..., 3:] = b[..., 3:] * (1 - lay[..., 3:]) + lay[..., 3:]
            k = np.exp(-((YY - (hz + bb + 62)) / 24) ** 2) * np.clip(.45 + fbm(H, W, 110, 40 + i, 5, .5, 4), 0, 1) * .6
            over(b, C(hc), k * (b[..., 3] > .5))
        L.append((b, .4, 0, False))
        # our hill: dark grass and flowers catching the first light
        tu = tufts('t', ['#101c34', '#1c3448', '#3c5458', '#a07c74'], ['#e8c0d0', '#fff0d8', '#b8a0f0'])
        f = blank(H, W)
        top = hz + 218 + ((XX[0] - 150) / 400) ** 2 * 46 + fbm(1, W, 90, 8)[0] * 9
        hill(f, top, ['#0a1024', '#16243c', '#3c4858'], 80, depth=200, tex=20, rough=.3, streak=3)
        for q in np.sort(r.random(330)):
            x = r.uniform(-20, W + 20); y = top[int(np.clip(x, 0, W - 1))] + 8 + q * 210
            stamp(f, tu[r.integers(4) if r.random() < .3 else r.integers(2) * 2], x, y, .3 + q * .55, light=1.0 - q * .45, flip=r.random() < .5)
        big = pic('toak', lambda: trees.oak(4, ['#0c1430', '#182848', '#30425c', '#c08c84'], h=1.9, w=1.15, leafsize=.07, n=9000, bark='#2c2438'), 230)
        stamp(f, big, 66, top[66] + 12, 1.0, light=.8)
        L.append((f, .8, 0, False))
        save('title', L, 1440, 2400, hz * 2)
    finally:
        H = old; YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)


DO = {'field': field, 'forest': forest, 'cave': cavern, 'title': title, 'snow': snow, 'ash': ash, 'moor': moor, 'vale': vale, 'kiln': kiln, 'tower': tower, 'keep': keep, 'crypt': crypt, 'manor': manor, 'dusk': dusk, 'forge': forge, 'mirror': mirror, 'deep': deep, 'mine': mine}
if __name__ == '__main__':
    for n in (sys.argv[1:] or DO):
        t = time.time()
        try:
            DO[n](); print(n, round(time.time() - t), 's', flush=True)
        except Exception:
            import traceback; traceback.print_exc()
