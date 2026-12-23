class_name Ui
extends CanvasLayer
## The paper interface: speech, choices, the party strip, small messages, fades and page tears.
## Everything is laid out on a page 720 wide.

const INK := Color("2a1a30")
const INK2 := Color("6a5460")
const GOLD := Color("b0701c")
const CREAM := Color("fff4dc")
const RED := Color("b03a34")
const GREEN := Color("3d7a3c")
const BLUE := Color("2f5a9a")
var body_font: FontFile = preload("res://fonts/body.woff2")
var bold_font: FontFile = preload("res://fonts/bold.woff2")
var title_font: FontFile = preload("res://fonts/title.woff2")
var root := Control.new()
var hud := Control.new()
var shade := ColorRect.new()
var tear := Control.new()
var toasts := VBoxContainer.new()
var inset := Vector4.ZERO
var text_speed := 2
var open := 0 # dialogs up right now
var party := {}
var menu_btn: TextureButton

func _ready() -> void:
	layer = 10
	var th := Theme.new()
	th.default_font = body_font
	th.default_font_size = 30
	th.set_color("font_color", "Label", INK)
	th.set_constant("line_spacing", "Label", 0)
	th.set_stylebox("scroll", "VScrollBar", StyleBoxEmpty.new())
	root.theme = th
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)
	hud.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(hud)
	toasts.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	toasts.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toasts.alignment = BoxContainer.ALIGNMENT_BEGIN
	root.add_child(toasts)
	shade.color = Color(0.086, 0.063, 0.133, 0)
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(shade)
	tear.set_anchors_preset(Control.PRESET_FULL_RECT)
	tear.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(tear)

static func ui_keys() -> Array:
	return ["panel", "panelDark", "button", "buttonOn", "ribbon", "barBack", "barFill", "menuBtn", "backBtn", "cursor", "arrowDown", "marker", "tideSun", "tideMoon", "tideMarker", "spark", "leaf", "petal", "star", "puff", "slash", "flamebit", "iceshard", "boltbit", "hit", "st_poison", "st_sleep", "st_atkUp", "st_defUp", "st_frostUp", "st_charge", "st_barrier", "st_doom", "st_bound", "st_marked", "st_rewind", "st_echo", "st_shell", "st_blades", "st_mirror", "ic_items", "ic_heal", "ic_skills", "ic_equip", "ic_shards", "ic_status", "ic_quests", "ic_save", "ic_settings", "ic_sword", "ic_armor", "ic_ring", "ic_potion", "ic_key", "ic_gold", "ic_attack", "ic_defend", "ic_run"].map(func(x: String) -> String: return "ui/" + x)

func size() -> Vector2:
	return root.get_viewport_rect().size

func read_insets() -> void:
	var v := Core.insets()
	var k := size().x / maxf(1.0, get_window().size.x / maxf(1.0, DisplayServer.screen_get_scale()))
	inset = v * clampf(k, 0.5, 4.0)

# ------------------------------------------------------------------ pieces

## A paper background: 'panel', 'panelDark', 'button', 'buttonOn', 'ribbon'.
func box(id: String, pad := 24.0, scale := 0.55) -> StyleBoxTexture:
	var s := StyleBoxTexture.new()
	s.texture = Art.ui(id, scale)
	var mg: float = {"panel": 60, "panelDark": 60, "button": 40, "buttonOn": 40, "ribbon": 80}.get(id, 20) * Art.meta["ui/" + id].s * scale
	s.set_texture_margin_all(mg)
	if id in ["ribbon", "button", "buttonOn"]:
		s.texture_margin_top = s.texture.get_height() * 0.42
		s.texture_margin_bottom = s.texture.get_height() * 0.42
	s.set_content_margin_all(pad)
	return s

func panel(id := "panel", pad := 28.0) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", box(id, pad))
	return p

func label(t: String, size_ := 30, col := INK, font: Font = null) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_size_override("font_size", size_)
	l.add_theme_color_override("font_color", col)
	if font:
		l.add_theme_font_override("font", font)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func wrapped(t: String, size_ := 30, col := INK) -> Label:
	var l := label(t, size_, col)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return l

func button(t: String, on_press: Callable, o := {}) -> Button:
	var b := Button.new()
	b.text = t
	b.focus_mode = Control.FOCUS_NONE
	b.add_theme_font_override("font", bold_font)
	b.add_theme_font_size_override("font_size", o.get("size", 32))
	for st: String in ["normal", "hover", "pressed", "disabled"]:
		var on: bool = o.get("on", false) or st == "pressed"
		var s := box("buttonOn" if on else "button", 14, 0.5)
		s.content_margin_left = 26
		s.content_margin_right = 26
		if st == "disabled":
			s.modulate_color = Color(0.72, 0.7, 0.74, 0.85)
		b.add_theme_stylebox_override(st, s)
	for c: String in ["font_color", "font_hover_color", "font_pressed_color"]:
		b.add_theme_color_override(c, INK)
	b.add_theme_color_override("font_disabled_color", Color(0.4, 0.35, 0.42))
	b.custom_minimum_size = Vector2(o.get("w", 0), o.get("h", 84))
	b.disabled = o.get("disabled", false)
	if o.has("icon") and Art.has("ui/" + o.icon):
		b.icon = Art.ui(o.icon, 0.4)
		b.add_theme_constant_override("h_separation", 12)
	if o.has("align"):
		b.alignment = o.align
	b.pressed.connect(func() -> void:
		if not o.get("quiet", false):
			Core.sfx("confirm")
		b.pivot_offset = b.size / 2
		b.scale = Vector2(0.95, 0.95)
		b.create_tween().tween_property(b, "scale", Vector2.ONE, 0.12)
		on_press.call())
	return b

func pop_in(c: Control, from := Vector2(0, 40)) -> void:
	await get_tree().process_frame
	if not is_instance_valid(c):
		return
	c.pivot_offset = Vector2(c.size.x / 2, c.size.y)
	c.modulate.a = 0.0
	c.scale = Vector2(1.0, 0.75)
	var tw := c.create_tween().set_parallel()
	tw.tween_property(c, "modulate:a", 1.0, 0.1)
	tw.tween_property(c, "scale", Vector2.ONE, 0.22).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

## A layer that catches every touch while a dialog is up.
func blocker(dim := 0.0) -> Control:
	var c := ColorRect.new()
	c.color = Color(0.09, 0.05, 0.13, dim)
	c.set_anchors_preset(Control.PRESET_FULL_RECT)
	c.mouse_filter = Control.MOUSE_FILTER_STOP
	root.add_child(c)
	open += 1
	c.tree_exited.connect(func() -> void: open -= 1)
	return c

# ------------------------------------------------------------------ speech

## Shows a line, typed out; a tap finishes it, the next tap goes on.
func say(text: String, who := "", look := "") -> void:
	var b := blocker()
	var key := "" if look == "" else (WorldView.look_key({"look": look}) if not look.begins_with("chars/") else look)
	if key != "" and Art.meta.has(key):
		await Art.want([key])
	else:
		key = ""
	var vs := size()
	var p := panel("panel", 34)
	b.add_child(p)
	var w := minf(vs.x - 24, 900)
	p.custom_minimum_size = Vector2(w, 220)
	p.size = Vector2(w, 220)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 18)
	p.add_child(row)
	if key != "":
		var sp := Control.new()
		sp.custom_minimum_size = Vector2(150, 150)
		row.add_child(sp)
	var l := wrapped(text, 33)
	l.size_flags_vertical = Control.SIZE_EXPAND_FILL
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	row.add_child(l)
	await get_tree().process_frame
	p.size = Vector2(w, maxf(220, p.get_combined_minimum_size().y))
	p.position = Vector2((vs.x - w) / 2, vs.y - p.size.y - 20 - inset.z)
	if key != "":
		var pr := Portrait.new()
		pr.material = _flat()
		pr.size = Vector2(230, 270)
		pr.position = p.position + Vector2(-2, p.size.y - 270 - 22)
		pr.show_key(key, 1.0)
		b.add_child(pr)
		pr.modulate.a = 0
		pr.create_tween().tween_property(pr, "modulate:a", 1.0, 0.12)
	if who != "":
		var r := ribbon(who)
		b.add_child(r)
		r.position = p.position + Vector2(190.0 if key != "" else 26.0, -44)
	pop_in(p)
	var speed: float = [30.0, 55.0, 95.0, 100000.0][clampi(text_speed, 0, 3)]
	var tapped := [false]
	b.gui_input.connect(func(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.pressed:
			tapped[0] = true)
	l.visible_characters = 0
	var shown := 0.0
	while shown < text.length() and not tapped[0]:
		shown += get_process_delta_time() * speed
		l.visible_characters = int(shown)
		if _key_ok():
			tapped[0] = true
		await get_tree().process_frame
	l.visible_characters = -1
	tapped[0] = false
	Core.hint("say")
	var a := TextureRect.new()
	a.texture = Art.ui("arrowDown", 0.5)
	b.add_child(a)
	var t := 0.0
	await get_tree().process_frame
	while not tapped[0] and not _key_ok():
		t += get_process_delta_time()
		a.position = p.position + p.size - Vector2(74, 48 - sin(t * 6.0) * 5.0)
		await get_tree().process_frame
	Core.hint("")
	Core.sfx("cursor")
	b.queue_free()

func _key_ok() -> bool:
	return Input.is_action_just_pressed("ui_accept")

var _fm: ShaderMaterial
func _flat() -> ShaderMaterial:
	if _fm == null:
		_fm = ShaderMaterial.new()
		_fm.shader = preload("res://shaders/flat.gdshader")
	return _fm

func portrait(key: String, sz: Vector2, crop := 1.0) -> Portrait:
	var pr := Portrait.new()
	pr.material = _flat()
	pr.custom_minimum_size = sz
	pr.size = sz
	pr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pr.show_key(key, crop)
	return pr

func ribbon(t: String, size_ := 32) -> PanelContainer:
	var r := PanelContainer.new()
	var s := box("ribbon", 6, 0.4)
	s.content_margin_left = 52
	s.content_margin_right = 52
	s.content_margin_top = 6
	s.content_margin_bottom = 12
	r.add_theme_stylebox_override("panel", s)
	var l := label(t, size_, CREAM, title_font)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	r.add_child(l)
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return r

## A question with buttons; returns the index, or -1 for a tap outside when `cancel` is on.
func choose(options: Array, title := "", o := {}) -> int:
	var b := blocker(0.35)
	var vs := size()
	var p := panel("panel", 34)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	p.add_child(v)
	var w := minf(vs.x - 60, 640)
	if title != "":
		var t := wrapped(title, 32)
		t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		t.custom_minimum_size.x = w - 80
		v.add_child(t)
	var picked := [-2]
	var sc := ScrollContainer.new()
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list.add_theme_constant_override("separation", 10)
	sc.add_child(list)
	v.add_child(sc)
	for i in options.size():
		var opt: Variant = options[i]
		var t: String = opt if opt is String else opt.text
		var btn := button(t, func() -> void: picked[0] = i, {"size": 31, "disabled": not opt is String and opt.get("disabled", false)})
		btn.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		list.add_child(btn)
	b.add_child(p)
	p.custom_minimum_size.x = w
	await get_tree().process_frame
	sc.custom_minimum_size.y = minf(list.get_combined_minimum_size().y, vs.y * 0.6)
	p.size = Vector2(w, 0)
	await get_tree().process_frame
	p.position = Vector2((vs.x - p.size.x) / 2, (vs.y - p.size.y) * o.get("at", 0.55))
	pop_in(p)
	if o.get("cancel", false):
		b.gui_input.connect(func(e: InputEvent) -> void:
			if e is InputEventMouseButton and e.pressed:
				picked[0] = -1)
	while picked[0] == -2:
		await get_tree().process_frame
	await get_tree().create_timer(0.08).timeout
	b.queue_free()
	return picked[0]

func ask(text: String, who := "", look := "") -> bool:
	var head := text if who == "" else "%s: %s" % [who, text]
	return await choose(["Yes", "No"], head) == 0

func toast(t: String, hold := 1.6) -> void:
	var r := PanelContainer.new()
	r.add_theme_stylebox_override("panel", box("panelDark", 20, 0.35))
	var l := label(t, 30, CREAM, bold_font)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	r.add_child(l)
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toasts.add_child(r)
	_place_toasts()
	r.modulate.a = 0
	var tw := r.create_tween()
	tw.tween_property(r, "modulate:a", 1.0, 0.15)
	tw.tween_interval(hold)
	tw.tween_property(r, "modulate:a", 0.0, 0.3)
	tw.tween_callback(r.queue_free)

## The name of a place, on a ribbon that unrolls.
var _place: Control
func place_name(t: String) -> void:
	if is_instance_valid(_place):
		_place.queue_free()
	var r := ribbon(t, 44)
	_place = r
	r.position.y = -400
	hud.add_child(r)
	await get_tree().process_frame
	if not is_instance_valid(r):
		return
	r.position = Vector2((size().x - r.size.x) / 2, 190 + inset.x)
	r.pivot_offset = r.size / 2
	r.scale = Vector2(0.1, 1)
	var tw := r.create_tween()
	tw.tween_property(r, "scale", Vector2.ONE, 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_interval(1.7)
	tw.tween_property(r, "scale", Vector2(0.0, 1), 0.25).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	tw.tween_callback(r.queue_free)

func _place_toasts() -> void:
	await get_tree().process_frame
	toasts.position = Vector2((size().x - toasts.size.x) / 2, 180 + inset.x)

# ------------------------------------------------------------------ party strip

var _strip: PanelContainer
func set_party(p: Dictionary) -> void:
	party = p
	if _strip:
		_strip.queue_free()
		_strip = null
	if not p.get("bar", true):
		return
	_strip = PanelContainer.new()
	_strip.add_theme_stylebox_override("panel", box("panelDark", 16, 0.3))
	_strip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 14)
	_strip.add_child(h)
	for x: Dictionary in p.heroes:
		var one := HBoxContainer.new()
		one.add_theme_constant_override("separation", 4)
		var pr := portrait("chars/" + x.id, Vector2(50, 60), 1.0)
		pr.dim = x.hp <= 0
		one.add_child(pr)
		var v := VBoxContainer.new()
		v.alignment = BoxContainer.ALIGNMENT_CENTER
		v.add_theme_constant_override("separation", 3)
		var low: bool = x.hp <= x.mhp * 0.25
		v.add_child(label("%d" % x.hp, 25, Color("ff9a8a") if low else (Color("d8a0ff") if x.get("poison", false) else CREAM), bold_font))
		v.add_child(bar(float(x.hp) / maxf(1, x.mhp), Color("7ac74f") if not low else Color("e0503c"), Vector2(74, 9)))
		v.add_child(bar(float(x.mp) / maxf(1, x.mmp), Color("5a9ae0"), Vector2(74, 7)))
		one.add_child(v)
		h.add_child(one)
	hud.add_child(_strip)
	_strip.position = Vector2(12, 12 + inset.x)
	if menu_btn == null:
		menu_btn = TextureButton.new()
		menu_btn.texture_normal = Art.ui("menuBtn", 0.62)
		menu_btn.focus_mode = Control.FOCUS_NONE
		menu_btn.mouse_filter = Control.MOUSE_FILTER_IGNORE
		hud.add_child(menu_btn)
	menu_btn.position = Vector2(size().x - 122 - inset.y, 12 + inset.x)

func bar(f: float, col: Color, sz: Vector2) -> Control:
	var c := Panel.new()
	c.custom_minimum_size = sz
	var s := StyleBoxFlat.new()
	s.bg_color = Color(0.08, 0.05, 0.12)
	s.set_corner_radius_all(int(sz.y / 2))
	c.add_theme_stylebox_override("panel", s)
	var fl := Panel.new()
	var s2 := StyleBoxFlat.new()
	s2.bg_color = col
	s2.border_color = col.lightened(0.35)
	s2.border_width_top = maxi(1, int(sz.y * 0.25))
	s2.set_corner_radius_all(int(sz.y / 2))
	fl.add_theme_stylebox_override("panel", s2)
	fl.position = Vector2(1, 1)
	fl.size = Vector2(maxf(0, (sz.x - 2) * clampf(f, 0, 1)), sz.y - 2)
	fl.visible = f > 0
	c.add_child(fl)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.set_meta("fill", fl)
	return c

func on_menu_btn(at: Vector2) -> bool:
	if menu_btn == null or not hud.visible:
		return false
	if Rect2(menu_btn.position, Vector2(116, 116)).grow(10).has_point(at):
		return true
	return _strip != null and Rect2(_strip.position, _strip.size).has_point(at)

# ------------------------------------------------------------------ fades and tears

func fade(out: bool, ms: float) -> void:
	var tw := create_tween()
	tw.tween_property(shade, "color:a", 1.0 if out else 0.0, ms / 1000.0)
	await tw.finished

func flash(col: Color, time := 0.4) -> void:
	var f := ColorRect.new()
	f.color = Color(col.r, col.g, col.b, 0.75)
	f.set_anchors_preset(Control.PRESET_FULL_RECT)
	f.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(f)
	var tw := f.create_tween()
	tw.tween_property(f, "color:a", 0.0, time)
	tw.tween_callback(f.queue_free)

## Keeps a picture of the screen as it is, to be torn away in two halves by `rip`.
func hold_page() -> void:
	await RenderingServer.frame_post_draw
	var im := get_viewport().get_texture().get_image()
	var t := ImageTexture.create_from_image(im)
	var vs := size()
	for c in tear.get_children():
		c.queue_free()
	var edge := PackedVector2Array()
	var rng := RandomNumberGenerator.new()
	rng.seed = Time.get_ticks_msec()
	var n := 26
	for i in n + 1:
		var y := vs.y * i / n
		edge.append(Vector2(vs.x * (0.62 - 0.24 * i / n) + rng.randf_range(-16, 16) + sin(i * 0.9) * 18, y))
	for side: int in [0, 1]:
		var pts := PackedVector2Array()
		var rim := PackedVector2Array()
		pts.append(Vector2(0 if side == 0 else vs.x, 0))
		for e in edge:
			pts.append(e)
			rim.append(e)
		pts.append(Vector2(0 if side == 0 else vs.x, vs.y))
		var holder := Node2D.new()
		tear.add_child(holder)
		var poly := Polygon2D.new()
		poly.polygon = pts
		poly.texture = t
		poly.texture_scale = Vector2(t.get_width() / vs.x, t.get_height() / vs.y)
		holder.add_child(poly)
		var ln := Line2D.new()
		ln.points = rim
		ln.width = 13
		ln.default_color = Color("fff3d8")
		ln.joint_mode = Line2D.LINE_JOINT_ROUND
		holder.add_child(ln)

func rip(time := 0.6) -> void:
	var vs := size()
	var i := 0
	var tw := create_tween().set_parallel()
	for h: Node2D in tear.get_children():
		if h.is_queued_for_deletion():
			continue
		var s := -1.0 if i == 0 else 1.0
		tw.tween_property(h, "position", Vector2(s * vs.x * 0.85, 40 * s + 60), time).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN)
		tw.tween_property(h, "rotation", s * 0.16, time).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN)
		i += 1
	if i == 0:
		tw.kill()
		return
	await tw.finished
	for c in tear.get_children():
		c.queue_free()
