"""outdoor atlas. python outdoor.py [name prefixes...]: renders only those again, the rest come from the cache."""
import os, pickle, sys, time
from props import *

CACHE = os.environ.get('PAINT_CACHE', '/tmp/paintcache')
F = ['#ff5a6a', '#ff8a4a', '#ffd84a', '#fff4e0', '#b080ff', '#6aa8ff', '#ff9ad0']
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
    **{f'tuft_{i}': (lambda i=i: tuft(i, n=[46, 34, 56, 40, 28, 60][i], h=[.3, .24, .36, .28, .2, .32][i], r=[.13, .11, .16, .15, .1, .19][i])) for i in range(6)},
    **{f'flower_{i}': (lambda i=i: tuft(i + 10, n=22, h=[.26, .3, .24, .32, .26, .3][i], r=.13, flowers=([[F[0], F[1]], [F[2], F[3]], [F[3], F[6]], [F[4], F[5]], [F[5], F[3]], [F[6], F[0]]][i], 7, .062))) for i in range(6)},
    **{f'reed_{i}': (lambda i=i: reed(i)) for i in range(3)},
    **{f'pebble_{i}': (lambda i=i: rock(30 + i, [(.12, .09, .07), (.09, .08, .06), (.14, .1, .08), (.1, .1, .05)][i], [S1, S2, '#a89880', S3][i], None, 5, 50)) for i in range(4)},
    **{f'fern_{i}': (lambda i=i: fern(i, L0=[.42, .36, .48][i])) for i in range(3)},
    'mushroom_0': lambda: shroom(0), 'mushroom_1': lambda: shroom(1, '#e8a04a', n=4, k=.85),
    # later chapters' trees and ground
    'deadtree_0': lambda: bare(0, '#54464a'), 'deadtree_1': lambda: bare(3, '#4c4048'), 'deadtree_2': lambda: bare(5, '#5a4a48'),
    'gnarl_0': lambda: bare(1, '#4a4450', moss=['#26302a', '#4c5c38', '#84904a']), 'gnarl_1': lambda: bare(4, '#4c4654', moss=['#2c2a38', '#5a5068', '#8a7a90']),
    'snowpine_0': lambda: pine(0, snow=True), 'snowpine_1': lambda: pine(1, h=2.2, snow=True), 'snowpine_2': lambda: pine(2, h=2.7, w=.58, snow=True),
    'palm_0': lambda: palm(0), 'palm_1': lambda: palm(1),
    'glasstree_0': lambda: oak(1, ['#1a3c6a', '#3a86b0', '#70d0d8', '#c0f4e8', '#fff0fa'], bark='#6a7088'), 'glasstree_1': lambda: oak(2, ['#4a2a6a', '#9a5aa8', '#f08ab0', '#ffc8b8', '#fff6d8'], bark='#7a6880'),
    'glasspine_0': lambda: pine(0, ['#123a5a', '#2a7a98', '#60c8c8', '#b8f4e0', '#ffffff']), 'glasspine_1': lambda: pine(1, ['#3a2a68', '#7a58b0', '#c890e0', '#f8c8ec', '#ffffff']),
    'goldtree_0': lambda: oak(0, ['#5a2418', '#b04a1c', '#e88a28', '#ffc850', '#fff0a0']), 'goldtree_1': lambda: oak(3, ['#4a1c20', '#9a3020', '#d85a28', '#f89a3c', '#ffe088']), 'goldtree_2': lambda: oak(4, ['#5a3a14', '#a87820', '#e0b030', '#fce060', '#fff8b8']),
    'whitetree': lambda: oak(2, ['#6a78a8', '#a8b4d8', '#e0e4f4', '#ffffff', '#fffaf0'], bark='#c8c0c8'),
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
        o = dict(kw(n)); s = o.pop('s', 128); grow = o.pop('grow', 1); sm = o.pop('samples', 20)
        try:
            S[n] = trim(paint(render(f(), 'world', s * grow, samples=sm), seed=len(n), **o))
            S[n].s = s
        except Exception as e:
            print('FAILED', n, repr(e), flush=True); continue
        pickle.dump(S[n], open(p, 'wb'))
        print('made', n, S[n].c.shape, round(time.time() - t, 1), flush=True)
    pack(name, S, size=size, extra=extra, q=q)
    return S


if __name__ == '__main__':
    S = run('outdoor', LIST, sys.argv[1:], kw=lambda n: {'stroke': 2.2, 'detail': .5} if re.match('tuft|flower|reed|pebble|fern|mush|lily', n) else {'broken': .018, 'stroke': 2.4, 'edge': .5} if re.match('rock|bould|rubb|grave|statue|shrine|well|drift', n) else {}) if (re := __import__('re')) else 0
    big = {k: p for k, p in S.items() if p.c.shape[0] > 200}
    sheet(big, '/tmp/out_big.png', cols=9); sheet({k: p for k, p in S.items() if k not in big and (not sys.argv[1:] or any(k.startswith(o) for o in sys.argv[1:]))}, '/tmp/out_small.png', cols=10)
