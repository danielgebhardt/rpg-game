extends Node
## Runs the show: takes events from the rules core and hands them to the page, the stage or the interface.

var world: WorldView
var ui: Ui
var battle: Node
var title: Node
var mode := "load"
var loading := false
var busy := true
var press := Vector2.ZERO
var pressing := false
var dragging := false
var press_id := -1
var hold_dir := ""
var intro := false
var stick: Control
var warm := false

func _ready() -> void:
	get_tree().root.size_changed.connect(_resized)
	await Art.start()
	await Art.want(Ui.ui_keys())
	ui = Ui.new()
	add_child(ui)
	ui.read_insets()
	world = WorldView.new()
	world.visible = false
	add_child(world)
	stick = Stick.new()
	stick.ui = ui
	ui.hud.add_child(stick)
	await to_title()

func to_title(ending := false) -> void:
	mode = "title"
	world.visible = false
	world.map = {}
	ui.hud.visible = false
	var T: GDScript = load("res://scripts/title.gd")
	title = T.new()
	title.main = self
	title.ending = ending
	add_child(title)

func start_game() -> void:
	mode = "world"
	busy = true

func _resized() -> void:
	if ui == null:
		return
	ui.read_insets()
	if not ui.party.is_empty():
		ui.set_party(ui.party)

func _process(dt: float) -> void:
	if mode == "load" or mode == "title" or loading:
		return
	loading = true
	var evs := Core.tick(minf(dt, 0.1) * 1000.0)
	for e: Dictionary in evs:
		await _event(e)
	loading = false
	if mode == "world" and hold_dir != "" and (busy or ui.open > 0):
		_hold("")
	if mode == "world" and not pressing and ui.open == 0 and not busy:
		var d := ""
		for k: String in ["up", "down", "left", "right"]:
			if Input.is_action_pressed("ui_" + k):
				d = k
		_hold(d)

func _event(e: Dictionary) -> void:
	match e.t:
		"map":
			await _load_map(e)
		"fade":
			_later(e, func() -> void: await ui.fade(e.out, e.ms))
		"say":
			_later(e, func() -> void: await ui.say(e.text, _s(e, "who"), _s(e, "look")))
		"ask":
			_ask(e)
		"choose":
			_choose(e)
		"shop":
			_later(e, func() -> void:
				ui.hud.visible = false
				await load("res://scripts/shop.gd").new().run(ui, e)
				ui.hud.visible = true)
		"battle":
			_battle(e)
		"move":
			world.move(e)
		"face":
			world.face(e.k, e.dir)
		"path":
			world.show_path(e)
		"npcs":
			var keys := []
			for n: Dictionary in e.npcs:
				keys.append(WorldView.look_key(n))
			await Art.want(keys)
			world.set_npcs(e.npcs)
		"party":
			ui.set_party(e.party)
		"cells":
			await world.set_cells(e.cells)
		"walkers":
			await world.set_walkers(e.who)
		"shake":
			world.shake = 1.0
		"flash":
			ui.flash(Color.hex((int(e.get("color", 0xffffff)) << 8) | 255))
		"toast":
			ui.toast(e.text)
		"busy":
			busy = e.on
		"title":
			to_title(e.get("ending", false))
		"gameover":
			_gameover(e)
		"error":
			print("core: ", e.text)

func _s(e: Dictionary, k: String) -> String:
	return str(e[k]) if e.has(k) and e[k] != null else ""

func _later(e: Dictionary, f: Callable) -> void:
	await f.call()
	Core.reply(e.id)

func _ask(e: Dictionary) -> void:
	Core.reply(e.id, await ui.ask(e.text, _s(e, "who"), _s(e, "look")))

func _choose(e: Dictionary) -> void:
	Core.reply(e.id, await ui.choose(e.options, _s(e, "title"), {"cancel": true}))

func _load_map(e: Dictionary) -> void:
	while battle != null:
		await get_tree().process_frame
	mode = "world"
	ui.shade.color.a = 1.0
	var tr := Core.terrain(e.map)
	var keys := world.needs(e.map, tr)
	var dots := ui.label("Turning the page...", 34, Ui.CREAM, ui.title_font)
	dots.position = Vector2(ui.size().x / 2 - 130, ui.size().y * 0.5)
	dots.modulate.a = 0.0
	ui.add_child(dots)
	dots.create_tween().tween_property(dots, "modulate:a", 1.0, 0.6).set_delay(0.5)
	await Art.want(keys)
	dots.queue_free()
	world.build(e.map, tr)
	world.visible = true
	ui.hud.visible = true
	ui.set_party(e.map.party)
	var st: Variant = Core.ask("m.settings")
	if st is Dictionary and st.has("textSpeed"):
		ui.text_speed = int(st.textSpeed)
	Art.tidy()
	await get_tree().process_frame
	await get_tree().process_frame
	if _s(e.map, "title") != "":
		ui.place_name(e.map.title)
	# the next frame can be long: don't let the folding-up skip ahead
	world.wave = 0.0

func _battle(e: Dictionary) -> void:
	ui.flash(Color.WHITE, 0.2)
	var tw := create_tween()
	tw.tween_property(world, "zoom", 1.45, 0.35).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	battle = load("res://scripts/battle.gd").new()
	battle.ui = ui
	var loaded := [false]
	(func() -> void:
		await battle.prepare(e)
		loaded[0] = true).call()
	await tw.finished
	while not loaded[0]:
		await get_tree().process_frame
	await ui.hold_page()
	ui.hud.visible = false
	world.visible = false
	world.process_mode = Node.PROCESS_MODE_DISABLED
	mode = "battle"
	add_child(battle)
	world.zoom = 1.0
	ui.rip()
	await battle.run()
	await ui.fade(true, 300)
	battle.queue_free()
	battle = null
	world.visible = true
	world.process_mode = Node.PROCESS_MODE_INHERIT
	world.cam.make_current()
	world.wave = 0.0
	ui.hud.visible = true
	mode = "world"
	Core.reply(e.id)

func _gameover(e: Dictionary) -> void:
	await ui.fade(true, 500)
	var r := await ui.choose(["Load the last save", "Back to the title"], "The page goes dark...")
	Core.reply(e.id, "load" if r == 0 else null)
	if r == 0:
		return

func open_menu() -> void:
	if busy or ui.open > 0:
		return
	if not Core.ask("menu"):
		return
	ui.hud.visible = false
	await load("res://scripts/menu.gd").new().run(ui)
	Core.ask("menuClose")
	ui.hud.visible = true

# ------------------------------------------------------------------ touch

func _hold(d: String) -> void:
	if d == hold_dir:
		return
	hold_dir = d
	Core.ask("hold", {"dir": d if d != "" else null})

func _unhandled_input(ev: InputEvent) -> void:
	if ev is InputEventMouseButton and ev.button_index == MOUSE_BUTTON_LEFT:
		if ev.pressed:
			Core.ask("audio.unlock")
	if mode != "world":
		return
	if ev is InputEventKey and ev.pressed and not ev.echo and ui.open == 0 and not busy:
		if ev.keycode in [KEY_ENTER, KEY_SPACE, KEY_Z]:
			Core.ask("act")
		elif ev.keycode in [KEY_ESCAPE, KEY_X, KEY_M]:
			open_menu()
		return
	if ev is InputEventMouseButton and ev.button_index == MOUSE_BUTTON_LEFT:
		if ev.pressed:
			if ui.open > 0:
				return
			pressing = true
			dragging = false
			press = ev.position
		elif pressing:
			pressing = false
			stick.hide()
			if dragging:
				_hold("")
			elif ui.open == 0:
				if ui.on_menu_btn(ev.position):
					open_menu()
				elif not busy:
					var t := world.tile_at(ev.position)
					Core.ask("tap", {"x": t.x, "y": t.y})
	elif ev is InputEventMouseMotion and pressing:
		var d: Vector2 = ev.position - press
		if not dragging and d.length() > 26:
			dragging = true
			stick.show()
		if dragging:
			stick.at = press
			stick.knob = d.limit_length(54)
			stick.queue_redraw()
			if d.length() > 16 and not busy and ui.open == 0:
				_hold(("right" if d.x > 0 else "left") if absf(d.x) > absf(d.y) else ("down" if d.y > 0 else "up"))

class Stick:
	extends Control
	var ui: Ui
	var at := Vector2.ZERO
	var knob := Vector2.ZERO
	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		visible = false
	func _draw() -> void:
		draw_circle(at, 74, Color(0.1, 0.06, 0.16, 0.28))
		draw_arc(at, 74, 0, TAU, 48, Color(1, 0.95, 0.82, 0.6), 4, true)
		draw_circle(at + knob, 30, Color(1, 0.95, 0.82, 0.8))
