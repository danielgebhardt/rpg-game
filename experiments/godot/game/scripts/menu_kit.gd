extends Control
## The storybook the field menu and the shops are drawn in: a page that turns, cut-paper cards that press,
## a list that is dragged with a finger, framed portraits and the small ornaments around them.
## A page is a function that fills `body` (scrolls), and `foot` (stays); `go` turns to it and `back` returns.

const PAPER := Color("fff3d9")
const PAPER2 := Color("f3e0ba")
const SUN := Color("ffd27c")
const DIM := Color("dccfb6")
const NIGHT := Color("352c5e")
const LINE := Color("cf9d55")
const ROSE := Color("bf4c48")
const HERO := {"kael": Color("4a7fc0"), "lyra": Color("8a5cb8"), "tobin": Color("4c9a66"), "vex": Color("c0504a")}
const SHARD := {"shard1": Color("ff7a3c"), "shard2": Color("7fd08a"), "shard3": Color("9a78e0"), "shard4": Color("7cc8f0"), "shard5": Color("3c8fd0")}
const KIND := {"use": "ic_potion", "weapon": "ic_sword", "armor": "ic_armor", "accessory": "ic_ring", "key": "ic_key"}

signal closed
var ui: Ui
var shut := false
var stack: Array = [] # [{f: Callable, y: scroll}]
var sheet: Control
var body: VBoxContainer
var foot: VBoxContainer
var top: VBoxContainer
var scroller: Scroller
var width := 600.0 # of the text column
var dragged := false # the finger is scrolling, so letting go is no tap
var level := 0
var show_me: Control # opened just now: scroll until all of it can be seen
var seen := {} # bar fractions last shown, so bars slide to their new place
var _note: Control
static var _grain: ImageTexture
static var _icons := {}

func open_book(u: Ui, first: Callable) -> void:
	ui = u
	var b := ui.blocker(0.0)
	ui.root.move_child(b, ui.toasts.get_index())
	level = ui.open
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(self)
	# once the page covers the stage there is no need to go on drawing it (a phone stays cooler)
	var dark := b.create_tween()
	dark.tween_property(b, "color:a", 1.0, 0.24)
	dark.tween_callback(func() -> void: get_viewport().disable_3d = true)
	get_viewport().size_changed.connect(_resized)
	var keys := ["ui/page"]
	for h: String in HERO:
		keys.append("chars/" + h)
	await Art.want(keys)
	stack = [{"f": first, "y": 0.0}]
	_show(1)
	if not shut:
		await closed
	mouse_behavior_recursive = Control.MOUSE_BEHAVIOR_DISABLED
	if get_viewport().size_changed.is_connected(_resized):
		get_viewport().size_changed.disconnect(_resized)
	dark.kill()
	get_viewport().disable_3d = false
	var tw := b.create_tween().set_parallel()
	tw.tween_property(b, "color:a", 0.0, 0.16)
	if is_instance_valid(sheet):
		tw.tween_property(sheet, "position:y", sheet.position.y + 90, 0.16).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		tw.tween_property(sheet, "modulate:a", 0.0, 0.16)
	await tw.finished
	b.queue_free()
	await b.tree_exited

func _exit_tree() -> void:
	get_viewport().disable_3d = false

func close() -> void:
	if not shut:
		shut = true
		closed.emit()

func go(f: Callable) -> void:
	if scroller:
		stack[-1].y = scroller.y
	stack.append({"f": f, "y": 0.0})
	Core.sfx("confirm")
	_show(1)

func back() -> void:
	if shut:
		return
	Core.sfx("cancel")
	if stack.size() <= 1:
		close()
		return
	stack.pop_back()
	_show(-1)

## Draws the page again after something changed, staying where it was scrolled to.
func refresh() -> void:
	if shut or stack.is_empty():
		return
	if scroller:
		stack[-1].y = scroller.y
	_show(0)

func _resized() -> void:
	await get_tree().process_frame
	refresh()

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST and ui != null and ui.open == level:
		back()

func _input(e: InputEvent) -> void:
	if ui == null or shut or ui.open != level:
		return
	if e is InputEventKey and e.pressed and not e.echo and e.keycode in [KEY_ESCAPE, KEY_X, KEY_BACKSPACE]:
		get_viewport().set_input_as_handled()
		back()
	elif e is InputEventKey and e.pressed and e.keycode in [KEY_UP, KEY_DOWN, KEY_PAGEUP, KEY_PAGEDOWN] and scroller:
		scroller.nudge({KEY_UP: -90.0, KEY_DOWN: 90.0, KEY_PAGEUP: -500.0, KEY_PAGEDOWN: 500.0}[e.keycode])

## Makes the current page anew: dir 1 = turned to, -1 = turned back to, 0 = in place.
func _show(dir: int) -> void:
	var old := sheet
	if is_instance_valid(old):
		old.mouse_behavior_recursive = Control.MOUSE_BEHAVIOR_DISABLED
		old.process_mode = Node.PROCESS_MODE_DISABLED
	var vs := ui.size()
	var wide := vs.x > 1000
	var w := minf(vs.x - 22, 960)
	sheet = Control.new()
	sheet.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sheet.size = Vector2(w, vs.y - 24 - ui.inset.x - ui.inset.z)
	sheet.position = Vector2((vs.x - w) / 2 - 2, 8 + ui.inset.x)
	add_child(sheet)
	var bg := PageBack.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sheet.add_child(bg)
	var side := 34.0 if not wide else 48.0
	width = w - side * 2
	var v := col(10)
	v.position = Vector2(side, 26)
	v.size = Vector2(width, sheet.size.y - 26 - 30)
	sheet.add_child(v)
	top = col(10)
	v.add_child(top)
	scroller = Scroller.new()
	scroller.kit = self
	scroller.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(scroller)
	body = scroller.box
	foot = col(10)
	v.add_child(foot)
	show_me = null
	stack[-1].f.call()
	foot.visible = foot.get_child_count() > 0
	scroller.y = stack[-1].y
	scroller.target = show_me
	if dir == 0 or old == null:
		if is_instance_valid(old):
			old.queue_free()
		else:
			sheet.pivot_offset = Vector2(w / 2, sheet.size.y)
			sheet.scale = Vector2(0.96, 0.7)
			sheet.modulate.a = 0.0
			var t0 := sheet.create_tween().set_parallel()
			t0.tween_property(sheet, "scale", Vector2.ONE, 0.22).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			t0.tween_property(sheet, "modulate:a", 1.0, 0.1)
		if is_instance_valid(_note):
			move_child(_note, -1)
		return
	# the leaf that moves hangs on the spine at the left: a new page swings in over the old, an old one swings away
	var leaf := sheet if dir > 0 else old
	move_child(leaf, -1)
	leaf.pivot_offset = Vector2(0, leaf.size.y / 2)
	leaf.scale.x = 0.02 if dir > 0 else 1.0
	var tw := leaf.create_tween().set_parallel()
	if dir > 0:
		tw.tween_property(leaf, "scale:x", 1.0, 0.22).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	else:
		leaf.process_mode = Node.PROCESS_MODE_INHERIT
		tw.tween_property(leaf, "scale:x", 0.02, 0.2).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN)
		tw.tween_property(leaf, "modulate", Color(0.7, 0.62, 0.6), 0.2)
	tw.chain().tween_callback(old.queue_free)

# ------------------------------------------------------------------ pieces

func col(sep := 10) -> VBoxContainer:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", sep)
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return v

func row(sep := 12) -> HBoxContainer:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", sep)
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return h

func gap(h: float, w := 0.0) -> Control:
	var c := Control.new()
	c.custom_minimum_size = Vector2(w, h)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return c

func text(t: String, size_ := 28, colr := Ui.INK, font: Font = null) -> Label:
	var l := ui.label(t, size_, colr, font)
	l.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	return l

## Text that takes the room there is and goes on in the next line.
func para(t: String, size_ := 28, colr := Ui.INK, font: Font = null) -> Label:
	var l := ui.wrapped(t, size_, colr)
	l.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	if font:
		l.add_theme_font_override("font", font)
	return l

func centred(l: Label) -> Label:
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return l

func icon(id: String, px := 60.0, tint := Color.WHITE) -> TextureRect:
	var t := TextureRect.new()
	if not _icons.has(id):
		var tx := Art.ui(id, 1.0)
		if tx:
			var im := tx.get_image()
			im.generate_mipmaps()
			_icons[id] = ImageTexture.create_from_image(im)
	t.texture = _icons.get(id)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	t.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	t.custom_minimum_size = Vector2(px, px)
	t.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	t.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	t.modulate = tint
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return t

## A cut-out card. o: face, pad, r (corner), round, line, lift
func card(o := {}) -> Paper:
	return _dress(Paper.new(), o)

## A card that can be pressed. Also: on, off (greyed, still tells why when pressed), quiet
func tap(f: Callable, o := {}) -> Tap:
	var t := Tap.new()
	t.kit = self
	t.f = f
	t.off = o.get("off", false)
	t.sound = o.get("sound", "cursor")
	if o.get("on", false):
		o["face"] = SUN
	_dress(t, o)
	t.custom_minimum_size.y = o.get("h", 84)
	return t

func _dress(p: Paper, o: Dictionary) -> Paper:
	p.face = o.get("face", PAPER)
	p.line = o.get("line", LINE)
	p.r = o.get("r", 14.0)
	p.round_ = o.get("round", false)
	p.lift = o.get("lift", 5.0)
	var pad: float = o.get("pad", 18.0)
	var s := StyleBoxEmpty.new()
	s.content_margin_left = pad + 4
	s.content_margin_right = pad + 4
	s.content_margin_top = pad
	s.content_margin_bottom = pad + 2
	p.add_theme_stylebox_override("panel", s)
	p.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return p

## A button with a caption and maybe a picture. Also: gold (the thing to do), red, size, icon
func btn(t: String, f: Callable, o := {}) -> Tap:
	if o.get("gold", false):
		o["face"] = SUN
	if o.get("red", false):
		o["face"] = ROSE
		o["line"] = Color("f3c27a")
	o["pad"] = o.get("pad", 10)
	var b := tap(f, o)
	var h := row(12)
	h.alignment = BoxContainer.ALIGNMENT_CENTER
	if o.has("icon"):
		h.add_child(icon(o.icon, o.get("px", 48)))
	var c := Ui.CREAM if o.get("red", false) else Ui.INK
	var l := centred(para(t, o.get("size", 30), c, ui.bold_font))
	if o.has("icon"):
		l.autowrap_mode = TextServer.AUTOWRAP_OFF
		l.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	h.add_child(l)
	b.add_child(h)
	return b

## The top of a page: the way back, a chapter heading and a flourish. `right` fills the other corner.
func heading(t: String, pic := "", right: Control = null) -> void:
	var h := row(8)
	var b := Badge.new()
	b.kit = self
	b.f = back
	b.custom_minimum_size = Vector2(88, 88)
	b.add_theme_stylebox_override("panel", StyleBoxEmpty.new())
	b.add_child(_full(icon("backBtn", 84)))
	b.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	h.add_child(b)
	var m := row(14)
	m.alignment = BoxContainer.ALIGNMENT_CENTER
	if pic != "":
		m.add_child(icon(pic, 66))
	var l := centred(text(t, 54, Color("7a2f34"), ui.title_font))
	var room := width - 16 - 88 * 2 - (80 if pic != "" else 0)
	var need := ui.title_font.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 54).x
	if need > room:
		l.add_theme_font_size_override("font_size", maxi(38, int(54 * room / need)))
		if need * 38 / 54 > room:
			l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			l.custom_minimum_size.x = room
	m.add_child(l)
	h.add_child(m)
	if right == null:
		right = gap(0, 88)
	right.size_flags_horizontal = Control.SIZE_SHRINK_END
	h.add_child(right)
	top.add_child(h)
	top.add_child(flourish())

func _full(c: Control) -> Control:
	c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	return c

func flourish(h := 26.0) -> Control:
	var f := Flourish.new()
	f.custom_minimum_size = Vector2(0, h)
	f.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return f

## A small heading between two lines, inside a page.
func section(t: String) -> Control:
	var h := row(14)
	for i in 2:
		var r := Rule.new()
		r.left = i == 0
		r.custom_minimum_size = Vector2(30, 30)
		r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		h.add_child(r)
	var l := text(t, 34, Color("8a4a1c"), ui.title_font)
	h.add_child(l)
	h.move_child(l, 1)
	return h

func meter(id: String, v: float, mx: float, colr: Color, h := 14.0) -> Meter:
	var m := Meter.new()
	var f := clampf(v / maxf(1.0, mx), 0, 1)
	m.f = seen.get(id, f)
	m.colr = colr
	m.custom_minimum_size = Vector2(40, h)
	m.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	m.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	m.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if m.f != f:
		m.ready.connect(func() -> void: m.create_tween().tween_property(m, "f", f, 0.24).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT))
	seen[id] = f
	return m

## Somebody in an arched window. `whole` shows the figure from head to foot.
func frame(key: String, sz: Vector2, colr: Color, o := {}) -> Frame:
	var f := Frame.new()
	f.custom_minimum_size = sz
	f.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	f.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	f.colr = colr
	f.under = o.get("under", PAPER) * Color(0.963, 0.963, 0.963) # as the card looks with its grain
	f.mouse_filter = Control.MOUSE_FILTER_IGNORE
	f.clip_contents = true
	if Art.meta.has(key):
		var whole: bool = o.get("whole", false)
		var k := 0.94 if whole else 1.06
		var pr := ui.portrait(key, sz * k, 0.0 if whole else 1.0)
		pr.position = Vector2(sz.x * (1 - k) / 2, sz.y * (0.98 - k) if whole else sz.y * 0.1)
		pr.dim = o.get("dim", false)
		f.add_child(pr)
	var rim := Rim.new()
	rim.under = f.under
	rim.set_anchors_preset(Control.PRESET_FULL_RECT)
	rim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	f.add_child(rim)
	return f

## One tab per hero; the chosen one is gold.
func hero_tabs(heroes: Array, cur: String, f: Callable) -> Control:
	var h := row(8)
	for x: Dictionary in heroes:
		var on: bool = x.id == cur
		var t := tap(func() -> void: f.call(x.id), {"on": on, "pad": 7, "r": 12.0})
		var v := col(0)
		v.alignment = BoxContainer.ALIGNMENT_CENTER
		v.add_child(frame("chars/" + x.id, Vector2(84, 84), HERO.get(x.id, NIGHT), {"under": SUN if on else PAPER, "dim": x.hp <= 0}))
		v.add_child(centred(text(x.name, 27, Ui.INK, ui.bold_font)))
		t.add_child(v)
		h.add_child(t)
	return h

## Heroes to hand something to. `ok` says who can take it; `f` gets the hero's id.
func targets(heroes: Array, ok: Callable, f: Callable) -> Control:
	var h := row(8)
	for x: Dictionary in heroes:
		var can: bool = ok.call(x)
		var t := tap(func() -> void: f.call(x.id), {"pad": 9, "r": 12.0, "off": not can, "face": PAPER if can else DIM, "sound": ""})
		var v := col(3)
		v.add_child(frame("chars/" + x.id, Vector2(80, 80), HERO.get(x.id, NIGHT), {"under": PAPER if can else DIM, "dim": x.hp <= 0}))
		v.add_child(centred(text(x.name, 25, Ui.INK, ui.bold_font)))
		v.add_child(centred(text("%d/%d" % [x.hp, x.mhp], 24, hp_ink(x))))
		v.add_child(meter("hp" + x.id, x.hp, x.mhp, hp_col(x), 11))
		v.add_child(centred(text("%d/%d" % [x.mp, x.mmp], 24, Ui.BLUE)))
		v.add_child(meter("mp" + x.id, x.mp, x.mmp, Color("5a9ae0"), 11))
		t.add_child(v)
		h.add_child(t)
	return h

func hp_col(x: Dictionary) -> Color:
	return Color("d8483a") if x.hp <= x.mhp * 0.25 else (Color("a878d8") if x.get("poison", false) else Color("6cb84a"))

func hp_ink(x: Dictionary) -> Color:
	return Ui.RED if x.hp <= x.mhp * 0.25 else Ui.INK

## The changes in "ATK 38>26 MAG 138>111" as a list of [stat, from, to].
static func changes(s: String) -> Array:
	var out := []
	var re := RegEx.create_from_string("([A-Z]+) (-?\\d+)>(-?\\d+)")
	for m in re.search_all(s):
		out.append([m.get_string(1), int(m.get_string(2)), int(m.get_string(3))])
	return out

## "+9 ATK" in green, "-2 SPD" in red, going on in the next line when there are many.
func change_tags(s: String, size_ := 26) -> Control:
	var h := HFlowContainer.new()
	h.add_theme_constant_override("h_separation", 16)
	h.add_theme_constant_override("v_separation", 0)
	h.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var ch := changes(s)
	for c: Array in ch:
		var d: int = c[2] - c[1]
		h.add_child(text("%s%d %s" % ["+" if d > 0 else "", d, c[0]], size_, Ui.GREEN if d > 0 else Ui.RED, ui.bold_font))
	if ch.is_empty():
		h.add_child(text("No change", size_, Ui.INK2))
	return h

## A line that pops up over the page for a moment.
func note(t: String, good := true) -> void:
	if t == "":
		return
	if is_instance_valid(_note):
		_note.queue_free()
	var p := card({"face": NIGHT if good else Color("7a2f34"), "line": Color("f3c27a"), "pad": 20})
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(centred(para(t, 30, Ui.CREAM, ui.bold_font)))
	var w := minf(width - 180, 640)
	p.custom_minimum_size.x = w
	p.size = Vector2(w, 80)
	add_child(p)
	_note = p
	p.modulate.a = 0.0
	await get_tree().process_frame
	if not is_instance_valid(p):
		return
	p.size = Vector2(w, 0)
	p.position = Vector2((ui.size().x - w) / 2, 16 + ui.inset.x)
	p.pivot_offset = p.size / 2
	p.scale = Vector2(0.8, 0.8)
	var tw := p.create_tween()
	tw.tween_property(p, "modulate:a", 1.0, 0.08)
	tw.parallel().tween_property(p, "scale", Vector2.ONE, 0.2).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_interval(1.3 + t.length() * 0.022)
	tw.tween_property(p, "modulate:a", 0.0, 0.2)
	tw.tween_callback(p.queue_free)

## Shows what an action answered; true if it worked.
func said(r: Variant) -> bool:
	if not r is Dictionary:
		note("That didn't work.", false)
		return false
	note(str(r.get("text", "")), r.get("ok", false))
	return r.get("ok", false)

static func num(n: Variant) -> String:
	var s := str(int(n))
	var out := ""
	for i in s.length():
		if i > 0 and (s.length() - i) % 3 == 0:
			out += ","
		out += s[i]
	return out

static func grain() -> ImageTexture:
	if _grain == null:
		var src := Art.paper_noise.get_image()
		src.clear_mipmaps()
		var d := src.get_data()
		for i in d.size():
			d[i] = 236 + d[i] * 19 / 255
		var im := Image.create_from_data(src.get_width(), src.get_height(), false, Image.FORMAT_L8, d)
		im.generate_mipmaps()
		_grain = ImageTexture.create_from_image(im)
	return _grain

# ------------------------------------------------------------------ things that draw themselves

## A card of cut paper: its shadow, its thickness, the face with a fine gold line; corners notched like a label.
class Paper:
	extends PanelContainer
	var face := Color.WHITE
	var line := Color.WHITE
	var r := 14.0
	var round_ := false
	var lift := 5.0
	var sunk := false
	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		texture_repeat = CanvasItem.TEXTURE_REPEAT_ENABLED
		resized.connect(queue_redraw)
	static func shape(a: Rect2, r_: float, convex: bool) -> PackedVector2Array:
		var p := PackedVector2Array()
		var q := minf(r_, minf(a.size.x, a.size.y) / 2.0 - 0.5)
		var cs := [a.position, Vector2(a.end.x, a.position.y), a.end, Vector2(a.position.x, a.end.y)]
		for i in 4:
			for k in 7:
				var c: Vector2 = cs[i]
				if convex:
					var ctr: Vector2 = c + Vector2(q if i in [0, 3] else -q, q if i < 2 else -q)
					p.append(ctr + Vector2.from_angle(PI + i * PI / 2 + k / 6.0 * PI / 2) * q)
				else:
					p.append(c + Vector2.from_angle(PI / 2 + i * PI / 2 - k / 6.0 * PI / 2) * q)
		return p
	func _draw() -> void:
		var a := Rect2(3, 2, size.x - 6, size.y - 4 - lift)
		if a.size.x < 8 or a.size.y < 8:
			return
		var down := lift * 0.6 if sunk else 0.0
		for s: Array in [[lift + 5, 0.07], [lift + 3, 0.09], [lift + 1, 0.12]]:
			draw_colored_polygon(shape(Rect2(a.position + Vector2(1.5, s[0]), a.size), r, round_), Color(0.2, 0.08, 0.1, s[1]))
		var under := shape(Rect2(a.position + Vector2(0, lift * 0.7), a.size), r, round_)
		draw_colored_polygon(under, face.darkened(0.32))
		a.position.y += down
		var pts := shape(a, r, round_)
		var uv := PackedVector2Array()
		for p in pts:
			uv.append((p + global_position.posmod(97.0)) / 256.0)
		draw_polygon(pts, PackedColorArray([face]), uv, load("res://scripts/menu_kit.gd").grain())
		pts.append(pts[0])
		draw_polyline(pts, face.lightened(0.45), 1.6, true)
		var inner := shape(a.grow(-6), r, round_)
		inner.append(inner[0])
		draw_polyline(inner, Color(line, 0.75), 1.6, true)

class Tap:
	extends Paper
	var kit: Control
	var f: Callable
	var off := false
	var sound := "cursor"
	func _init() -> void:
		super()
		mouse_filter = Control.MOUSE_FILTER_STOP
	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseMotion and sunk and kit.dragged:
			_sink(false)
		if not (e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT):
			return
		if e.pressed:
			_sink(true)
		elif sunk:
			_sink(false)
			if not kit.dragged and Rect2(Vector2.ZERO, size).has_point(e.position) and not kit.shut:
				if sound != "" and not off:
					Core.sfx(sound)
				f.call()
	func _sink(on: bool) -> void:
		sunk = on
		pivot_offset = size / 2
		scale = Vector2(0.98, 0.98) if on else Vector2.ONE
		queue_redraw()

## A bare picture that can be pressed.
class Badge:
	extends Tap
	func _draw() -> void:
		pass

## The page itself, with the edges of the pages under it and the shade of the spine.
class PageBack:
	extends Control
	func _init() -> void:
		resized.connect(queue_redraw)
	func _draw() -> void:
		for i: int in [4, 3, 2, 1]:
			var o := Vector2(i * 2.6, i * 3.0)
			draw_style_box(_flat(Color("e9d3a6").darkened(0.08 if i % 2 == 0 else 0.26)), Rect2(o + Vector2(4, 4), size - Vector2(8, 4)))
		var t := Art.tex("ui/page")
		if t:
			var s := StyleBoxTexture.new()
			var r: Array = Art.meta["ui/page"].parts[0].rect
			s.texture = t
			s.region_rect = Rect2(r[0] + 20, r[1] + 20, r[2] - 40, r[3] - 40)
			s.set_texture_margin_all(44)
			draw_style_box(s, Rect2(Vector2.ZERO, size))
		else:
			draw_rect(Rect2(Vector2.ZERO, size), Color("f1dfba"))
		var w := 46.0
		var dark := Color(0.35, 0.16, 0.1, 0.4)
		var none := Color(dark, 0.0)
		draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(w, 0), Vector2(w, size.y), Vector2(0, size.y)]), PackedColorArray([dark, none, none, dark]))
		draw_rect(Rect2(Vector2.ZERO, size), Color(1, 0.97, 0.86, 0.8), false, 2.0)
	func _flat(c: Color) -> StyleBoxFlat:
		var s := StyleBoxFlat.new()
		s.bg_color = c
		s.set_corner_radius_all(4)
		return s

class Flourish:
	extends Control
	func _init() -> void:
		resized.connect(queue_redraw)
	func _draw() -> void:
		var c := Vector2(size.x / 2, size.y / 2)
		var g := Color("b0701c")
		var arm := minf(size.x / 2 - 20, 250)
		for s: float in [-1.0, 1.0]:
			draw_polygon(PackedVector2Array([c + Vector2(s * 26, -1.6), c + Vector2(s * arm, 0), c + Vector2(s * 26, 1.6)]), PackedColorArray([g]))
			draw_arc(c + Vector2(s * 44, -7), 7, PI * 0.5, PI * (0.5 - s * 1.35), 14, g, 2.0, true)
			draw_arc(c + Vector2(s * 66, 5), 5, -PI * 0.5, PI * (-0.5 + s * 1.35), 12, g, 1.8, true)
			_gem(c + Vector2(s * (arm * 0.62), 0), 5, g)
			draw_circle(c + Vector2(s * (arm + 8), 0), 2.6, g, true, -1.0, true)
		_gem(c, 11, Color("7a2f34"))
		_gem(c, 6, Color("ffd27c"))
	func _gem(p: Vector2, r: float, c: Color) -> void:
		draw_colored_polygon(PackedVector2Array([p + Vector2(0, -r), p + Vector2(r, 0), p + Vector2(0, r), p + Vector2(-r, 0)]), c)

class Rule:
	extends Control
	var left := true
	func _init() -> void:
		resized.connect(queue_redraw)
	func _draw() -> void:
		var y := size.y / 2
		var a := 0.0 if left else size.x
		var b := size.x if left else 0.0
		var g := Color("c08a4a")
		draw_polygon(PackedVector2Array([Vector2(a, y), Vector2(b, y - 1.8), Vector2(b, y + 1.8)]), PackedColorArray([Color(g, 0.0), g, g]))
		draw_circle(Vector2(b, y), 4.0, g, true, -1.0, true)

class Meter:
	extends Control
	var f := 0.0:
		set(v):
			f = v
			queue_redraw()
	var colr := Color.WHITE
	func _init() -> void:
		resized.connect(queue_redraw)
	func _draw() -> void:
		var h := size.y
		_pill(Rect2(0, 0, size.x, h), Color("4a3350"))
		var w := (size.x - 4) * f
		if f > 0:
			w = maxf(w, h - 4)
			_pill(Rect2(2, 2, w, h - 4), colr)
			if w > h:
				draw_rect(Rect2(h / 2, 3, w - h + 3, maxf(1.5, h * 0.2)), Color(colr.lightened(0.5), 0.8))
	func _pill(a: Rect2, c: Color) -> void:
		draw_colored_polygon(Paper.shape(a, a.size.y / 2, true), c)

## A painted window: sky, sun and hills in the colour of whoever stands in it.
class Frame:
	extends Control
	var colr := Color.WHITE
	var under := Color.WHITE
	func _draw() -> void:
		var hi := colr.lightened(0.62)
		var lo := colr.lightened(0.12)
		draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(size.x, 0), size, Vector2(0, size.y)]), PackedColorArray([lo, lo, hi, hi]))
		draw_circle(Vector2(size.x * 0.5, size.y * 0.42), size.x * 0.4, Color(1, 0.96, 0.8, 0.26), true, -1.0, true)
		draw_circle(Vector2(size.x * 0.5, size.y * 0.42), size.x * 0.3, Color(1, 0.96, 0.8, 0.3), true, -1.0, true)
		draw_circle(Vector2(size.x * 0.1, size.y * 1.22), size.x * 0.62, colr.darkened(0.12), true, -1.0, true)
		draw_circle(Vector2(size.x * 0.98, size.y * 1.3), size.x * 0.7, colr.darkened(0.28), true, -1.0, true)

## The arch in front of the window: card over the corners, then the gold frame.
class Rim:
	extends Control
	var under := Color.WHITE
	func _init() -> void:
		resized.connect(queue_redraw)
	func _draw() -> void:
		var w := size.x
		var h := size.y
		var r := minf(w / 2.0, h * 0.5)
		var arch := PackedVector2Array()
		for k in 25:
			var a := PI + k / 24.0 * PI
			arch.append(Vector2(w / 2 + cos(a) * w / 2, r + sin(a) * r))
		var left := PackedVector2Array([Vector2(-2, -2), Vector2(w / 2, -2)])
		var right := PackedVector2Array([Vector2(w + 2, -2), Vector2(w + 2, r)])
		for k in 13:
			left.append(arch[12 - k])
			right.append(arch[24 - k])
		left.append(Vector2(-2, r))
		right.append(Vector2(w / 2, -2))
		draw_colored_polygon(left, under)
		draw_colored_polygon(right, under)
		for z: Array in [[2.5, Color("8a4a1c"), 5.0], [2.5, Color("e6b45a"), 2.6]]:
			var m: float = z[0]
			var q := PackedVector2Array([Vector2(m, h - m)])
			for a in arch:
				q.append(Vector2(clampf(a.x, m, w - m), maxf(a.y, m)))
			q.append(Vector2(w - m, h - m))
			q.append(Vector2(m, h - m))
			draw_polyline(q, z[1], z[2], true)

## A list pulled up and down with a finger (also from on top of its cards), the wheel or the arrow keys.
class Scroller:
	extends Control
	var kit: Control
	var box := VBoxContainer.new()
	var y := 0.0
	var vel := 0.0
	var target: Control
	var _press := Vector2.ZERO
	var _y0 := 0.0
	var _held := false
	var _pull := false
	var _age := 0
	var _to := -1.0
	var _long := false
	var _edge := Edge.new()
	func _init() -> void:
		clip_contents = true
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		box.add_theme_constant_override("separation", 10)
		box.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(box)
		_edge.set_anchors_preset(Control.PRESET_FULL_RECT)
		_edge.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(_edge)
		resized.connect(_fit)
		box.minimum_size_changed.connect(_fit)
	func _fit() -> void:
		var h := box.get_combined_minimum_size().y
		_long = _long or (_age > 1 and h > size.y + 2) # leaves room for the mark at the side
		box.size = Vector2(size.x - (10 if _long else 0), h)
		box.position = Vector2(0, -y)
	func limit() -> float:
		return maxf(0.0, box.size.y - size.y)
	func nudge(d: float) -> void:
		_to = clampf((y if _to < 0 else _to) + d, 0, limit())
	func _input(e: InputEvent) -> void:
		if kit.ui.open != kit.level or kit.shut:
			return
		if e is InputEventMouseButton:
			if e.button_index == MOUSE_BUTTON_LEFT:
				if e.pressed:
					kit.dragged = false
					_held = get_global_rect().has_point(e.position)
					_pull = false
					_press = e.position
					_y0 = y
					if absf(vel) > 200.0:
						kit.dragged = true # this touch stops the list, it isn't a tap
					vel = 0.0
					_to = -1.0
				else:
					_held = false
					_pull = false
			elif e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
				nudge(-110.0 if e.button_index == MOUSE_BUTTON_WHEEL_UP else 110.0)
		elif e is InputEventMouseMotion and _held:
			var d: float = e.position.y - _press.y
			if not _pull and absf(d) > 16.0:
				_pull = true
				kit.dragged = true
				_press.y += signf(d) * 16.0
				d = e.position.y - _press.y
			if _pull:
				var was := y
				y = _y0 - d
				var l := limit()
				if y < 0:
					y *= 0.35
				elif y > l:
					y = l + (y - l) * 0.35
				vel = lerpf(vel, (y - was) / maxf(0.008, get_process_delta_time()), 0.4)
	func _process(dt: float) -> void:
		_age += 1
		if _age < 4:
			_fit()
			return
		var l := limit()
		if target != null:
			if is_instance_valid(target):
				var t0 := target.global_position.y - box.global_position.y
				var t1 := t0 + target.size.y + 12
				if t1 > y + size.y:
					_to = minf(t0 - 8, t1 - size.y)
				elif t0 < y:
					_to = maxf(0, t0 - 8)
				if _to >= 0:
					_to = clampf(_to, 0, l)
			target = null
		if not _held:
			if _to >= 0:
				y = lerpf(y, _to, 1.0 - exp(-dt * 16.0))
				if absf(y - _to) < 1.0:
					y = _to
					_to = -1.0
			elif y < 0 or y > l:
				vel = 0.0
				y = lerpf(y, clampf(y, 0, l), 1.0 - exp(-dt * 18.0))
				if absf(y - clampf(y, 0, l)) < 0.7:
					y = clampf(y, 0, l)
			else:
				y += vel * dt
				vel *= exp(-dt * 3.6)
				if absf(vel) < 12.0:
					vel = 0.0
		box.position.y = -roundf(y)
		_edge.set_to(y, l, size.y)

## Shade where the list slips under the page, and a thin mark of where it is.
class Edge:
	extends Control
	var _s := Vector3.ZERO
	func set_to(y: float, l: float, h: float) -> void:
		var n := Vector3(roundf(y), roundf(l), h)
		if n != _s:
			_s = n
			queue_redraw()
	func _draw() -> void:
		if _s.y < 2:
			return
		var c := Color(0.36, 0.17, 0.1, 0.32)
		var o := Color(c, 0.0)
		var w := size.x
		var h := size.y
		if _s.x > 2:
			draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(w, 0), Vector2(w, 16), Vector2(0, 16)]), PackedColorArray([c, c, o, o]))
		if _s.x < _s.y - 2:
			draw_polygon(PackedVector2Array([Vector2(0, h - 16), Vector2(w, h - 16), Vector2(w, h), Vector2(0, h)]), PackedColorArray([o, o, c, c]))
		var k := maxf(50, h * h / (h + _s.y))
		var at := clampf(_s.x / _s.y, 0, 1) * (h - k)
		draw_rect(Rect2(w - 4, at, 4, k), Color(0.55, 0.3, 0.12, 0.55))

## An arrow for better or worse.
class Better:
	extends Control
	var up := true
	func _draw() -> void:
		var w := size.x
		var h := size.y
		var y := func(v: float) -> float: return v if up else h - v
		var p := PackedVector2Array([Vector2(w / 2, y.call(0.0)), Vector2(w, y.call(h * 0.5)), Vector2(w * 0.7, y.call(h * 0.5)), Vector2(w * 0.7, y.call(h)), Vector2(w * 0.3, y.call(h)), Vector2(w * 0.3, y.call(h * 0.5)), Vector2(0, y.call(h * 0.5))])
		draw_colored_polygon(p, Color("3d7a3c") if up else Color("b03a34"))
