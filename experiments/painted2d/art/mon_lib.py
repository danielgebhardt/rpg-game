"""Shared helpers for monsters: a rig builder (one clay per part), eyes, teeth, moss, and colour variants.
Monsters are modelled facing -y, z up; they are seen from their right-front, so -x is the near side and they face RIGHT."""
import math, os, pickle, sys, time
import numpy as np, cv2
from sdf import *
from studio import *
from brush import *
from rigs import shoot, preview

CACHE = '/tmp/mon-cache'
AZ = .95
SKIN = dict(noise=.12, noise_scale=7., bump=.35, bump_scale=26.)
HIDE = dict(noise=.16, noise_scale=6., bump=.8, bump_scale=18.)
STONE = dict(noise=.22, noise_scale=5., bump=1.2, bump_scale=9., spec=.2)
METAL = dict(noise=.12, noise_scale=8., bump=.3, bump_scale=14., spec=.6)
CLOTH = dict(noise=.12, noise_scale=8., bump=.5, bump_scale=30., spec=.15)
FUR = dict(noise=.2, noise_scale=12., bump=1., bump_scale=24., streak=(3, 3, .8), spec=.2)
GEL = dict(noise=.05, noise_scale=3., bump=0., spec=.9, sss=.3)


def surf(clay, res=60):
    v, f, *_ = clay.mesh(res)
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    n = np.cross(b - a, c - a); ar = np.linalg.norm(n, axis=1) + 1e-12
    n = n / ar[:, None]; ctr = (a + b + c) / 3
    # outward: flip if most normals point in
    if ((ctr - ctr.mean(0)) * n).sum() < 0:
        n = -n
    return ctr, n, ar


class Rig:
    def __init__(self, art, size, s=256, az=AZ, view='battle', stroke=3., **pk):
        self.art, self.size, self.s, self.az, self.view, self.stroke, self.pk = art, size, s, az, view, stroke, pk
        pk.setdefault('broken', .03)
        self.parts, self.idle, self.K = [], [], 1.

    def part(self, name, parent=None, piv=(0, 0, 0), mat=None, bend=False, res=100, post=None, bump=0., bump_scale=8.):
        m = Clay()
        self.parts.append(dict(name=name, parent=parent, piv=piv, clay=m, mat=mat or SKIN, bend=bend, res=res, post=post, extra=[], bump=bump, bs=bump_scale))
        return m

    def extra(self, name, fn):
        next(p for p in self.parts if p['name'] == name)['extra'].append(fn)

    def move(self, part, kind, amp, hz=.35, ph=0.):
        self.idle.append({'part': part, 'kind': kind, 'amp': amp, 'hz': hz, 'ph': ph})
        return self

    def build(self, samples=14, scale=1.):
        reset(); light(az=-self.az, key=2.5, rim=1.3)
        L, posts = [], {}
        for p in self.parts:
            objs = []
            if p['clay'].ops:
                objs.append(add_clay(p['name'], p['clay'], p['res'], clay_mat(**p['mat']), bump=p['bump'], bump_scale=p['bs']))
            for fn in p['extra']:
                o = fn(); objs += o if isinstance(o, list) else [o]
            L.append((p['name'], objs, p['parent'], p['piv'], {'bend': p['bend']}))
            posts[p['name']] = p['post']
        S, v = shoot(self.art, 'battle', L, self.view, self.s * scale * self.K, self.az, samples, self.idle, self.size, self.stroke * scale, **self.pk)
        if self.K != 1:  # modelled at one size, shown at another
            for q in S.values(): q.s = self.s * scale
            for p in v['parts']: p['px'], p['py'] = round(p['px'] * self.K, 3), round(p['py'] * self.K, 3)
            for i in v.get('idle') or []:
                if i['kind'] in 'xy': i['amp'] = round(i['amp'] * self.K, 3)
        for k, q in S.items():
            f = posts[k.split('/')[-1]]
            if f: f(q)
        return S, v


def fade(a):
    """see-through part"""
    def f(q): q.c[..., 3] *= a
    return f


def gelly(edge=.95, mid=.72):
    """jelly: clearer in the middle, denser at the rim, light gathering low down"""
    def f(q):
        a = q.c[..., 3]
        t = np.clip(q.n[..., 2], 0, 1) ** 2
        q.c[..., 3] = a * (edge + (mid - edge) * t)
        h = np.linspace(0, 1, a.shape[0])[:, None, None]
        q.c[..., :3] = np.clip(q.c[..., :3] + (1 - q.c[..., :3]) * .30 * np.clip(h * 1.7 - .7, 0, 1) + .10 * (1 - t[..., None]), 0, 1)
    return f


def eye(m, c, r, iris='#e8a020', white='#f6eed8', look=(0, -1, 0), pupil='#120c14', slit=False, glow=.25, pr=.55, mirror=False):
    """eyeball at c looking along `look`; mirrored eyes share the look (cute, a little crossed)"""
    for sgn in ((1, -1) if mirror else (1,)):
        cc = np.array(c, float) * np.array([sgn, 1, 1]); d = np.array(look, float) * np.array([sgn, 1, 1]); d /= np.linalg.norm(d)
        m.ball(cc, r, white, k=.004, rough=.15)
        m.ball(cc + d * r * .62, r * .74, iris, k=.004, rough=.12, glow=glow)
        side = np.cross(d, [0, 0, 1]); side /= np.linalg.norm(side) + 1e-9
        pc = cc + d * r * 1.0
        m.ball(pc + d * r * .16, (r * (.22 if slit else pr), r * .26, r * (.62 if slit else pr)), pupil, k=.003, rough=.1)
        hl = cc + d * r * 1.12 + np.array([0, 0, r * .42]) - side * r * .34
        m.ball(hl + d * r * .06, r * .2, '#ffffff', k=.002, glow=.9, rough=.1)


def inlay(m, c, r, col, glow=1., **kw):
    """something shining inside a hole that was cut before: the ball and its colour (colour alone is lost behind a cut)"""
    m.ball(c, r, col, glow=glow, k=.004, **kw); m.ball(c, np.array([r] * 3 if np.isscalar(r) else r) * 1.06, col, glow=glow, k=.012, op='paint', **kw)


def teeth(m, pts, r, col='#efe6cc', down=True, h=2.2):
    for p in pts:
        q = np.array(p, float)
        m.limb(q, q + np.array([0, -.2 * r, (-h if down else h) * r]), r, r * .15, col, k=.004, rough=.4)


def tuft(clay_src, n, size, cols, seed=0, zmin=None, up=.3, shape='leaf', spread=.5, where=None, off=.0):
    """leaves/fur/moss on the upward faces of a clay"""
    def f():
        c, nn, ar = surf(clay_src)
        ok = nn[:, 2] > up
        if zmin is not None: ok &= c[:, 2] > zmin
        if where is not None: ok &= where(c)
        c, nn, ar = c[ok], nn[ok], ar[ok]
        rng = np.random.default_rng(seed)
        i = rng.choice(len(c), n, p=ar / ar.sum())
        C = np.array([lin(rgb(x)) for x in cols])[rng.integers(0, len(cols), n)]
        return leaves('tuft', c[i] + nn[i] * off + rng.normal(size=(n, 3)) * size * .3, nn[i], size, C, seed, shape, spread)
    return f


def fur(clay_src, n, size, cols, seed=0, flow=(0, 1, -.6), where=None, spread=.35, wide=1.):
    """hair lying along `flow`"""
    def f():
        c, nn, ar = surf(clay_src)
        if where is not None:
            ok = where(c); c, nn, ar = c[ok], nn[ok], ar[ok]
        rng = np.random.default_rng(seed)
        i = rng.choice(len(c), n, p=ar / ar.sum()); P, N = c[i], nn[i]
        t = np.array(flow, float) - N * (N @ np.array(flow, float))[:, None] + N * .45 + rng.normal(size=(n, 3)) * spread
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        b = np.cross(t, N); b /= np.linalg.norm(b, axis=1, keepdims=True) + 1e-9
        s = size * rng.uniform(.6, 1.3, n)[:, None]
        V = np.stack([P - b * s * .16 * wide, P + t * s * .55 - b * s * .12 * wide, P + t * s, P + t * s * .55 + b * s * .12 * wide, P + b * s * .16 * wide], 1)
        C = np.array([lin(rgb(x)) for x in cols])[rng.integers(0, len(cols), n)]
        return add_mesh('fur', V.reshape(-1, 3), np.arange(n * 5).reshape(n, 5), np.repeat(C, 5, 0), .75, 0, 0, leaf_mat(), smooth=False)
    return f


def feathers(rows, sq=1.):
    """rows: list of (base point, direction, length, width, colour): long flat feathers"""
    def f():
        V, F, C = [], [], []
        for k, (p, d, L, w, col) in enumerate(rows):
            p, d = np.array(p, float), np.array(d, float); d /= np.linalg.norm(d)
            b = np.cross(d, [-.6, -.8, .1]); b /= np.linalg.norm(b) + 1e-9
            up = np.cross(b, d)
            t = np.array([0, .25, .6, .88, 1, .88, .6, .25]); sgn = np.array([0, 1, 1, 1, 0, -1, -1, -1]); ww = np.array([0, .7, 1, .7, 0, .7, 1, .7])
            q = p + d * (t * L)[:, None] + b * (sgn * ww * w)[:, None] - up * ((t ** 2) * L * .08)[:, None] + np.array([-.6, -.8, 0]) * .004 * k
            n = len(V) * 8; V.append(q); F.append(list(range(n, n + 8)))
            c = lin(rgb(col)); C.append(np.stack([c * (.7 + .5 * x) for x in t]))
        return add_mesh('feathers', np.vstack(V), F, np.clip(np.vstack(C), 0, 1), .6, 0, 0, leaf_mat(), smooth=False)
    return f


def membrane(pts, tri, col, col2=None, glow=0.):
    """flat webbing between bones"""
    def f():
        P = np.array(pts, float)
        C = np.tile(lin(rgb(col)), (len(P), 1))
        if col2 is not None:
            t = np.linspace(0, 1, len(P))[:, None]; C = C * (1 - t) + lin(rgb(col2)) * t
        o = add_mesh('web', P, [list(t) for t in tri], C, .7, glow, 0, leaf_mat(), smooth=False)
        return o
    return f


def recolour(S, base, tint, amount=1.):
    """the same creature in another colour: pixels of the base colour's hue move to the tint's, everything else stays"""
    def lab(c): return cv2.cvtColor(np.asarray(c, np.float32).reshape(1, 1, 3), cv2.COLOR_RGB2Lab)[0, 0]
    A, B = lab(rgb(base)), lab(rgb(tint))
    ca, cb = np.hypot(*A[1:]) + 1e-3, np.hypot(*B[1:])
    out = {}
    for k, p in S.items():
        L = cv2.cvtColor(np.clip(p.c[..., :3], 0, 1).astype(np.float32), cv2.COLOR_RGB2Lab)
        ab = L[..., 1:]; ch = np.linalg.norm(ab, axis=-1) + 1e-3
        cos = (ab @ (A[1:] / ca)) / ch
        w = np.clip((cos - .72) / .16, 0, 1) * np.clip((ch - 5) / 8, 0, 1) * amount
        g = np.clip(ch / ca, 0, 1.5)
        rat = np.clip((B[0] + 8) / (A[0] + 8), .42, 1.6)
        nl = L[..., 0] * (rat if rat <= 1 else 1) if rat <= 1 else 100 - (100 - L[..., 0]) * (1 / rat)
        new = np.dstack([nl, g[..., None] * B[1:]])
        M = L * (1 - w[..., None]) + new * w[..., None]
        c = np.clip(cv2.cvtColor(M.astype(np.float32), cv2.COLOR_Lab2RGB), 0, 1)
        out[k] = Picture(np.dstack([c, p.c[..., 3]]), p.n, p.g, p.ax, p.ay, p.s)
    return out


ARTS = {}


def art(base):
    """registers a builder; base = the main colour other enemies of the same art replace"""
    def d(f):
        ARTS[f.__name__.rstrip('_')] = (f, base)
        return f
    return d


def save(name, S, v, art):
    pack(f'mon-{name}', {k: Picture(p.c, p.n, p.g, p.ax, p.ay, p.s) for k, p in S.items()}, {art: {'views': {'battle': v}}}, q=88)


def main():
    """usage: art names (all when empty); --draft: half size, only a preview"""
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or [k for k, (f, _) in ARTS.items() if f.__module__ == '__main__']
    draft = '--draft' in sys.argv
    os.makedirs(CACHE, exist_ok=True)
    ims = []
    for n in names:
        t = time.time()
        f, base = ARTS[n]
        try:
            R = f()
            S, v = R.build(8 if draft else 14, .6 if draft else 1.)
        except Exception as e:
            import traceback; traceback.print_exc(); print('FAILED', n, e); continue
        if not draft:
            pickle.dump((S, v, base), open(f'{CACHE}/{n}.pkl', 'wb'))
            save(n, S, v, n)
        s = R.s * (.6 if draft else 1)
        k = 400 / max(s * max(R.size * 1.12, 1.), 1)
        im = preview(S, v, s, int(430 / k), int(430 / k), at=(int(215 / k), int(405 / k)))
        im = (np.clip(cv2.resize(im, (430, 430), interpolation=cv2.INTER_AREA), 0, 1) * 255).astype(np.uint8)
        cv2.putText(im, n, (6, 18), 0, .5, (255, 255, 255), 1)
        ims.append(im)
        print(n, len(v['parts']), 'parts', round(time.time() - t, 1), 's', flush=True)
    if ims:
        while len(ims) % min(4, len(ims)): ims.append(np.zeros_like(ims[0]))
        c = min(4, len(ims))
        g = np.vstack([np.hstack(ims[i:i + c]) for i in range(0, len(ims), c)])
        out = next((a[6:] for a in sys.argv if a.startswith('--out=')), '/tmp/mon.png')
        cv2.imwrite(out, g[..., ::-1])
