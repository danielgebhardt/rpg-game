class_name Portrait
extends Control
## A paper puppet drawn flat, for speech and menus. `crop`: 0 = whole figure, 1 = head and shoulders.

var key := ""
var crop := 0.0
var mirror := false
var dim := false
var t := 0.0

func show_key(k: String, c := 0.0) -> void:
	key = k
	crop = c
	queue_redraw()

func _process(dt: float) -> void:
	t += dt
	if visible and key != "":
		queue_redraw()

func _draw() -> void:
	if key == "" or not Art.meta.has(key) or Art.tex(key) == null:
		return
	var m: Dictionary = Art.meta[key]
	var tex := Art.tex(key)
	var parts: Array = m.parts.duplicate()
	parts.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.z < b.z)
	# bounds of what is drawn
	var lo := Vector2(1e9, 1e9)
	var hi := Vector2(-1e9, -1e9)
	for p: Dictionary in parts:
		if crop > 0.0 and p.n == "weapon":
			continue
		var o := Vector2(p.off[0], p.off[1])
		lo = lo.min(o)
		hi = hi.max(o + Vector2(p.rect[2], p.rect[3]) / m.s)
	if crop > 0.0 and key.begins_with("chars/"):
		var cx: float = m.w / 2.0
		hi.y = lo.y + (hi.y - lo.y) * 0.72
		lo.x = maxf(lo.x, cx - 52)
		hi.x = minf(hi.x, cx + 52)
	var sz := hi - lo
	var k := minf(size.x / sz.x, size.y / sz.y)
	var org := Vector2((size.x - sz.x * k) / 2.0, size.y - sz.y * k)
	if mirror:
		draw_set_transform(Vector2(size.x, 0), 0, Vector2(-1, 1))
	var blink := fmod(t + key.length(), 4.3) < 0.13
	for p: Dictionary in parts:
		if p.n == "eyesShut" and not blink:
			continue
		if p.n == "weapon" and crop > 0.0:
			continue
		var bob := sin(t * 1.9 + p.z * 8.0) * (0.7 if p.n == "head" or p.parent == "head" else 0.0)
		var r := Rect2(p.rect[0], p.rect[1], p.rect[2], p.rect[3])
		draw_texture_rect_region(tex, Rect2(org + (Vector2(p.off[0], p.off[1] + bob) - lo) * k, r.size / m.s * k), r, Color(0.5, 0.5, 0.6) if dim else Color.WHITE)
