extends Node
## Cuts big letters out of coloured card: backs in the lower row of a picture, golden faces in the upper one, and a mesh
## with one hinged pair of quads per letter.

const CELL := Vector2i(230, 270)
const FONT := 176
const SHADER := """
shader_type spatial;
render_mode unshaded, cull_disabled, depth_test_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform sampler2D tex : filter_linear_mipmap, repeat_disable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float t = 0.0;
varying float shine;
void vertex() {
	float i = COLOR.r * 32.0;
	float k = clamp((t - i * 0.09) / 0.55, 0.0, 1.0);
	float j = k - 1.0;
	float e = 1.0 + 2.9 * j * j * j + 1.9 * j * j;
	float a = (1.0 - e) * 1.5 + sin(TIME * 1.1 + i * 0.8) * 0.025 * k;
	float y = VERTEX.y - UV2.y;
	VERTEX.y = UV2.y + y * cos(a);
	VERTEX.z += y * sin(a);
	if (k <= 0.0) VERTEX = vec3(0.0);
	float sweep = fract(TIME * 0.14) * 3.0 - 0.8;
	shine = smoothstep(0.35, 0.0, abs(i / 9.0 + UV.y * 0.2 - sweep)) * COLOR.g;
}
void fragment() {
	vec4 c = texture(tex, UV);
	float n = texture(noise, UV * vec2(3.4, 1.1)).r;
	vec3 col = pow(c.rgb / max(c.a, 0.02), vec3(2.2)) * mix(0.8, 1.16, n);
	ALBEDO = pow(max(col * (1.0 + shine * 0.55), vec3(0.0)), vec3(1.0 / 2.2));
	ALPHA = c.a;
}
"""

class Sheet:
	extends Node2D
	var text := ""
	var font: Font
	func _draw() -> void:
		for i in text.length():
			var ch := text[i]
			var w := font.get_string_size(ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT).x
			var o := Vector2(CELL.x * i + (CELL.x - w) / 2.0, 200)
			for s in 6:
				draw_string_outline(font, o + Vector2(5, 13), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, 26 + s * 6, Color(0.04, 0.0, 0.1, 0.1))
			draw_string_outline(font, o + Vector2(1, 5), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, 38, Color("9b7a58"))
			draw_string_outline(font, o, ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, 38, Color("fff1d2"))
			draw_string_outline(font, o + Vector2(0, 1), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, 25, Color("7c2a4c"))
			draw_string_outline(font, o + Vector2(0, 4), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, 23, Color("4a1a48"))
			o.y += CELL.y
			for s in 4:
				draw_string_outline(font, o + Vector2(3, 8), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, 3 + s * 5, Color(0.08, 0.0, 0.1, 0.15))
			draw_string(font, o + Vector2(1, 5), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, Color("a8521c"))
			draw_string(font, o + Vector2(0, 2.5), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, Color("d98a2a"))
			draw_string(font, o - Vector2(0, 2), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, Color("fff6cc"))
			draw_string(font, o, ch, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT, Color("ffcb58"))

static var _tex: Texture2D

## The picture of the letters (drawn once a visit).
static func cut(host: Node, text: String, font: Font) -> Texture2D:
	if _tex:
		return _tex
	var v := SubViewport.new()
	v.size = Vector2i(CELL.x * text.length(), CELL.y * 2)
	v.transparent_bg = true
	v.disable_3d = true
	v.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	var s := Sheet.new()
	s.text = text
	s.font = font
	v.add_child(s)
	host.add_child(v)
	await host.get_tree().process_frame
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var im := v.get_texture().get_image()
	im.generate_mipmaps()
	_tex = ImageTexture.create_from_image(im)
	v.queue_free()
	return _tex

## The word as a mesh, `width` world units wide, middle of its foot at the origin.
static func mesh(text: String, font: Font, width: float) -> ArrayMesh:
	var adv := []
	var total := 0.0
	for i in text.length():
		var w := font.get_string_size(text[i], HORIZONTAL_ALIGNMENT_LEFT, -1, FONT).x + 9.0
		if i == 0 or i == text.length() - 1:
			w *= 1.18
		adv.append(w)
		total += w
	total += 26
	var k := width / total
	var st := [PackedVector3Array(), PackedVector2Array(), PackedVector2Array(), PackedColorArray()]
	var n := text.length()
	for layer in 2:
		var x := -total / 2 + 13
		for i in n:
			var big := 1.18 if i == 0 or i == n - 1 else 1.0
			var u := (i - (n - 1) / 2.0) / ((n - 1) / 2.0)
			var cx: float = x + adv[i] / 2
			x += adv[i]
			var base := (1.0 - u * u) * 34.0
			var tilt := -u * 0.09
			var foot := (base - 70.0 * big) * k
			var hw: float = CELL.x / 2.0 * big
			var top: float = 200.0 * big
			var bot: float = (200.0 - CELL.y) * big
			var c := Color(i / 32.0, layer, 0)
			var q := [[-hw, top, 0, 0], [hw, top, 1, 0], [hw, bot, 1, 1], [-hw, top, 0, 0], [hw, bot, 1, 1], [-hw, bot, 0, 1]]
			for p: Array in q:
				var v := Vector2(p[0], p[1]).rotated(tilt) + Vector2(cx, base)
				st[0].append(Vector3(v.x * k, v.y * k, layer * 0.16))
				st[1].append(Vector2((i + p[2]) / float(n), (layer + p[3]) / 2.0))
				st[2].append(Vector2(0, foot))
				st[3].append(c)
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = st[0]
	a[Mesh.ARRAY_TEX_UV] = st[1]
	a[Mesh.ARRAY_TEX_UV2] = st[2]
	a[Mesh.ARRAY_COLOR] = st[3]
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return m
