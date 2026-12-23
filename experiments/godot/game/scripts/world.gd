class_name WorldView
extends Node3D
## A map as a pop-up book spread: paper ground, folded houses, cards for trees, and the paper people walking on it.

const TILT := 45.0
var map := {}
var ground: MeshInstance3D
var ground_mat: ShaderMaterial
var cam := Camera3D.new()
var sun := DirectionalLight3D.new()
var env := Environment.new()
var walkers := {} # key -> {p: Puppet, x, y, ...}
var props_root := Node3D.new()
var tiles := {} # "x,y" -> nodes that stand on this tile (single props that may change)
var lamps: Array[OmniLight3D] = []
var lantern: OmniLight3D
var marker: MeshInstance3D
var focus := Vector3.ZERO
var focus_vel := Vector3.ZERO
var shake := 0.0
var zoom := 1.0
var wave := 0.0
var time := 0.0
var labels: Array = []
var arrows: Array = []
var char_scale := 1.0
var smoke: Array = []
var motes: GPUParticles3D
var clouds: Array = []

func _ready() -> void:
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	env.background_mode = Environment.BG_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.glow_enabled = true
	env.glow_intensity = 0.7
	env.glow_bloom = 0.06
	env.glow_hdr_threshold = 0.95
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 42.0
	sun.shadow_bias = 0.04
	sun.shadow_normal_bias = 0.6
	sun.shadow_blur = 1.4
	sun.shadow_opacity = 0.82
	add_child(sun)
	add_child(cam)
	cam.near = 6.0
	cam.far = 90.0
	add_child(props_root)
	marker = MeshInstance3D.new()
	marker.rotation_degrees.x = -90
	marker.visible = false
	add_child(marker)

## Every picture this map needs.
func needs(m: Dictionary, terrain: Dictionary) -> Array:
	var k := {}
	for p: Dictionary in terrain.props:
		if p.id != "_smoke":
			k["props/" + p.id] = true
	for c: Dictionary in m.chests:
		k["props/chest"] = true
		k["props/chestOpen"] = true
	for n: Dictionary in m.npcs:
		k[look_key(n)] = true
	for w: Dictionary in m.walkers:
		if w.k != "ship":
			k["chars/" + w.look] = true
			k["chars/" + w.look + "_back"] = true
	if m.get("ship") != null:
		k["props/ship"] = true
	for o: String in ["sign", "leverDown", "candleLit", "biglampLit", "mirrorLit", "bellowsLit", "pedestal"]:
		for g: String in m.obj:
			if g == o.replace("Lit", "Out") or g == o.replace("Down", "") or g == o.replace("Lit", "") or (o == "pedestal" and g == "crystal"):
				k["props/" + o] = true
				break
	return k.keys()

const TWINS := {"man": ["man", "man2", "man3", "man4"], "woman": ["woman", "woman2", "woman3", "woman4"], "boy": ["boy", "boy2"], "girl": ["girl", "girl2"]}
static func look_key(n: Dictionary) -> String:
	if n.get("mon", "") != "" and n.get("mon") != null:
		return "monsters/" + n.mon
	var l: String = n.look
	if l.begins_with("mon:"):
		return "monsters/" + l.substr(4)
	if n.get("id", "") == "reeve":
		return "chars/elder2"
	if TWINS.has(l) and n.has("id"):
		var a: Array = TWINS[l]
		return "chars/" + a[absi(hash(n.id)) % a.size()]
	return "chars/" + l

func build(m: Dictionary, tr: Dictionary) -> void:
	map = m
	for c in props_root.get_children():
		c.queue_free()
	for w: Dictionary in walkers.values():
		w.p.queue_free()
	walkers.clear()
	tiles.clear()
	lamps.clear()
	labels.clear()
	arrows.clear()
	smoke.clear()
	lantern = null
	motes = null
	clouds.clear()
	if ground:
		ground.queue_free()
	char_scale = 0.72 if m.kind == "world" else 1.0
	_ground(tr)
	_props(tr.props)
	for c: Dictionary in m.chests:
		_single("chestOpen" if c.open else "chest", c.x, c.y)
	for n: Dictionary in m.npcs:
		_add_npc(n)
	for w: Dictionary in m.walkers:
		_add_walker(w)
	if m.get("ship") != null and not walkers.has("ship"):
		_add_walker({"k": "ship", "look": "ship", "x": m.ship.x, "y": m.ship.y, "dir": "right", "visible": true})
	_exits()
	_mood()
	if m.kind == "world" and not m.night:
		_clouds()
	marker.visible = false
	marker.mesh = QuadMesh.new()
	marker.mesh.size = Vector2(0.95, 0.6)
	var mm := StandardMaterial3D.new()
	mm.albedo_texture = Art.ui("marker", 1.0)
	mm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mm.albedo_color = Color(1, 0.95, 0.75)
	marker.material_override = mm
	focus = _leader_pos()
	focus_vel = Vector3.ZERO
	wave = 0.0
	zoom = 1.0
	_place_cam()

func _ground(tr: Dictionary) -> void:
	ground = MeshInstance3D.new()
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = tr.pos
	a[Mesh.ARRAY_NORMAL] = tr.nor
	a[Mesh.ARRAY_COLOR] = tr.col
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	ground.mesh = mesh
	ground_mat = ShaderMaterial.new()
	ground_mat.shader = preload("res://shaders/ground.gdshader")
	ground_mat.set_shader_parameter("noise", Art.paper_noise)
	ground.material_override = ground_mat
	props_root.add_child(ground)
	if tr.water != "":
		var w := MeshInstance3D.new()
		var q := PlaneMesh.new()
		q.size = Vector2(map.w + 60, map.h + 60)
		w.mesh = q
		w.position = Vector3(map.w / 2.0, -0.3, map.h / 2.0)
		var wm := ShaderMaterial.new()
		wm.shader = preload("res://shaders/water.gdshader")
		wm.set_shader_parameter("noise", Art.paper_noise)
		if tr.water == "lava":
			wm.set_shader_parameter("deep", Color(0.78, 0.22, 0.08))
			wm.set_shader_parameter("pale", Color(1.0, 0.72, 0.25))
			wm.set_shader_parameter("glow", 0.9)
		w.material_override = wm
		w.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		props_root.add_child(w)
	elif map.kind == "interior":
		# the room stands on the reader's desk
		var d := MeshInstance3D.new()
		var p := PlaneMesh.new()
		p.size = Vector2(80, 80)
		d.mesh = p
		d.position = Vector3(map.w / 2.0, -0.45, map.h / 2.0)
		var dm := ShaderMaterial.new()
		dm.shader = preload("res://shaders/desk.gdshader")
		dm.set_shader_parameter("noise", Art.paper_noise)
		d.material_override = dm
		props_root.add_child(d)

const LIGHTS := {"lamp": [Color(1.0, 0.72, 0.36), 1.35, 4.2], "torch": [Color(1.0, 0.62, 0.28), 0.9, 4.8], "campfire": [Color(1.0, 0.58, 0.24), 0.5, 6.0], "crystal": [Color(1.0, 0.7, 0.3), 0.8, 5.5], "candleLit": [Color(1.0, 0.75, 0.4), 0.8, 3.6], "biglampLit": [Color(1.0, 0.8, 0.5), 1.5, 6.0], "glowcap": [Color(0.35, 0.95, 0.85), 0.35, 2.6], "furnace": [Color(1.0, 0.45, 0.2), 0.6, 4.5], "hearth": [Color(1.0, 0.6, 0.3), 0.5, 4.5], "ore": [Color(0.5, 0.8, 1.0), 0.4, 2.4], "win": [Color(1.0, 0.75, 0.4), 0.6, 2.2], "winTall": [Color(1.0, 0.75, 0.4), 0.6, 2.4], "mirrorLit": [Color(0.8, 0.95, 1.0), 0.8, 3.5], "bellowsLit": [Color(1.0, 0.6, 0.3), 0.6, 3.5]}
const FLAT := ["rails", "railsH"]
const LOW := ["tuft1", "tuft2", "tuft3", "flower1", "flower2", "flower3", "flower4", "pebbles", "moss", "shellbit", "toadstool", "cinder", "ashbone", "bonepile", "waxstub", "inkblot", "valeleaf", "leafpile", "snowtuft", "moortuft", "glassshard", "rails", "railsH", "win", "winTall", "door"]

func _xf(p: Dictionary) -> Transform3D:
	var s: float = p.get("s", 1.0)
	var b := Basis.from_scale(Vector3(-s if p.get("flip", false) else s, s, s))
	if p.id in FLAT:
		b = Basis.from_euler(Vector3(-PI / 2, 0, 0)) * b
	return Transform3D(b, Vector3(p.x, p.get("y", 0.0) + (0.05 if p.id in FLAT else 0.02), p.z))

func _props(list: Array) -> void:
	# scenery that never changes goes into one draw per picture; anything on a tile that may change stands alone
	var may := {}
	for g: Dictionary in map.get("gates", []):
		may["%d,%d" % [g.x, g.y]] = true
	var groups := {}
	for p: Dictionary in list:
		if p.id == "_smoke":
			smoke.append(Vector3(p.x, p.y, p.z))
			continue
		var changes: bool = p.has("cx") and (p.id in CHANGING or may.has("%d,%d" % [p.cx, p.cy]))
		if changes:
			_single(p.id, p.cx, p.cy, p)
		else:
			if not groups.has(p.id):
				groups[p.id] = []
			groups[p.id].append(p)
		_lamp(p.id, Vector3(p.x, p.get("y", 0.0), p.z))
	for id: String in groups:
		var key := "props/" + id
		if not Art.meta.has(key):
			continue
		var l: Array = groups[id]
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = Art.prop_mesh(key)
		mm.instance_count = l.size()
		for i in l.size():
			mm.set_instance_transform(i, _xf(l[i]))
		var mi := MultiMeshInstance3D.new()
		mi.multimesh = mm
		mi.material_override = _prop_mat(id)
		if id in LOW and not id == "door":
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		props_root.add_child(mi)
	for s: Vector3 in smoke:
		_puffs(s)

const CHANGING := ["crystal", "lever", "candleOut", "biglamp", "bellows", "mirror", "furnaceCold", "sluice", "portcullis", "rubble", "gloom", "boulder", "pedestal", "furnace", "hedge", "vines", "chainheap", "leverDown", "candleLit", "biglampLit", "bellowsLit", "mirrorLit"]

func _prop_mat(id: String) -> ShaderMaterial:
	var mt := Art.prop_mat("props/" + id)
	mt.set_shader_parameter("tall", 0.0 if Art.meta["props/" + id].ground < 135 or id in LOW or id in FLAT or map.kind == "world" or map.kind == "interior" else 1.0)
	return mt

func _single(id: String, x: float, y: float, p := {}) -> void:
	var k := "%d,%d" % [x, y]
	if tiles.has(k):
		for n: Node in tiles[k]:
			n.queue_free()
	tiles[k] = []
	if id == "" or not Art.meta.has("props/" + id):
		return
	var mi := MeshInstance3D.new()
	mi.mesh = Art.prop_mesh("props/" + id)
	mi.material_override = _prop_mat(id)
	var q := p.duplicate()
	q.id = id
	if not q.has("x"):
		q.x = x + 0.5
		q.z = y + 0.78
	mi.transform = _xf(q)
	mi.custom_aabb = AABB(Vector3(-2, 0, -2), Vector3(4, 4, 4))
	props_root.add_child(mi)
	tiles[k].append(mi)

func _lamp(id: String, at: Vector3) -> void:
	if not LIGHTS.has(id):
		return
	var d: Array = LIGHTS[id]
	var strong: bool = map.dark or map.night
	if (id == "win" or id == "winTall") and not map.night:
		return
	if id == "glowcap" and not map.dark:
		return
	var l := OmniLight3D.new()
	l.light_color = d[0]
	l.omni_range = d[2] * (1.25 if strong else 0.8)
	l.light_energy = 1.3 if strong else 0.45
	l.omni_attenuation = 1.3
	l.position = at + Vector3(0, d[1] + 0.35, 0.35)
	l.set_meta("e", l.light_energy)
	l.visible = false
	props_root.add_child(l)
	lamps.append(l)

## Clouds that are only seen by the shadows they draw across the land.
func _clouds() -> void:
	var mt := StandardMaterial3D.new()
	mt.albedo_texture = Art.ui("puff", 1.0)
	mt.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	mt.cull_mode = BaseMaterial3D.CULL_DISABLED
	for i in 4:
		var c := Node3D.new()
		for k in 4:
			var q := MeshInstance3D.new()
			var p := PlaneMesh.new()
			p.size = Vector2(1.8 + k % 2, 1.4 + (k % 3) * 0.4)
			q.mesh = p
			q.material_override = mt
			q.position = Vector3(k * 1.0 - 1.5, 0, (k % 2) * 0.5)
			q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
			c.add_child(q)
		props_root.add_child(c)
		clouds.append([c, Vector2(i * 6.5, i * 5.3 + (i % 2) * 7.0)])

func _puffs(at: Vector3) -> void:
	var g := GPUParticles3D.new()
	g.amount = 7
	g.lifetime = 4.5
	g.preprocess = 4.0
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3(0.35, 1, 0)
	pm.spread = 8
	pm.initial_velocity_min = 0.25
	pm.initial_velocity_max = 0.4
	pm.gravity = Vector3(0.05, 0.02, 0)
	pm.angle_min = 0
	pm.angle_max = 360
	pm.angular_velocity_min = -20
	pm.angular_velocity_max = 20
	var c := Curve.new()
	c.add_point(Vector2(0, 0.2))
	c.add_point(Vector2(0.5, 1))
	c.add_point(Vector2(1, 0))
	var ct := CurveTexture.new()
	ct.curve = c
	pm.scale_curve = ct
	g.process_material = pm
	g.draw_pass_1 = _sprite_quad("puff", 0.42, Color(1, 0.97, 0.92))
	g.position = at
	props_root.add_child(g)

static func _sprite_quad(ui: String, size: float, col: Color, add := false) -> QuadMesh:
	var q := QuadMesh.new()
	q.size = Vector2(size, size)
	var m := StandardMaterial3D.new()
	m.albedo_texture = Art.ui(ui, 0.5)
	m.albedo_color = col
	m.vertex_color_use_as_albedo = true
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.billboard_keep_scale = true
	if add:
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	q.material = m
	return q

# ------------------------------------------------------------------ people

func _key(n: Dictionary) -> String:
	return look_key(n)

func _add_npc(n: Dictionary) -> void:
	var k := _key(n)
	if not Art.meta.has(k):
		k = "chars/man"
	var p := Puppet.make(k)
	p.set_weapon(n.look != "kael")
	props_root.get_parent().add_child(p)
	var mon := k.begins_with("monsters/")
	var s := char_scale
	if mon:
		# the art is drawn at battle size: fit it to the tiles it fills on the map
		var body: Array = n.get("body") if n.get("body") != null else []
		var bw := 1.0
		if body.size() > 0:
			var lo := 999.0
			var hi := -999.0
			for c: Dictionary in body:
				lo = minf(lo, c.x)
				hi = maxf(hi, c.x)
			bw = hi - lo + 1.0
		s = clampf((bw + 0.7) / p.width, 0.45, 1.15) * char_scale
	p.scale = Vector3.ONE * s
	walkers[n.k] = {"p": p, "x": n.x, "y": n.y, "npc": n, "mon": mon}
	p.position = _spot(n.x, n.y)
	p.visible = n.visible
	_blob(p, minf(p.width, 3.4) * 0.8)
	if not mon:
		p.face(n.get("dir", "down"), true)

func _add_walker(w: Dictionary) -> void:
	var p: Puppet
	if w.k == "ship":
		p = Puppet.make("props/ship")
		p.scale = Vector3.ONE * 0.85
	else:
		p = Puppet.make("chars/" + w.look)
		p.set_weapon(false)
		p.scale = Vector3.ONE * char_scale
		_blob(p, 0.75)
	add_child(p)
	walkers[w.k] = {"p": p, "x": w.x, "y": w.y, "look": w.look}
	p.position = _spot(w.x, w.y) + _bias(w.k)
	p.visible = w.visible
	p.face(w.get("dir", "down"), true)

func _blob(p: Puppet, w: float) -> void:
	var s := MeshInstance3D.new()
	var q := PlaneMesh.new()
	q.size = Vector2(w * 1.15, 0.5)
	s.mesh = q
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_texture = _blob_tex()
	m.albedo_color = Color(0.1, 0.05, 0.18, 0.42)
	m.render_priority = -1
	s.material_override = m
	s.position = Vector3(0, 0.03, 0.02)
	s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	p.add_child(s)

static var _bt: GradientTexture2D
static func _blob_tex() -> Texture2D:
	if _bt == null:
		_bt = GradientTexture2D.new()
		_bt.width = 64
		_bt.height = 64
		_bt.fill = GradientTexture2D.FILL_RADIAL
		_bt.fill_from = Vector2(0.5, 0.5)
		_bt.fill_to = Vector2(1.0, 0.5)
		var g := Gradient.new()
		g.set_color(0, Color(1, 1, 1, 1))
		g.set_color(1, Color(1, 1, 1, 0))
		_bt.gradient = g
	return _bt

func _bias(k: String) -> Vector3:
	# the leader in front of the others when they share a tile
	return Vector3(0, 0, {"p0": 0.0, "p1": -0.05, "p2": -0.1, "p3": -0.15}.get(k, 0.0))

func _spot(x: float, y: float) -> Vector3:
	var h := 0.0
	var i := int(y) * int(map.w) + int(x)
	if i >= 0 and i < map.base.size():
		var b: String = map.base[i]
		h = 0.07 if b.begins_with("bridge") or b == "dock" else (0.05 if b in ["carpet", "path", "stone", "wood"] else 0.03)
		if b == "water":
			h = -0.24
	return Vector3(x + 0.5, h, y + 0.72)

func _leader_pos() -> Vector3:
	if walkers.has("ship") and (not walkers.has("p0") or not walkers.p0.p.visible):
		return walkers.ship.p.position
	return walkers.p0.p.position if walkers.has("p0") else Vector3(map.w / 2.0, 0, map.h / 2.0)

func move(ev: Dictionary) -> void:
	for m: Dictionary in ev.who:
		if not walkers.has(m.k):
			continue
		var w: Dictionary = walkers[m.k]
		var p: Puppet = w.p
		w.x = m.x
		w.y = m.y
		if not w.get("mon", false):
			p.face(m.dir)
		var to := _spot(m.x, m.y) + _bias(m.k)
		if w.has("tw") and w.tw:
			w.tw.kill()
		var tw := p.create_tween()
		w.tw = tw
		tw.tween_property(p, "position", to, ev.ms / 1000.0)
		w.moving = 0.12 + ev.ms / 1000.0

func face(k: String, dir: String) -> void:
	if walkers.has(k) and not walkers[k].get("mon", false):
		walkers[k].p.face(dir)

func set_npcs(list: Array) -> void:
	for n: Dictionary in list:
		if not walkers.has(n.k):
			if Art.ready_tex(_key(n)):
				_add_npc(n)
			continue
		var w: Dictionary = walkers[n.k]
		if w.p.visible != n.visible:
			w.p.visible = n.visible
			if n.visible:
				_pop(w.p)
		w.npc = n

func _pop(p: Puppet) -> void:
	p.rotation.x = -1.5
	p.create_tween().tween_property(p, "rotation:x", 0.0, 0.5).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func set_walkers(list: Array) -> void:
	var keys := []
	for w: Dictionary in list:
		if w.k != "ship":
			keys.append("chars/" + w.look)
			keys.append("chars/" + w.look + "_back")
	await Art.want(keys)
	var seen := {}
	for w: Dictionary in list:
		seen[w.k] = true
		var o: Dictionary = walkers.get(w.k, {})
		if not o.is_empty() and o.get("look", "") == w.look:
			o.p.visible = w.visible
			if Vector2(o.x, o.y) != Vector2(w.x, w.y):
				o.x = w.x
				o.y = w.y
				o.p.position = _spot(w.x, w.y) + _bias(w.k)
			continue
		if not o.is_empty():
			o.p.queue_free()
			walkers.erase(w.k)
		_add_walker(w)
		if w.visible:
			_pop(walkers[w.k].p)
	for k: String in walkers.keys():
		if k.begins_with("p") and not seen.has(k):
			walkers[k].p.queue_free()
			walkers.erase(k)

func set_cells(cells: Array) -> void:
	var redo := false
	for c: Dictionary in cells:
		var i := int(c.y) * int(map.w) + int(c.x)
		if map.base[i] != c.base:
			redo = true
		map.base[i] = c.base
		map.obj[i] = "" if c.obj == "chestOpen" or c.obj == null else c.obj
		if c.obj == "chestOpen":
			for ch: Dictionary in map.chests:
				if ch.x == c.x and ch.y == c.y:
					ch.open = true
	var keys := []
	for c: Dictionary in cells:
		if c.obj != null and c.obj != "":
			keys.append("props/" + c.obj)
	await Art.want(keys)
	if redo:
		# a wall fell or a bridge went up: cut the ground again
		var solid := ""
		for i in map.solid.length():
			solid += map.solid[i]
		map.solid = solid
		var tr := Core.terrain(map)
		await Art.want(needs(map, tr))
		var keep := walkers.duplicate()
		var sv := wave
		for c in props_root.get_children():
			c.queue_free()
		tiles.clear()
		lamps.clear()
		smoke.clear()
		labels.clear()
		arrows.clear()
		motes = null
		_ground(tr)
		_props(tr.props)
		for c: Dictionary in map.chests:
			_single("chestOpen" if c.open else "chest", c.x, c.y)
		_exits()
		_mood()
		walkers = keep
		wave = sv
		return
	for c: Dictionary in cells:
		var o: String = c.obj if c.obj != null else ""
		_single(o, c.x, c.y)
		if o != "":
			var n: Node3D = tiles["%d,%d" % [c.x, c.y]][0] if tiles["%d,%d" % [c.x, c.y]].size() else null
			if n:
				var s := n.scale
				n.scale = s * Vector3(1.15, 0.6, 1.15)
				n.create_tween().tween_property(n, "scale", s, 0.45).set_trans(Tween.TRANS_ELASTIC).set_ease(Tween.EASE_OUT)

# ------------------------------------------------------------------ ways out

func _exits() -> void:
	const D := {"up": Vector3(0, 0, -1), "down": Vector3(0, 0, 1), "left": Vector3(-1, 0, 0), "right": Vector3(1, 0, 0)}
	for g: Dictionary in map.exits:
		var c := Vector3.ZERO
		for q: Dictionary in g.cells:
			c += Vector3(q.x + 0.5, 0.1, q.y + 0.5)
		c /= g.cells.size()
		var a := Sprite3D.new()
		a.texture = Art.ui("arrowDown", 1.0)
		a.pixel_size = 0.0065
		a.rotation = Vector3(-PI / 2, {"down": 0.0, "up": PI, "left": -PI / 2, "right": PI / 2}[g.dir], 0)
		a.modulate = Color(1, 0.86, 0.5)
		a.shaded = false
		a.position = c
		props_root.add_child(a)
		arrows.append([a, c, D[g.dir]])
		var l := OmniLight3D.new()
		l.light_color = Color(1.0, 0.92, 0.7)
		l.omni_range = 3.4
		l.light_energy = 0.9 if map.dark else 0.25
		l.position = c + D[g.dir] * 0.6 + Vector3(0, 1.0, 0)
		l.set_meta("e", l.light_energy)
		l.visible = false
		props_root.add_child(l)
		lamps.append(l)
		if g.get("label", "") != "" and g.get("label") != null:
			var at := c
			if g.get("sign") != null:
				at = Vector3(g.sign.x + 0.5, 0, g.sign.y + 0.78)
			var t := Label3D.new()
			t.text = g.label
			t.font = preload("res://fonts/title.woff2")
			t.font_size = 52
			t.outline_size = 16
			t.modulate = Color(1, 0.95, 0.82)
			t.outline_modulate = Color(0.16, 0.08, 0.14)
			t.pixel_size = 0.0075
			t.billboard = BaseMaterial3D.BILLBOARD_ENABLED
			t.no_depth_test = true
			t.render_priority = 5
			t.position = at + Vector3(0, 1.75, 0)
			props_root.add_child(t)
			labels.append(t)

# ------------------------------------------------------------------ light

const MOODS := {
	"day": [Color("bcd9c8"), Color("fff0cf"), 0.7, Color("8f8fc4"), 0.53],
	"night": [Color("141a3a"), Color("8fa4ff"), 0.28, Color("3b3f86"), 0.62],
	"room": [Color("1c1420"), Color("ffdfae"), 0.59, Color("8a6f8c"), 0.52],
	"dark": [Color("0b1020"), Color("7fb0dc"), 0.2, Color("44688a"), 0.72],
	"cave": [Color("12262c"), Color("bfe6e0"), 0.42, Color("4c7a86"), 0.6],
	"stone": [Color("171428"), Color("e6d6ff"), 0.5, Color("665c94"), 0.6],
	"ash": [Color("4a2c2c"), Color("ffcf9c"), 0.59, Color("7a5464"), 0.53], "camp": [Color("1a1430"), Color("ffc890"), 0.34, Color("51477e"), 0.6],
	"moor": [Color("4c4a5c"), Color("e8d8c8"), 0.5, Color("6d6890"), 0.58], "snow": [Color("a9bcd8"), Color("fff3e4"), 0.59, Color("8fa2d0"), 0.62], "ice": [Color("16304a"), Color("d8f0ff"), 0.48, Color("5c86b8"), 0.65],
	"coast": [Color("b8dbe0"), Color("fff0d0"), 0.67, Color("88a4c8"), 0.56], "sunken": [Color("0a2a30"), Color("a8f0e0"), 0.34, Color("2f7078"), 0.69],
	"kiln": [Color("6a4048"), Color("ffd0a0"), 0.62, Color("8a6484"), 0.53], "slag": [Color("20100f"), Color("ffa870"), 0.31, Color("6a3440"), 0.6], "forge": [Color("1c1012"), Color("ffc090"), 0.45, Color("6c4450"), 0.56], "mirror": [Color("14202e"), Color("e0f2ff"), 0.5, Color("5a7898"), 0.65],
	"vale": [Color("5a4860"), Color("ffcf90"), 0.59, Color("7c6494"), 0.53], "manor": [Color("180c14"), Color("ffcf9a"), 0.42, Color("64405c"), 0.56], "crypt": [Color("0a0d18"), Color("b0c8ff"), 0.34, Color("3c4c78"), 0.65], "dusk": [Color("0e0a1c"), Color("c8a8ff"), 0.39, Color("4a3a80"), 0.65],
}

func mood_name() -> String:
	var th: String = map.get("theme", "")
	if map.dark:
		return th if th in ["sunken", "slag", "crypt"] else "dark"
	if map.night:
		return "night"
	if th != "" and MOODS.has(th):
		return th
	if map.kind == "interior":
		return "room"
	if map.kind == "cave":
		return "cave"
	if map.kind in ["tower", "keep"]:
		return "stone"
	return "day"

func _mood() -> void:
	var m: Array = MOODS[mood_name()]
	env.background_color = m[0]
	sun.light_color = m[1]
	sun.light_energy = m[2]
	env.ambient_light_color = m[3]
	env.ambient_light_energy = m[4]
	sun.rotation_degrees = Vector3(-52, -38 if map.kind != "interior" else -24, 0)
	env.fog_enabled = map.kind != "interior"
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_light_color = m[0]
	env.fog_density = 0.85 if not map.dark else 1.0
	env.fog_sky_affect = 0.0
	if map.dark:
		lantern = OmniLight3D.new()
		lantern.light_color = Color(1.0, 0.78, 0.48)
		lantern.light_energy = 1.0
		lantern.omni_range = 7.5
		lantern.omni_attenuation = 1.1
		lantern.shadow_enabled = true
		lantern.shadow_bias = 0.06
		lantern.shadow_blur = 1.5
		lantern.omni_shadow_mode = OmniLight3D.SHADOW_CUBE
		props_root.add_child(lantern)
	# drifting motes: petals by day, sparks underground
	motes = GPUParticles3D.new()
	var th: String = map.get("theme", "")
	motes.amount = 26
	motes.lifetime = 8.0
	motes.preprocess = 8.0
	motes.local_coords = false
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(6, 2.5, 8)
	pm.gravity = Vector3.ZERO
	pm.angular_velocity_min = -60
	pm.angular_velocity_max = 60
	pm.angle_max = 360
	var c := Curve.new()
	c.add_point(Vector2(0, 0))
	c.add_point(Vector2(0.2, 1))
	c.add_point(Vector2(0.8, 1))
	c.add_point(Vector2(1, 0))
	var ct := CurveTexture.new()
	ct.curve = c
	pm.scale_curve = ct
	var pic := "petal"
	var col := Color(1.0, 0.86, 0.86)
	var size := 0.13
	pm.direction = Vector3(1, -0.35, 0.2)
	pm.initial_velocity_min = 0.3
	pm.initial_velocity_max = 0.7
	var add := false
	if map.dark or map.kind in ["cave", "tower", "keep"] or th in ["sunken", "mirror", "crypt", "dusk", "manor", "ice"]:
		pic = "spark"
		add = true
		size = 0.1
		col = {"slag": Color(1.0, 0.5, 0.2), "sunken": Color(0.5, 1.0, 0.9), "dusk": Color(0.8, 0.5, 1.0), "manor": Color(1.0, 0.8, 0.5)}.get(th, Color(0.6, 1.0, 0.85) if map.kind == "cave" else Color(0.85, 0.85, 1.0))
		pm.direction = Vector3(0.2, 1, 0)
		pm.initial_velocity_min = 0.08
		pm.initial_velocity_max = 0.25
	elif th in ["snow"]:
		pic = "puff"
		col = Color(1, 1, 1)
		size = 0.09
		motes.amount = 60
		pm.direction = Vector3(0.3, -1, 0)
	elif th in ["ash", "kiln", "camp", "forge", "slag"]:
		pic = "spark"
		add = true
		col = Color(1.0, 0.55, 0.25)
		size = 0.09
		pm.direction = Vector3(0.3, 1, 0)
	elif th == "vale":
		pic = "leaf"
		col = Color(0.95, 0.66, 0.28)
		size = 0.2
	elif map.night:
		pic = "spark"
		add = true
		col = Color(0.8, 1.0, 0.5)
		size = 0.1
	elif map.kind == "interior":
		pic = "spark"
		add = true
		col = Color(0.7, 0.55, 0.35)
		size = 0.05
		pm.initial_velocity_max = 0.15
	motes.process_material = pm
	motes.draw_pass_1 = _sprite_quad(pic, size, col, add)
	props_root.add_child(motes)

# ------------------------------------------------------------------ camera and frame

func resize() -> void:
	_place_cam()

func _place_cam() -> void:
	var vp := get_viewport().get_visible_rect().size
	var portrait := vp.x < vp.y * 0.8
	var tiles_w := 8.6 if map.get("kind", "") != "world" else 9.4
	if map.get("kind", "") == "interior":
		tiles_w = clampf(map.w + 0.6, 8.0, 10.6)
	var f := focus
	var half := tiles_w / 2.0
	# keep the page's edge out of sight where the map is big enough
	if map.get("kind", "") == "interior" and map.w <= tiles_w + 1:
		f.x = map.w / 2.0
	elif not map.is_empty():
		var pad := 1.2
		f.x = clampf(f.x, minf(half - pad, map.w / 2.0), maxf(map.w - half + pad, map.w / 2.0))
	if portrait:
		cam.keep_aspect = Camera3D.KEEP_WIDTH
		cam.fov = 19.0
	else:
		cam.keep_aspect = Camera3D.KEEP_HEIGHT
		cam.fov = 26.0
		half = 5.2
	var dist := half / tan(deg_to_rad(cam.fov / 2.0)) / zoom
	env.fog_depth_begin = dist + 7.0
	env.fog_depth_end = dist + 22.0
	sun.directional_shadow_max_distance = dist + 14.0
	var tilt := deg_to_rad(TILT)
	var off := Vector3(randf_range(-1, 1), randf_range(-1, 1), 0) * shake * 0.12
	var look := f + Vector3(0, 0.7, -0.35)
	cam.position = look + Vector3(0, sin(tilt), cos(tilt)) * dist + off
	cam.rotation = Vector3(-tilt, 0, 0)

func _process(dt: float) -> void:
	if map.is_empty():
		return
	time += dt
	var lp := _leader_pos()
	focus = focus.lerp(lp, 1.0 - exp(-dt * 7.0))
	shake = move_toward(shake, 0.0, dt * 2.2)
	_place_cam()
	wave += dt * 17.0
	RenderingServer.global_shader_parameter_set("pop_center", focus)
	RenderingServer.global_shader_parameter_set("pop_wave", wave)
	RenderingServer.global_shader_parameter_set("pop_r", 100.0 if map.kind == "interior" else 15.5)
	ground_mat.set_shader_parameter("rise", clampf(ease(wave / 9.0, 0.35), 0.0, 1.0))
	for w: Dictionary in walkers.values():
		var mv: float = w.get("moving", 0.0)
		if mv > 0.0:
			w.moving = mv - dt
		w.p.walking = lerpf(w.p.walking, 1.0 if mv > 0.0 else 0.0, 1.0 - exp(-dt * 16.0))
		var cv: Vector3 = focus + Vector3(0, 17, 17) - w.p.position
		w.p.lean.rotation.x = -maxf(0.0, atan2(cv.y, Vector2(cv.x, cv.z).length()) - 0.5) * 0.55
	for c: Array in clouds:
		# they come round again, always near the reader
		var o: Vector2 = c[1] + Vector2(time * 0.45, time * 0.08)
		c[0].position = Vector3(focus.x + fposmod(o.x - focus.x, 26.0) - 13.0, 4.5, focus.z + fposmod(o.y - focus.z, 21.0) - 9.0)
	if lantern:
		lantern.position = lp + Vector3(0.25, 1.9, 0.75)
		lantern.light_energy = 1.0 + sin(time * 9.0) * 0.05 + sin(time * 5.3) * 0.06
	if motes:
		motes.position = focus + Vector3(0, 2.0, -1.0)
	# only the nearest lights burn: phones can't do dozens
	var near := lamps.filter(func(l: OmniLight3D) -> bool: return l.position.distance_squared_to(focus) < 110.0)
	near.sort_custom(func(a: OmniLight3D, b: OmniLight3D) -> bool: return a.position.distance_squared_to(focus) < b.position.distance_squared_to(focus))
	for l in lamps:
		l.visible = false
	for i in mini(near.size(), 6):
		near[i].visible = true
		near[i].light_energy = near[i].get_meta("e") * (1.0 + 0.08 * sin(time * 8.0 + i * 2.0))
	for a: Array in arrows:
		a[0].position = a[1] + a[2] * (0.15 + 0.12 * sin(time * 5.0))
	if marker.visible:
		marker.scale = Vector3.ONE * (1.0 + 0.08 * sin(time * 7.0))

func show_path(ev: Dictionary) -> void:
	marker.visible = ev.has("x") and ev.x != null
	if marker.visible:
		marker.position = Vector3(ev.x + 0.5, 0.1, ev.y + 0.55)

## Which tile a touch means: a person or chest under the finger first, else the ground there.
func tile_at(screen: Vector2) -> Vector2i:
	var best := ""
	var bd := 1e9
	for k: String in walkers:
		var w: Dictionary = walkers[k]
		if k[0] == "p" or not w.p.visible or k == "ship":
			continue
		var p: Puppet = w.p
		var h: float = p.height * p.scale.y
		var a := cam.unproject_position(p.global_position + Vector3(-p.width * p.scale.x * 0.42, h, 0))
		var b := cam.unproject_position(p.global_position + Vector3(p.width * p.scale.x * 0.42, 0, 0))
		if Rect2(a, b - a).abs().grow(8).has_point(screen):
			var d := ((a + b) / 2).distance_to(screen)
			if d < bd:
				bd = d
				best = k
	if best != "":
		var w: Dictionary = walkers[best]
		return Vector2i(int(w.x), int(w.y))
	var from := cam.project_ray_origin(screen)
	var dir := cam.project_ray_normal(screen)
	var hit := from + dir * (-(from.y - 0.02) / dir.y)
	return Vector2i(floori(hit.x), floori(hit.z))
