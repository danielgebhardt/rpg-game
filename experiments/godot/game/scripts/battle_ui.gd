extends "res://scripts/menu_kit.gd"
## What lies in front of the battle stage: the Tide, the messages, the party's cards and the choices.

const CMDS := [["attack", "Attack", "ic_attack"], ["skill", "Skills", "ic_skills"], ["item", "Items", "ic_items"], ["defend", "Defend", "ic_defend"], ["run", "Run", "ic_run"]]
var tide_bar := Tide.new()
var bottom := VBoxContainer.new()
var cards := HBoxContainer.new()
var area := VBoxContainer.new()
var msg: Paper
var tapped := false # anywhere, since last asked
var heroes: Array = []
var active := -1
var answer: Variant = null # of the choice on the table
var aiming: Array = [] # heroes that may be picked by their card
var list_box: Control
var last := {}
var _icons_sig := ""

func setup(u: Ui) -> void:
	ui = u
	level = u.open
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.root.add_child(self)
	ui.root.move_child(self, ui.toasts.get_index())
	tide_bar.kit = self
	tide_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(tide_bar)
	bottom.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bottom.add_theme_constant_override("separation", 8)
	add_child(bottom)
	cards.add_theme_constant_override("separation", 6)
	cards.mouse_filter = Control.MOUSE_FILTER_IGNORE
	area.add_theme_constant_override("separation", 6)
	area.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bottom.add_child(area)
	bottom.add_child(cards)
	get_viewport().size_changed.connect(_place)
	bottom.minimum_size_changed.connect(_place)
	_place()

func _place() -> void:
	if not is_inside_tree():
		return
	var vs := ui.size()
	var w := minf(vs.x - 16, 860)
	var h := bottom.get_combined_minimum_size().y
	bottom.size = Vector2(w, h)
	bottom.position = Vector2((vs.x - w) / 2, vs.y - h - 10 - ui.inset.z)
	var tw := minf(vs.x - 150, 520)
	tide_bar.size = Vector2(tw, 80)
	tide_bar.position = Vector2((vs.x - tw) / 2, 12 + ui.inset.x)

func _input(e: InputEvent) -> void:
	if (e is InputEventMouseButton and e.pressed) or (e is InputEventKey and e.pressed and not e.echo):
		tapped = true

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST and ui != null:
		answer = "back"

## How far down the page the panels begin.
func top_of_panels() -> float:
	return bottom.position.y

# ------------------------------------------------------------------ the party's cards

func party(list: Array, act := -1) -> void:
	heroes = list
	active = act
	for c in cards.get_children():
		cards.remove_child(c)
		c.queue_free()
	for i in list.size():
		var u: Dictionary = list[i]
		var on := i == act
		var pick: bool = i in aiming
		var t := tap(func() -> void:
			if i in aiming:
				answer = i, {"pad": 7, "r": 12.0, "face": SUN if on or pick else (PAPER if u.hp > 0 else DIM), "sound": "confirm" if pick else "", "h": 0})
		var v := col(2)
		var h := row(6)
		if list.size() < 4:
			h.add_child(frame("chars/" + u.id, Vector2(74, 74), HERO.get(u.id, NIGHT), {"dim": u.hp <= 0, "under": SUN if on or pick else PAPER}))
		var n := col(0)
		n.add_child(text(u.name, 27, Ui.INK, ui.bold_font))
		var hp := text(str(int(u.hp)), 34, Ui.RED if u.hp <= u.mhp * 0.25 else Ui.INK, ui.bold_font)
		var hr := row(4)
		hr.add_child(hp)
		hr.add_child(text("/%d" % u.mhp, 21, Ui.INK2))
		n.add_child(hr)
		h.add_child(n)
		v.add_child(h)
		v.add_child(meter("b" + u.id, u.hp, u.mhp, Color("d8483a") if u.hp <= u.mhp * 0.25 else (Color("a878d8") if _has(u, "poison") else Color("6cb84a")), 15))
		var m := row(6)
		m.add_child(meter("bm" + u.id, u.mp, u.mmp, Color("5a9ae0"), 11))
		m.add_child(text(str(int(u.mp)), 23, Ui.BLUE, ui.bold_font))
		v.add_child(m)
		var ic := row(2)
		ic.custom_minimum_size.y = 30
		for k: Dictionary in u.icons:
			if Art.has("ui/st_" + k.k):
				ic.add_child(icon("st_" + k.k, 30))
				if k.get("n") != null:
					ic.add_child(text(str(int(k.n)), 24, Ui.RED, ui.bold_font))
		v.add_child(ic)
		t.add_child(v)
		cards.add_child(t)

func _has(u: Dictionary, k: String) -> bool:
	for x: Dictionary in u.icons:
		if x.k == k:
			return true
	return false

# ------------------------------------------------------------------ messages

func message(t: String) -> void:
	if msg != null and is_instance_valid(msg):
		msg.queue_free()
	msg = null
	if t == "":
		return
	msg = card({"face": NIGHT, "line": Color("f3c27a"), "pad": 14})
	var vs := ui.size()
	var most := minf(vs.x - 40, 800)
	var need := ui.bold_font.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 31).x + 50
	var w := minf(most, maxf(need, 200))
	msg.custom_minimum_size.x = w
	var l := centred(para(t, 31, Ui.CREAM, ui.bold_font))
	l.custom_minimum_size.x = w - 40
	msg.add_child(l)
	add_child(msg)
	msg.size = Vector2(w, 0)
	msg.position = Vector2((vs.x - w) / 2, 104 + ui.inset.x)
	msg.pivot_offset = Vector2(w / 2, 0)
	msg.scale = Vector2(1, 0.4)
	msg.create_tween().tween_property(msg, "scale", Vector2.ONE, 0.13).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func read(t: String, long: bool) -> void:
	message(t)
	var ms := maxf(2400, 1000 + t.length() * 60) if long else maxf(1000, 400 + t.length() * 35)
	tapped = false
	var s := 0.0
	while s < ms and not (tapped and s > 250):
		await get_tree().process_frame
		s += get_process_delta_time() * 1000.0
		if s <= 250:
			tapped = false
	message("")

# ------------------------------------------------------------------ choices

func wait_answer() -> Variant:
	answer = null
	Core.hint("choose")
	while answer == null and is_inside_tree():
		await get_tree().process_frame
		if Input.is_action_just_pressed("ui_cancel"):
			answer = "back"
		if Input.is_key_pressed(KEY_F9): # the test tools leave a fight this way
			answer = "drop"
	Core.hint("")
	return answer

func clear() -> void:
	for c in area.get_children():
		area.remove_child(c)
		c.queue_free()
	if is_instance_valid(list_box):
		list_box.queue_free()
	list_box = null
	aiming = []
	_place()

func command(i: int, first: bool, can_back: bool, can_run: bool, has_items: bool, has_last: bool) -> String:
	clear()
	party(heroes, i)
	if first:
		var r := row(6)
		r.add_child(btn("Auto", func() -> void: answer = "auto", {"h": 70, "size": 27, "pad": 6}))
		r.add_child(btn("All out", func() -> void: answer = "allout", {"h": 70, "size": 27, "pad": 6}))
		if has_last:
			r.add_child(btn("Repeat", func() -> void: answer = "repeat", {"h": 70, "size": 27, "pad": 6}))
		area.add_child(r)
	var a := row(6)
	var b := row(6)
	for c: Array in CMDS:
		var off: bool = (c[0] == "run" and not can_run) or (c[0] == "item" and not has_items)
		var big: bool = c[0] in ["attack", "skill", "item"]
		(a if big else b).add_child(btn(c[1], func() -> void:
			if not off:
				answer = c[0], {"h": 98 if big else 80, "size": 32 if big else 29, "pad": 6, "icon": c[2], "px": 56 if big else 46, "gold": c[0] == "attack", "off": off, "face": SUN if c[0] == "attack" else (DIM if off else PAPER), "sound": "confirm"}))
	if can_back:
		b.add_child(btn("Back", func() -> void: answer = "back", {"h": 80, "size": 29, "pad": 6, "face": DIM, "sound": "cancel"}))
	area.add_child(a)
	area.add_child(b)
	_pop_area()
	var r2: Variant = await wait_answer()
	clear()
	return str(r2)

func _pop_area() -> void:
	_place()
	area.pivot_offset = Vector2(bottom.size.x / 2, 200)
	area.scale = Vector2(1, 0.7)
	area.create_tween().tween_property(area, "scale", Vector2.ONE, 0.14).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

## A list on a page over the lower half: tap once to read, again (or the gold button) to use. Rows: {name, right, desc, facts, off, icon}.
func pick_row(title: String, rows: Array, key: String) -> int:
	clear()
	var cur: int = -1
	for i in rows.size():
		if rows[i].id == last.get(key, ""):
			cur = i
	var h := minf(ui.size().y * 0.56, 130.0 + rows.size() * 104.0 + 130.0)
	list_box = Control.new()
	list_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var bg := PageBack.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	list_box.add_child(bg)
	list_box.custom_minimum_size = Vector2(0, h)
	area.add_child(list_box)
	var v := col(8)
	list_box.add_child(v)
	var hd := row(10)
	hd.add_child(text(title, 38, Color("7a2f34"), ui.title_font))
	hd.get_child(0).size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var bk := btn("Back", func() -> void: answer = "back", {"h": 70, "size": 28, "pad": 6, "face": DIM, "sound": "cancel"})
	bk.size_flags_horizontal = Control.SIZE_SHRINK_END
	bk.custom_minimum_size.x = 150
	hd.add_child(bk)
	v.add_child(hd)
	scroller = Scroller.new()
	scroller.kit = self
	scroller.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(scroller)
	_place()
	v.position = Vector2(30, 20)
	v.size = Vector2(bottom.size.x - 60, h - 46)
	list_box.resized.connect(func() -> void: v.size = Vector2(list_box.size.x - 60, h - 46))
	var fill := func() -> void: pass
	var state := {"cur": cur, "y": 0.0}
	fill = func(again: Callable) -> void:
		for c in scroller.box.get_children():
			scroller.box.remove_child(c)
			c.queue_free()
		for i in rows.size():
			var d: Dictionary = rows[i]
			var on: bool = i == state.cur
			var c := tap(func() -> void:
				if state.cur == i:
					if not d.off:
						answer = i
					return
				state.cur = i
				again.call(again), {"on": on, "pad": 11, "face": DIM if d.off else PAPER, "h": 84})
			var cv := col(4)
			var r := row(10)
			r.add_child(icon(d.icon, 42))
			r.add_child(para(d.name, 31, Ui.INK2 if d.off else Ui.INK, ui.bold_font))
			r.add_child(text(d.right, 28, Ui.BLUE, ui.bold_font))
			cv.add_child(r)
			if on:
				cv.add_child(para(d.desc, 27))
				if d.facts != "":
					cv.add_child(para(d.facts, 25, Ui.INK2))
				if not d.off:
					cv.add_child(centred(text("Tap again to use", 25, Ui.GOLD, ui.bold_font)))
				scroller.target = c
			c.add_child(cv)
			scroller.box.add_child(c)
	fill.call(fill)
	_pop_area()
	var r3: Variant = await wait_answer()
	var out: int = r3 if r3 is int else -1
	if out >= 0:
		last[key] = rows[out].id
	clear()
	return out

## "Who?": the stage and the cards answer; this only shows the question and the way back.
func aim(t: String, hero_idx: Array) -> void:
	clear()
	aiming = hero_idx
	party(heroes, -1 if hero_idx.size() else active)
	var r := row(8)
	var c := card({"face": NIGHT, "line": Color("f3c27a"), "pad": 14})
	c.add_child(centred(para(t, 30, Ui.CREAM, ui.bold_font)))
	r.add_child(c)
	var b := btn("Back", func() -> void: answer = "back", {"h": 80, "size": 29, "pad": 6, "face": DIM, "sound": "cancel"})
	b.size_flags_stretch_ratio = 0.36
	r.add_child(b)
	area.add_child(r)
	_pop_area()

func auto_bar() -> void:
	clear()
	var c := card({"face": NIGHT, "line": Color("f3c27a"), "pad": 12})
	c.add_child(centred(para("Auto is on. Tap anywhere to stop.", 28, Ui.CREAM, ui.bold_font)))
	area.add_child(c)
	_place()

# ------------------------------------------------------------------ the Dawn Tide

class Tide:
	extends Control
	var kit: Control
	var v := 0.0 # -100 .. 100, as drawn
	var phase := "twilight"
	var t := 0.0
	var pulse := 0.0
	func _process(dt: float) -> void:
		t += dt
		pulse = move_toward(pulse, 0.0, dt)
		queue_redraw()
	func go(to: float) -> void:
		create_tween().tween_property(self, "v", to, 0.25).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	func _pic(id: String, at: Vector2, px: float, rot := 0.0, c := Color.WHITE) -> void:
		var tx := Art.ui(id, 0.6)
		if tx:
			var s := tx.get_size() * (px / maxf(tx.get_width(), tx.get_height()))
			draw_set_transform(at, rot)
			draw_texture_rect(tx, Rect2(-s / 2, s), false, c)
			draw_set_transform(Vector2.ZERO)
	func _draw() -> void:
		var y := 40.0
		var x0 := 44.0
		var w := size.x - 88.0
		var strip := Paper.shape(Rect2(x0 - 34, y - 17, w + 68, 38), 14, false)
		draw_set_transform(Vector2(2, 6))
		draw_colored_polygon(strip, Color(0.1, 0.03, 0.12, 0.35))
		draw_set_transform(Vector2.ZERO)
		draw_colored_polygon(strip, Color("2c2450"))
		strip.append(strip[0])
		draw_polyline(strip, Color("f3c27a"), 2.0, true)
		var n := 28
		for i in n:
			var f := i / float(n - 1)
			var c := Color("6a4ad0").lerp(Color("ffc040"), f)
			var mid := absf(f - 0.5) < 0.25
			var hh := 12.0 if mid else 18.0
			draw_rect(Rect2(x0 + i * w / n, y + 2 - hh / 2, w / n - 2, hh), Color(c, 0.5) if mid else c)
		_pic("tideMoon", Vector2(22, y + 1), 66.0 if phase == "dusk" else 54.0, sin(t) * 0.08)
		_pic("tideSun", Vector2(size.x - 22, y + 1), 74.0 if phase == "dawn" else 58.0, t * 0.4)
		var at := Vector2(x0 + (v + 100.0) / 200.0 * w, y - 12 + sin(t * 3.0) * 2.0)
		_pic("tideMarker", at, 50.0 * (1.0 + 0.4 * absf(sin(pulse * 8.0))))
		if phase != "twilight":
			var s := "DAWN" if phase == "dawn" else "DUSK"
			var f2: Font = kit.ui.title_font
			var sw := f2.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, 30).x
			var p := Vector2(size.x / 2 - sw / 2, y + 12)
			draw_string_outline(f2, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, 30, 10, Color("2a1a40"))
			draw_string(f2, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, 30, Color("ffe080") if phase == "dawn" else Color("d8c0ff"))
