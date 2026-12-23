"""Jointed figures: each part is modelled in place, rendered alone from the same camera, and joined at its pivot in the game."""
import math, numpy as np
from studio import *
from brush import *


def shoot(rig, view_name, parts, view='people', s=128, az=0., samples=16, idle=None, size=None, stroke=2.6, **paint_kw):
    """parts, listed BACK TO FRONT: (name, objs, parent, pivot (x,y,z), {bend=, ...}). az turns the figure about z (figures are modelled facing -y; az=+pi/2 or -pi/2 = side).
    -> (sprites {rig/view/part: Picture}, view json)"""
    e = math.radians(ELEV[view] if isinstance(view, str) else view)
    ca, sa = math.cos(az), math.sin(az)
    right = np.array([ca, -sa, 0]); toV = np.array([-sa * math.cos(e), -ca * math.cos(e), math.sin(e)]); up = np.cross(toV, right)
    S, J = {}, []
    for i, (n, objs, parent, piv, *o) in enumerate(parts):
        o = o[0] if o else {}
        key = f'{rig}/{view_name}/{n}'
        p = render(objs, view, s, az, samples)
        S[key] = trim(paint(p, stroke=stroke, seed=i, **paint_kw))
        piv = np.array(piv, float)
        J.append({'name': n, 'sprite': key, 'parent': parent, 'px': round(float(right @ piv), 3), 'py': round(float(-(up @ piv)), 3), **({'bend': 1} if o.get('bend') else {})})
    v = {'parts': J}
    if idle:
        v['idle'] = idle
    if size:
        v['size'] = size
    return S, v


def preview(S, v, s, W=420, H=420, bg=(.42, .5, .4), at=None):
    """the rest pose put together, as an image"""
    im = np.ones((H, W, 3), np.float32) * np.array(bg, np.float32)
    ox, oy = at or (W // 2, H - 40)
    for p in v['parts']:
        q = S[p['sprite']]; h, w = q.c.shape[:2]
        x, y = int(round(ox - q.ax)), int(round(oy - q.ay))
        x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
        if x1 <= x0 or y1 <= y0: continue
        c = q.c[y0 - y:y1 - y, x0 - x:x1 - x]
        im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - c[..., 3:]) + c[..., :3] * c[..., 3:]
    return im
