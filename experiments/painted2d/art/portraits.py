"""Busts for the dialogue box: the same people, turned a little and lit like a portrait. python portraits.py [keys] ; 'pack' packs what is made"""
import sys, os, pickle, math
import numpy as np
from people import *
import people as pp

ORDER = ['kael', 'lyra', 'tobin', 'vex', 'elder', 'woman', 'guard', 'merchant', 'innkeep', 'man', 'girl', 'boy', 'oldwoman', 'oldman', 'sailor', 'priest', 'morvane', 'sable9',
         'marra9', 'ansa', 'brannoc', 'ravel', 'ansel', 'hesper', 'elianne', 'coachman', 'orla', 'king', 'scout', 'marine', 'morvane9', 'ghost']
TURN = {'kael': .42, 'lyra': .38, 'vex': .5, 'tobin': .3}


def bust(key):
    reset()
    bpy.context.scene.render.threads = int(os.environ.get('THREADS', '1'))
    F = pp.figure(key)
    for part in [p for p in F.parts if p.startswith('leg') or p == 'robe']:
        del F.parts[part]
    pp.HAIRM.update(noise=.13, noise_scale=26., bump=.4, bump_scale=60., streak=(1, 1, .13))
    pp.SKINM.update(noise=.015, sss=.2)
    obs = F.build(1.0)
    al = [o for L in obs.values() for o in L]
    az = TURN.get(key, .36)  # looking toward the right of the picture, where the words are
    light(key=2.9, warm=(1, .92, .78), sky=.85, skycol=(.86, .76, .92), rim=2.2, az=-az)
    s = 640 if not F.kid else 740
    ss = render(al, 9, s, az, 12)
    # cut at the chest, and let the cut melt away
    H, W = ss.c.shape[:2]
    top = (0.95 if not F.kid else .66) - (F.old * .10)
    zc = (HZ if not F.kid else HZ * 1 - .30)
    cy = int(ss.ay - zc * s * math.cos(math.radians(9)))
    y1 = min(H, int(cy + .47 * s))
    cx = int(ss.ax); half = int(.43 * s)
    x0, x1 = max(0, cx - half), min(W, cx + half)
    ss.c = ss.c[:y1, x0:x1]; ss.n = ss.n[:y1, x0:x1]; ss.g = ss.g[:y1, x0:x1]; ss.ax -= x0
    # crisp features under loose brushwork: the face keeps its detail, cloth and hair go broad
    raw = ss.c.copy()
    p = paint(ss, stroke=4.6, sat=1.04, contrast=1.07, edge=.30, broken=.035, temp=.03, detail=.22, seed=len(key))
    hh, ww = p.c.shape[:2]
    yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
    fx = ss.ax + .10 * s * math.sin(az) * 1.6; fy = cy + .02 * s
    k = np.clip(1.5 - np.sqrt(((xx - fx) / (.165 * s)) ** 2 + ((yy - fy) / (.125 * s)) ** 2), 0, 1)[..., None] * .62
    p.c[..., :3] = p.c[..., :3] * (1 - k) + raw[..., :3] * k
    fade = np.clip((hh - yy) / (.10 * s), 0, 1); side = np.clip(np.minimum(xx, ww - xx) / (.05 * s), 0, 1)
    low = np.clip((yy - (cy + .2 * s)) / (.1 * s), 0, 1)
    p.c[..., 3] *= fade * (side * low + 1 - low)
    k = 512 / hh
    p.c = cv2.resize(p.c, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    p.n = cv2.resize(p.n, (p.c.shape[1], p.c.shape[0]), interpolation=cv2.INTER_AREA); p.g = cv2.resize(p.g, (p.c.shape[1], p.c.shape[0]))
    p.ax *= k; p.ay = p.c.shape[0]; p.s = 512
    return p


if __name__ == '__main__':
    a = sys.argv[1:]
    if a != ['pack']:
        for k in a or ORDER:
            pickle.dump(bust(k), open(cache('portrait', k), 'wb')); print('bust', k, flush=True)
    S = {k: pickle.load(open(cache('portrait', k), 'rb')) for k in ORDER if os.path.exists(cache('portrait', k))}
    if a == ['pack']:
        pack('portraits', S, q=93)
    else:
        sheet({k: S[k] for k in (a or ORDER)}, '/tmp/port-new.png', cols=min(4, len(a or ORDER)), bg=(.12, .11, .2))
