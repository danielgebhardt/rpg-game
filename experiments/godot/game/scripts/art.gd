extends Node
## The paper pictures: part lists (art.json), textures fetched when needed, and the meshes and materials made from them.

const U := 0.01 # one art unit in tiles
const ANIM := {"": 0, "breathe": 1, "squash": 2, "sway": 3, "tail": 4, "flap": 5, "float": 6, "look": 7, "spin": 8, "flicker": 9, "jaw": 10, "arm": 11}

var meta := {}
var _tex := {}
var _used := {}
var _mats := {}
var _meshes := {}
var _ui := {}
var clock := 0
var _clear: Shader
var paper_noise: ImageTexture
var card_shader: Shader = preload("res://shaders/card.gdshader")
var prop_shader: Shader = preload("res://shaders/prop.gdshader")

func start() -> void:
	var got := [false]
	Core.fetch_text("art.json", func(t: Variant) -> void:
		meta = JSON.parse_string(t)
		got[0] = true)
	while not got[0]:
		await get_tree().process_frame
	_make_noise()

func has(key: String) -> bool:
	return meta.has(key)

func ready_tex(key: String) -> bool:
	return _tex.has(key)

## Loads every picture in the list that isn't here yet.
func want(keys: Array, progress := Callable()) -> void:
	clock += 1
	var left := [0]
	var total := 0
	for k: String in keys:
		_used[k] = clock
		if _tex.has(k) or not meta.has(k):
			continue
		left[0] += 1
		total += 1
		_tex[k] = null
		Core.fetch_image("art/%s.webp?%s" % [k, meta[k].v], func(r: Variant) -> void:
			left[0] -= 1
			if r == null:
				_tex.erase(k)
				return
			var im := Image.create_from_data(r.w, r.h, false, Image.FORMAT_RGBA8, r.bytes)
			im.generate_mipmaps()
			_tex[k] = ImageTexture.create_from_image(im)
			if _mats.has(k):
				_mats[k].set_shader_parameter("tex", _tex[k]))
	while left[0] > 0:
		if progress.is_valid():
			progress.call(1.0 - float(left[0]) / total)
		await get_tree().process_frame
	# another caller may still be waiting for the same picture
	for k: String in keys:
		while _tex.has(k) and _tex[k] == null:
			await get_tree().process_frame

## Lets go of pictures no recent screen used, so a phone doesn't run out of memory.
func tidy(keep := 3) -> void:
	for k: String in _tex.keys():
		if k.begins_with("ui/") or _tex[k] == null:
			continue
		if _used.get(k, 0) < clock - keep:
			_tex.erase(k)
			_mats.erase(k)
			_meshes.erase(k)

func tex(key: String) -> Texture2D:
	return _tex.get(key)

func _make_noise() -> void:
	var n := FastNoiseLite.new()
	n.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	n.frequency = 0.09
	n.fractal_octaves = 4
	n.fractal_gain = 0.75
	n.seed = 4
	var im := n.get_seamless_image(256, 256)
	im.convert(Image.FORMAT_L8)
	im.generate_mipmaps()
	paper_noise = ImageTexture.create_from_image(im)

## One flat piece of card as a quad, relative to `origin` (art units).
func _quad(st: Array, m: Dictionary, p: Dictionary, origin: Vector2, z: float) -> void:
	var s: float = m.s
	var r: Array = p.rect
	var x0: float = (p.off[0] - origin.x) * U
	var y0: float = (origin.y - p.off[1]) * U
	var x1: float = x0 + r[2] / s * U
	var y1: float = y0 - r[3] / s * U
	var tw: float = m.tex[0]
	var th: float = m.tex[1]
	var u0: float = r[0] / tw
	var v0: float = r[1] / th
	var u1: float = (r[0] + r[2]) / tw
	var v1: float = (r[1] + r[3]) / th
	var piv := Vector2((p.pivot[0] - origin.x) * U, (origin.y - p.pivot[1]) * U)
	var c := Color(p.glow, ANIM.get(p.anim, 0) / 16.0, 0.0, 1.0)
	for q: Array in [[x0, y0, u0, v0], [x1, y0, u1, v0], [x1, y1, u1, v1], [x0, y0, u0, v0], [x1, y1, u1, v1], [x0, y1, u0, v1]]:
		st[0].append(Vector3(q[0], q[1], z))
		st[1].append(Vector2(q[2], q[3]))
		st[2].append(piv)
		st[3].append(c)

func _mesh(st: Array) -> ArrayMesh:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = st[0]
	a[Mesh.ARRAY_TEX_UV] = st[1]
	a[Mesh.ARRAY_TEX_UV2] = st[2]
	a[Mesh.ARRAY_COLOR] = st[3]
	var nor := PackedVector3Array()
	nor.resize(st[0].size())
	nor.fill(Vector3(0, 0, 1))
	a[Mesh.ARRAY_NORMAL] = nor
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return m

func _st() -> Array:
	return [PackedVector3Array(), PackedVector2Array(), PackedVector2Array(), PackedColorArray()]

## A whole prop as one mesh (its parts move in the shader), standing on y = 0.
func prop_mesh(key: String, skip: Array = [], only := "") -> ArrayMesh:
	var id := key + only + str(skip)
	if _meshes.has(key) and _meshes[key].has(id):
		return _meshes[key][id]
	var m: Dictionary = meta[key]
	var st := _st()
	var parts: Array = m.parts.duplicate()
	parts.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.z < b.z)
	for p: Dictionary in parts:
		if p.n in skip or (only != "" and p.n != only):
			continue
		_quad(st, m, p, Vector2(m.w / 2.0, m.ground), p.z)
	var mesh := _mesh(st)
	if not _meshes.has(key):
		_meshes[key] = {}
	_meshes[key][id] = mesh
	return mesh

func part_mesh(key: String, p: Dictionary) -> ArrayMesh:
	var id: String = "#" + p.n
	if _meshes.has(key) and _meshes[key].has(id):
		return _meshes[key][id]
	var st := _st()
	_quad(st, meta[key], p, Vector2(p.pivot[0], p.pivot[1]), 0.0)
	var mesh := _mesh(st)
	if not _meshes.has(key):
		_meshes[key] = {}
	_meshes[key][id] = mesh
	return mesh

func prop_mat(key: String) -> ShaderMaterial:
	if not _mats.has(key):
		var mt := ShaderMaterial.new()
		mt.shader = prop_shader
		mt.set_shader_parameter("tex", _tex.get(key))
		_mats[key] = mt
	return _mats[key]

## `clear`: takes no shadows itself (thin layers so close together would darken each other).
func card_mat(key: String, clear := false) -> ShaderMaterial:
	var mt := ShaderMaterial.new()
	if clear and _clear == null:
		_clear = Shader.new()
		_clear.code = card_shader.code.replace("alpha_to_coverage;", "alpha_to_coverage, shadows_disabled;")
	mt.shader = _clear if clear else card_shader
	mt.set_shader_parameter("tex", _tex.get(key))
	return mt

## A single part of a UI picture, straight (not premultiplied) and at `scale` of its size, for controls and nine-patches.
func ui(id: String, scale := 0.5, part := 0) -> Texture2D:
	var key := "%s@%s@%s" % [id, scale, part]
	if _ui.has(key):
		return _ui[key]
	var t: ImageTexture = _tex.get("ui/" + id)
	if t == null:
		return null
	var p: Dictionary = meta["ui/" + id].parts[part]
	var im := t.get_image()
	im.clear_mipmaps()
	im = im.get_region(Rect2i(p.rect[0], p.rect[1], p.rect[2], p.rect[3]))
	if scale != 1.0:
		im.resize(maxi(1, int(im.get_width() * scale)), maxi(1, int(im.get_height() * scale)), Image.INTERPOLATE_LANCZOS if scale > 0.5 else Image.INTERPOLATE_TRILINEAR)
	# undo the premultiplication
	var d := im.get_data()
	for i in range(0, d.size(), 4):
		var a := d[i + 3]
		if a > 0 and a < 255:
			d[i] = mini(255, d[i] * 255 / a)
			d[i + 1] = mini(255, d[i + 1] * 255 / a)
			d[i + 2] = mini(255, d[i + 2] * 255 / a)
	im = Image.create_from_data(im.get_width(), im.get_height(), false, Image.FORMAT_RGBA8, d)
	_ui[key] = ImageTexture.create_from_image(im)
	return _ui[key]
