extends "res://scripts/menu_kit.gd"
## A shop: an awning, the keeper at the counter, and the goods on cards to buy or sell.

var shop := ""
var keeper := ""
var look := ""
var line := "What can I do for you?"
var tab := "buy"
var pick := ""
var n := 1
var bought := "" # gear bought just now: offer to put it on
var goods := {}

func run(u: Ui, e: Dictionary) -> void:
	shop = str(e.shop)
	keeper = str(e.who) if e.get("who") != null else "Shopkeeper"
	var l: String = str(e.look) if e.get("look") != null else ""
	if l != "":
		look = l if l.begins_with("chars/") else WorldView.look_key({"look": l})
		if Art.meta.has(look):
			await Art.want([look])
	await open_book(u, _page)

func _page() -> void:
	goods = Core.ask("s.list", {"shop": shop})
	var h := row(10)
	var stall := Stall.new()
	stall.custom_minimum_size = Vector2(0, 62)
	stall.mouse_filter = Control.MOUSE_FILTER_IGNORE
	top.add_child(stall)
	h.add_child(frame(look, Vector2(150, 176), Color("c98a3c"), {"under": Color("ead8b4")}))
	var v := col(6)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(para(keeper, 42, Color("7a2f34"), ui.title_font))
	v.add_child(para("\u201c%s\u201d" % line, 28, Ui.INK2))
	var g := row(10)
	g.add_child(icon("ic_gold", 44))
	g.add_child(text("%s G" % num(goods.gold), 34, Ui.GOLD.darkened(0.15), ui.bold_font))
	v.add_child(g)
	h.add_child(v)
	top.add_child(h)
	var tabs := row(8)
	for t: Array in [["buy", "Buy", "ic_items"], ["sell", "Sell", "ic_gold"]]:
		tabs.add_child(btn(t[1], func() -> void:
			tab = t[0]
			_unpick()
			line = "Have a good look round." if tab == "buy" else "Show me what you've got."
			scroller.y = 0.0
			refresh(), {"icon": t[2], "px": 44, "size": 31, "on": tab == t[0], "h": 86, "pad": 8}))
	top.add_child(tabs)
	var list: Array = goods[tab]
	if list.is_empty():
		body.add_child(gap(50))
		body.add_child(centred(para("You have nothing I can buy.", 32, Ui.INK2)))
		body.add_child(flourish(40))
	for it: Dictionary in list:
		_good(it)
	foot.add_child(btn("Leave the shop", back, {"h": 88, "sound": "", "red": true, "size": 32}))

func _unpick() -> void:
	pick = ""
	bought = ""
	n = 1

func _good(it: Dictionary) -> void:
	var on: bool = pick == it.id
	var buying := tab == "buy"
	var poor: bool = buying and not it.afford
	var h := row(12)
	h.add_child(icon(KIND.get(_kind(it), "ic_items"), 52))
	h.add_child(para(it.name, 32, Ui.INK if not poor else Ui.INK2, ui.bold_font))
	if buying:
		# at a glance: somebody would be better off with it
		if not on and it.gear.any(func(x: Dictionary) -> bool: return x.better > 0):
			var a := _arrow(1, 24)
			h.add_child(a)
	else:
		h.add_child(text("x%d" % it.have, 28, Ui.INK2, ui.bold_font))
	h.add_child(text("%s G" % num(it.price), 31, Ui.RED if poor else Ui.GOLD.darkened(0.15), ui.bold_font))
	var t := tap(func() -> void:
		_unpick()
		if not on: # money only changes hands on the button below
			pick = it.id
		refresh(), {"pad": 14, "face": Color("ffeab8") if on else PAPER, "line": Color("b0701c") if on else LINE})
	var v := col(10)
	v.add_child(h)
	t.add_child(v)
	body.add_child(t)
	if not on:
		return
	show_me = t
	v.add_child(para(it.desc, 28))
	if buying:
		v.add_child(text("You have %d." % it.have, 26, Ui.INK2))
		if bought == it.id:
			_wear(v, it)
		elif it.kind != "use":
			_fits(v, it)
	var cap: int = mini(99, int(goods.gold) / maxi(1, int(it.price))) if buying else int(it.have)
	n = clampi(n, 1, maxi(1, cap))
	if (it.kind == "use" if buying else it.have > 1) and cap > 1:
		var q := row(10)
		for d: Array in [["-5", -5], ["-1", -1], ["", 0], ["+1", 1], ["+5", 5]]:
			if d[1] == 0:
				var c := centred(text(str(n), 46, Ui.INK, ui.bold_font))
				c.custom_minimum_size.x = 96
				q.add_child(c)
				continue
			var stuck: bool = n <= 1 if d[1] < 0 else n >= cap
			q.add_child(btn(d[0], func() -> void:
				n = clampi(n + d[1], 1, cap)
				refresh(), {"h": 84, "off": stuck, "face": DIM if stuck else PAPER, "pad": 6, "size": 32, "r": 10.0}))
		v.add_child(q)
	var total := num(it.price * n)
	var many := " %d" % n if n > 1 else ""
	if buying:
		v.add_child(btn(("Buy%s for %s G" % [many, total]) if not poor else "Not enough gold", _deal.bind(it), {"gold": not poor, "face": DIM, "sound": "", "h": 90}))
	else:
		v.add_child(btn("Sell%s for %s G" % [many, total], _deal.bind(it), {"gold": true, "sound": "", "h": 90}))

func _kind(it: Dictionary) -> String:
	if it.has("kind"):
		return it.kind
	# the core doesn't say what kind the party's own things are; the bag does
	for x: Dictionary in Core.ask("m.items"):
		if x.id == it.id:
			return x.kind
	return ""

func _arrow(way: int, px: float) -> Control:
	var a := Better.new()
	a.up = way > 0
	a.custom_minimum_size = Vector2(px, px * 1.2)
	a.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	a.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return a

## Who can wear it, and what it would do for each of them.
func _fits(v: Control, it: Dictionary) -> void:
	if it.gear.is_empty():
		v.add_child(para("Nobody in the party can use this.", 27, Ui.RED))
		return
	for x: Dictionary in it.gear:
		v.add_child(_fit_row(x))

func _fit_row(x: Dictionary) -> Control:
	var r := row(12)
	r.add_child(frame("chars/" + x.hero, Vector2(60, 64), HERO.get(x.hero, NIGHT), {"under": Color("ffeab8")}))
	var nm := text(x.name, 29, Ui.INK, ui.bold_font)
	nm.custom_minimum_size.x = 90
	r.add_child(nm)
	var c := change_tags(x.delta)
	c.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	r.add_child(c)
	if x.better != 0:
		r.add_child(_arrow(x.better, 28))
	return r

func _wear(v: Control, it: Dictionary) -> void:
	v.add_child(text("Put it on now?", 27, Ui.INK2))
	for x: Dictionary in it.gear:
		var t := tap(func() -> void:
			if said(Core.ask("m.setEquip", {"hero": x.hero, "slot": it.kind, "id": it.id})):
				line = "Suits you, %s!" % x.name
				bought = ""
			refresh(), {"pad": 10, "sound": ""})
		t.add_child(_fit_row(x))
		v.add_child(t)

func _deal(it: Dictionary) -> void:
	var r: Variant = Core.ask("s.buy", {"shop": shop, "id": it.id, "n": n}) if tab == "buy" else Core.ask("s.sell", {"id": it.id, "n": n})
	if said(r):
		line = "Thank you!" if tab == "buy" else "A fair price, that."
		if tab == "buy" and it.kind != "use" and not it.gear.is_empty():
			bought = it.id
		n = 1
		if tab == "sell" and not Core.ask("s.list", {"shop": shop}).sell.any(func(x: Dictionary) -> bool: return x.id == it.id):
			_unpick()
	else:
		line = str(r.text) if r is Dictionary else line
	refresh()

## A striped awning with a scalloped edge.
class Stall:
	extends Control
	func _init() -> void:
		resized.connect(queue_redraw)
	func _draw() -> void:
		var k := int(size.x / 52) | 1
		var w := size.x / k
		for pass_ in 2:
			for i in k:
				var c := Color("bf4c48") if i % 2 == 0 else Color("fff3d9")
				var o := Vector2(0, 5) if pass_ == 0 else Vector2.ZERO
				var x := i * w
				var h := size.y - w / 2 - 6
				var p := PackedVector2Array([o + Vector2(size.x * 0.03 + x * 0.94, 0), o + Vector2(size.x * 0.03 + (x + w) * 0.94, 0)])
				for a in 13:
					p.append(o + Vector2(x + w / 2 + cos(a / 12.0 * PI) * w / 2, h + sin(a / 12.0 * PI) * w * 0.42))
				if pass_ == 0:
					draw_colored_polygon(p, Color(0.2, 0.08, 0.1, 0.28))
				else:
					draw_colored_polygon(p, c)
					draw_polyline(p.slice(2), c.darkened(0.25), 2.0, true)
		draw_rect(Rect2(size.x * 0.03 - 4, -2, size.x * 0.94 + 8, 10), Color("8a4a1c"))
		draw_rect(Rect2(size.x * 0.03 - 4, -2, size.x * 0.94 + 8, 3), Color("e6b45a"))
