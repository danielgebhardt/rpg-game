extends Node3D
## A battle on a little paper stage: the scenery stands in layers, foes on the left, the party on the right.
## The rules core works out each round; this plays its events.

const U := 0.01
const VIEW_W := 6.7 # how much of the stage a phone shows, in tiles
const RAKE := 0.3 # the stage slopes up toward the back
const DEPTH := 1.5
## floor colours, straight boards?, light: sun colour, sun power, shade colour, shade power
const BG := {
	"field": ["86b45a", "5f9a4c", 1, "fff0d0", 0.62, "b8c4e0", 0.52], "forest": ["6f9a50", "47764a", 1, "f4f4c0", 0.6, "9ab8b0", 0.52],
	"cave": ["4f8a78", "35665f", 1, "f0fff0", 0.6, "9ab8c0", 0.56], "tower": ["9a9cae", "7d8098", 0, "fff0d8", 0.58, "b0b4d8", 0.52],
	"ash": ["836a6c", "5f4a54", 1, "ffc890", 0.62, "b08898", 0.52], "keep": ["6a6480", "4f4a68", 0, "e8d0ff", 0.55, "8c84b8", 0.56],
	"moor": ["6f7358", "525844", 1, "e0d8f0", 0.55, "8c88b0", 0.56], "mine": ["7a6a64", "5a4c50", 1, "ffd8a0", 0.55, "8a90a8", 0.54],
	"snow": ["dfe8ee", "b8cbe0", 1, "fff4e8", 0.5, "a8bce0", 0.55], "deep": ["5f9488", "3f7272", 1, "c0fff0", 0.55, "78b0b8", 0.56],
	"kiln": ["a8805c", "845a4c", 1, "ffd8b0", 0.6, "b090a8", 0.52], "forge": ["80584a", "5c3c3c", 0, "ffb880", 0.6, "a07880", 0.52],
	"mirror": ["a8bccb", "8098b8", 0, "f0f8ff", 0.55, "a0b4d8", 0.54], "vale": ["a8803c", "84603a", 1, "ffd8a0", 0.6, "a890b0", 0.52],
	"manor": ["86543c", "643a34", 0, "ffd8a8", 0.58, "9c7c98", 0.54], "crypt": ["66747c", "4a5866", 0, "d0e0ff", 0.55, "7c90b0", 0.56],
	"dusk": ["5d4a80", "433464", 0, "e0c0ff", 0.55, "8070b8", 0.58],
}
const ELEMENT := {"fire": "ff7030", "ice": "80d8ff", "bolt": "ffe040", "holy": "fff8d8", "dark": "9048e0", "none": "a0a0a0"}
const FX := {"fire": "ff7030", "ice": "80e0ff", "bolt": "fff060", "holy": "fff8c0", "dark": "a040ff", "heal": "80ff9a", "buff": "ffc060", "poison": "a050e0", "sleep": "90a0ff", "meteor": "ffd080", "smoke": "c0c0c0", "steal": "ffe080"}
const CONTACT := ["attack", "slash", "bite", "steal"]
var ui: Ui
var kit: Control
var b := {}
var bg := "field"
var cam := Camera3D.new()
var sun := DirectionalLight3D.new()
var env := Environment.new()
var sides := {"hero": [], "enemy": []} # {p, home, u (as shown), scale, w, h, icons}
var layers: Array = []
var shake := 0.0
var look := Vector3.ZERO # the camera leans toward what happens
var look_to := Vector3.ZERO
var zoom := 1.0
var zoom_to := 1.0
var auto := ""
var last: Array = []
var label_until := 0.0
var clock := 0.0
var light := []
var wash: ColorRect
var pointer: Sprite3D

func prepare(e: Dictionary) -> void:
	b = e.b
	bg = e.bg if BG.has(e.bg) else "field"
	var keys := ["backdrops/" + bg]
	for h: Dictionary in b.heroes:
		keys.append("chars/" + h.id)
	for m: Dictionary in b.enemies:
		keys.append("monsters/" + m.id)
	await Art.want(keys)

func _ready() -> void:
	light = BG[bg]
	var we := WorldEnvironment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("160f24")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.glow_enabled = true
	env.glow_intensity = 0.55
	env.glow_bloom = 0.04
	env.glow_hdr_threshold = 0.95
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	we.environment = env
	add_child(we)
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 34.0
	sun.shadow_bias = 0.05
	sun.shadow_blur = 1.6
	sun.shadow_opacity = 0.75
	sun.rotation_degrees = Vector3(-38, -32, 0)
	add_child(sun)
	add_child(cam)
	cam.make_current()
	cam.near = 3.0
	cam.far = 60.0
	_light(0.0)
	_stage()
	for side: String in ["enemy", "hero"]:
		var list: Array = b.enemies if side == "enemy" else b.heroes
		for i in list.size():
			_add(side, i, list[i], list)
	pointer = Sprite3D.new()
	pointer.texture = Art.ui("arrowDown", 1.0)
	pointer.pixel_size = 0.006
	pointer.shaded = false
	pointer.modulate = Color(1, 0.9, 0.5)
	pointer.visible = false
	add_child(pointer)
	wash = ColorRect.new()
	wash.set_anchors_preset(Control.PRESET_FULL_RECT)
	wash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wash.color = Color(1, 0.75, 0.25, 0)
	ui.root.add_child(wash)
	ui.root.move_child(wash, 0)
	kit = load("res://scripts/battle_ui.gd").new()
	kit.setup(ui)
	kit.party(_shown())
	kit.tide_bar.v = b.tide
	_phase(b.phase, false)
	_cam()
	RenderingServer.global_shader_parameter_set("pop_center", Vector3.ZERO)
	RenderingServer.global_shader_parameter_set("pop_r", 100.0)
	RenderingServer.global_shader_parameter_set("pop_wave", 100.0)

func _exit_tree() -> void:
	if is_instance_valid(kit):
		kit.queue_free()
	if is_instance_valid(wash):
		wash.queue_free()
	for s: String in sides:
		for v: Dictionary in sides[s]:
			for i: Control in v.icons:
				i.queue_free()

func _light(tide: float) -> void:
	var sc := Color(light[3])
	var ac := Color(light[5])
	if tide > 0:
		sc = sc.lerp(Color("ffd890"), tide * 0.7)
	else:
		sc = sc.lerp(Color("a080ff"), -tide * 0.7)
		ac = ac.lerp(Color("7060c0"), -tide * 0.6)
	sun.light_color = sc
	sun.light_energy = light[4] * (1.0 + tide * 0.12)
	env.ambient_light_color = ac
	env.ambient_light_energy = light[6]

# ------------------------------------------------------------------ the stage

func _dist() -> float:
	return VIEW_W / 2.0 / tan(deg_to_rad(11.0))

func _stage() -> void:
	var key := "backdrops/" + bg
	var m: Dictionary = Art.meta[key]
	var mat := Art.card_mat(key)
	mat.set_shader_parameter("glow_mul", 0.8)
	var d := _dist()
	for p: Dictionary in m.parts:
		var j := Node3D.new()
		var mi := MeshInstance3D.new()
		mi.mesh = Art.part_mesh(key, p)
		mi.material_override = mat
		j.add_child(mi)
		var z: float = p.z * DEPTH if p.z < 0 else p.z
		var k := (d - z) / d * 1.06 # further back, bigger: the picture stays whole
		var x: float = (p.pivot[0] - m.w / 2.0) * U
		var y: float = (m.ground - p.pivot[1]) * U
		if p.n == "wingL" or p.n == "wingR":
			# the wings close in on a narrow screen
			k *= 0.94
			z = 0.4
			j.set_meta("wing", -1.0 if p.n == "wingL" else 1.0)
			j.set_meta("edge", (p.off[0] + (p.rect[2] / m.s if p.n == "wingL" else 0.0) - p.pivot[0]) * U * k)
		j.position = Vector3(x * k, y * k + RAKE * 1.6 - 0.12, z)
		j.scale = Vector3.ONE * k
		j.set_meta("home", j.position)
		j.set_meta("k", k)
		j.set_meta("p", p)
		add_child(j)
		layers.append(j)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if p.n in ["sky", "wingL", "wingR"] or p.glow > 0 else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		# they stand up one after another
		j.scale.y = 0.01
		j.create_tween().tween_property(j, "scale:y", k, 0.45).set_delay(0.12 + (p.z + 3.0) * 0.1).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	var fl := MeshInstance3D.new()
	var q := PlaneMesh.new()
	q.size = Vector2(24, 11)
	fl.mesh = q
	fl.position = Vector3(0, -RAKE * 3.9 - 0.02, 3.9)
	fl.rotation.x = atan(RAKE)
	var fm := ShaderMaterial.new()
	fm.shader = preload("res://shaders/floor.gdshader")
	fm.set_shader_parameter("noise", Art.paper_noise)
	fm.set_shader_parameter("col", _v(light[0]))
	fm.set_shader_parameter("alt", _v(light[1]))
	fm.set_shader_parameter("wave", float(light[2]))
	fl.material_override = fm
	add_child(fl)

func _v(h: String) -> Vector3:
	var c := Color(h)
	return Vector3(c.r, c.g, c.b)

func _at(x: float, z: float) -> Vector3:
	return Vector3(x, -z * RAKE, z)

func _add(side: String, i: int, u: Dictionary, list: Array) -> void:
	var hero := side == "hero"
	var p := Puppet.make(("chars/" if hero else "monsters/") + u.id, false)
	var s := 1.0
	var at := Vector3.ZERO
	var n := 0
	for o: Dictionary in list:
		if not o.reserve:
			n += 1
	if hero:
		var f := 0.5 if n == 1 else i / float(n - 1)
		at = _at((1.95 if _big() else 1.55) + (i % 2) * (0.6 if _big() else 0.85), lerpf(-0.3 if n > 2 else 0.3, 2.9 if n > 2 else 2.0, f))
		s = 1.12
	else:
		var most := 4.1
		if n == 1:
			at = _at(-1.0, 0.9)
		elif n == 2:
			at = [_at(-2.0, 0.0), _at(-0.75, 1.9)][i % 2]
			most = 2.5
		elif n == 3:
			at = [_at(-2.15, -0.2), _at(-0.55, 0.9), _at(-2.0, 2.3)][i % 3]
			most = 2.1
		else:
			at = [_at(-2.3, -0.3), _at(-0.5, 0.1), _at(-2.2, 1.9), _at(-0.45, 2.4)][i % 4]
			most = 1.95
		if u.boss and n < 4:
			var twins := 0
			for o: Dictionary in list:
				if o.boss and not o.reserve:
					twins += 1
			if twins == 1:
				at = _at(-1.25, 0.7)
				most = 3.2 if n > 1 else 3.9
		elif n == 3 and list[0].boss:
			at = _at(-1.0 + (-1.55 if i == 1 else 1.5), 2.2)
		if u.reserve:
			var k := 0
			for j in i:
				if list[j].reserve:
					k += 1
			at = _at(-1.0 + (1.35 if k % 2 else -1.35), 2.5 - (k >> 1) * 2.4)
			most = 1.9
		s = minf(1.25 if n < 3 else 1.1, most / p.width)
		s = minf(s, 4.6 / p.height)
	add_child(p)
	p.position = at
	p.scale = Vector3.ONE * s
	p.face("left" if hero else "right", true)
	p.center.x *= 1.0
	_blob(p)
	p.mat.shader = Art.card_mat(p.key, true).shader
	var v := {"p": p, "home": at, "u": u.duplicate(true), "s": s, "icons": [], "side": side, "idx": i}
	sides[side].append(v)
	if not hero and u.get("tint") != null:
		_tint(v, int(u.tint), true)
	if hero and u.hp <= 0:
		p.set_pose("ko")
	if u.reserve or (not hero and u.hp <= 0):
		p.visible = false
	else:
		p.lean.rotation.x = -PI / 2
		var tw := p.create_tween()
		tw.tween_property(p.lean, "rotation:x", 0.0, 0.42).set_delay(0.45 + i * 0.09 + (0.2 if hero else 0.0)).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _big() -> bool:
	return b.enemies.any(func(e: Dictionary) -> bool: return e.boss and Art.meta["monsters/" + e.id].w > 300)

func _blob(p: Puppet) -> void:
	var s := MeshInstance3D.new()
	var q := PlaneMesh.new()
	q.size = Vector2(p.width * 0.9, 0.55)
	s.mesh = q
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_texture = WorldView._blob_tex()
	m.albedo_color = Color(0.1, 0.05, 0.18, 0.5)
	s.material_override = m
	s.position = Vector3(p.center.x, 0.03, 0.02)
	s.rotation.x = atan(RAKE)
	s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	p.add_child(s)

func _cam() -> void:
	var vs := ui.size()
	var portrait := vs.x < vs.y * 0.9
	# the stage fills what the panels leave free
	var free := vs.y - 470.0 - ui.inset.z
	var d := _dist()
	var w := VIEW_W
	if portrait:
		cam.keep_aspect = Camera3D.KEEP_WIDTH
		cam.fov = 22.0
	else:
		cam.keep_aspect = Camera3D.KEEP_HEIGHT
		cam.fov = 26.0
		d = 8.4 / 2.0 / tan(deg_to_rad(13.0))
		w = 8.4 * vs.x / vs.y
	d /= zoom
	var per := w / vs.x # tiles per pixel
	var tilt := deg_to_rad(9.0)
	# the party's feet end a little above the panels
	var low := -2.9 * RAKE - 0.35 if portrait else -1.9
	var mid := low + (free - vs.y / 2.0) * per if portrait else 2.2
	var c := Vector3(0, mid, 0) + look + Vector3(sin(clock * 0.37) * 0.07, sin(clock * 0.29) * 0.04, 0)
	c += Vector3(randf_range(-1, 1), randf_range(-1, 1), 0) * shake * 0.14
	cam.position = c + Vector3(0, sin(tilt), cos(tilt)) * d
	cam.rotation = Vector3(-tilt, 0, 0)
	var half := w / 2.0
	for j: Node3D in layers:
		if j.has_meta("wing"):
			var s: float = j.get_meta("wing")
			# the inner edge of the wing shows a little at the side of the screen
			j.position.x = s * minf(half - 0.55, 4.4) - j.get_meta("edge")

func _process(dt: float) -> void:
	clock += dt
	shake = move_toward(shake, 0.0, dt * 2.6)
	look = look.lerp(look_to, 1.0 - exp(-dt * 5.0))
	zoom = lerpf(zoom, zoom_to, 1.0 - exp(-dt * 5.0))
	_cam()
	for j: Node3D in layers:
		var p: Dictionary = j.get_meta("p")
		var h: Vector3 = j.get_meta("home")
		match p.anim:
			"spin":
				j.rotation.z = clock * 0.12
			"float":
				j.position.x = h.x + sin(clock * 0.25 + p.z * 9.0) * 0.12
				j.position.y = h.y + sin(clock * 0.6 + p.z * 5.0) * 0.05
			"sway":
				j.rotation.z = sin(clock * 0.8 + p.z * 7.0) * 0.012
			"flicker":
				var k: float = j.get_meta("k")
				if clock > 1.0:
					j.scale.y = k * (1.0 + sin(clock * 9.0) * 0.012 + sin(clock * 14.0) * 0.01)
	for v: Dictionary in sides.enemy:
		_place_icons(v)
	if pointer.visible:
		pointer.offset.y = 20.0 + absf(sin(clock * 4.0)) * 26.0

# ------------------------------------------------------------------ small helpers

func _view(side: String, i: int) -> Dictionary:
	return sides[side][i]

func _mid(v: Dictionary) -> Vector3:
	var c: Vector3 = v.p.center
	return v.p.position + Vector3(c.x * v.p.facing, c.y, 0.35) * v.s

func _shown() -> Array:
	return sides.hero.map(func(v: Dictionary) -> Dictionary: return v.u)

func _wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func _tint(v: Dictionary, tint: int, quick := false) -> void:
	var c := Color.hex((tint << 8) | 255)
	v.p.tint_to(Color.WHITE.lerp(c * 1.25, 0.72))
	if not quick:
		Core.sfx("buff")
		v.p.flash(c, 0.9, 0.5)
		_bits("star", _mid(v), 14, c, {"up": 1.6, "size": 0.3})

func _aura(v: Dictionary, element: String, quick := false) -> void:
	var c := Color(ELEMENT.get(element, "a0a0a0"))
	v.p.mat.set_shader_parameter("aura", Color(c.r, c.g, c.b, 0.42))
	if not quick:
		Core.sfx("buff")
		v.p.flash(c, 0.9, 0.5)

## A burst of small paper bits.
func _bits(id: String, at: Vector3, n: int, c: Color, o := {}) -> void:
	var g := CPUParticles3D.new()
	g.one_shot = true
	g.explosiveness = o.get("burst", 0.9)
	g.amount = n
	g.lifetime = o.get("life", 0.7)
	g.mesh = WorldView._sprite_quad(id, o.get("size", 0.28), Color.WHITE, o.get("add", false))
	g.color = c
	g.direction = Vector3(0, 1, 0)
	g.spread = o.get("spread", 65.0)
	g.initial_velocity_min = o.get("up", 2.0) * 0.5
	g.initial_velocity_max = o.get("up", 2.0) * 1.3
	g.gravity = Vector3(0, o.get("fall", -2.5), 0)
	g.angle_max = 360
	g.angular_velocity_min = -220
	g.angular_velocity_max = 220
	g.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	g.emission_sphere_radius = o.get("r", 0.4)
	var cv := Curve.new()
	cv.add_point(Vector2(0, 1))
	cv.add_point(Vector2(0.6, 0.9))
	cv.add_point(Vector2(1, 0))
	g.scale_amount_curve = cv
	g.position = at + Vector3(0, 0, 0.3)
	add_child(g)
	g.emitting = true
	get_tree().create_timer(g.lifetime * 2.0 + 0.3).timeout.connect(g.queue_free)

func _sprite(id: String, at: Vector3, px: float, c := Color.WHITE) -> Sprite3D:
	var s := Sprite3D.new()
	s.texture = Art.ui(id, 1.0)
	s.pixel_size = px / maxf(1.0, s.texture.get_width())
	s.shaded = false
	s.modulate = c
	s.position = at + Vector3(0, 0, 0.5)
	s.render_priority = 3
	add_child(s)
	return s

## A soft disc of light.
func _glow(at: Vector3, c: Color, from: float, to: float, time: float) -> void:
	var s := Sprite3D.new()
	s.texture = WorldView._blob_tex()
	s.pixel_size = 1.0 / 64
	s.shaded = false
	s.modulate = Color(c.r, c.g, c.b, 0.9)
	s.position = at + Vector3(0, 0, 0.45)
	s.scale = Vector3.ONE * from
	add_child(s)
	var tw := s.create_tween().set_parallel()
	tw.tween_property(s, "scale", Vector3.ONE * to, time).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	tw.tween_property(s, "modulate:a", 0.0, time)
	tw.chain().tween_callback(s.queue_free)

func _number(v: Dictionary, t: String, c: Color, sub := "") -> void:
	var at := cam.unproject_position(_mid(v) + Vector3(0, v.p.height * v.s * 0.2, 0))
	for k: Array in [[t, 64 if t.is_valid_int() else 44, c, 0.0], [sub, 36, Color("ffd840") if sub in ["Weak!", "Critical!"] else Color("c8cce0"), -58.0]]:
		if k[0] == "":
			continue
		var l := ui.label(k[0], k[1], k[2], ui.bold_font)
		l.add_theme_constant_override("outline_size", 16)
		l.add_theme_color_override("font_outline_color", Color("2a1430"))
		kit.add_child(l)
		l.size = l.get_minimum_size()
		l.position = at - l.size / 2 + Vector2(randf_range(-10, 10), k[3])
		l.position.x = clampf(l.position.x, 6, ui.size().x - l.size.x - 6)
		l.pivot_offset = l.size / 2
		l.scale = Vector2(0.3, 0.3)
		var y := l.position.y
		var tw := l.create_tween()
		tw.tween_property(l, "scale", Vector2.ONE, 0.16).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		tw.parallel().tween_property(l, "position:y", y - 46, 0.2).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.tween_property(l, "position:y", y - 30, 0.14)
		tw.tween_interval(0.35)
		tw.tween_property(l, "modulate:a", 0.0, 0.2)
		tw.tween_callback(l.queue_free)

func _set_icons(v: Dictionary, icons: Array) -> void:
	v.u.icons = icons
	if v.side == "hero":
		return
	for i: Control in v.icons:
		i.queue_free()
	v.icons = []
	if v.u.hp <= 0 or not v.p.visible:
		return
	for k: Dictionary in icons:
		if not Art.has("ui/st_" + k.k):
			continue
		var big: bool = k.k in ["charge", "shell", "barrier", "blades", "mirror", "rewind", "echo"]
		var t: TextureRect = kit.icon("st_" + k.k, 66 if big else 48)
		t.size = t.custom_minimum_size
		t.set_meta("big", big)
		kit.add_child(t)
		kit.move_child(t, 0)
		if k.get("n") != null:
			var l := ui.label(str(int(k.n)), 34, Color("ffe080"), ui.bold_font)
			l.add_theme_constant_override("outline_size", 10)
			l.add_theme_color_override("font_outline_color", Color("2a1430"))
			l.position = Vector2(34, 14)
			t.add_child(l)
		v.icons.append(t)

func _place_icons(v: Dictionary) -> void:
	if v.icons.is_empty():
		return
	var top := cam.unproject_position(v.p.position + Vector3(v.p.center.x * v.p.facing, v.p.height, 0) * v.s)
	var w := 0.0
	for i: Control in v.icons:
		w += i.size.x + 2
	var x := clampf(top.x - w / 2, 6, ui.size().x - w - 6)
	for i: Control in v.icons:
		i.position = Vector2(x, maxf(top.y - i.size.y - 6, 176 + ui.inset.x))
		i.pivot_offset = i.size / 2
		i.scale = Vector2.ONE * (1.0 + (0.12 * sin(clock * 6.0) if i.get_meta("big") else 0.0))
		x += i.size.x + 2

## Between rounds: everything as the rules core has it.
func _sync() -> void:
	b = Core.ask("b.view")
	for side: String in sides:
		var list: Array = b.enemies if side == "enemy" else b.heroes
		for i in list.size():
			var v: Dictionary = sides[side][i]
			v.u = list[i].duplicate(true)
			_set_icons(v, list[i].icons)
			if v.u.hp > 0:
				_idle(v)
	kit.tide_bar.v = b.tide
	_phase(b.phase, false)

func _idle(v: Dictionary) -> void:
	if v.u.hp > 0:
		var tired: bool = v.side == "hero" and v.u.hp <= v.u.mhp * 0.25
		v.p.set_pose("guard" if tired else "idle")

func _phase(p: String, tell: bool) -> void:
	var was: String = kit.tide_bar.phase
	kit.tide_bar.phase = p
	var to := {"dawn": 1.0, "dusk": -1.0}.get(p, 0.0) as float
	var tw := create_tween().set_parallel()
	tw.tween_method(_light, {"dawn": 1.0, "dusk": -1.0}.get(was, 0.0), to, 0.5)
	var c := Color(1, 0.72, 0.25, 0.1) if p == "dawn" else (Color(0.35, 0.15, 0.75, 0.2) if p == "dusk" else Color(wash.color, 0.0))
	tw.tween_property(wash, "color", c, 0.5)
	if tell and p != was and p != "twilight":
		Core.sfx("holy" if p == "dawn" else "dark")
		kit.tide_bar.pulse = 0.8

# ------------------------------------------------------------------ the fight

func run() -> void:
	await _wait(1.0)
	for i in b.opening.size():
		if i == 0:
			kit.message(b.opening[0])
			await _wait(1.1)
			for v: Dictionary in sides.enemy:
				_set_icons(v, v.u.icons)
				if v.u.get("learned") != null:
					_aura(v, v.u.learned, true)
		else:
			await kit.read(b.opening[i], true)
	kit.message("")
	if b.get("tutorial") != null:
		kit.tide_bar.pulse = 3.0
		for t: String in b.tutorial:
			await ui.say(t)
	var over: Variant = null
	while over == null:
		var acts := await _choose_round()
		if acts == ["drop"]:
			return
		var r: Dictionary = Core.ask("b.round", {"actions": acts})
		over = r.over
		await _play(r.events)
		_sync()
		kit.party(_shown())
	await _finish()

func _choose_round() -> Array:
	if auto != "":
		if not kit.tapped:
			return Core.ask("b.auto" if auto == "attack" else "b.allout")
		auto = ""
		kit.clear()
		kit.message("Auto off")
		await _wait(0.6)
		kit.message("")
	var acts := []
	acts.resize(b.heroes.size())
	var i := 0
	while i < b.heroes.size():
		if (acts[i] != null and acts[i].kind == "assist") or not b.heroes[i].canAct:
			i += 1
			continue
		var before := _prev(acts, i)
		_point(i)
		var a: Variant = await _choose(i, before < 0 and not _any(acts))
		_point(-1)
		if a is String:
			match a:
				"drop":
					return ["drop"]
				"auto", "allout":
					auto = "attack" if a == "auto" else "allout"
					kit.auto_bar()
					kit.party(_shown())
					kit.tapped = false
					return Core.ask("b.auto" if auto == "attack" else "b.allout")
				"repeat":
					kit.party(_shown())
					last = Core.ask("b.repeat", {"actions": last})
					return last
				"back":
					if before >= 0:
						acts[before] = null
						for k in acts.size():
							if acts[k] != null and acts[k].kind == "assist" and int(acts[k].by) == before:
								acts[k] = null
						i = before
			continue
		acts[i] = a
		if a.kind == "skill":
			var p := int(Core.ask("b.partner", {"hero": i, "skill": a.skill}))
			if p >= 0:
				# whatever the partner had chosen is replaced; a Dawn Art they had started is off
				if acts[p] != null and acts[p].kind == "skill":
					for k in acts.size():
						if acts[k] != null and acts[k].kind == "assist" and int(acts[k].by) == p:
							acts[k] = {"kind": "defend"}
				acts[p] = {"kind": "assist", "by": i}
		i += 1
	kit.party(_shown())
	last = acts
	return acts

func _any(acts: Array) -> bool:
	return acts.any(func(a: Variant) -> bool: return a != null)

func _prev(acts: Array, i: int) -> int:
	var j := i - 1
	while j >= 0 and (not b.heroes[j].canAct or (acts[j] != null and acts[j].kind == "assist")):
		j -= 1
	return j

func _point(i: int) -> void:
	for k in sides.hero.size():
		var v: Dictionary = sides.hero[k]
		var to: Vector3 = v.home + (Vector3(-0.4, 0, 0) if k == i else Vector3.ZERO)
		if v.p.position.distance_to(to) > 0.01 and v.u.hp > 0:
			v.p.create_tween().tween_property(v.p, "position", to, 0.13)
	pointer.visible = i >= 0
	if i >= 0:
		var h: Dictionary = sides.hero[i]
		pointer.position = h.home + Vector3(-0.4, h.p.height * h.s, 0.3)

func _choose(i: int, first: bool) -> Variant:
	var menu: Dictionary = Core.ask("b.menu", {"hero": i})
	while true:
		var c: String = await kit.command(i, first, not first, menu.canRun, menu.items.size() > 0, last.size() > 0)
		match c:
			"attack":
				var t := await _pick_enemy()
				if t >= 0:
					return {"kind": "attack", "target": t}
			"skill":
				var rows: Array = menu.skills.map(func(s: Dictionary) -> Dictionary:
					var td: String = s.tide if s.tide != null else ""
					return {"id": s.id, "name": s.name, "right": td.capitalize() if td != "" else "%d MP" % s.cost, "desc": s.desc, "facts": s.facts if s.facts != null else "", "off": not s.usable, "icon": {"dawn": "tideSun", "dusk": "tideMoon"}.get(td, "spark")})
				var r: int = await kit.pick_row("%s   %d/%d MP" % [b.heroes[i].name, b.heroes[i].mp, b.heroes[i].mmp], rows, b.heroes[i].id)
				if r >= 0:
					var s: Dictionary = menu.skills[r]
					var t := await _pick_target(s.target)
					if t >= 0:
						return {"kind": "skill", "skill": s.id, "target": t}
			"item":
				var rows: Array = menu.items.map(func(s: Dictionary) -> Dictionary: return {"id": s.id, "name": s.name, "right": "x%d" % s.count, "desc": s.desc, "facts": "", "off": false, "icon": "ic_potion"})
				var r: int = await kit.pick_row("Items", rows, "item")
				if r >= 0:
					var t := await _pick_target(menu.items[r].target)
					if t >= 0:
						return {"kind": "item", "item": menu.items[r].id, "target": t}
			"defend":
				return {"kind": "defend"}
			"run":
				return {"kind": "run"}
			_:
				return c
	return null

func _pick_target(t: String) -> int:
	if t == "enemy":
		return await _pick_enemy()
	if t == "ally" or t == "deadAlly":
		var can := []
		for h: Dictionary in b.heroes:
			if (h.hp <= 0) == (t == "deadAlly"):
				can.append(int(h.idx))
		if can.is_empty():
			Core.sfx("cancel")
			kit.message("Nobody needs that.")
			await _wait(0.9)
			kit.message("")
			return -1
		return await _pick("Who is it for?", "hero", can)
	return 0

func _pick_enemy() -> int:
	var can := []
	for e: Dictionary in b.enemies:
		if e.hp > 0 and not e.reserve:
			can.append(int(e.idx))
	return await _pick("Tap a foe" if can.size() > 1 else "Tap to strike", "enemy", can)

var _targets := {}
var _marks: Array = []
func _pick(t: String, side: String, can: Array) -> int:
	kit.aim(t, can if side == "hero" else [])
	_targets = {"side": side, "can": can, "k": 0}
	for i: int in can:
		var v := _view(side, i)
		var s := _sprite("arrowDown", v.p.position + Vector3(v.p.center.x * v.p.facing, v.p.height + 0.3, 0) * v.s, 0.5, Color("ffe08a"))
		s.no_depth_test = true
		_marks.append(s)
		var y := s.position.y
		var tw := s.create_tween().set_loops()
		tw.tween_property(s, "position:y", y + 0.14, 0.28).set_trans(Tween.TRANS_SINE)
		tw.tween_property(s, "position:y", y, 0.28).set_trans(Tween.TRANS_SINE)
	var r: Variant = await kit.wait_answer()
	_targets = {}
	for m: Node in _marks:
		m.queue_free()
	_marks = []
	kit.clear()
	return r if r is int else -1

func _unhandled_input(e: InputEvent) -> void:
	if _targets.is_empty():
		return
	if e.is_action_pressed("ui_accept"):
		Core.sfx("confirm")
		kit.answer = _targets.can[_targets.k]
		return
	if e.is_action_pressed("ui_right") or e.is_action_pressed("ui_down") or e.is_action_pressed("ui_left") or e.is_action_pressed("ui_up"):
		_targets.k = (_targets.k + 1) % _targets.can.size()
		for k in _marks.size():
			_marks[k].scale = Vector3.ONE * (1.4 if k == _targets.k else 0.8)
		return
	if not (e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT):
		return
	var best := -1
	var bd := 1e9
	for i: int in _targets.can:
		var v := _view(_targets.side, i)
		var c := cam.unproject_position(_mid(v))
		var edge := cam.unproject_position(_mid(v) + Vector3(v.p.width, v.p.height, 0) * 0.5 * v.s)
		var half := (edge - c).abs()
		var d: Vector2 = ((e.position - c).abs() - half).max(Vector2.ZERO)
		var far: float = d.length() + (e.position - c).length() * 0.02
		if far < bd:
			bd = far
			best = i
	if best >= 0 and bd < 90:
		Core.sfx("confirm")
		kit.answer = best

# ------------------------------------------------------------------ playing a round

func _num(v: Dictionary, k: String, x: float) -> void:
	v.u[k] = x
	if v.side == "hero":
		kit.party(_shown())

func _play(evs: Array) -> void:
	for e: Dictionary in evs:
		match e.t:
			"act":
				await _act(e)
			"dmg":
				var v := _view(e.side, e.idx)
				var crit: bool = e.get("crit", false) == true
				_number(v, str(int(e.amount)), Color("fff060") if crit else Color.WHITE, "Weak!" if e.get("weak") == true else ("Resist" if e.get("resist") == true else ("Critical!" if crit else "")))
				_hurt(v, crit)
				_num(v, "hp", e.hp)
				await _wait(0.42 if crit else 0.3)
				_idle(v)
			"miss":
				var v := _view(e.side, e.idx)
				_number(v, "Miss", Color("b0b8d0"))
				Core.sfx("miss")
				var tw: Tween = v.p.create_tween()
				tw.tween_property(v.p, "position:x", v.home.x + (0.5 if e.side == "hero" else -0.5), 0.09)
				tw.tween_property(v.p, "position:x", v.home.x, 0.16)
				await _wait(0.3)
			"heal":
				var v := _view(e.side, e.idx)
				_number(v, str(int(e.amount)), Color("80ff9a"))
				_num(v, "hp", e.hp)
				_idle(v)
				await _wait(0.3)
			"mp":
				var v := _view(e.side, e.idx)
				_number(v, str(int(e.amount)), Color("80c8ff"))
				_num(v, "mp", e.mp)
				await _wait(0.3)
			"spend":
				_num(_view(e.side, e.idx), "mp", e.mp)
			"ko":
				await _ko(_view(e.side, e.idx))
			"revive":
				var v := _view("hero", e.idx)
				_num(v, "hp", e.hp)
				_idle(v)
				_number(v, "Revived", Color("80ff9a"))
				_bits("star", _mid(v), 14, Color("fff0a0"), {"up": 1.8, "fall": 0.4})
				Core.sfx("holy")
				await _wait(0.45)
			"status":
				await _status(e)
			"msg", "fail":
				await _label_done()
				await kit.read(e.text, e.get("long") == true)
			"tide":
				kit.tide_bar.go(e.tide)
				var p := "dawn" if e.tide >= 50 else ("dusk" if e.tide <= -50 else "twilight")
				if p != kit.tide_bar.phase:
					_phase(p, true)
					await _wait(0.26)
			"join":
				var v := _view("enemy", e.idx)
				v.u.hp = e.hp
				v.u.reserve = false
				v.p.visible = true
				v.p.position = v.home
				v.p.mat.set_shader_parameter("fade", 1.0)
				v.p.set_pose("idle")
				v.p.lean.rotation.x = -PI / 2
				Core.sfx("encounter")
				v.p.create_tween().tween_property(v.p.lean, "rotation:x", 0.0, 0.4).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
				await _wait(0.4)
				_fresh_icons(v)
			"guard":
				_fresh_icons(_view("enemy", e.idx))
				await _wait(0.12)
			"look":
				_tint(_view("enemy", e.idx), int(e.tint))
			"learn":
				_aura(_view("enemy", e.idx), e.element)
			"escape":
				Core.sfx("run")
				var foe: bool = e.get("foe") != null
				kit.message(e.foe if foe else "Escaped!")
				for v: Dictionary in sides["enemy" if foe else "hero"]:
					if v.u.hp <= 0:
						continue
					v.p.face("left" if foe else "right")
					v.p.walking = 1.0
					v.p.create_tween().tween_property(v.p, "position:x", v.home.x + (-5.0 if foe else 5.0), 0.7).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
				await _wait(1.2 if foe else 0.7)
	await _label_done()
	kit.message("")

## The core knows the icons as they are at the end of the round, which is right for what a boss just raised or lost.
func _fresh_icons(v: Dictionary) -> void:
	var now: Dictionary = Core.ask("b.view")
	_set_icons(v, now.enemies[v.idx].icons)

func _label_done() -> void:
	var left := label_until - clock
	label_until = 0.0
	if left > 0:
		await _wait(left)

func _status(e: Dictionary) -> void:
	var v := _view(e.side, e.idx)
	var ic: Array = v.u.icons.duplicate()
	if e.status == "cure":
		ic = ic.filter(func(k: Dictionary) -> bool: return not k.k in ["poison", "sleep", "doom"])
	else:
		ic = ic.filter(func(k: Dictionary) -> bool: return k.k != e.status)
		var left: Variant = e.get("left")
		if e.on or (left != null and left > 0):
			ic.append({"k": e.status, "n": left} if e.status == "doom" and left != null else {"k": e.status})
	_set_icons(v, ic)
	if v.side == "hero":
		kit.party(_shown())
	if e.status == "cure":
		_number(v, "Cured", Color("80ff9a"))
	elif e.on:
		var t: String = {"poison": "Poisoned", "sleep": "Asleep", "atkUp": "ATK up", "defUp": "Warded", "frostUp": "Frost Ward", "doom": "Doomed", "bound": "Chained", "marked": "Marked"}.get(e.status, "")
		_number(v, t, Color("d8b0ff"))
	await _wait(0.32)

func _hurt(v: Dictionary, crit: bool) -> void:
	v.p.set_pose("hurt")
	v.p.flash(Color.WHITE, 0.85, 0.16)
	var away := 0.22 if v.side == "hero" else -0.22
	var tw: Tween = v.p.create_tween()
	tw.tween_property(v.p, "position", v.home + Vector3(away, 0, 0), 0.05)
	tw.tween_property(v.p, "position", v.home + Vector3(-away * 0.4, 0, 0), 0.07)
	tw.tween_property(v.p, "position", v.home, 0.08)
	_bits("hit", _mid(v), 1, Color(1, 0.95, 0.8), {"size": 1.5 if crit else 1.05, "up": 0.01, "fall": 0.0, "life": 0.22, "r": 0.05})
	shake = maxf(shake, 1.0 if crit else 0.25)

func _ko(v: Dictionary) -> void:
	Core.sfx("ko")
	v.u.hp = 0
	_set_icons(v, [])
	if v.side == "hero":
		v.p.set_pose("ko")
		kit.party(_shown())
		await _wait(0.35)
		return
	# paper again: it folds down flat and is gone
	v.p.flash(Color("ff4060"), 0.8, 0.5)
	_bits("petal", _mid(v), 18, Color("ffd0dc"), {"r": v.p.width * v.s * 0.35, "up": 2.4, "size": 0.2})
	v.p.create_tween().tween_property(v.p.lean, "rotation:x", -PI / 2, 0.42).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
	await _wait(0.3)
	v.p.fade_to(0.0, 0.3)
	await _wait(0.3)
	v.p.visible = false

func _act(e: Dictionary) -> void:
	var v := _view(e.side, e.idx)
	await _label_done()
	var lb: String = e.label if e.label != null else ""
	kit.message(lb)
	var boss_move: bool = lb != "" and e.side == "enemy" and b.boss
	if boss_move:
		label_until = clock + 1.1
	var hero: bool = e.side == "hero"
	var contact: bool = e.fx in CONTACT
	var goal: Vector3 = v.home
	var pts: Array = e.targets.map(func(t: Dictionary) -> Dictionary: return _view(t.side, t.idx))
	if contact and pts.size() > 0:
		var t: Dictionary = pts[0]
		var gap: float = (t.p.width * t.s + v.p.width * v.s) * 0.5 - 0.1
		goal = t.home + Vector3(gap if hero else -gap, 0, 0.12)
		if v.p.width * v.s > 2.6:
			goal = v.home + Vector3(0.7 if not hero else -0.7, 0, 0)
	elif e.fx != "defend":
		goal = v.home + Vector3(-0.45 if hero else 0.35, 0, 0)
	if pts.size() > 0:
		var m: Vector3 = (pts[0].home + goal) * 0.5
		look_to = Vector3(clampf(m.x * 0.22, -0.5, 0.5), 0, 0)
		zoom_to = 1.07 if pts.size() == 1 else 1.0
	if not hero:
		v.p.flash(Color("fff0c0"), 0.6, 0.2)
		await _wait(0.14)
	if goal != v.home:
		var dist: float = goal.distance_to(v.home)
		var tw: Tween = v.p.create_tween()
		tw.tween_property(v.p, "position", goal, 0.12 + dist * 0.035).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		if contact and dist > 1.2:
			var hop: Tween = v.p.create_tween()
			hop.tween_property(v.p.flip, "position:y", 0.4, 0.06 + dist * 0.017).set_ease(Tween.EASE_OUT)
			hop.tween_property(v.p.flip, "position:y", 0.0, 0.06 + dist * 0.017).set_ease(Tween.EASE_IN)
		if not contact:
			v.p.set_pose("cast")
		await tw.finished
	if contact:
		v.p.set_pose("attack")
		await _wait(0.15)
	elif e.fx == "defend":
		v.p.set_pose("guard")
		Core.sfx("buff")
		_bits("st_defUp", _mid(v), 1, Color.WHITE, {"size": 0.9, "up": 0.3, "fall": 0.0, "life": 0.5, "r": 0.02})
		await _wait(0.25)
	elif e.fx != "item":
		_glow(_mid(v), Color(FX.get(e.fx, "ffffff")), 0.4, 2.8, 0.34)
		await _wait(0.26)
	if e.fx != "defend":
		await _fx(e.fx, pts, hero)
	(func() -> void:
		if goal != v.home and v.p.position != v.home:
			v.p.create_tween().tween_property(v.p, "position", v.home, 0.16).set_trans(Tween.TRANS_QUAD)
		look_to = Vector3.ZERO
		zoom_to = 1.0
		await _wait(0.16)
		if v.u.hp > 0 and e.fx != "defend":
			_idle(v)).call()
	if lb != "" and not boss_move:
		await _wait(0.12)
		kit.message("")

func _fx(fx: String, pts: Array, hero: bool) -> void:
	var c := Color(FX.get(fx, "ffffff"))
	match fx:
		"attack", "slash", "steal":
			Core.sfx("cursor" if fx == "steal" else ("hit" if hero else "enemyHit"))
			for v: Dictionary in pts:
				var s := _sprite("slash", _mid(v), 1.9, Color(1, 0.98, 0.88))
				s.flip_h = not hero
				s.rotation.z = -0.5 if hero else 0.5
				s.scale = Vector3.ONE * 0.5
				var tw := s.create_tween().set_parallel()
				tw.tween_property(s, "scale", Vector3.ONE * 1.25, 0.14).set_ease(Tween.EASE_OUT)
				tw.tween_property(s, "rotation:z", 0.4 if hero else -0.4, 0.2)
				tw.tween_property(s, "modulate:a", 0.0, 0.12).set_delay(0.12)
				tw.chain().tween_callback(s.queue_free)
				_bits("spark", _mid(v), 7, Color("ffe9a8"), {"up": 2.6, "size": 0.2, "life": 0.4})
			if not hero:
				shake = 0.45
			await _wait(0.14)
		"bite":
			Core.sfx("enemyHit")
			for v: Dictionary in pts:
				for d: float in [1.0, -1.0]:
					var s := _sprite("slash", _mid(v) + Vector3(0, d * 0.6, 0), 1.3, Color(1, 0.9, 0.86))
					s.rotation.z = PI / 2 * d
					var tw := s.create_tween()
					tw.tween_property(s, "position:y", s.position.y - d * 0.5, 0.12)
					tw.tween_property(s, "modulate:a", 0.0, 0.1)
					tw.tween_callback(s.queue_free)
			shake = 0.5
			await _wait(0.18)
		"fire":
			Core.sfx("fire")
			for v: Dictionary in pts:
				_bits("flamebit", _mid(v) - Vector3(0, 0.5, 0), 20, Color.WHITE, {"up": 3.0, "fall": 1.0, "size": 0.55, "life": 0.65, "r": 0.45, "spread": 28.0, "burst": 0.6})
				_glow(_mid(v), c, 0.8, 3.0, 0.45)
				v.p.flash(c, 0.6, 0.4)
			await _wait(0.4)
		"ice":
			Core.sfx("ice")
			for v: Dictionary in pts:
				for k in 5:
					var to := _mid(v) + Vector3(-0.6 + k * 0.3, randf_range(-0.3, 0.3), 0)
					var s := _sprite("iceshard", to + Vector3(0.5, 2.6, 0), 0.5)
					var tw := s.create_tween()
					tw.tween_property(s, "position", to + Vector3(0, 0, 0.5), 0.2 + k * 0.05).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD)
					tw.tween_callback(func() -> void: _bits("iceshard", to, 4, Color.WHITE, {"size": 0.2, "up": 1.8, "life": 0.4}))
					tw.tween_property(s, "modulate:a", 0.0, 0.16)
					tw.tween_callback(s.queue_free)
				_glow(_mid(v), c, 0.6, 2.6, 0.5)
			await _wait(0.46)
		"bolt":
			Core.sfx("bolt")
			ui.flash(Color("fff8d0"), 0.12)
			for v: Dictionary in pts:
				for k in 3:
					var s := _sprite("boltbit", _mid(v) + Vector3(randf_range(-0.2, 0.2), 0.5 + k * 1.15, 0), 1.0)
					s.flip_h = k % 2 == 1
					var tw := s.create_tween()
					tw.tween_property(s, "scale", Vector3(1.3, 1.1, 1), 0.08)
					tw.tween_property(s, "modulate:a", 0.0, 0.22)
					tw.tween_callback(s.queue_free)
				_bits("spark", _mid(v), 10, c, {"up": 3.2, "size": 0.26, "life": 0.45})
				_glow(_mid(v), c, 0.6, 3.2, 0.35)
			shake = 0.4
			await _wait(0.36)
		"holy":
			Core.sfx("holy")
			for v: Dictionary in pts:
				_ray(_mid(v), Color("fff4c0"))
				_bits("star", _mid(v), 14, Color("fff4b0"), {"up": 2.0, "fall": 1.2, "size": 0.32, "life": 0.8})
			await _wait(0.46)
		"dark":
			Core.sfx("dark")
			for v: Dictionary in pts:
				for k in 3:
					var at := _mid(v)
					get_tree().create_timer(k * 0.09).timeout.connect(func() -> void: _glow(at, Color("6a20c0"), 3.0, 0.2, 0.34))
				_bits("puff", _mid(v), 9, Color("5a2a90"), {"up": 1.2, "fall": 0.8, "size": 0.5, "life": 0.6, "r": 0.7})
				v.p.flash(Color("5a18a8"), 0.7, 0.5)
			await _wait(0.48)
		"meteor":
			Core.sfx("bolt")
			for k in 11:
				var v: Dictionary = pts[k % maxi(1, pts.size())]
				var to := _mid(v) + Vector3(randf_range(-0.5, 0.5), randf_range(-0.4, 0.4), 0)
				var s := _sprite("star", to + Vector3(2.6, 5.0, 0), 0.7, Color("ffe08a"))
				s.visible = false
				var tw := s.create_tween()
				tw.tween_interval(k * 0.055)
				tw.tween_callback(s.show)
				tw.tween_property(s, "position", to + Vector3(0, 0, 0.5), 0.24)
				tw.parallel().tween_property(s, "rotation:z", 5.0, 0.24)
				tw.tween_callback(func() -> void:
					_glow(to, Color("ffc060"), 0.4, 2.0, 0.3)
					_bits("flamebit", to, 5, Color.WHITE, {"size": 0.3, "life": 0.4})
					shake = 0.7
					s.queue_free())
			await _wait(0.9)
		"heal", "item":
			Core.sfx("heal")
			for v: Dictionary in pts:
				_bits("leaf" if fx == "heal" else "spark", _mid(v) - Vector3(0, 0.5, 0), 14, Color("a8f0a0") if fx == "heal" else Color("d0ffe8"), {"up": 2.0, "fall": 0.6, "size": 0.26, "life": 0.8, "r": 0.5, "spread": 25.0, "burst": 0.5})
				_glow(_mid(v), c, 0.6, 2.4, 0.6)
			await _wait(0.42)
		"buff":
			Core.sfx("buff")
			for v: Dictionary in pts:
				_bits("star", _mid(v) - Vector3(0, 0.7, 0), 10, c, {"up": 2.4, "fall": 0.5, "size": 0.24, "life": 0.7, "spread": 12.0, "r": 0.55})
				v.p.flash(c, 0.5, 0.5)
			await _wait(0.42)
		"poison":
			Core.sfx("hit" if hero else "dark")
			for v: Dictionary in pts:
				_bits("puff", _mid(v), 10, c, {"up": 1.4, "fall": 0.6, "size": 0.36, "life": 0.7})
			await _wait(0.3)
		"sleep":
			Core.sfx("ice")
			for v: Dictionary in pts:
				_bits("st_sleep", _mid(v) + Vector3(0, 0.4, 0), 3, Color.WHITE, {"up": 1.0, "fall": 0.2, "size": 0.45, "life": 0.9, "spread": 30.0, "burst": 0.2})
			await _wait(0.5)
		"smoke":
			Core.sfx("run")
			for v: Dictionary in sides.hero:
				_bits("puff", _mid(v), 8, Color("d8d4dc"), {"up": 1.0, "fall": 0.4, "size": 0.7, "life": 0.7, "r": 0.6})
			await _wait(0.3)

func _ray(at: Vector3, c: Color) -> void:
	var m := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(1.1, 9)
	m.mesh = q
	var mt := StandardMaterial3D.new()
	mt.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mt.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mt.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mt.albedo_color = Color(c, 0.0)
	m.material_override = mt
	m.position = Vector3(at.x, at.y + 3.6, at.z + 0.2)
	add_child(m)
	var tw := m.create_tween()
	tw.tween_property(mt, "albedo_color:a", 0.55, 0.16)
	tw.tween_property(mt, "albedo_color:a", 0.0, 0.34)
	tw.tween_callback(m.queue_free)

# ------------------------------------------------------------------ the end

func _finish() -> void:
	kit.clear()
	var r: Dictionary = Core.ask("b.finish")
	if r.result == "win":
		look_to = Vector3(0.7, 0, 0)
		zoom_to = 1.12
		for v: Dictionary in sides.hero:
			if v.u.hp > 0:
				v.p.set_pose("cheer")
		_bits("petal", Vector3(1.4, 5.2, 1.0), 40, Color("ffe0a0"), {"up": 0.6, "fall": -1.6, "life": 3.0, "r": 2.2, "size": 0.2, "burst": 0.3})
	elif r.result == "lose":
		await _wait(0.6)
	kit.bottom.visible = r.result != "win"
	for l: Dictionary in r.lines:
		if l.get("sfx") != null:
			Core.sfx(l.sfx)
		await ui.say(l.text)
