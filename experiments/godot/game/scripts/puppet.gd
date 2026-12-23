class_name Puppet
extends Node3D
## A jointed paper puppet: a person (front and back views) or a monster. Faces right; flips like a card to face left.

const U := 0.01
var key := ""
var back_key := ""
var parts := {} # name -> Node3D joint
var info := {} # name -> part
var mat: ShaderMaterial
var flip := Node3D.new() # mirrored to face left
var lean := Node3D.new() # poses act on this
var back: Puppet # the view from behind
var height := 1.7
var width := 1.0
var center := Vector3(0, 0.8, 0)
var facing := 1.0
var is_back := false
var walking := 0.0
var pose := "idle"
var pose_t := 0.0
var t := randf() * 10.0
var person := false
var blink := randf_range(1.0, 4.0)
var still := false
var shadow: MeshInstance3D
var _turn: Tween
var jaw_open := 0.0

static func make(k: String, with_back := true) -> Puppet:
	var p := Puppet.new()
	p._build(k, with_back)
	return p

func _init() -> void:
	add_child(lean)
	lean.add_child(flip)

func _build(k: String, with_back: bool) -> void:
	key = k
	person = k.begins_with("chars/")
	var m: Dictionary = Art.meta[k]
	mat = Art.card_mat(k)
	var ground: float = m.ground
	var mid: float = m.w / 2.0
	for p: Dictionary in m.parts:
		var j := Node3D.new()
		var mi := MeshInstance3D.new()
		mi.mesh = Art.part_mesh(k, p)
		mi.material_override = mat
		j.add_child(mi)
		parts[p.n] = j
		info[p.n] = p
	var x0 := 1e9
	var x1 := -1e9
	var y0 := 1e9
	for p: Dictionary in m.parts:
		var j: Node3D = parts[p.n]
		var par: String = p.parent
		if par != "" and parts.has(par):
			var q: Dictionary = info[par]
			parts[par].add_child(j)
			j.position = Vector3((p.pivot[0] - q.pivot[0]) * U, (q.pivot[1] - p.pivot[1]) * U, p.z - q.z)
		else:
			flip.add_child(j)
			j.position = Vector3((p.pivot[0] - mid) * U, (ground - p.pivot[1]) * U, p.z)
		j.set_meta("home", j.position)
		x0 = minf(x0, p.off[0])
		x1 = maxf(x1, p.off[0] + p.rect[2] / m.s)
		y0 = minf(y0, p.off[1])
	height = (ground - y0) * U
	width = (x1 - x0) * U
	center = Vector3(((x0 + x1) / 2.0 - mid) * U, height * 0.5, 0)
	if parts.has("eyesShut"):
		parts.eyesShut.visible = false
	if with_back and Art.meta.has(k + "_back"):
		back_key = k + "_back"

func set_weapon(on: bool) -> void:
	if parts.has("weapon"):
		parts.weapon.visible = on

func _ensure_back() -> bool:
	if back == null and back_key != "" and Art.ready_tex(back_key) and Art.tex(back_key) != null:
		back = Puppet.make(back_key, false)
		back.still = true
		back.visible = false
		lean.add_child(back)
	return back != null

## Turns toward a map direction, flipping over like a card.
func face(dir: String, quick := false) -> void:
	var want_back := dir == "up"
	var want := facing
	if dir == "right":
		want = 1.0
	elif dir == "left":
		want = -1.0
	if want_back and not _ensure_back():
		want_back = false
	if want == facing and want_back == is_back:
		return
	facing = want
	is_back = want_back
	if _turn:
		_turn.kill()
	if quick or not is_inside_tree():
		_show_side()
		flip.scale.x = facing
		if back:
			back.flip.scale.x = facing
		return
	_turn = create_tween()
	_turn.tween_method(_squeeze, 1.0, 0.0, 0.06)
	_turn.tween_callback(_show_side)
	_turn.tween_method(_squeeze, 0.0, 1.0, 0.09).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _squeeze(k: float) -> void:
	k = maxf(k, 0.05)
	flip.scale.x = signf(flip.scale.x) * k if not is_back and flip.scale.x != 0 else facing * k
	if k <= 0.05 or true:
		flip.scale.x = facing * k
	if back:
		back.flip.scale.x = facing * k

func _show_side() -> void:
	flip.visible = not is_back
	if back:
		back.visible = is_back

func set_pose(p: String) -> void:
	if pose != p:
		pose = p
		pose_t = 0.0

func tint_to(c: Color) -> void:
	mat.set_shader_parameter("tint", c)
	if back:
		back.mat.set_shader_parameter("tint", c)

func flash(c: Color, amount: float, time: float) -> void:
	var f := func(v: float) -> void: mat.set_shader_parameter("flash", Color(c.r, c.g, c.b, v))
	create_tween().tween_method(f, amount, 0.0, time)

func fade_to(v: float, time: float) -> Tween:
	var tw := create_tween()
	tw.tween_method(func(x: float) -> void: mat.set_shader_parameter("fade", x), 1.0 - v if v < 0.5 else 0.0, v, time)
	return tw

func _process(dt: float) -> void:
	t += dt
	pose_t += dt
	if still and not visible:
		return
	_animate(dt)
	if back and is_back:
		back.t = t
		back.walking = walking
		back.pose = pose
		back.pose_t = pose_t
		back._animate(dt)

func _rot(n: String, a: float) -> void:
	if parts.has(n):
		parts[n].rotation.z = lerp_angle(parts[n].rotation.z, a, 0.45)

func _animate(dt: float) -> void:
	for n: String in info:
		var p: Dictionary = info[n]
		if p.anim == "":
			continue
		var j: Node3D = parts[n]
		var ph: float = p.pivot[0] * 0.05 + p.z * 9.0
		match p.anim:
			"breathe":
				j.scale.y = 1.0 + sin(t * 1.9 + ph) * 0.012
			"squash":
				var s := sin(t * 2.6)
				j.scale = Vector3(1.0 - s * 0.035, 1.0 + s * 0.045, 1.0)
			"sway":
				j.rotation.z = sin(t * 1.5 + ph) * 0.05 + (sin(t * 11.0 + ph) * 0.09 * walking)
			"tail":
				j.rotation.z = sin(t * 1.7 + ph) * 0.13
			"flap":
				j.rotation.z = sin(t * 9.0) * 0.32 * (1.0 if p.pivot[0] < Art.meta[key].w * 0.5 else -1.0)
			"float":
				j.position.y = j.get_meta("home").y + sin(t * 1.8 + ph) * 0.045
			"look":
				j.position.x = j.get_meta("home").x + sin(t * 0.8 + ph) * 0.012
				j.position.y = j.get_meta("home").y + sin(t * 1.9 + ph) * 0.01
			"spin":
				j.rotation.z = -t * 0.5
			"flicker":
				j.scale = Vector3(1.0 + sin(t * 13.0 + ph) * 0.05, 1.0 + sin(t * 9.0 + ph) * 0.09, 1.0)
			"jaw":
				j.rotation.z = -jaw_open * 0.35 + sin(t * 1.9) * 0.01
			"arm":
				j.rotation.z = _swing() if pose == "attack" else sin(t * 1.8 + ph) * 0.03
	jaw_open = move_toward(jaw_open, 1.0 if pose == "attack" or pose == "cast" else 0.0, dt * 7.0)
	if person:
		_person(dt)
	elif pose == "attack":
		lean.rotation.z = -0.1 * facing * sin(minf(pose_t * 9.0, PI))
	elif pose == "hurt":
		lean.rotation.z = 0.16 * facing * maxf(0.0, 1.0 - pose_t * 3.0)
	else:
		lean.rotation.z = lerpf(lean.rotation.z, 0.0, 0.2)

func _swing() -> float:
	# a small wind-up, then down through
	if pose_t < 0.14:
		return 0.55 * pose_t / 0.14
	return lerpf(0.55, -1.25, minf(1.0, (pose_t - 0.14) / 0.1)) if pose_t < 0.5 else lerpf(-1.25, 0.0, minf(1.0, (pose_t - 0.5) * 4.0))

func _person(dt: float) -> void:
	var w := sin(t * 13.0) * walking
	blink -= dt
	var shut := blink < 0.12 or pose == "hurt" or pose == "ko" or pose == "sleep"
	if blink < 0.0:
		blink = randf_range(2.0, 5.5)
	if parts.has("eyesShut"):
		parts.eyesShut.visible = shut
	match pose:
		"attack":
			_rot("armBack", -0.4)
			if parts.has("armFront"):
				parts.armFront.rotation.z = _swing()
			_rot("legL", -0.25)
			_rot("legR", 0.3)
			lean.rotation.z = lerp_angle(lean.rotation.z, -0.12 * facing, 0.3)
		"cast":
			_rot("armFront", 1.5 + sin(t * 9.0) * 0.08)
			_rot("armBack", -1.4 - sin(t * 9.0) * 0.08)
			_rot("legL", 0.0)
			_rot("legR", 0.0)
			_rot("head", 0.08)
			lean.position.y = lerpf(lean.position.y, 0.1 + sin(t * 5.0) * 0.02, 0.2)
			lean.rotation.z = lerp_angle(lean.rotation.z, 0.0, 0.3)
			return
		"hurt":
			_rot("armFront", 0.7)
			_rot("armBack", -0.8)
			_rot("head", 0.25)
			lean.rotation.z = lerp_angle(lean.rotation.z, 0.24 * facing, 0.4)
		"guard":
			_rot("armFront", 0.75)
			_rot("armBack", 0.4)
			_rot("legL", -0.2)
			_rot("legR", 0.2)
			lean.rotation.z = lerp_angle(lean.rotation.z, 0.05 * facing, 0.3)
			lean.position.y = lerpf(lean.position.y, -0.03, 0.3)
			return
		"cheer":
			var h := absf(sin(t * 6.0))
			_rot("armFront", 1.9)
			_rot("armBack", -1.9)
			lean.position.y = h * 0.22
			lean.rotation.z = lerp_angle(lean.rotation.z, 0.0, 0.3)
			return
		"ko":
			lean.rotation.z = lerp_angle(lean.rotation.z, 1.45 * facing, 0.12)
			lean.position.y = lerpf(lean.position.y, 0.22, 0.12)
			_rot("armFront", 0.4)
			_rot("armBack", -0.4)
			return
		_:
			_rot("legL", w * 0.55)
			_rot("legR", -w * 0.55)
			_rot("armFront", -w * 0.5 + sin(t * 1.9) * 0.025)
			_rot("armBack", w * 0.5 - sin(t * 1.9) * 0.025)
			_rot("head", sin(t * 1.3) * 0.018 + w * 0.03)
			lean.rotation.z = lerp_angle(lean.rotation.z, sin(t * 6.5) * 0.045 * walking, 0.4)
	lean.position.y = lerpf(lean.position.y, absf(sin(t * 13.0)) * 0.05 * walking, 0.4)
