extends Node
## The front of the book: the pop-up title, the save card, the chapters, the prologue and the last page.

const Stage := preload("res://scripts/title_stage.gd")
const Word := preload("res://scripts/title_word.gd")
const LAYERS := ["ui/title_sky", "ui/title_far", "ui/title_mid", "ui/title_near", "ui/title_shard"]
# the original's opening lines, a page at a time
const PROLOGUE := [
	["For three hundred years", "the Dawnshard, a crystal", "of living light,"],
	["kept the Long Night out", "of the land of Aldmere."],
	["Then, one quiet autumn night,"],
	["the sky split open..."],
]
const THANKS := ["The Dawnshard shines again over Aldmere.", "Thank you for playing!"]
const PAPER := Color("f0dfba")

var main: Node
var ending := false
var ui: Ui
var stage: Stage
var face := CanvasLayer.new()
var root := Control.new()
var info := {}
var scene := "" # "title", "page" or "" while something is changing
var page := 0
var word: MeshInstance3D
var word_y := 0.0
var word_w := 0.0
var tag: Control
var gone := false
var menu: Control
var tapped := false
var skipped := false

func _ready() -> void:
	ui = main.ui
	info = Core.ask("title")
	face.layer = 5
	add_child(face)
	root.theme = ui.root.theme
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	face.add_child(root)
	stage = Stage.new()
	add_child(stage)
	if ending:
		await _last_page()
	else:
		await Art.want(_title_keys())
		await Word.cut(self, "DAWNSHARD", ui.title_font)
		if gone:
			return
		_title(true)
	JavaScriptBridge.eval("DSBooted=1;DSReady()")
	if ui.shade.color.a > 0.0:
		ui.fade(false, 400)
	get_tree().root.size_changed.connect(_resized)

func _title_keys() -> Array:
	var keys := LAYERS.duplicate()
	keys.append_array(["ui/petal", "ui/leaf", "ui/puff", "ui/spark", "props/pine"])
	if info.save != null:
		for p: Dictionary in info.save.party:
			keys.append("chars/" + p.id)
	return keys

func _input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed or e is InputEventKey and e.pressed and not e.echo:
		Core.ask("audio.unlock")
		if e is InputEventKey and not e.keycode in [KEY_SPACE, KEY_ENTER, KEY_Z]:
			return
		tapped = true

func _process(dt: float) -> void:
	if gone:
		return
	# a game started from outside (the tests do this) brings its first events here: hand them on
	var evs := Core.tick(minf(dt, 0.1) * 1000.0)
	if not evs.is_empty():
		_hand_over(evs)
		return
	if is_instance_valid(word):
		word.material_override.set_shader_parameter("t", word.get_meta("t"))

func _hand_over(evs: Array) -> void:
	gone = true
	main.loading = true
	main.start_game()
	for e: Dictionary in evs:
		if e.t == "map":
			ui.shade.color.a = 1.0
			_drop()
		await main._event(e)
	main.loading = false
	_drop()
	queue_free()

## Takes the book away; the world's own camera takes over.
func _drop() -> void:
	face.visible = false
	if stage:
		stage.queue_free()
		stage = null
	word = null
	main.world.cam.make_current()

## Closes the book and starts the game that `req` asks for.
func _begin(req: String, args := {}) -> void:
	gone = true
	scene = ""
	await ui.fade(true, 350)
	_drop()
	Core.ask(req, args)
	main.start_game()
	queue_free()

func _resized() -> void:
	if gone or stage == null:
		return
	var was := stage.vs
	stage.fit()
	ui.read_insets()
	if stage.vs == was:
		return
	if scene == "title":
		_title(false)
	elif scene == "page":
		_tableau(page, false)
		_words(page, false)

func _wipe() -> void:
	for c in root.get_children():
		c.queue_free()
	menu = null
	tag = null
	word = null

# ------------------------------------------------------------------ the title

func _title(fold: bool) -> void:
	scene = "title"
	_wipe()
	stage.clear()
	var vs := stage.vs
	var framed := vs.x > vs.y * 0.55
	var s := vs.y * (0.95 if framed else 1.05) / 1400.0
	var mid := vs.x / 2
	var foot := vs.y / 2 + 700.0 * s
	var at := func(x: float, y: float) -> Vector2: return Vector2(mid + (x - 400.0) * s, vs.y / 2 + (y - 700.0) * s)
	var gem: Vector2 = at.call(400, 505)
	var warm := Vector4((gem.x - mid) * 0.01, (vs.y / 2 - gem.y) * 0.01, 5.2 * s, 0.55)
	var add := func(key: String, z: float, k: float, o: Dictionary, delay: float) -> Node3D:
		var w := warm
		# the light sits in the picture, so spread it with the depth
		var f := (stage.D - z) / stage.D
		w = Vector4(w.x * f, w.y * f, w.z * f, w.w * o.get("warm", 1.0))
		o.erase("warm")
		o["light"] = w
		var n: MeshInstance3D = stage.piece(key, Vector2(mid, foot), z, s * k, o)
		if fold:
			stage.rise(n, delay, 0.9)
		return n
	add.call("ui/title_sky", -13.0, 1.06, {"warm": 0.5}, 0.0)
	# clouds of card, drifting
	for c: Array in [[120, 560, 1.7, -11.0, 0.55], [690, 610, 1.5, -10.4, 0.7], [250, 690, 1.25, -9.6, 0.85], [600, 720, 1.1, -9.4, 0.8]]:
		var cl := stage.piece("ui/puff", at.call(c[0], c[1]), c[3], s * c[2], {"tint": Color(0.36, 0.26, 0.66).lerp(Color(0.95, 0.62, 0.72), c[4] - 0.45), "light": warm})
		var tw := cl.create_tween().set_loops()
		var x: float = cl.position.x
		tw.tween_property(cl, "position:x", x + 0.9 * signf(400 - c[0]), 13.0 + c[2] * 4).set_trans(Tween.TRANS_SINE)
		tw.tween_property(cl, "position:x", x, 13.0 + c[2] * 4).set_trans(Tween.TRANS_SINE)
		if fold:
			_grow(cl, 0.55 + c[4] * 0.4)
	add.call("ui/title_far", -8.0, 1.09, {"tint": Color(1.0, 0.96, 1.05)}, 0.22)
	var glow := stage.quad(Vector2(1150, 1150) * s, gem, -6.0, stage.GLOW, {"power": 0.85})
	var gems := stage.piece("ui/title_shard", gem + Vector2(0, 252) * s, -5.0, s * 1.2)
	add.call("ui/title_mid", -3.6, 1.12, {"tint": Color(1.02, 0.98, 1.04)}, 0.4)
	stage.drift("ui/spark", 16, Vector2(380, 520) * s, gem, -2.5, 0.42 * s, Color(1.6, 1.1, 0.5), Color(1.5, 1.4, 1.0), 1.0)
	var sh := stage.shadow("ui/title_near", Vector2(mid, foot), -1.6, s * 1.02, "", 0.42)
	var near: Node3D = add.call("ui/title_near", 0.0, 1.02, {"warm": 0.5}, 0.58)
	stage.drift("ui/petal", 13, Vector2(900, 1500) * s, Vector2(mid, vs.y / 2), 1.0, 0.62 * s, Color(1.0, 0.55, 0.6), Color(1.0, 0.75, 0.45))
	stage.drift("ui/leaf", 6, Vector2(900, 1500) * s, Vector2(mid, vs.y / 2), 1.5, 0.6 * s, Color(0.95, 0.5, 0.2), Color(0.75, 0.3, 0.45))
	if fold:
		stage.rise(sh, 0.58, 0.9)
		_grow(gems, 0.95, 0.9)
		_grow(glow, 1.1, 1.2)
	var bob := gems.create_tween().set_loops()
	bob.tween_property(gems, "position:y", gems.position.y + 0.16, 2.1).set_trans(Tween.TRANS_SINE)
	bob.tween_property(gems, "position:y", gems.position.y - 0.02, 2.1).set_trans(Tween.TRANS_SINE)
	var hole := Rect2(mid - 385 * s, vs.y / 2 - 680 * s, 770 * s, 1360 * s)
	if framed:
		stage.sheet(hole, 60, Color("2c1c40"), Color("b0701c"), Color("f0dcb4"))
		# a wider window shows more of the cover: gold stars and a wood of dark card along its foot
		var side := (vs.x - hole.size.x) / 2 - 60 * s
		var i := 0
		while i * 105 * s < side:
			for d: float in [-1.0, 1.0]:
				var x := mid + d * (hole.size.x / 2 + (125 + i * 105) * s)
				stage.piece("props/pine", Vector2(x, vs.y + (6 + (i * 37 % 60)) * s), 0.0, (1.5 + (i * 7 % 5) * 0.22) * s, {"tint": Color(0.36, 0.2, 0.62).darkened((i % 3) * 0.12)})
				stage.piece("ui/star", Vector2(x + (i * 53 % 40) * d * s, (130 + (i * 311 + (90 if d > 0 else 0)) % 760) * s), 0.0, (0.5 + (i * 3 % 4) * 0.2) * s, {"tint": Color(1.0, 0.72, 0.3)})
			i += 1
	# the name
	word_w = minf(vs.x * 0.91, 720 * s)
	word = MeshInstance3D.new()
	word.mesh = Word.mesh("DAWNSHARD", ui.title_font, word_w * 0.01)
	var m := ShaderMaterial.new()
	m.shader = Stage.shader(Word.SHADER)
	m.set_shader_parameter("tex", Word._tex)
	m.set_shader_parameter("noise", Art.paper_noise)
	m.render_priority = 125
	word.material_override = m
	word.extra_cull_margin = 4.0
	word_y = maxf(at.call(0, 208).y, ui.inset.x + word_w * 0.2)
	word.position = stage.at(Vector2(mid, word_y), 0.7)
	stage.set_.add_child(word)
	word.set_meta("t", 9.0)
	if fold:
		word.set_meta("t", 0.0)
		var tw := word.create_tween()
		tw.tween_interval(1.0)
		tw.tween_method(func(v: float) -> void: word.set_meta("t", v), 0.0, 2.2, 2.2)
	tag = ui.ribbon("A tale of Aldmere", 30)
	root.add_child(tag)
	_place_tag(fold)
	_menu(fold)

## Swells up from nothing.
func _grow(n: Node3D, delay: float, time := 0.7) -> void:
	var to := n.scale
	n.scale = to * 0.001
	var tw := n.create_tween()
	tw.tween_interval(delay)
	tw.tween_property(n, "scale", to, time).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _place_tag(fold: bool) -> void:
	tag.modulate.a = 0.0
	await get_tree().process_frame
	if not is_instance_valid(tag):
		return
	tag.position = Vector2((stage.vs.x - tag.size.x) / 2, word_y + word_w * 0.075)
	tag.pivot_offset = tag.size / 2
	if not fold:
		tag.modulate.a = 1.0
		return
	tag.scale.x = 0.05
	var tw := tag.create_tween()
	tw.tween_interval(2.0)
	tw.tween_property(tag, "modulate:a", 1.0, 0.05)
	tw.tween_property(tag, "scale:x", 1.0, 0.45).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _menu(fold: bool) -> void:
	var v := VBoxContainer.new()
	menu = v
	v.add_theme_constant_override("separation", 14)
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var w := minf(stage.vs.x - 72, 620)
	v.custom_minimum_size.x = w
	root.add_child(v)
	if info.save != null:
		v.add_child(_save_card(w))
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 14)
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(row)
	for b: Array in [["New Game", _new_game], ["Chapters", _chapters]]:
		var x := ui.button(b[0], b[1], {"size": 36, "h": 100})
		x.add_theme_font_override("font", ui.title_font)
		x.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(x)
	v.modulate.a = 0.0
	await get_tree().process_frame
	if not is_instance_valid(v):
		return
	v.size = Vector2(w, 0)
	var margin := 34.0 + ui.inset.z
	if stage.vs.x > stage.vs.y * 0.55:
		margin = stage.vs.y * 0.075
	v.position = Vector2((stage.vs.x - w) / 2, stage.vs.y - v.get_combined_minimum_size().y - margin)
	if not fold:
		v.modulate.a = 1.0
		return
	var y := v.position.y
	v.position.y = y + 90
	var tw := v.create_tween()
	tw.tween_interval(1.7)
	tw.set_parallel()
	tw.tween_property(v, "modulate:a", 1.0, 0.25).set_delay(1.7)
	tw.tween_property(v, "position:y", y, 0.5).set_delay(1.7).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _save_card(w: float) -> Button:
	var s: Dictionary = info.save
	var b := Button.new()
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(w, 214)
	for st: String in ["normal", "hover", "pressed"]:
		var bx := ui.box("panel", 0, 0.5)
		if st == "pressed":
			bx.modulate_color = Color(1.0, 0.93, 0.78)
		b.add_theme_stylebox_override(st, bx)
	var t := ui.label("Continue", 50, Ui.INK, ui.title_font)
	t.position = Vector2(42, 30)
	b.add_child(t)
	var lv := ui.label("Level %d" % s.level, 30, Ui.GOLD, ui.bold_font)
	lv.position = Vector2(44, 92)
	b.add_child(lv)
	# a strip of dark card along the foot with the place and the time
	var place := ui.label(s.place, 30, Ui.INK, ui.bold_font)
	place.position = Vector2(44, 146)
	place.size.x = w - 200
	place.clip_text = true
	b.add_child(place)
	var time := ui.label(s.time, 30, Ui.INK2, ui.bold_font)
	time.position = Vector2(w - 164, 146)
	time.size.x = 120
	time.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	b.add_child(time)
	var line := ColorRect.new()
	line.color = Color(Ui.GOLD, 0.35)
	line.position = Vector2(44, 140)
	line.size = Vector2(w - 88, 2)
	line.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(line)
	var n: int = s.party.size()
	for i in n:
		var p := ui.portrait("chars/" + s.party[i].id, Vector2(80, 98), 1.0)
		p.clip_contents = true
		p.position = Vector2(w - 40 - (n - i) * 82, 40)
		b.add_child(p)
	b.pressed.connect(func() -> void:
		Core.sfx("confirm")
		b.pivot_offset = b.size / 2
		b.scale = Vector2(0.97, 0.97)
		b.create_tween().tween_property(b, "scale", Vector2.ONE, 0.12)
		_continue())
	return b

## Continue from the manual save, or offer the autosave when it is newer (or the only one), as the original does.
func _continue() -> void:
	if gone or ui.open > 0:
		return
	var slot: String = info.save.slot
	if slot == "auto" and info.manual != null:
		var line := func(n: String, i: Dictionary) -> String: return "%s\n%s  %s" % [n, i.place, i.time]
		var r := await ui.choose([line.call("Saved game", info.manual), line.call("Autosave", info.auto)], "Continue from", {"cancel": true})
		if r < 0:
			return
		slot = "manual" if r == 0 else "auto"
	_begin("continue", {"slot": slot})

func _new_game() -> void:
	if gone or ui.open > 0:
		return
	if info.save != null:
		if not await ui.ask("Start a new game? Your saved game stays until you save over it. The autosave will be replaced."):
			return
	_prologue()

# ------------------------------------------------------------------ the chapters

func _chapters() -> void:
	if gone or ui.open > 0:
		return
	var list: Array = info.chapters.duplicate()
	list.push_front({"n": 1, "name": "The First Shard", "place": "Brindle", "level": 1})
	var n := await _pick(list)
	if n < 1 or gone:
		return
	if info.auto != null:
		var name_: String = list[n - 1].name
		if not await ui.ask("Start Chapter %d, %s? The autosave will be replaced. A game you saved yourself stays." % [n, name_]):
			return
	if n == 1:
		_prologue()
	else:
		_begin("chapter", {"n": n})

func _pick(list: Array) -> int:
	var vs := stage.vs
	var b := ui.blocker(0.45)
	var w := minf(vs.x - 36, 700)
	var top := 24.0 + ui.inset.x
	var rowh := 118.0
	var h := minf(vs.y - top - 24 - ui.inset.z, 190 + list.size() * rowh + 44)
	var p := Panel.new()
	p.add_theme_stylebox_override("panel", ui.box("panel", 0))
	p.size = Vector2(w, h)
	p.position = Vector2((vs.x - w) / 2, top + (vs.y - top - 24 - ui.inset.z - h) / 2)
	b.add_child(p)
	var r := ui.ribbon("Chapters", 42)
	p.add_child(r)
	var note := ui.label("Later chapters start with a party ready for them.", 25, Ui.INK2)
	note.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	note.position = Vector2(40, 98)
	note.size.x = w - 80
	p.add_child(note)
	var x := TextureButton.new()
	x.texture_normal = Art.ui("backBtn", 0.42)
	x.position = Vector2(18, 18)
	p.add_child(x)
	var picked := [0]
	x.pressed.connect(func() -> void:
		Core.sfx("cancel")
		picked[0] = -1)
	b.gui_input.connect(func(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.pressed:
			picked[0] = -1)
	var clip := Control.new()
	clip.clip_contents = true
	clip.position = Vector2(30, 146)
	clip.size = Vector2(w - 60, h - 146 - 38)
	clip.mouse_filter = Control.MOUSE_FILTER_STOP
	p.add_child(clip)
	var rows := Control.new()
	rows.mouse_filter = Control.MOUSE_FILTER_IGNORE
	clip.add_child(rows)
	var cards := []
	for i in list.size():
		var c := _row(list[i], Vector2(w - 60, rowh - 12))
		c.position.y = i * rowh + 4
		rows.add_child(c)
		cards.append(c)
	var most := maxf(0.0, list.size() * rowh - clip.size.y)
	# drag anywhere to scroll, tap a row to choose it
	var st := {"down": false, "y": 0.0, "from": 0.0, "moved": false, "v": 0.0}
	clip.gui_input.connect(func(e: InputEvent) -> void:
		if e is InputEventMouseButton:
			if e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
				rows.position.y = maxf(-most, rows.position.y - 60)
			elif e.button_index == MOUSE_BUTTON_WHEEL_UP:
				rows.position.y = minf(0, rows.position.y + 60)
			elif e.button_index == MOUSE_BUTTON_LEFT:
				var i := int((e.position.y - rows.position.y) / rowh)
				if e.pressed:
					st.merge({"down": true, "y": e.position.y, "from": rows.position.y, "moved": false, "v": 0.0}, true)
					if i >= 0 and i < cards.size():
						cards[i].modulate = Color(1.0, 0.92, 0.76)
				else:
					st.down = false
					for c: Control in cards:
						c.modulate = Color.WHITE
					if not st.moved and i >= 0 and i < list.size():
						Core.sfx("confirm")
						picked[0] = int(list[i].n)
		elif e is InputEventMouseMotion and st.down:
			if absf(e.position.y - st.y) > 14:
				st.moved = true
				for c: Control in cards:
					c.modulate = Color.WHITE
			if st.moved:
				rows.position.y = clampf(st.from + e.position.y - st.y, -most, 0)
				st.v = e.relative.y)
	ui.pop_in(p)
	await get_tree().process_frame
	r.position = Vector2((w - r.size.x) / 2, 24)
	while picked[0] == 0 and not gone:
		if not st.down and absf(st.v) > 0.3:
			rows.position.y = clampf(rows.position.y + st.v, -most, 0)
			st.v *= 0.94
		await get_tree().process_frame
	b.queue_free()
	return picked[0]

func _row(c: Dictionary, sz: Vector2) -> Control:
	var p := Panel.new()
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_theme_stylebox_override("panel", ui.box("button", 0, 0.5))
	p.size = sz
	var num := ui.label(str(int(c.n)), 58, Ui.RED, ui.title_font)
	num.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	num.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	num.position = Vector2(26, 2)
	num.size = Vector2(66, sz.y - 14)
	p.add_child(num)
	var t := ui.label(c.name, 36, Ui.INK, ui.title_font)
	t.position = Vector2(106, 5)
	p.add_child(t)
	# later places would give the story away
	var sub: String = ("%s  ·  " % c.place if c.n < 5 else "") + "Level %d" % c.level
	var l := ui.label(sub, 27, Ui.INK2)
	l.position = Vector2(106, 47)
	p.add_child(l)
	return p

# ------------------------------------------------------------------ the story's pages

const DECOR := [
	["backdrops/tower", "props/pedestal", "ui/title_shard", "ui/spark"],
	["backdrops/field", "props/tree", "props/tree2", "chars/elder", "chars/girl", "chars/man", "ui/title_shard", "ui/petal"],
	["backdrops/moor", "ui/title_far", "ui/title_mid", "props/goldtree", "ui/leaf"],
	["ui/title_sky", "ui/title_far", "ui/title_mid", "ui/spark"],
	["backdrops/field", "props/tree", "props/tree2", "chars/kael", "chars/lyra", "chars/tobin", "chars/vex", "ui/title_shard", "ui/petal"],
]

func _window() -> Rect2:
	var vs := stage.vs
	var w := minf(vs.x - 100, vs.y * 0.46)
	var top := 62.0 + ui.inset.x
	var h := minf(vs.y * 0.62 - ui.inset.x * 0.5, w * 1.55)
	return Rect2((vs.x - w) / 2, top, w, h)

func _tableau(n: int, fold: bool) -> void:
	page = n
	stage.clear()
	var r := _window()
	var foot := r.end.y
	var mid := r.get_center().x
	var s := maxf(r.size.y / 880.0, r.size.x / 800.0) * 1.06
	var piece := func(key: String, x: float, y: float, z: float, k: float, o := {}, only := "", delay := 0.3, skip := []) -> Node3D:
		var q: MeshInstance3D = stage.piece(key, Vector2(mid + x * r.size.x, foot + y * r.size.y), z, k, o, only, skip)
		if fold:
			stage.rise(q, delay, 0.7)
		return q
	var drop := func(key: String, tint: Color, only_parts: Array) -> void:
		var i := 0
		for p: Dictionary in Art.meta[key].parts:
			if not only_parts.is_empty() and not p.n in only_parts:
				continue
			var z: float = (p.z - 0.95) * 1.9
			piece.call(key, 0, 0.02, z, s * (1.12 if p.n == "sky" else 1.03), {"tint": tint}, p.n, 0.1 + i * 0.06)
			i += 1
	var gem := func(x: float, y: float, z: float, k: float) -> void:
		var c := Vector2(mid + x * r.size.x, foot + y * r.size.y)
		var g := stage.quad(Vector2(900, 900) * k, c, z - 0.4, stage.GLOW, {"power": 0.8})
		var q := stage.piece("ui/title_shard", c + Vector2(0, 210 * k), z, k)
		var tw := q.create_tween().set_loops()
		tw.tween_property(q, "position:y", q.position.y + 0.1, 1.9).set_trans(Tween.TRANS_SINE)
		tw.tween_property(q, "position:y", q.position.y, 1.9).set_trans(Tween.TRANS_SINE)
		if fold:
			_grow(q, 0.9)
			_grow(g, 1.0, 1.0)
	var u := r.size.y / 900.0
	match n:
		0:
			drop.call("backdrops/tower", Color(1.0, 0.95, 0.9), [])
			piece.call("props/pedestal", 0, -0.02, -0.9, 2.5 * u, {}, "", 0.75)
			gem.call(0.0, -0.46, -0.8, 1.05 * u)
			stage.drift("ui/spark", 14, Vector2(420, 560) * u, Vector2(mid, foot - r.size.y * 0.45), -0.5, 0.42, Color(1.6, 1.1, 0.5), Color(1.5, 1.4, 1.0), 1.0)
		1, 4:
			drop.call("backdrops/field", Color.WHITE, ["sky", "cloud1", "cloud2", "birds", "far", "mid", "near", "wingL", "wingR"])
			gem.call(0.04, -0.72, -3.4, 0.62 * u)
			var lit := Vector4(0, r.size.y * 0.004, 4.0, 0.12)
			if n == 1:
				for c: Array in [["girl", -0.22, 1.25, 1.0], ["elder", -0.02, 1.5, 1.0], ["man", 0.2, 1.5, -1.0]]:
					stage.shadow("chars/" + c[0], Vector2(mid + c[1] * r.size.x, foot - 0.045 * r.size.y), -0.9, c[2] * u, "", 0.35, ["eyesShut", "weapon"])
					piece.call("chars/" + c[0], c[1], -0.045, -0.8, c[2] * u, {"flip": c[3], "light": lit}, "", 0.8, ["eyesShut", "weapon"])
			else:
				for c: Array in [["tobin", -0.31, 1.45, 1.0], ["kael", -0.1, 1.5, 1.0], ["lyra", 0.11, 1.5, -1.0], ["vex", 0.31, 1.45, -1.0]]:
					piece.call("chars/" + c[0], c[1], -0.045, -0.8, c[2] * u, {"flip": c[3], "light": lit}, "", 0.8, ["eyesShut", "weapon"])
			stage.drift("ui/petal", 12, Vector2(r.size.x, r.size.y * 1.1), r.get_center(), -0.4, 0.5, Color(1.0, 0.7, 0.75), Color(1.0, 0.9, 0.7))
		2:
			drop.call("backdrops/moor", Color(0.8, 0.82, 1.05), ["sky", "moon", "mist"])
			var k := r.size.x / 800.0 * 1.16
			piece.call("ui/title_far", 0, 0.3, -4.0, k, {}, "", 0.3)
			stage.shadow("ui/title_mid", Vector2(mid, foot + 0.28 * r.size.y), -3.4, k * 1.03, "mid", 0.35)
			piece.call("ui/title_mid", 0, 0.28, -3.0, k * 1.03, {}, "", 0.45)
			for c: Array in [[-0.43, 0.04, 2.3, 1.0], [0.46, 0.05, 1.95, -1.0]]:
				piece.call("props/goldtree", c[0], c[1], -0.9, c[2] * u, {"flip": c[3], "tint": Color(0.62, 0.5, 0.75)}, "", 0.65)
			stage.drift("ui/leaf", 16, Vector2(r.size.x * 1.1, r.size.y * 1.1), r.get_center(), -0.4, 0.55, Color(0.9, 0.42, 0.12), Color(0.8, 0.55, 0.2))
		3:
			var k := maxf(r.size.x / 800.0, r.size.y / 1130.0) * 1.12
			var lit := Vector4(0, 2.6, 4.5, 0.7)
			piece.call("ui/title_sky", 0, 0.19, -5.0, k * 1.03, {"speed": 3.0}, "", 0.05)
			stage.quad(Vector2(1300, 1300) * k, Vector2(mid, r.position.y + r.size.y * 0.3), -4.6, stage.GLOW, {"power": 0.7, "col": Vector3(1.0, 0.5, 0.3)})
			piece.call("ui/title_far", 0, 0.24, -3.6, k, {"light": lit}, "", 0.25)
			stage.shadow("ui/title_mid", Vector2(mid, foot + 0.24 * r.size.y), -3.0, k * 1.03, "mid", 0.35)
			piece.call("ui/title_mid", 0, 0.24, -2.6, k * 1.03, {"light": lit}, "", 0.4)
			stage.drift("ui/spark", 22, Vector2(r.size.x, r.size.y), r.get_center(), -0.6, 0.6, Color(1.6, 1.0, 0.4), Color(1.6, 1.5, 1.1))
	stage.sheet(r, r.size.x * 0.42, PAPER, Color("b5762a"), Color("5a2f52"))

## The lines under the picture; answers when they have all been written.
func _words(n: int, slow := true) -> void:
	_wipe()
	var r := _window()
	var vs := stage.vs
	var v := VBoxContainer.new()
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_theme_constant_override("separation", 6)
	v.position = Vector2(24, r.end.y + 26)
	v.size = Vector2(vs.x - 48, vs.y - r.end.y - 26 - 100 - ui.inset.z)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	root.add_child(v)
	var lines: Array = THANKS if n == 4 else PROLOGUE[n]
	var i := 0
	for t: String in lines:
		var l := ui.wrapped(t, 46)
		l.add_theme_font_override("font", ui.title_font)
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		v.add_child(l)
		if slow:
			l.modulate.a = 0.0
			l.create_tween().tween_property(l, "modulate:a", 1.0, 0.6).set_delay(0.1 + i * 0.6)
		i += 1
	var hint := ui.label("Tap to turn the page", 26, Ui.INK2)
	root.add_child(hint)
	hint.position = Vector2(vs.x / 2 - 118, vs.y - 74 - ui.inset.z)
	hint.modulate.a = 0.0
	var tw := hint.create_tween()
	tw.tween_property(hint, "modulate:a", 0.9, 0.5).set_delay(1.6 if slow else 0.0)
	if n < 4:
		var b := Button.new()
		b.text = "Skip"
		b.flat = true
		b.focus_mode = Control.FOCUS_NONE
		b.add_theme_font_override("font", ui.bold_font)
		b.add_theme_font_size_override("font_size", 28)
		for c: String in ["font_color", "font_hover_color", "font_pressed_color"]:
			b.add_theme_color_override(c, Ui.INK2)
		b.custom_minimum_size = Vector2(130, 84)
		b.position = Vector2(vs.x - 150 - ui.inset.y, vs.y - 100 - ui.inset.z)
		b.button_down.connect(func() -> void: skipped = true)
		root.add_child(b)

func _tap() -> void:
	tapped = false
	while not tapped and not skipped and not gone:
		await get_tree().process_frame

func _turn_to(n: int) -> void:
	scene = ""
	await Art.want(DECOR[n])
	if gone:
		return
	var was := stage.vs
	await stage.turn(func() -> void:
		_wipe()
		_tableau(n, true))
	if gone:
		return
	if stage.vs != was:
		_tableau(n, false)
	scene = "page"
	_words(n)

func _prologue() -> void:
	skipped = false
	for n in PROLOGUE.size():
		if skipped or gone:
			break
		await _turn_to(n)
		if n + 1 < PROLOGUE.size():
			Art.want(DECOR[n + 1])
		await _tap()
		if not skipped:
			Art.tidy(2)
	if gone:
		return
	Core.sfx("bolt")
	ui.flash(Color("fff0c8"), 0.5)
	_begin("new")

func _last_page() -> void:
	await Art.want(DECOR[4])
	if gone:
		return
	_tableau(4, true)
	_words(4)
	scene = "page"
	_after_ending()

func _after_ending() -> void:
	await get_tree().create_timer(1.2).timeout
	await _tap()
	scene = ""
	await Art.want(_title_keys())
	await Word.cut(self, "DAWNSHARD", ui.title_font)
	if gone:
		return
	await stage.turn(func() -> void: _title(true))
