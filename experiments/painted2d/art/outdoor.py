"""outdoor atlas. python outdoor.py [name prefixes...]: renders only those again, the rest come from the cache."""
import os, pickle, re, sys, time
from props import *

CACHE = os.environ.get('PAINT_CACHE', '/tmp/paintcache')
F = ['#ff5a6a', '#ff8a4a', '#ffd84a', '#fff4e0', '#b080ff', '#6aa8ff', '#ff9ad0']
AMBER = ['#6a3c34', '#94582f', '#bc7e38', '#d6a24a', '#e8c878']
RUSSET = ['#54303a', '#804038', '#a85a3c', '#c67e4a', '#dcaa70']
OLIVE = ['#3c4a3c', '#5e6a40', '#868848', '#aca654', '#d0c47c']
FC = [['#e07880', '#f0b0a8'], ['#ecc45c', '#f4eed8'], ['#f4eee0', '#f0c8d4'], ['#ac90d8', '#8ca4dc'], ['#84a4e0', '#f0ecdc'], ['#e8a4bc', '#d8788c']]
LIST = {
    **{f'tree_{i}': (lambda i=i: oak(i, h=[1.35, 1.25, 1.45, 1.5, 1.5][i], w=[.8, .74, .72, .82, .7][i])) for i in range(5)},
    **{f'pine_{i}': (lambda i=i: pine(i, h=[2.5, 2.2, 2.7][i], w=[.62, .6, .58][i])) for i in range(3)},
    'bush_0': lambda: bush(0, berries='#e8403c'), 'bush_1': lambda: bush(1), 'bush_2': lambda: bush(2, berries='#7a5ae0'),
    'rock_0': lambda: rock(0), 'rock_1': lambda: rock(3, (.38, .3, .42)), 'rock_2': lambda: rock(6, (.44, .32, .28), S2),
    'boulder_0': lambda: rock(9, (.5, .42, .52), S1), 'boulder_1': lambda: rock(14, (.52, .4, .46), S2), 'rubble': rubble,
    'fence_h': lambda: fence('h'), 'fence_v': lambda: fence('v'), 'fence_post': lambda: fence('post'),
    'sign': sign, 'well': well, 'crate': crate, 'barrel': barrel, 'pot': pot, 'lamp': lamp, 'torch': torch, 'grave': grave, 'statue': statue,
    'counter': counter, 'chest': chest, 'chestOpen': lambda: chest(True), 'boat': boat, 'crystal': crystal, 'shrine': shrine, 'campfire': campfire, 'cart': cart,
    'log': log, 'stump': stump, 'lilypad': lilypad,
    **{f'tuft_{i}': (lambda i=i: tuft(i, n=[60, 44, 70, 54, 38, 80][i], h=[.24, .2, .29, .23, .17, .25][i], r=[.16, .13, .19, .18, .12, .23][i])) for i in range(6)},
**{f'flower_{i}': (lambda i=i: wildflowers(i, FC[i], [.17, .15, .14, .18, .16, .17][i], 11, .058, [.24, .27, .22, .28, .24, .27][i])) for i in range(6)},
    **{f'tuftdry_{i}': (lambda i=i: tuft(i + 20, [['#a07c40', '#b8924c', '#d0ae62', '#e6cc8a'], ['#98784a', '#b08c50', '#c8a864', '#e0c688'], ['#a88444', '#c0984a', '#d8b464', '#ecd490']][i], n=[60, 50, 70][i], h=[.25, .2, .29][i], r=[.16, .13, .19][i])) for i in range(3)},
    **{f'tuftmoor_{i}': (lambda i=i: tuft(i + 30, [['#66704e', '#7c8458', '#989868', '#b8b284'], ['#6c6a58', '#868064', '#a09874', '#bcb490'], ['#5e6c54', '#74805c', '#90966c', '#b0b088']][i], n=[60, 50, 70][i], h=[.26, .21, .3][i], r=[.16, .13, .19][i])) for i in range(3)},
    'flower_6': lambda: wildflowers(6, ['#f2ece0', '#ecc86c', '#e8a0a8'], .42, 30, .052, .27), 'flower_7': lambda: wildflowers(7, ['#a494d8', '#7c9cd4', '#f2ece0'], .44, 30, .050, .29),
    'deco_town_0': haystack, 'deco_town_1': signpost, 'deco_town_2': beehive, 'deco_town_3': laundry, 'deco_town_4': cartwheel, 'deco_town_5': birdbath, 'deco_town_6': scarecrow, 'deco_town_7': woodpile, 'deco_town_8': flowercart,
    **{f'reed_{i}': (lambda i=i: reed(i)) for i in range(3)},
    **{f'pebble_{i}': (lambda i=i: rock(30 + i, [(.12, .09, .07), (.09, .08, .06), (.14, .1, .08), (.1, .1, .05)][i], [S1, S2, '#a89880', S3][i], None, 5, 50)) for i in range(4)},
    **{f'fern_{i}': (lambda i=i: fern(i, L0=[.42, .36, .48][i])) for i in range(3)},
    'mushroom_0': lambda: shroom(0), 'mushroom_1': lambda: shroom(1, '#e8a04a', n=4, k=.85),
    # later chapters' trees and ground
    'deadtree_0': lambda: bare(0, '#54464a'), 'deadtree_1': lambda: bare(3, '#4c4048'), 'deadtree_2': lambda: bare(5, '#5a4a48'),
    'gnarl_0': lambda: bare(1, '#4a4450', moss=['#26302a', '#4c5c38', '#84904a']), 'gnarl_1': lambda: bare(4, '#4c4654', moss=['#2c2a38', '#5a5068', '#8a7a90']),
    'snowpine_0': lambda: pine(0, snow=True), 'snowpine_1': lambda: pine(1, h=2.2, snow=True), 'snowpine_2': lambda: pine(2, h=2.7, w=.58, snow=True),
    'palm_0': lambda: palm(0), 'palm_1': lambda: palm(1),
    'glasstree_0': lambda: oak(1, ['#35607e', '#5488a0', '#7aacb8', '#a4c8cc', '#d0dedc'], bark='#74808e', mix_=[(.3, ['#4c5c86', '#7080a8', '#949fc2', '#b8c0d6', '#d8dae4'])], contrast=.85),
    'glasstree_1': lambda: oak(2, ['#5c4a78', '#866a98', '#b08cae', '#d0b0bc', '#e8d8cc'], bark='#7e7488', mix_=[(.3, ['#7a5470', '#a87488', '#cc989c', '#e0bcb0', '#ecdccc'])], contrast=.85),
    'glasspine_0': lambda: pine(0, ['#2c5872', '#487e92', '#6ea4ac', '#9cc4c4', '#cadcd8']), 'glasspine_1': lambda: pine(1, ['#504a78', '#746a9c', '#9a8cb8', '#beb0cc', '#dcd2dc']),
    'goldtree_0': lambda: oak(0, AMBER, mix_=[(.30, RUSSET), (.22, OLIVE)]), 'goldtree_1': lambda: oak(3, RUSSET, mix_=[(.35, AMBER), (.12, OLIVE)]), 'goldtree_2': lambda: oak(4, OLIVE, mix_=[(.45, AMBER), (.12, RUSSET)]),
    'whitetree': lambda: oak(2, ['#68749a', '#929cba', '#b8bece', '#d2d4d8', '#e6e2d8'], bark='#b8b0b4', contrast=.9),
    'hedge': lambda: hedge(), 'blackrose': lambda: bush(3, ['#0c1c1c', '#1c3a30', '#2f5a40', '#5a8050', '#8aa868'], berries='#5a1a4a', w=.42),
    'drift': lambda: drift(), 'coral_0': lambda: coral(0), 'coral_1': lambda: coral(1),
    'vines': lambda: vines(),
}


def hedge():
    rng = np.random.default_rng(1)
    n = 5200
    f = rng.integers(0, 3, n)
    P = rng.uniform(-1, 1, (n, 3)) * np.array([.52, .36, .4]) + np.array([0, 0, .42])
    N = np.zeros((n, 3))
    P[f == 0, 2] = .84; N[f == 0, 2] = 1
    P[f == 1, 1] = -.36; N[f == 1, 1] = -1
    P[f == 2, 0] = np.sign(P[f == 2, 0]) * .52; N[f == 2, 0] = np.sign(P[f == 2, 0])
    P += rng.normal(size=P.shape) * .02
    return [leaves('l', P.astype(np.float32), N.astype(np.float32), .06, ramp(GREENS[3], P[:, 2] * .55 + (f == 0) * .28 + rng.normal(size=n) * .08), 1, 'leaf', .45), boxes('c', [((0, 0, .41), (.49, .33, .4), GREENS[3][0])])]


def drift():
    m = Clay()
    for x, y, r, z in ((0, 0, .42, .2), (-.3, .02, .28, .13), (.3, -.04, .3, .15), (.05, -.16, .3, .12)): m.ball((x, y, .0), (r, r * .75, z * 1.6), '#c4d4f0', k=.12, rough=.5)
    return [add_clay('d', m, 100, clay_mat('snow', noise=.03, bump=.2, sss=.1), bump=.01, bump_scale=6)]


def coral(s):
    rng = np.random.default_rng(s + 77)
    m = Clay(); c = ['#ff7a8a', '#ffa04a'][s]
    def g(p, d, L, r, k):
        q = p + d * L; m.limb(p, q, r, r * .8, mix(c, '#ffe8d0', .5 - k * .15), k=.02)
        if k: [g(q, (lambda e: e / np.linalg.norm(e))(d + np.array([math.cos(a), math.sin(a) * .6, .3]) * .75), L * .78, r * .75, k - 1) for a in rng.uniform(0, 6.28, 3)]
    for a in (0.5, 2.6, 4.7): g(np.array([math.cos(a) * .08, math.sin(a) * .06, 0]), np.array([math.cos(a) * .35, math.sin(a) * .2, .9]), .24, .05, 3)
    return [add_clay('c', m, 150)]


def vines():
    rng = np.random.default_rng(12)
    P = []
    for i in range(9):
        x = rng.uniform(-.42, .42); L = rng.uniform(.7, 1.3)
        for t in np.linspace(0, 1, 60): P.append((x + math.sin(t * 7 + i) * .05 + rng.normal() * .02, -.04 + rng.normal() * .02, 1.6 - t * L))
    P = np.array(P); N = np.tile([0, -1., .3], (len(P), 1))
    return [leaves('v', P.astype(np.float32), N.astype(np.float32), .1, ramp(GREENS[1], (P[:, 2] - .3) * .45 + rng.normal(size=len(P)) * .12 + .2), 2, 'leaf', .4)]


def picture(objs, s, samples=20):
    """renders; a first object called 'mound' is the ground under the subject, and fades out raggedly toward its rim"""
    p = render(objs, 'world', s, samples=samples)
    if not objs[0].name.startswith('mound'): return p
    q = render(objs[1:], 'world', s, samples=2)
    h, w = p.c.shape[:2]
    A = np.zeros((h, w), np.float32); dy, dx = round(p.ay - q.ay), round(p.ax - q.ax); a = q.c[..., 3]
    A[dy:dy + a.shape[0], dx:dx + a.shape[1]] = a[:h - dy, :w - dx]
    d = objs[0].dimensions
    yy, xx = np.mgrid[:h, :w].astype(np.float32)
    rr = np.hypot((xx - p.ax) / (d[0] / 2 * s), (p.ay - yy) / .75 / (d[1] / 2 * s))
    rr = rr + noise(h, w, 9, 3) * .06 + noise(h, w, 22, 4) * .07
    f = np.clip((.97 - rr) / .30, 0, 1); f = f * f * (3 - 2 * f)
    p.c[..., 3] = np.maximum(A, p.c[..., 3] * f)
    return p


def run(name, table, only=(), size=2048, kw=lambda n: {}, extra=None, q=90):
    os.makedirs(f'{CACHE}/{name}', exist_ok=True)
    S = {}
    for n, f in table.items():
        p = f'{CACHE}/{name}/{n}.pkl'
        if os.path.exists(p) and not any(n.startswith(o) for o in only):
            S[n] = pickle.load(open(p, 'rb'))
            continue
        t = time.time()
        reset(); light()
        o = dict(kw(n)); s = o.pop('s', 128); grow = o.pop('grow', 1); sm = o.pop('samples', 20); fade = o.pop('fade', 1)
        try:
            S[n] = trim(paint(picture(f(), s * grow, sm), seed=len(n), **o))
            S[n].s = s
            if fade != 1: S[n].c[..., 3] *= fade
        except Exception as e:
            print('FAILED', n, repr(e), flush=True); continue
        pickle.dump(S[n], open(p, 'wb'))
        print('made', n, S[n].c.shape, round(time.time() - t, 1), flush=True)
    pack(name, S, size=size, extra=extra, q=q)
    return S


TREES = 'tree|pine|bush|snowp|palm|glass|gold|white|hedge|blackr'


def KW(n):
    if n.startswith(('glasst', 'glassp')): return {**KW('tree'), 'fade': .88}
    if re.match(TREES, n): return {'stroke': 2.4, 'edge': .22, 'broken': .02, 'detail': .45, 'sat': 1.0, 'contrast': 1.0, 'temp': .06}
    if n.startswith('deco'): return {'stroke': 2.0, 'edge': .35, 'broken': .02, 'detail': .5, 'sat': 1.04, 'contrast': 1.02}
    if re.match('tuft|flower|reed|pebble|fern|mush|lily', n): return {'stroke': 1.8, 'detail': .55, 'edge': .16, 'broken': .03, 'sat': 1.02, 'contrast': 1.0}
    if re.match('rock|bould|rubb|grave|statue|shrine|well|drift', n): return {'broken': .018, 'stroke': 2.4, 'edge': .5}
    return {}


if __name__ == '__main__':
    S = run('outdoor', LIST, sys.argv[1:], kw=KW)
    big = {k: p for k, p in S.items() if p.c.shape[0] > 200}
    sheet(big, '/tmp/out_big.png', cols=9); sheet({k: p for k, p in S.items() if k not in big and (not sys.argv[1:] or any(k.startswith(o) for o in sys.argv[1:]))}, '/tmp/out_small.png', cols=10)
