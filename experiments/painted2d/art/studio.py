"""The studio: puts meshes into Blender, lights them, renders colour + normals + glow, and paints over the result.

render(objs, view, s) -> Picture(rgba, normal, glow, ax, ay, s)
Views: 'world' (camera down 48.6 deg, for scenery), 'people' (down 20 deg), 'battle' (down 8 deg).
"""
import bpy, os, math, tempfile
import numpy as np
import cv2
from dataclasses import dataclass
from mathutils import Matrix, Vector

ELEV = {'world': 48.59, 'people': 20, 'battle': 8, 'top': 90, 'flat': 0}
TMP = tempfile.mkdtemp(prefix='paint-')


@dataclass
class Picture:
    c: np.ndarray   # h,w,4 float, srgb straight alpha
    n: np.ndarray   # h,w,3 view-space normal
    g: np.ndarray   # h,w glow 0..1
    ax: float
    ay: float
    s: float


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'
    cy.samples = 24
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = .05
    cy.use_denoising = True
    cy.max_bounces = 4
    cy.diffuse_bounces = 2
    cy.glossy_bounces = 2
    cy.transparent_max_bounces = 12
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.threads_mode = 'FIXED'
    sc.render.threads = int(os.environ.get('THREADS', '2'))
    sc.render.use_persistent_data = False
    vl = sc.view_layers[0]
    vl.use_pass_normal = True
    vl.use_pass_emit = True
    vl.use_pass_diffuse_color = False
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (.62, .72, 1, 1)
    bg.inputs[1].default_value = .75
    return sc


_mats = {}


def clay_mat(name='clay', noise=.10, noise_scale=9., bump=.25, bump_scale=40., sss=0., spec=.35, streak=None):
    """vertex colour 'Col' with painterly variation, roughness from 'rgm' (rough, glow, metal)"""
    key = (name, noise, noise_scale, bump, bump_scale, sss, spec, streak)
    if key in _mats:
        try:
            _mats[key].name
            return _mats[key]
        except ReferenceError:
            pass
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    col = N.new('ShaderNodeAttribute'); col.attribute_name = 'Col'
    rgm = N.new('ShaderNodeAttribute'); rgm.attribute_name = 'rgm'
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(rgm.outputs['Vector'], sep.inputs[0])
    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping'); L.new(tc.outputs['Object'], mp.inputs[0])
    if streak:
        mp.inputs['Scale'].default_value = streak
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = noise_scale; nz.inputs['Detail'].default_value = 4
    L.new(mp.outputs[0], nz.inputs['Vector'])
    hsv = N.new('ShaderNodeHueSaturation')
    L.new(col.outputs['Color'], hsv.inputs['Color'])
    mr = N.new('ShaderNodeMapRange'); L.new(nz.outputs[0], mr.inputs[0])
    mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7
    mr.inputs[3].default_value = 1 - noise * 2; mr.inputs[4].default_value = 1 + noise * 2
    L.new(mr.outputs[0], hsv.inputs['Value'])
    mh = N.new('ShaderNodeMapRange'); L.new(nz.outputs[1], mh.inputs[0])
    mh.inputs[1].default_value = .3; mh.inputs[2].default_value = .7
    mh.inputs[3].default_value = .5 - noise * .2; mh.inputs[4].default_value = .5 + noise * .2
    L.new(mh.outputs[0], hsv.inputs['Hue'])
    L.new(hsv.outputs[0], p.inputs['Base Color'])
    L.new(sep.outputs[0], p.inputs['Roughness'])
    L.new(sep.outputs[2], p.inputs['Metallic'])
    L.new(col.outputs['Color'], p.inputs['Emission Color'])
    L.new(sep.outputs[1], p.inputs['Emission Strength'])
    if 'Specular IOR Level' in p.inputs:
        p.inputs['Specular IOR Level'].default_value = spec
    if sss:
        p.inputs['Subsurface Weight'].default_value = sss
        p.inputs['Subsurface Radius'].default_value = (.08, .03, .02)
    if bump:
        n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = bump_scale; n2.inputs['Detail'].default_value = 3
        L.new(mp.outputs[0], n2.inputs['Vector'])
        b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .03
        L.new(n2.outputs[0], b.inputs['Height'])
        L.new(b.outputs[0], p.inputs['Normal'])
    _mats[key] = m
    return m


def add_mesh(name, v, f, col, rough=.7, glow=0., metal=0., mat=None, smooth=True, fix=False):
    """v: Nx3, f: Mx3 (or list of polys), col: 3 or Nx3 (linear)"""
    me = bpy.data.meshes.new(name)
    v = np.asarray(v, np.float32)
    me.from_pydata([tuple(map(float, p)) for p in v] if len(v) < 5 else v.tolist(), [], f.tolist() if hasattr(f, 'tolist') else f)
    if fix:
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    n = len(v)
    c4 = np.ones((n, 4), np.float32); c4[:, :3] = col
    a = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', c4.ravel())
    r3 = np.zeros((n, 3), np.float32); r3[:, 0] = rough; r3[:, 1] = glow; r3[:, 2] = metal
    a = me.attributes.new('rgm', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', r3.ravel())
    if smooth:
        me.shade_smooth()
    me.materials.append(mat or clay_mat())
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def add_clay(name, clay, res=110, mat=None, **kw):
    v, f, c, r, g, m = clay.mesh(res, **kw)
    return add_mesh(name, v, f, c, r, g, m, mat)


def boxes(name, B, mat=None, bevel=.012, jitter=0., seed=0):
    """many boxes in one mesh. B: list of (centre, half, colour[, rotation euler][, dict(rough,glow,metal)])"""
    from sdf import _rot, rgb, lin
    rng = np.random.default_rng(seed)
    V, F, C, R = [], [], [], []
    cube = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], np.float32)
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    for i, b in enumerate(B):
        c, h, col = b[:3]
        e = next((x for x in b[3:] if isinstance(x, (tuple, list))), None)
        o = next((x for x in b[3:] if isinstance(x, dict)), {})
        p = cube * np.array(h, np.float32)
        if jitter:
            p = p + rng.normal(size=p.shape) * jitter * min(h)
        if e is not None:
            p = p @ _rot(e).T
        n = len(V) * 8
        V.append(p + np.array(c, np.float32))
        F += [tuple(n + j for j in q) for q in faces]
        C.append(np.tile(lin(rgb(col)), (8, 1)))
        R.append(np.tile([o.get('rough', .8), o.get('glow', 0), o.get('metal', 0)], (8, 1)))
    V, C, R = np.vstack(V), np.vstack(C), np.vstack(R)
    ob = add_mesh(name, V, F, C, R[:, 0], R[:, 1], R[:, 2], mat, smooth=False, fix=True)
    if bevel:
        md = ob.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 2; md.limit_method = 'ANGLE'
        md.harden_normals = False
    return ob


def leaves(name, P, Nrm, size, cols, seed=0, shape='leaf', spread=.5, mat=None, squash=1.):
    """a card per point: P Nx3, Nrm Nx3 (outward), cols: Nx3 linear"""
    rng = np.random.default_rng(seed)
    N = len(P)
    size = np.broadcast_to(size, (N,)).astype(np.float32) * rng.uniform(.7, 1.3, N).astype(np.float32)
    up = Nrm + rng.normal(size=(N, 3)) * spread
    up /= np.linalg.norm(up, axis=1, keepdims=True) + 1e-9
    t = np.cross(up, rng.normal(size=(N, 3))); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    b = np.cross(up, t)
    if shape == 'leaf':
        q = np.array([[-.5, 0, 0], [-.15, .3, .06], [.25, .24, .04], [.6, 0, -.05], [.25, -.24, .04], [-.15, -.3, .06]])
    elif shape == 'blade':
        q = np.array([[-.05, 0, 0], [0, .07, 0], [1, 0, 0], [0, -.07, 0]])
    elif shape == 'needle':
        q = np.array([[-.5, .05, 0], [.6, 0, 0], [-.5, -.05, 0]])
    else:  # petal
        q = np.array([[0, 0, 0], [.3, .28, .1], [.75, .2, .15], [.85, 0, .12], [.75, -.2, .15], [.3, -.28, .1]])
    K = len(q)
    V = P[:, None] + size[:, None, None] * (q[None, :, :1] * t[:, None] + q[None, :, 1:2] * b[:, None] * squash + q[None, :, 2:] * up[:, None])
    F = np.arange(N * K).reshape(N, K)
    C = np.repeat(np.asarray(cols, np.float32), K, 0)
    return add_mesh(name, V.reshape(-1, 3), F, C, .75, 0, 0, mat or leaf_mat(), smooth=False)


def leaf_mat():
    if 'leaf' in _mats:
        try:
            _mats['leaf'].name; return _mats['leaf']
        except ReferenceError:
            pass
    m = bpy.data.materials.new('leaf'); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links
    p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    col = N.new('ShaderNodeAttribute'); col.attribute_name = 'Col'
    L.new(col.outputs['Color'], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .6
    tr = N.new('ShaderNodeBsdfTranslucent'); L.new(col.outputs['Color'], tr.inputs[0])
    mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .35
    L.new(p.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])
    _mats['leaf'] = m
    return m


def light(key=2.6, warm=(1, .93, .8), sky=.75, skycol=(.62, .72, 1), rim=1.0, elev='world', az=0.):
    """key from the upper left front, cool sky, a soft rim from behind right"""
    sc = bpy.context.scene
    for o in [o for o in sc.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    bg = sc.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*skycol, 1); bg.inputs[1].default_value = sky

    def sun(d, e, c, ang):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = c; l.angle = math.radians(ang)
        o = bpy.data.objects.new('s', l); sc.collection.objects.link(o)
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector(d).to_track_quat('-Z', 'Y')
    R = Matrix.Rotation(az, 3, 'Z')
    sun(R @ Vector((.62, .55, -1.05)), key, warm, 12)
    if rim:
        sun(R @ Vector((-.7, -1.0, -.55)), rim, (.8, .88, 1), 20)


def _exr(path):
    import OpenEXR
    with OpenEXR.File(path, separate_channels=True) as f:
        ch = {}
        for p in f.parts:
            for k, c in p.channels.items():
                ch[k] = np.array(c.pixels, np.float32)
    return ch


def render(objs, view='world', s=128, az=0., samples=24, pad=6, ss=1.0, hide=None):
    """Orthographic picture of objs alone. az = turn the subject about z (radians). The origin is the anchor."""
    sc = bpy.context.scene
    objs = list(objs)
    for o in sc.objects:
        if o.type == 'MESH':
            o.hide_render = o not in objs
    e = math.radians(ELEV[view] if isinstance(view, str) else view)
    # camera basis: right, up, toward the viewer
    ca, sa = math.cos(az), math.sin(az)
    toV = Vector((-sa * -1 * 0 + math.sin(-az) * math.cos(e), -math.cos(az) * math.cos(e), math.sin(e)))
    right = Vector((ca, -sa, 0))
    up = toV.cross(right)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    lo = [1e9, 1e9]; hi = [-1e9, -1e9]
    for o in objs:
        ev = o.evaluated_get(dg)
        n = len(ev.data.vertices)
        co = np.empty(n * 3, np.float32); ev.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        M = np.array(o.matrix_world); co = co @ M[:3, :3].T + M[:3, 3]
        x = co @ np.array(right); y = co @ np.array(up)
        lo = [min(lo[0], x.min()), min(lo[1], y.min())]; hi = [max(hi[0], x.max()), max(hi[1], y.max())]
    S = s * ss
    # snap the frame to whole pixels round the origin
    x0, x1 = math.floor(lo[0] * S) - pad, math.ceil(hi[0] * S) + pad
    y0, y1 = math.floor(lo[1] * S) - pad, math.ceil(hi[1] * S) + pad
    W, H = x1 - x0, y1 - y0
    cam = bpy.data.objects.get('cam')
    if not cam:
        cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'
        cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.ortho_scale = max(W, H) / S
    cam.data.clip_end = 500
    ctr = right * ((x0 + x1) / 2 / S) + up * ((y0 + y1) / 2 / S) + toV * 100
    cam.matrix_world = Matrix(((right.x, up.x, toV.x, ctr.x), (right.y, up.y, toV.y, ctr.y), (right.z, up.z, toV.z, ctr.z), (0, 0, 0, 1)))
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
    sc.cycles.samples = samples
    im = sc.render.image_settings
    try:
        im.media_type = 'MULTI_LAYER_IMAGE'
    except Exception:
        pass
    im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'
    p = f'{TMP}/r{os.getpid()}.exr'
    sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    ch = _exr(p)
    g = lambda pas, c: next((v for k, v in ch.items() if k.endswith(f'{pas}.{c}')), None)
    A = np.clip(g('Combined', 'A'), 0, 1)
    rgbv = np.stack([g('Combined', c) for c in 'RGB'], -1) / np.maximum(A, 1e-3)[..., None]
    c = np.clip(rgbv, 0, 1)
    c = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
    Nw = np.stack([g('Normal', k) for k in 'XYZ'], -1)
    B = np.array([right, up, toV], np.float32)
    n = Nw @ B.T
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6
    flip = n[..., 2] < 0
    n[flip] *= -1
    E = np.max([g('Emission', k) if g('Emission', k) is not None else np.zeros_like(A) for k in 'RGB'], 0)
    return Picture(np.dstack([c, A]).astype(np.float32), n.astype(np.float32), np.clip(E, 0, 1).astype(np.float32), -x0, y1, S)
