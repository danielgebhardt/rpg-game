extends Node3D
## The paper theatre behind the title, the prologue and the ending (its shaders write screen colours: nothing converts them later). One world unit is 100 pixels of the page at z = 0,
## and `place` keeps a layer where it is on the page however far back it stands. Drawn back to front without depth.

const D := 22.0 # from the reader's eye to the page
const LAYER := """
shader_type spatial;
render_mode unshaded, cull_disabled, depth_test_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform sampler2D tex : filter_linear_mipmap, repeat_disable;
uniform vec4 tint = vec4(1.0);
uniform vec4 light = vec4(0.0, 0.0, 6.0, 0.0); // warm light: x, y, reach, strength
uniform float blur = -1.0; // 0 and up: only a soft shadow of the shape
uniform float speed = 1.0;
varying float glow;
varying vec3 wp;
varying float up;
void vertex() {
	glow = COLOR.r;
	int anim = int(COLOR.g * 16.0 + 0.5);
	vec2 d = VERTEX.xy - UV2;
	float ph = MODEL_MATRIX[3].x * 1.7 + UV2.x * 0.7;
	float t = TIME * speed;
	float a = 0.0;
	if (anim == 3) a = sin(t * 1.1 + ph) * 0.02;
	if (anim == 4) a = sin(t * 1.6 + ph) * 0.1;
	if (anim == 5) a = sin(t * 9.0 + ph) * 0.3;
	if (anim == 8) a = t * 0.12;
	if (anim == 9) { d.y *= 1.0 + sin(t * 11.0 + ph) * 0.07; a = sin(t * 7.0 + ph) * 0.05; }
	if (anim == 1 || anim == 2) d.y *= 1.0 + sin(t * 1.8 + ph) * 0.014;
	float c = cos(a), s = sin(a);
	VERTEX.xy = UV2 + vec2(d.x * c - d.y * s, d.x * s + d.y * c);
	if (anim == 6) VERTEX.xy += vec2(sin(t * 0.31 + ph) * 0.1, sin(t * 0.8 + ph) * 0.05);
	if (anim == 7) VERTEX.x += sin(t * 0.9 + ph) * 0.015;
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	up = clamp(normalize(MODEL_MATRIX[1].xyz).y, 0.0, 1.0);
}
void fragment() {
	if (blur >= 0.0) {
		ALBEDO = tint.rgb;
		ALPHA = textureLod(tex, UV, blur).a * tint.a * up;
	} else {
		vec4 c = texture(tex, UV);
		vec3 col = pow(c.rgb / max(c.a, 0.02), vec3(2.2));
		vec3 lit = col * tint.rgb;
		float w = light.w * exp(-dot(wp.xy - light.xy, wp.xy - light.xy) / (light.z * light.z));
		lit += (col * 1.5 + 0.03) * vec3(1.0, 0.58, 0.25) * w;
		lit = mix(lit, col * (1.12 + 0.12 * sin(TIME * 1.7 + wp.x * 3.0)), min(glow, 1.0));
		ALBEDO = pow(max(lit * mix(0.35, 1.0, up), vec3(0.0)), vec3(1.0 / 2.2));
		ALPHA = c.a * tint.a;
	}
}
"""
const GLOW := """
shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_test_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform vec3 col = vec3(1.0, 0.6, 0.22);
uniform float power = 1.0;
uniform float rays = 1.0;
void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p), a = atan(p.y, p.x);
	float f = max(0.0, 1.0 - r);
	float beam = 0.5 + 0.28 * sin(a * 9.0 + TIME * 0.16) + 0.22 * sin(a * 14.0 - TIME * 0.11);
	float g = f * f * f * 0.85 + f * f * rays * smoothstep(0.35, 0.9, beam) * 0.32;
	ALBEDO = col * g * power * (0.92 + 0.08 * sin(TIME * 1.4));
}
"""
# petals and sparks: every copy finds its own way from its number
const DRIFT := """
shader_type spatial;
render_mode unshaded, cull_disabled, depth_test_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform sampler2D tex : filter_linear_mipmap, repeat_disable;
uniform vec2 area = vec2(8.0, 16.0);
uniform vec3 a = vec3(1.0);
uniform vec3 b = vec3(1.0);
uniform float rise = 0.0;
varying vec3 tone;
varying float al;
float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void vertex() {
	float i = float(INSTANCE_ID) + 1.0;
	float life = fract(TIME * mix(0.028, 0.06, h(i)) * (1.0 + rise * 5.0) + h(i + 9.0));
	float s = mix(0.45, 1.0, h(i + 3.0));
	vec2 at = vec2((h(i + 5.0) - 0.5) * area.x, (0.5 - life) * area.y);
	at.x += sin(TIME * 0.6 * s + i) * 0.5 + (0.5 - life) * -1.6 * (1.0 - rise);
	if (rise > 0.5) { at.y = -at.y; s *= sin(life * 3.14159); }
	float r = TIME * mix(-0.9, 0.9, h(i + 7.0)) + i;
	vec3 v = VERTEX * s;
	v.y *= mix(cos(TIME * 1.4 * s + i * 2.0), 1.0, rise);
	float c = cos(r), n = sin(r);
	VERTEX = vec3(at + vec2(v.x * c - v.y * n, v.x * n + v.y * c), h(i + 11.0) * 2.0 * (1.0 - rise));
	tone = mix(a, b, h(i + 13.0));
	al = smoothstep(0.0, 0.08, life) * smoothstep(1.0, 0.85, life);
}
void fragment() {
	vec4 c = texture(tex, UV);
	ALBEDO = pow(max(pow(c.rgb / max(c.a, 0.02), vec3(2.2)) * tone, vec3(0.0)), vec3(1.0 / 2.2));
	ALPHA = c.a * al;
}
"""
# a sheet of card with an arched window cut through three layers
const SHEET := """
shader_type spatial;
render_mode unshaded, cull_disabled, depth_test_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec4 hole = vec4(0.0, 0.0, 3.0, 4.0); // middle and half size
uniform float arch = 2.0; // radius of the upper corners
uniform vec3 paper : source_color = vec3(0.95, 0.88, 0.74);
uniform vec3 rim : source_color = vec3(0.69, 0.44, 0.13);
uniform vec3 card : source_color = vec3(0.23, 0.13, 0.33);
varying vec2 p;
float box(vec2 q, float grow) {
	q -= hole.xy;
	float r = (q.y > 0.0 ? arch : 0.25);
	vec2 d = abs(q) - hole.zw + r;
	return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r - grow;
}
void vertex() { p = VERTEX.xy; }
void fragment() {
	float n = texture(noise, p * 0.21).r;
	float n2 = texture(noise, p * 0.031 + 0.3).r;
	float w = fwidth(p.x) * 0.8;
	float wob = (n2 - 0.5) * 0.05;
	float d = box(p, 0.0) + wob;            // edge of the innermost card
	float d1 = d - 0.13, d2 = d - 0.24;
	vec3 col = card * mix(0.9, 1.15, n);
	float a = smoothstep(-w, w, d);
	col *= 1.0 + 0.35 * smoothstep(0.03, 0.0, abs(d - 0.015));
	vec3 c1 = rim * mix(0.85, 1.2, n);
	c1 *= 1.0 + 0.3 * smoothstep(0.03, 0.0, abs(d1 - 0.015));
	col = mix(col * mix(0.55, 1.0, smoothstep(0.0, -0.1, d1)), c1, smoothstep(-w, w, d1));
	vec3 c2 = paper * mix(0.93, 1.05, n) * mix(0.92, 1.05, n2);
	c2 *= 1.0 + 0.1 * smoothstep(0.04, 0.0, abs(d2 - 0.02));
	col = mix(col * mix(0.6, 1.0, smoothstep(0.0, -0.1, d2)), c2, smoothstep(-w, w, d2));
	// the cards' shadow on the picture behind them
	vec2 q = p + vec2(0.1, 0.16);
	float sh = smoothstep(-0.75, 0.05, box(q, 0.0)) * 0.62;
	ALBEDO = mix(vec3(0.03, 0.01, 0.06), col, a);
	ALPHA = max(a, sh);
}
"""
const LEAF := """
shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_always, shadows_disabled, fog_disabled;
uniform sampler2D tex : filter_linear, repeat_disable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float w = 7.2;
uniform float t = 0.0;
uniform float deep = 1.0;
varying float ang;
void vertex() {
	float u = VERTEX.x / w;
	float a = 3.0 * t * t * (3.0 - 2.0 * t);
	float b = -1.5 * sin(3.14159 * t) - 0.002;
	ang = a + b * u + 0.0;
	a -= b * 0.25;
	ang = a + b * u;
	VERTEX.x = w / b * (sin(a + b * u) - sin(a));
	VERTEX.z = w / b * (cos(a) - cos(a + b * u)) * deep;
}
void fragment() {
	float n = texture(noise, UV * vec2(1.4, 2.6)).r;
	vec3 front = texture(tex, UV).rgb;
	vec3 back = vec3(0.92, 0.85, 0.7) * mix(0.9, 1.06, n);
	float s = mix(1.0, 0.45, clamp(abs(sin(ang)), 0.0, 1.0) * smoothstep(0.0, 0.2, t));
	ALBEDO = (FRONT_FACING ? front : back) * s;
	ALPHA = 1.0; // drawn with the see-through things, after them
}
"""

static var _sh := {}
var cam := Camera3D.new()
var vs := Vector2(720, 1558)
var sway := Vector2.ZERO
var aim := Vector2.ZERO
var still := false
var clock := 0.0
var set_ := Node3D.new() # everything of the page now shown
var order := 0

static func shader(code: String) -> Shader:
	if not _sh.has(code):
		var s := Shader.new()
		s.code = code
		_sh[code] = s
	return _sh[code]

func _ready() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("1b1230")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
	cam.environment = env
	cam.near = 0.5
	cam.far = 200.0
	cam.keep_aspect = Camera3D.KEEP_HEIGHT
	add_child(cam)
	add_child(set_)
	cam.make_current()
	fit()

func fit() -> void:
	vs = get_viewport().get_visible_rect().size
	cam.fov = rad_to_deg(2.0 * atan(vs.y * 0.005 / D))
	_aim_cam()

func clear() -> void:
	set_.queue_free()
	set_ = Node3D.new()
	add_child(set_)
	order = 0

func _process(dt: float) -> void:
	clock += dt
	if still:
		return
	var goal := Vector2(sin(clock * 0.42) * 0.55, sin(clock * 0.31 + 1.0) * 0.3) + aim * Vector2(0.75, 0.4)
	sway = sway.lerp(goal, 1.0 - exp(-dt * 2.6))
	_aim_cam()

func _aim_cam() -> void:
	cam.position = Vector3(sway.x, sway.y, D)
	cam.look_at(Vector3(sway.x * 0.06, sway.y * 0.06, 0))

func _input(e: InputEvent) -> void:
	if e is InputEventMouseMotion:
		var p: Vector2 = e.position / vs * 2.0 - Vector2.ONE
		aim = Vector2(p.x, -p.y).clamp(-Vector2.ONE, Vector2.ONE)

## Where page pixels (from the top left) are in the world when the thing stands at depth z.
func at(px: Vector2, z: float) -> Vector3:
	var k := (D - z) / D
	return Vector3((px.x - vs.x / 2) * 0.01 * k, (vs.y / 2 - px.y) * 0.01 * k, z)

func mat(key: String, o := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = shader(LAYER)
	m.set_shader_parameter("tex", Art.tex(key))
	for p: String in o:
		m.set_shader_parameter(p, o[p])
	order += 1
	m.render_priority = mini(order, 120)
	return m

## A picture (or one part of it) with its foot at page pixel `px`; `scale` = page pixels per art unit.
func piece(key: String, px: Vector2, z: float, scale: float, o := {}, only := "", skip := []) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = Art.prop_mesh(key, skip, only)
	mi.material_override = mat(key, o)
	mi.position = at(px, z)
	var k := scale * (D - z) / D
	mi.scale = Vector3(k * o.get("flip", 1.0), k, 0.05)
	mi.extra_cull_margin = 4.0
	set_.add_child(mi)
	return mi

## The same shape as a soft shadow, a little down and to the right on what stands behind.
func shadow(key: String, px: Vector2, z: float, scale: float, only := "", dark := 0.4, skip := []) -> MeshInstance3D:
	return piece(key, px + Vector2(16, 14), z, scale, {"blur": 3.5, "tint": Color(0.03, 0.0, 0.08, dark)}, only, skip)

func quad(size: Vector2, px: Vector2, z: float, code: String, o := {}) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = size * 0.01 * (D - z) / D
	mi.mesh = q
	var m := ShaderMaterial.new()
	m.shader = shader(code)
	for p: String in o:
		m.set_shader_parameter(p, o[p])
	order += 1
	m.render_priority = mini(order, 120)
	mi.material_override = m
	mi.position = at(px, z)
	set_.add_child(mi)
	return mi

func drift(key: String, n: int, area: Vector2, px: Vector2, z: float, scale: float, a: Color, b: Color, rise := 0.0) -> MultiMeshInstance3D:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = Art.prop_mesh(key)
	mm.instance_count = n
	for i in n:
		mm.set_instance_transform(i, Transform3D.IDENTITY.scaled(Vector3.ONE))
	mm.custom_aabb = AABB(Vector3(-20, -20, -5), Vector3(40, 40, 10))
	var mi := MultiMeshInstance3D.new()
	mi.multimesh = mm
	var m := ShaderMaterial.new()
	m.shader = shader(DRIFT)
	m.set_shader_parameter("tex", Art.tex(key))
	m.set_shader_parameter("area", area * 0.01 / scale)
	m.set_shader_parameter("a", Vector3(a.r, a.g, a.b))
	m.set_shader_parameter("b", Vector3(b.r, b.g, b.b))
	m.set_shader_parameter("rise", rise)
	order += 1
	m.render_priority = mini(order, 120)
	mi.material_override = m
	mi.position = at(px, z)
	mi.scale = Vector3.ONE * scale * (D - z) / D
	set_.add_child(mi)
	return mi

func sheet(hole: Rect2, arch: float, paper: Color, m1: Color, m2: Color) -> MeshInstance3D:
	var c := hole.get_center()
	return quad(vs + Vector2(500, 500), vs / 2, 0.0, SHEET, {
		"noise": Art.paper_noise, "arch": arch * 0.01,
		"hole": Vector4((c.x - vs.x / 2) * 0.01, (vs.y / 2 - c.y) * 0.01, hole.size.x * 0.005, hole.size.y * 0.005),
		"paper": paper, "rim": m1, "card": m2})

## Folds a layer up from the page, hinged at its foot.
func rise(n: Node3D, delay: float, time := 0.75) -> void:
	n.rotation.x = -1.55
	n.visible = false
	var tw := n.create_tween()
	tw.tween_interval(maxf(0.001, delay))
	tw.tween_callback(n.show)
	tw.tween_property(n, "rotation:x", 0.0, time).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

## Takes a picture of the screen, lets `change` set the next page behind it, and turns the old one over.
func turn(change: Callable, time := 1.0) -> void:
	await RenderingServer.frame_post_draw
	var im := get_viewport().get_texture().get_image()
	var leaf := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.orientation = PlaneMesh.FACE_Z
	pm.size = vs * 0.01
	pm.center_offset = Vector3(vs.x * 0.005, 0, 0)
	pm.subdivide_width = 40
	leaf.mesh = pm
	var m := ShaderMaterial.new()
	m.shader = shader(LEAF)
	m.set_shader_parameter("tex", ImageTexture.create_from_image(im))
	m.set_shader_parameter("noise", Art.paper_noise)
	m.set_shader_parameter("w", vs.x * 0.01)
	m.set_shader_parameter("deep", minf(1.0, D * 0.55 / (vs.x * 0.01)))
	m.render_priority = 127
	leaf.material_override = m
	leaf.extra_cull_margin = 40.0
	leaf.position = Vector3(-vs.x * 0.005, 0, -D)
	cam.add_child(leaf)
	await change.call()
	# the first frame with the new page can be long: let it pass
	await get_tree().process_frame
	await get_tree().process_frame
	Core.sfx("cursor")
	var tw := create_tween()
	tw.tween_method(func(v: float) -> void: m.set_shader_parameter("t", v), 0.0, 1.0, time)
	await tw.finished
	leaf.queue_free()
