"""Every enemy that shares an art gets its own recoloured atlas (and bosses their own size), from the cached renders."""
import json, sys, os, pickle, copy
from mon_lib import *
import monsters, monsters2, monsters3, monsters4

if __name__ == '__main__':
    for e in json.load(open(sys.argv[1])):
        i, a, tint, boss = e['id'], e['art'], e['tint'], e['boss']
        if i == a or not os.path.exists(f'{CACHE}/{a}.pkl') or i in ARTS: continue
        S, v, base = pickle.load(open(f'{CACHE}/{a}.pkl', 'rb')); v = copy.deepcopy(v)
        S = recolour(S, base, tint) if tint != base else S
        k = max(1., 2.2 / v['size']) if boss else 1.
        if k > 1:
            for p in v['parts']: p['px'] = round(p['px'] * k, 3); p['py'] = round(p['py'] * k, 3)
            for m in v.get('idle', []):
                if m['kind'] in 'xy': m['amp'] = round(m['amp'] * k, 3)
            v['size'] = round(v['size'] * k, 2)
            for p in S.values(): p.s = round(p.s / k, 2)
        for p in S.values(): p.c = p.c.copy()
        save(i, S, v, i)
        if '--cache' in sys.argv: pickle.dump((S, v, tint), open(f'/tmp/mons/{i}.pkl', 'wb'))
