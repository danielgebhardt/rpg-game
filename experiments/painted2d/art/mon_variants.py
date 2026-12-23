"""Every enemy that shares an art gets its own recoloured atlas (and bosses their own size), from the cached renders."""
import json, sys, os, pickle, copy
from mon_lib import *
import monsters, monsters2, monsters3, monsters4, monsters5, monsters6, monsters7, monsters8
from kits import KITS

TINT = {'cinderhound': 0x9a4a3a, 'legionhound': 0x8a4a58, 'slagbat': 0xa03a28}  # calmer than the tint made for pixels
SIZE = {'bogtoad': 1.6, 'mudtoad': 1.5, 'cindertoad': 1.7}


def add_kit(i, a, S, v):
    """builds the extra parts of `i` and hangs them on the body of `a`"""
    B = ARTS[a][0](); R = Rig(i, B.size, B.s, B.az, stroke=B.stroke); R.K = B.K; R.id = i; R.after = {}
    KITS[i](R); s, w = R.build(14)
    for p in w['parts']:
        n = R.after[p['name']]; at = next((j + 1 for j, q in enumerate(v['parts']) if q['name'] == n), len(v['parts']))
        v['parts'].insert(at, p)
    S.update(s); v.setdefault('idle', []); v['idle'] += w.get('idle') or []
    return S, v

if __name__ == '__main__':
    # usage: mon_variants.py enemies.json [ids...] [--out=sheet.png]
    only = [a for a in sys.argv[2:] if not a.startswith('-')]; ims = []
    for e in json.load(open(sys.argv[1])):
        i, a, tint, boss = e['id'], e['art'], e['tint'], e['boss']
        if i == a or not os.path.exists(f'{CACHE}/{a}.pkl') or i in ARTS or (only and i not in only): continue
        tint = TINT.get(i, tint)
        S, v, base = pickle.load(open(f'{CACHE}/{a}.pkl', 'rb')); v = copy.deepcopy(v)
        S = recolour(S, base, tint) if tint != base else S
        if i in KITS:
            try: S, v = add_kit(i, a, S, v)
            except Exception as x: import traceback; traceback.print_exc(); print('FAILED', i, x)
        s0 = next(iter(S.values())).s; z = 400 / (s0 * max(v['size'] * 1.12, 1.))
        im = preview(S, v, s0, int(430 / z), int(430 / z), at=(int(215 / z), int(405 / z))); im = (np.clip(cv2.resize(im, (300, 300), interpolation=cv2.INTER_AREA), 0, 1) * 255).astype(np.uint8); cv2.putText(im, i, (6, 18), 0, .5, (255, 255, 255), 1); ims.append(im)
        k = max(1., 2.6 / v['size']) if boss else SIZE.get(i, v['size']) / v['size']
        if k != 1:
            for p in v['parts']: p['px'] = round(p['px'] * k, 3); p['py'] = round(p['py'] * k, 3)
            for m in v.get('idle', []):
                if m['kind'] in 'xy': m['amp'] = round(m['amp'] * k, 3)
            v['size'] = round(v['size'] * k, 2)
            for p in S.values(): p.s = round(p.s / k, 2)
        for p in S.values(): p.c = p.c.copy()
        save(i, S, v, i)
        if '--cache' in sys.argv: pickle.dump((S, v, tint), open(f'/tmp/mons/{i}.pkl', 'wb'))
        print(i, len(v['parts']), 'parts', flush=True)
    out = next((a[6:] for a in sys.argv if a.startswith('--out=')), None)
    if out and ims:
        while len(ims) % 6: ims.append(np.zeros_like(ims[0]))
        cv2.imwrite(out, np.vstack([np.hstack(ims[j:j + 6]) for j in range(0, len(ims), 6)])[..., ::-1])
