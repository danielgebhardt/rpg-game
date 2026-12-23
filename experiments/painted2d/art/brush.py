"""The painter's hand: turns a clean render into brushwork (anisotropic Kuwahara along the forms, broken colour,
colour temperature by value, darker drawn edges), and packs pictures into atlases."""
import numpy as np, cv2, json, os
from numba import njit, prange

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')


@njit(parallel=True, fastmath=True, cache=True)
def _aniso(img, a, phi, anis, R, out):
    H, W, _ = img.shape
    for y in prange(H):
        m = np.zeros((8, 3)); v = np.zeros(8); w = np.zeros(8)
        for x in range(W):
            if a[y, x] < .02:
                out[y, x] = img[y, x]
                continue
            m[:] = 0; v[:] = 0; w[:] = 0
            c, s = np.cos(phi[y, x]), np.sin(phi[y, x])
            A = anis[y, x]
            ra = R * (1 + A); rb = R / (1 + A)
            r = int(np.ceil(ra))
            for dy in range(-r, r + 1):
                yy = y + dy
                if yy < 0 or yy >= H: continue
                for dx in range(-r, r + 1):
                    xx = x + dx
                    if xx < 0 or xx >= W: continue
                    al = a[yy, xx]
                    if al < .3: continue
                    u = (c * dx + s * dy) / ra
                    t = (-s * dx + c * dy) / rb
                    d2 = u * u + t * t
                    if d2 > 1: continue
                    g = np.exp(-2.5 * d2) * al
                    an = np.arctan2(t, u) / (np.pi / 4)
                    if d2 < 1e-6:
                        for k in range(8):
                            w[k] += g * .5
                            for q in range(3): m[k, q] += g * .5 * img[yy, xx, q]
                            v[k] += g * .5 * (img[yy, xx, 0] ** 2 + img[yy, xx, 1] ** 2 + img[yy, xx, 2] ** 2)
                        continue
                    k0 = int(np.floor(an)); f = an - k0
                    e = img[yy, xx, 0] ** 2 + img[yy, xx, 1] ** 2 + img[yy, xx, 2] ** 2
                    for k, gg in ((k0 % 8, g * (1 - f)), ((k0 + 1) % 8, g * f)):
                        w[k] += gg; v[k] += gg * e
                        for q in range(3): m[k, q] += gg * img[yy, xx, q]
            t0 = 0.; o0 = 0.; o1 = 0.; o2 = 0.
            for k in range(8):
                if w[k] < 1e-5: continue
                a0 = m[k, 0] / w[k]; a1 = m[k, 1] / w[k]; a2 = m[k, 2] / w[k]
                var = abs(v[k] / w[k] - a0 * a0 - a1 * a1 - a2 * a2)
                al = 1 / (1 + (400 * var) ** 4) + 1e-6
                al *= min(1., w[k] * 3)
                t0 += al; o0 += al * a0; o1 += al * a1; o2 += al * a2
            if t0 > 0:
                out[y, x, 0] = o0 / t0; out[y, x, 1] = o1 / t0; out[y, x, 2] = o2 / t0
            else:
                out[y, x] = img[y, x]
    return out


def fill(c, a, it=8):
    """bleed colour outward under transparent pixels, so soft edges never show a fringe"""
    c = c.copy(); w = (a > .5).astype(np.float32)
    c *= w[..., None]
    for i in range(it):
        k = 3 + 2 * i
        cb = cv2.blur(c, (k, k)); wb = cv2.blur(w, (k, k))
        m = (w < .5) & (wb > 1e-4)
        c[m] = cb[m] / wb[m][:, None]; w[m] = 1
    if (w < .5).any() and (w > .5).any():
        c[w < .5] = c[w > .5].mean(0)
    return c


def noise(h, w, cell, seed=0, wrap=False):
    r = np.random.default_rng(seed)
    gh, gw = max(2, int(h / cell) + 2), max(2, int(w / cell) + 2)
    g = r.normal(size=(gh, gw)).astype(np.float32)
    if wrap:
        gh, gw = max(2, round(h / cell)), max(2, round(w / cell))
        g = np.tile(r.normal(size=(gh, gw)).astype(np.float32), (3, 3))
        return cv2.resize(g, (w * 3, h * 3), interpolation=cv2.INTER_CUBIC)[h:2 * h, w:2 * w]
    return cv2.resize(g, (int(gw * cell), int(gh * cell)), interpolation=cv2.INTER_CUBIC)[:h, :w]


def paint(pic, stroke=3.2, sat=1.12, contrast=1.08, edge=.35, broken=.05, temp=.10, seed=0, detail=.35, passes=1):
    """stroke: brush radius in px at the picture's size"""
    c, a = pic.c[..., :3], pic.c[..., 3]
    H, W = a.shape
    c = fill(c, a)
    # which way the brush goes: along the forms, from the smoothed structure tensor
    g = cv2.GaussianBlur(c, (0, 0), 1.2)
    lum = g @ np.array([.3, .55, .15], np.float32)
    gx = cv2.Sobel(lum, cv2.CV_32F, 1, 0); gy = cv2.Sobel(lum, cv2.CV_32F, 0, 1)
    J = [cv2.GaussianBlur(z, (0, 0), 4) for z in (gx * gx, gx * gy, gy * gy)]
    phi = .5 * np.arctan2(2 * J[1], J[0] - J[2]) + np.pi / 2 + noise(H, W, 26, seed + 1) * .25
    tr = J[0] + J[2]; dt = np.sqrt((J[0] - J[2]) ** 2 + 4 * J[1] ** 2)
    an = np.clip(dt / (tr + 1e-5), 0, 1)
    # broken colour: small shifts, laid down before the brush so they become strokes
    nz = np.dstack([noise(H, W, 7, seed + k) for k in range(3)])
    v = c * (1 + nz * broken) + nz * broken * .12
    out = np.empty_like(v)
    for _ in range(passes):
        v = _aniso(v.astype(np.float32), a, phi.astype(np.float32), an.astype(np.float32), stroke, out).copy()
    v = v * (1 - detail) + c * detail
    # value -> temperature: shadows lean violet-blue, lights lean gold
    L = (v @ np.array([.3, .55, .15], np.float32))[..., None]
    v = v + (np.array([.05, -.03, .10], np.float32) * (1 - L) ** 2 * (L > .02) + np.array([.10, .05, -.08], np.float32) * L ** 2) * temp * 2
    m = v.mean(-1, keepdims=True)
    v = m + (v - m) * sat
    v = (v - .45) * contrast + .45
    # a drawn edge: dark and coloured, on the shadow side more than the light
    if edge:
        ab = cv2.GaussianBlur(a, (0, 0), 1.6)
        n = pic.n
        e = np.clip(1 - np.clip(ab * 1.25 - .15, 0, 1), 0, 1) * np.clip(.75 - (n[..., 1] * .5 - n[..., 0] * .35), .25, 1.2)
        crease = np.clip(cv2.GaussianBlur(np.abs(cv2.Laplacian(cv2.GaussianBlur(n[..., 2], (0, 0), 1.2), cv2.CV_32F)), (0, 0), .8) * 1.2, 0, .5)
        k = np.clip(e * edge * 2.2 + crease * edge, 0, .8)[..., None]
        v = v * (1 - k) + (v * np.array([.35, .28, .42], np.float32)) * k
    pic.c = np.dstack([np.clip(v, 0, 1), a]).astype(np.float32)
    return pic


def trim(p, t=.012, pad=2):
    ys, xs = np.where(p.c[..., 3] > t)
    if not len(ys):
        return p
    y0, y1 = max(0, ys.min() - pad), min(p.c.shape[0], ys.max() + 1 + pad)
    x0, x1 = max(0, xs.min() - pad), min(p.c.shape[1], xs.max() + 1 + pad)
    p.c = p.c[y0:y1, x0:x1]; p.n = p.n[y0:y1, x0:x1]; p.g = p.g[y0:y1, x0:x1]
    p.ax -= x0; p.ay -= y0
    return p


def write(im, path, q=90):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = np.clip(im * 255 + .5, 0, 255).astype(np.uint8)
    x = x[..., [2, 1, 0, 3]] if x.shape[-1] == 4 else x[..., ::-1]
    cv2.imwrite(path, x, [cv2.IMWRITE_WEBP_QUALITY, q])


def npic(p):
    a = p.c[..., 3]
    n = fill(np.dstack([p.n[..., 0] * .5 + .5, p.n[..., 1] * .5 + .5, p.g * (a > .05)]).astype(np.float32), a, 4)
    n[..., 2] = np.where(a > .05, n[..., 2], 0)
    return n


def pack(name, sprites, rigs=None, size=2048, q=90, extra=None):
    """sprites: {name: Picture}. Shelf packing, tallest first, into as few pages as it takes; the last page is cut to size."""
    items = sorted(((k, trim(p)) for k, p in sprites.items()), key=lambda t: -t[1].c.shape[0])
    big = max(max(p.c.shape[:2]) for _, p in items) + 4
    size = max(size, 64 * int(np.ceil(big / 64)))
    pages, where = [], {}
    G = 4
    for k, p in items:
        h, w = p.c.shape[:2]
        for i, pg in enumerate(pages):
            sh = next((s for s in pg['shelves'] if s['h'] >= h and s['x'] + w + G <= size and s['h'] <= h * 1.5 + 24), None)
            if not sh and pg['y'] + h + G <= size:
                sh = {'y': pg['y'], 'h': h, 'x': G}; pg['y'] += h + G; pg['shelves'].append(sh)
            if sh:
                where[k] = (i, sh['x'], sh['y']); sh['x'] += w + G
                break
        else:
            pages.append({'y': G + h + G, 'shelves': [{'y': G, 'h': h, 'x': G + w + G}]})
            where[k] = (len(pages) - 1, G, G)
    J = {'pages': [], 'sprites': {}, **({'rigs': rigs} if rigs else {}), **(extra or {})}
    for i, pg in enumerate(pages):
        used = [(k, where[k]) for k, _ in items if where[k][0] == i]
        W = max(where[k][1] + sprites[k].c.shape[1] for k, _ in used) + G
        H = pg['y']
        W, H = (int(np.ceil(v / 4) * 4) for v in (W, H))
        C = np.zeros((H, W, 4), np.float32); N = np.zeros((H, W, 3), np.float32); N[..., :2] = .5
        for k, (_, x, y) in used:
            p = sprites[k]; h, w = p.c.shape[:2]
            c = fill(p.c[..., :3], p.c[..., 3], 5)
            C[y:y + h, x:x + w] = np.dstack([c, p.c[..., 3]]); N[y:y + h, x:x + w] = npic(p)
            J['sprites'][k] = {'p': i, 'x': x, 'y': y, 'w': w, 'h': h, 'ax': round(float(p.ax), 1), 'ay': round(float(p.ay), 1), 's': p.s}
        write(C, f'{OUT}/{name}-{i}.webp', q); write(N, f'{OUT}/{name}-{i}n.webp', 86)
        J['pages'].append({'c': f'{name}-{i}.webp', 'n': f'{name}-{i}n.webp', 'w': W, 'h': H})
    json.dump(J, open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))
    print(name, len(items), 'sprites', [(p['w'], p['h']) for p in J['pages']], flush=True)


def sheet(sprites, path, bg=(.42, .5, .4), cols=6):
    """contact sheet for looking at"""
    ps = list(sprites.items())
    W = max(p.c.shape[1] for _, p in ps) + 8; H = max(p.c.shape[0] for _, p in ps) + 8
    R = (len(ps) + cols - 1) // cols
    im = np.ones((R * H, min(cols, len(ps)) * W, 3), np.float32) * np.array(bg, np.float32)
    for i, (k, p) in enumerate(ps):
        y, x = (i // cols) * H + 4, (i % cols) * W + 4
        h, w = p.c.shape[:2]; a = p.c[..., 3:]
        im[y:y + h, x:x + w] = im[y:y + h, x:x + w] * (1 - a) + p.c[..., :3] * a
    cv2.imwrite(path, np.clip(im[..., ::-1] * 255, 0, 255).astype(np.uint8))
