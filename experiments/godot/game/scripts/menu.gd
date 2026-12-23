extends "res://scripts/menu_kit.gd"
## The field menu: a chapter page with the party on it, and one page each for the bag, skills, gear, shards, heroes, quests and settings.

const SLOT_ICON := {"weapon": "ic_sword", "armor": "ic_armor", "accessory": "ic_ring"}
var party := {}
var who := "" # the hero the pages are about
var pick := "" # the card that is unfolded
var item_tab := "use"
var slot := "weapon"
var shard := ""
var tier := 0
var as_hero := ""

func run(u: Ui) -> void:
	party = Core.ask("m.party")
	who = party.heroes[0].id
	Core.sfx("confirm")
	await open_book(u, _main)

func _hero(id: String) -> Dictionary:
	for h: Dictionary in party.heroes:
		if h.id == id:
			return h
	return party.heroes[0]

func _load() -> void:
	var p: Variant = Core.ask("m.party")
	if p is Dictionary:
		party = p

func _turn_to(f: Callable) -> void:
	pick = ""
	if who == "" or _hero(who).id != who:
		who = party.heroes[0].id
	go(f)

func _pick(id: String) -> void:
	pick = "" if pick == id else id
	refresh()

func _choose_hero(id: String) -> void:
	who = id
	pick = ""
	stack[-1].y = 0.0
	scroller.y = 0.0
	refresh()

static func clock(sec: float) -> String:
	return "%d:%02d" % [int(sec) / 3600, int(sec) / 60 % 60]

# ------------------------------------------------------------------ the chapter page

func _main() -> void:
	_load()
	heading(str(party.place))
	var info := row(10)
	info.alignment = BoxContainer.ALIGNMENT_CENTER
	info.add_child(icon("ic_gold", 44))
	info.add_child(text("%s G" % num(party.gold), 32, Ui.GOLD.darkened(0.15), ui.bold_font))
	info.add_child(gap(1, 26))
	var c := Clock.new()
	c.custom_minimum_size = Vector2(36, 36)
	c.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	info.add_child(c)
	info.add_child(text(clock(party.playtime), 32, Ui.INK2, ui.bold_font))
	top.add_child(info)
	var hs: Array = party.heroes
	# one or two heroes stand in tall windows; more share the page in small cards
	if hs.size() == 1:
		body.add_child(_hero_card(hs[0], "one"))
	elif hs.size() == 2 and ui.size().y > 1200:
		var two := row(12)
		for h: Dictionary in hs:
			two.add_child(_hero_card(h, "tall"))
		body.add_child(two)
	else:
		for i in range(0, hs.size(), 2):
			var two := row(12)
			for h: Dictionary in hs.slice(i, i + 2):
				two.add_child(_hero_card(h, "small"))
			body.add_child(two)
	body.add_child(gap(2))
	var tiles := [["Items", "ic_items", _items]]
	if party.get("quickHeal", false):
		tiles.append(["Quick Heal", "ic_heal", null])
	tiles.append_array([["Skills", "ic_skills", _skills], ["Equip", "ic_equip", _equip], ["Shards", "ic_shards", _shards], ["Status", "ic_status", _status], ["Quests", "ic_quests", _quests], ["Save", "ic_save", null], ["Settings", "ic_settings", _settings]])
	var cols := 3 if tiles.size() == 9 else 4
	var g := GridContainer.new()
	g.columns = cols
	g.add_theme_constant_override("h_separation", 10)
	g.add_theme_constant_override("v_separation", 10)
	g.mouse_filter = Control.MOUSE_FILTER_IGNORE
	# taller tiles on a taller page, so the chapter fills it
	var used: float = {1: 470.0 if ui.size().y > 1400 else 380.0, 2: 590.0}.get(hs.size(), 290.0 * ceilf(hs.size() / 2.0))
	if hs.size() == 2 and ui.size().y <= 1200:
		used = 290.0
	var rows := ceili(tiles.size() / float(cols))
	var tile_h := clampf((sheet.size.y - 375 - used) / rows - 10, 132, 230)
	var flat := width > 800 # on a wide page the caption stands beside the picture
	if flat:
		tile_h = clampf(tile_h, 98, 118) if tile_h > 132 else 98.0
	for t: Array in tiles:
		var go_there: Callable = _quick_heal if t[0] == "Quick Heal" else (_save if t[0] == "Save" else _turn_to.bind(t[2]))
		var b := tap(go_there, {"pad": 12, "sound": "", "h": tile_h})
		var v: BoxContainer = row(16) if flat else col(2)
		v.alignment = BoxContainer.ALIGNMENT_CENTER
		v.add_child(icon(t[1], clampf(tile_h * 0.54, 68, 96)))
		v.add_child(centred(text(t[0], 30 if cols == 3 else 27, Ui.INK, ui.bold_font)))
		b.add_child(v)
		b.custom_minimum_size.x = (width - 10 * cols) / cols - 2
		g.add_child(b)
	body.add_child(g)
	foot.add_child(btn("Close the book", back, {"h": 88, "sound": "", "red": true, "size": 32}))

func _bars(h: Dictionary, big: bool) -> Control:
	var v := col(2)
	for k: Array in [["HP", h.hp, h.mhp, hp_col(h), hp_ink(h)], ["MP", h.mp, h.mmp, Color("5a9ae0"), Ui.INK]]:
		var r := row(6)
		r.add_child(text(k[0], 24, Ui.INK2, ui.bold_font))
		var n := text("%d/%d" % [k[1], k[2]], 30 if big else 27, k[4], ui.bold_font)
		n.size_flags_horizontal = Control.SIZE_EXPAND | Control.SIZE_SHRINK_END
		r.add_child(n)
		v.add_child(r)
		v.add_child(meter(k[0].to_lower() + h.id, k[1], k[2], k[3], 16 if big else 14))
	return v

func _state(h: Dictionary) -> String:
	return "Fallen" if h.hp <= 0 else ("Poisoned" if h.get("poison", false) else str(h.cls))

func _hero_card(h: Dictionary, kind: String) -> Control:
	var c: Color = HERO.get(h.id, NIGHT)
	var ill: bool = h.hp <= 0 or h.get("poison", false)
	var t := tap(func() -> void:
		who = h.id
		_turn_to(_status), {"pad": 14, "sound": "", "line": c})
	var level_row := row(6)
	level_row.add_child(text("Lv", 24, Ui.INK2, ui.bold_font))
	level_row.add_child(text(str(int(h.level)), 32, c.darkened(0.25), ui.bold_font))
	var xp := row(8)
	xp.add_child(text("XP", 24, Ui.INK2, ui.bold_font))
	xp.add_child(meter("xp" + h.id, h.xp, h.xp + h.next, Color("e0a83c"), 10))
	var name_ := text(h.name, 38, Ui.INK, ui.title_font)
	var cls := text(_state(h), 25, Ui.RED if ill else Ui.INK2)
	if kind == "small":
		var r := row(12)
		r.add_child(frame("chars/" + h.id, Vector2(102, 156), c, {"dim": h.hp <= 0}))
		var v := col(0)
		var first := row(4)
		first.add_child(name_)
		first.add_child(_right(level_row))
		v.add_child(first)
		v.add_child(cls)
		v.add_child(_bars(h, false))
		v.add_child(gap(4))
		v.add_child(xp)
		r.add_child(v)
		t.add_child(r)
	elif kind == "tall":
		var v := col(2)
		v.add_child(frame("chars/" + h.id, Vector2(220, 290), c, {"whole": true, "dim": h.hp <= 0}))
		v.add_child(centred(name_))
		var r := row(10)
		r.add_child(cls)
		r.add_child(_right(level_row))
		v.add_child(r)
		v.add_child(_bars(h, true))
		v.add_child(gap(4))
		v.add_child(xp)
		t.add_child(v)
	else:
		var r := row(22)
		r.add_child(frame("chars/" + h.id, Vector2(270, 400) if ui.size().y > 1400 else Vector2(230, 310), c, {"whole": true, "dim": h.hp <= 0}))
		var v := col(4)
		v.alignment = BoxContainer.ALIGNMENT_CENTER
		name_.add_theme_font_size_override("font_size", 54)
		v.add_child(name_)
		var l := row(10)
		l.add_child(cls)
		l.add_child(_right(level_row))
		v.add_child(l)
		v.add_child(_bars(h, true))
		v.add_child(gap(8))
		v.add_child(xp)
		v.add_child(text("%s XP to level %d" % [num(h.next), h.level + 1], 25, Ui.INK2))
		r.add_child(v)
		t.add_child(r)
	return t

func _right(c: Control) -> Control:
	c.size_flags_horizontal = Control.SIZE_EXPAND | Control.SIZE_SHRINK_END
	return c

func _quick_heal() -> void:
	said(Core.ask("m.quickHeal"))
	refresh()

func _save() -> void:
	var ok: Variant = Core.ask("m.save")
	if ok != true:
		note("Could not save!", false)
		return
	# a wax seal comes down on the page
	var s := Seal.new()
	s.mouse_filter = Control.MOUSE_FILTER_IGNORE
	s.font = ui.title_font
	s.size = Vector2(300, 300)
	s.position = ui.size() / 2 - s.size / 2
	s.pivot_offset = s.size / 2
	s.rotation = -0.18
	s.scale = Vector2(1.7, 1.7)
	s.modulate.a = 0.0
	add_child(s)
	var tw := s.create_tween()
	tw.tween_property(s, "modulate:a", 1.0, 0.08)
	tw.parallel().tween_property(s, "scale", Vector2.ONE, 0.18).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_IN)
	tw.tween_interval(1.0)
	tw.tween_property(s, "modulate:a", 0.0, 0.25)
	tw.tween_callback(s.queue_free)

# ------------------------------------------------------------------ the bag

func _items() -> void:
	_load()
	heading("Items", "ic_items")
	var all: Array = Core.ask("m.items")
	var tabs := row(8)
	var groups := {"use": ["use"], "gear": ["weapon", "armor", "accessory"], "key": ["key"]}
	for t: Array in [["use", "Supplies", "ic_potion"], ["gear", "Gear", "ic_sword"], ["key", "Keepsakes", "ic_key"]]:
		tabs.add_child(btn(t[1], func() -> void:
			item_tab = t[0]
			pick = ""
			scroller.y = 0.0
			refresh(), {"icon": t[2], "px": 40, "size": 27, "on": item_tab == t[0], "h": 86, "pad": 6}))
	top.add_child(tabs)
	var list := all.filter(func(i: Dictionary) -> bool: return i.kind in groups[item_tab])
	if list.is_empty():
		_empty({"use": "No herbs, no tonics. The next shop will be glad to see you.", "gear": "No spare gear in the bag.", "key": "Nothing kept yet. Every story leaves something behind."}[item_tab])
	for it: Dictionary in list:
		var on: bool = pick == it.id
		var h := row(14)
		h.add_child(icon(KIND.get(it.kind, "ic_items"), 52))
		h.add_child(para(it.name, 32, Ui.INK, ui.bold_font))
		if it.kind != "key":
			h.add_child(text("x%d" % it.count, 32, Ui.GOLD.darkened(0.15), ui.bold_font))
		var c := _fold(it.id, h, on)
		if on:
			c.add_child(para(it.desc, 28))
			if it.usable:
				c.add_child(text("Who is it for?", 27, Ui.INK2))
				var dead: bool = it.target == "deadAlly"
				c.add_child(targets(party.heroes, func(x: Dictionary) -> bool: return (x.hp <= 0) == dead, func(id: String) -> void:
					said(Core.ask("m.useItem", {"id": it.id, "hero": id}))
					refresh()))
			elif it.kind == "use":
				c.add_child(para("Only in battle.", 27, Ui.RED))
			elif it.kind != "key":
				c.add_child(para("Put it on from the Equip page.", 27, Ui.INK2))

func _empty(t: String) -> void:
	body.add_child(gap(60))
	body.add_child(centred(para(t, 32, Ui.INK2)))
	body.add_child(flourish(40))

## A card with one line; when `on`, more fits underneath (the returned column).
func _fold(id: String, head: Control, on: bool, again := Callable(), face := PAPER) -> VBoxContainer:
	var t := tap(func() -> void:
		if on and again.is_valid():
			again.call()
		else:
			_pick(id), {"pad": 14, "face": Color("ffeab8") if on else face, "line": Color("b0701c") if on else LINE})
	var v := col(10)
	v.add_child(head)
	t.add_child(v)
	body.add_child(t)
	if on:
		show_me = t
	return v

# ------------------------------------------------------------------ skills

func _skills() -> void:
	_load()
	var h := _hero(who)
	heading("Skills" if party.heroes.size() > 1 else "%s's Skills" % h.name, "ic_skills")
	if party.heroes.size() > 1:
		top.add_child(hero_tabs(party.heroes, who, _choose_hero))
	var mp := row(12)
	mp.add_child(text("MP", 27, Ui.INK2, ui.bold_font))
	mp.add_child(meter("mp" + h.id, h.mp, h.mmp, Color("5a9ae0"), 18))
	mp.add_child(text("%d/%d" % [h.mp, h.mmp], 30, Ui.INK, ui.bold_font))
	top.add_child(mp)
	var list: Array = Core.ask("m.skills", {"hero": who})
	var groups := [["Here and now", []], ["In battle", []], ["Dawn Arts", []]]
	for s: Dictionary in list:
		var w := _s(s.why)
		groups[2 if w.begins_with("Dawn Arts") else (1 if w == "Only in battle." else 0)][1].append(s)
	if list.is_empty():
		_empty("%s has no skills yet." % h.name)
	for g: Array in groups:
		if g[1].is_empty():
			continue
		body.add_child(section(g[0]))
		for s: Dictionary in g[1]:
			_skill(h, s, g[0] == "Here and now")

func _s(v: Variant) -> String:
	return "" if v == null else str(v)

func _skill(h: Dictionary, s: Dictionary, here: bool) -> void:
	var on: bool = pick == s.id
	var r := row(12)
	var tide := _s(s.get("tide"))
	r.add_child(icon({"dawn": "tideSun", "dusk": "tideMoon"}.get(tide, "ic_heal" if here and not s.teleport else ("ic_run" if s.teleport else "spark")), 46))
	r.add_child(para(s.name, 32, Ui.INK if s.usable or not here else Ui.INK2, ui.bold_font))
	if s.mp > 0:
		r.add_child(text("%d MP" % s.mp, 28, Ui.BLUE, ui.bold_font))
	elif tide != "":
		r.add_child(text(tide.capitalize(), 28, Ui.GOLD.darkened(0.15), ui.bold_font))
	var cast := func(target: Variant) -> void:
		said(Core.ask("m.useSkill", {"hero": who, "id": s.id, "target": target}))
		refresh()
	var all: bool = s.target in ["allies", "self"]
	var again := Callable()
	if s.usable and not s.teleport:
		again = cast.bind(null) if all else func() -> void: note("Tap the hero it is for.")
	var c := _fold(s.id, r, on, again)
	if not on:
		return
	c.add_child(para(s.desc, 28))
	if _s(s.facts) != "":
		c.add_child(para(s.facts, 26, Ui.INK2))
	if not s.usable:
		if here:
			c.add_child(para(s.why, 27, Ui.RED, ui.bold_font))
	elif s.teleport:
		c.add_child(text("Where to?", 27, Ui.INK2))
		for t: Dictionary in Core.ask("m.teleports"):
			c.add_child(btn(t.name, func() -> void:
				if said(Core.ask("m.teleport", {"hero": who, "i": t.i})):
					close(), {"sound": "", "h": 84}))
	elif all:
		c.add_child(btn("Cast on everyone" if s.target == "allies" else "Cast", cast.bind(null), {"gold": true, "sound": "", "h": 88}))
	else:
		c.add_child(text("Who is it for?", 27, Ui.INK2))
		var dead: bool = s.target == "deadAlly"
		c.add_child(targets(party.heroes, func(x: Dictionary) -> bool: return (x.hp <= 0) == dead, cast))

# ------------------------------------------------------------------ gear

func _equip() -> void:
	_load()
	var h := _hero(who)
	heading("Equip" if party.heroes.size() > 1 else "%s's Gear" % h.name, "ic_equip")
	if party.heroes.size() > 1:
		top.add_child(hero_tabs(party.heroes, who, _choose_hero))
	var slots: Array = Core.ask("m.equip", {"hero": who})
	var trial := ""
	for s: Dictionary in slots:
		if s.slot == slot:
			for o: Dictionary in s.options:
				if pick == "o:" + _s(o.id):
					trial = o.stats
	top.add_child(_stats(h.stats, trial))
	for s: Dictionary in slots:
		var open: bool = s.slot == slot
		var r := row(14)
		r.add_child(icon(SLOT_ICON[s.slot], 60))
		var v := col(0)
		v.add_child(text(s.label, 25, Color(1, 0.9, 0.7) if open else Ui.INK2))
		v.add_child(para(s.cur.name if s.cur else "Nothing", 33, Ui.CREAM if open else Ui.INK, ui.bold_font))
		if s.cur:
			v.add_child(para(s.cur.desc, 26, Color(1, 0.93, 0.8) if open else Ui.INK2))
		r.add_child(v)
		var a := Fold.new()
		a.open = open
		a.colr = Ui.CREAM if open else Ui.INK2
		a.custom_minimum_size = Vector2(30, 30)
		a.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		a.mouse_filter = Control.MOUSE_FILTER_IGNORE
		r.add_child(a)
		var t := tap(func() -> void:
			slot = "" if open else s.slot
			pick = ""
			refresh(), {"pad": 14, "face": NIGHT if open else PAPER, "line": SUN if open else LINE})
		t.add_child(r)
		body.add_child(t)
		if not open:
			continue
		var opts: Array = s.options.filter(func(o: Dictionary) -> bool: return o.id != null or s.cur)
		if opts.is_empty() or (opts.size() == 1 and opts[0].id == null):
			body.add_child(centred(para("Nothing else in the bag fits here.", 28, Ui.INK2)))
		opts.reverse()
		for o: Dictionary in opts:
			_option(s, o)

func _option(s: Dictionary, o: Dictionary) -> void:
	var id := "o:" + _s(o.id)
	var on := pick == id
	var wear := func() -> void:
		var ok := said(Core.ask("m.setEquip", {"hero": who, "slot": s.slot, "id": o.id}))
		if ok:
			pick = ""
		refresh()
	var r := row(12)
	r.add_child(gap(1, 10))
	var v := col(0)
	v.add_child(para(o.name if o.id != null else "Take it off", 31, Ui.INK, ui.bold_font))
	v.add_child(change_tags(o.stats))
	r.add_child(v)
	var sum := 0
	for c: Array in changes(o.stats):
		sum += c[2] - c[1]
	if sum != 0:
		var a := Better.new()
		a.up = sum > 0
		a.custom_minimum_size = Vector2(34, 40)
		a.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		a.mouse_filter = Control.MOUSE_FILTER_IGNORE
		r.add_child(a)
	var c := _fold(id, r, on, wear)
	if on:
		c.add_child(para(o.desc, 27, Ui.INK2))
		c.add_child(btn("Put it on" if o.id != null else "Take it off", wear, {"gold": true, "sound": "", "h": 86}))

## Six numbers in a row of small labels; with a change on trial they show where each would go.
func _stats(st: Dictionary, trial := "") -> Control:
	var ch := {}
	for c: Array in changes(trial):
		ch[c[0]] = c
	var g := GridContainer.new()
	g.columns = 6 if width > 800 else 3
	g.add_theme_constant_override("h_separation", 36)
	g.add_theme_constant_override("v_separation", 2)
	g.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for k: String in ["atk", "mag", "hp", "def", "spd", "mp"]:
		var r := row(4)
		r.add_child(text(k.to_upper(), 25, Ui.INK2, ui.bold_font))
		var c: Variant = ch.get(k.to_upper())
		var n := text(str(int(st[k])) if c == null else str(c[2]), 31, Ui.INK if c == null else (Ui.GREEN if c[2] > c[1] else Ui.RED), ui.bold_font)
		if c != null:
			var a := Better.new()
			a.up = c[2] > c[1]
			a.custom_minimum_size = Vector2(20, 24)
			a.size_flags_vertical = Control.SIZE_SHRINK_CENTER
			a.mouse_filter = Control.MOUSE_FILTER_IGNORE
			r.add_child(_right(a))
			r.add_child(n)
		else:
			r.add_child(_right(n))
		g.add_child(r)
	var p := card({"pad": 12, "face": PAPER2, "lift": 3.0})
	p.add_child(g)
	return p

# ------------------------------------------------------------------ shards

func _shards() -> void:
	_load()
	heading("Shards", "ic_shards")
	var list: Array = Core.ask("m.shards")
	if list.is_empty():
		_empty("No shards recovered yet. They are out there, humming to themselves.")
		return
	var s: Dictionary = list[0]
	for x: Dictionary in list:
		if x.id == shard:
			s = x
	if shard != s.id:
		_set_shard(s)
	if not s.versions.has(as_hero):
		as_hero = party.heroes[0].id
	var gems := row(8)
	for x: Dictionary in list:
		var on: bool = x.id == s.id
		var t := tap(func() -> void:
			_set_shard(x)
			scroller.y = 0.0
			refresh(), {"on": on, "pad": 8, "r": 12.0, "h": 132})
		var v := col(0)
		v.alignment = BoxContainer.ALIGNMENT_CENTER
		var g := Gem.new()
		g.colr = SHARD.get(x.id, SUN)
		g.custom_minimum_size = Vector2(46, 66)
		g.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		g.mouse_filter = Control.MOUSE_FILTER_IGNORE
		v.add_child(g)
		v.add_child(centred(text(_hero(x.holder).name if x.holder else "Free", 25, Ui.INK if x.holder else Ui.INK2, ui.bold_font)))
		t.add_child(v)
		gems.add_child(t)
	top.add_child(gems)
	# what it is
	var about := card({"pad": 16, "face": PAPER2, "lift": 3.0})
	var v := col(6)
	v.add_child(centred(text(s.name, 42, Color("7a2f34"), ui.title_font)))
	v.add_child(centred(para(s.blurb, 27, Ui.INK2)))
	var r := row(12)
	r.add_child(text("Shard Points", 26, Ui.INK2, ui.bold_font))
	r.add_child(meter("sp" + s.id, s.sp, s.next if s.next != null else 1, SHARD.get(s.id, SUN), 16))
	r.add_child(text("%d/%d" % [s.sp, s.next] if s.next != null else "Complete", 28, Ui.INK, ui.bold_font))
	v.add_child(r)
	about.add_child(v)
	body.add_child(about)
	# whose version is shown
	if party.heroes.size() > 1:
		body.add_child(centred(para("Each hero draws something else out of it:", 27, Ui.INK2)))
		body.add_child(hero_tabs(party.heroes, as_hero, func(id: String) -> void:
			as_hero = id
			refresh()))
	if s.tier2:
		var ts := row(8)
		for n: int in [1, 2]:
			ts.add_child(btn("Tier %d" % n, func() -> void:
				tier = n
				refresh(), {"on": tier == n, "h": 80, "size": 28}))
		body.add_child(ts)
	var nodes: Array = s.versions[as_hero]["t2" if tier == 2 and s.tier2 else "t1"]
	var track := card({"pad": 16})
	var tv := col(0)
	for i in nodes.size():
		tv.add_child(_node(nodes[i], i, nodes.size(), SHARD.get(s.id, SUN)))
	track.add_child(tv)
	body.add_child(track)
	var h := _hero(as_hero)
	if s.holder == as_hero:
		foot.add_child(btn("Set it down", _attune.bind(s.id, null), {"sound": "", "h": 88}))
	else:
		for x: Dictionary in list:
			if x.holder == as_hero:
				foot.add_child(centred(para("%s would set down the %s." % [h.name, x.name], 26, Ui.INK2)))
		foot.add_child(btn("Attune to %s" % h.name, _attune.bind(s.id, as_hero), {"gold": true, "sound": "", "h": 88}))

func _set_shard(x: Dictionary) -> void:
	shard = x.id
	as_hero = x.holder if x.holder else party.heroes[0].id
	var t1: Array = x.versions[party.heroes[0].id].t1
	tier = 2 if x.tier2 and t1.all(func(n: Dictionary) -> bool: return n.open) else 1

func _attune(id: String, h: Variant) -> void:
	said(Core.ask("m.attune", {"shard": id, "hero": h}))
	refresh()

func _node(n: Dictionary, i: int, of: int, colr: Color) -> Control:
	var r := row(14)
	var b := Bead.new()
	b.open = n.open
	b.colr = colr
	b.first = i == 0
	b.last = i == of - 1
	b.custom_minimum_size = Vector2(40, 60)
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.add_child(b)
	var v := col(0)
	var h := row(8)
	h.add_child(para(n.name, 30, Ui.INK if n.open else Ui.INK2, ui.bold_font))
	if n.own:
		h.add_child(text("%s's own" % _hero(as_hero).name, 25, HERO.get(as_hero, NIGHT).darkened(0.2), ui.bold_font))
	v.add_child(h)
	v.add_child(para(n.desc, 26, Ui.INK if n.open else Ui.INK2))
	v.add_child(gap(10))
	r.add_child(v)
	return r

# ------------------------------------------------------------------ status

func _status() -> void:
	_load()
	var s: Dictionary = Core.ask("m.status", {"hero": who})
	heading(s.name, "ic_status")
	if party.heroes.size() > 1:
		top.add_child(hero_tabs(party.heroes, who, _choose_hero))
	var c: Color = HERO.get(who, NIGHT)
	var p := card({"pad": 16, "line": c})
	var r := row(20)
	r.add_child(frame("chars/" + who, Vector2(210, 290), c, {"whole": true, "dim": s.hp <= 0}))
	var v := col(2)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(text(s.cls, 38, c.darkened(0.3), ui.title_font))
	var l := row(8)
	l.add_child(text("Level", 27, Ui.INK2))
	l.add_child(text(str(int(s.level)), 36, Ui.INK, ui.bold_font))
	if s.hp <= 0 or s.poison:
		l.add_child(_right(text(_state(s), 27, Ui.RED, ui.bold_font)))
	v.add_child(l)
	v.add_child(_bars(s, true))
	v.add_child(gap(8))
	v.add_child(meter("xp" + who, s.xp, s.xp + s.next, Color("e0a83c"), 12))
	v.add_child(para("%s XP to level %d" % [num(s.next), s.level + 1], 25, Ui.INK2))
	r.add_child(v)
	p.add_child(r)
	body.add_child(p)
	body.add_child(centred(para(s.bio, 28, Ui.INK2)))
	body.add_child(_stats(s.stats))
	body.add_child(section("Wearing"))
	var e := card({"pad": 16})
	var ev := col(8)
	for k: String in ["weapon", "armor", "accessory"]:
		var er := row(14)
		er.add_child(icon(SLOT_ICON[k], 46))
		er.add_child(para(s.equip[k].name if s.equip[k] else "Nothing", 30, Ui.INK if s.equip[k] else Ui.INK2, ui.bold_font))
		ev.add_child(er)
	var sr := row(14)
	var g := Gem.new()
	g.colr = SHARD.get(s.shard.id, SUN) if s.shard else Color("a89c98")
	g.custom_minimum_size = Vector2(46, 48)
	g.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sr.add_child(g)
	sr.add_child(para(s.shard.name if s.shard else "No shard attuned", 30, Ui.INK if s.shard else Ui.INK2, ui.bold_font))
	if s.shard:
		sr.add_child(text("%d SP" % s.shard.sp, 28, Ui.GOLD.darkened(0.15), ui.bold_font))
	ev.add_child(sr)
	e.add_child(ev)
	body.add_child(e)
	for k: Array in [["Skills", s.skills], ["Dawn Arts", s.arts]]:
		if k[1].is_empty():
			continue
		body.add_child(section(k[0]))
		var sc := card({"pad": 16})
		var sv := col(8)
		for x: Dictionary in k[1]:
			var one := col(0)
			one.add_child(para(x.name, 29, Ui.INK, ui.bold_font))
			one.add_child(para(x.desc, 26, Ui.INK2))
			sv.add_child(one)
		sc.add_child(sv)
		body.add_child(sc)

# ------------------------------------------------------------------ quests

func _quests() -> void:
	heading("Quests", "ic_quests")
	var log: Array = Core.ask("m.quests")
	if log.is_empty():
		_empty("No quests yet. Townsfolk and notice boards will have work.")
		return
	for g: Array in [["report", "Go and tell them"], ["open", "Still to do"], ["done", "Told and finished"]]:
		var some := log.filter(func(q: Dictionary) -> bool: return q.state == g[0])
		if some.is_empty():
			continue
		body.add_child(section("%s (%d)" % [g[1], some.size()]))
		for q: Dictionary in some:
			var done: bool = g[0] == "done"
			var on: bool = pick == q.title
			var h := row(12)
			var m := Seal.new()
			m.font = ui.title_font
			m.word = {"report": "!", "open": "", "done": "v"}[g[0]]
			m.colr = {"report": ROSE, "open": Color("c99a4a"), "done": Color("7a9a62")}[g[0]]
			m.custom_minimum_size = Vector2(50, 50)
			m.size_flags_vertical = Control.SIZE_SHRINK_CENTER
			m.mouse_filter = Control.MOUSE_FILTER_IGNORE
			h.add_child(m)
			h.add_child(para(q.title, 32, Ui.INK if not done else Ui.INK2, ui.bold_font))
			if _s(q.tag) != "":
				h.add_child(text(q.tag, 26, Ui.RED if g[0] == "report" else Ui.INK2, ui.bold_font))
			if done:
				var c := _fold(q.title, h, on, _pick.bind(q.title))
				if on:
					c.add_child(para(q.step, 28))
					c.add_child(para("From %s" % q.from, 25, Ui.INK2))
			else:
				var p := card({"pad": 16, "line": ROSE if g[0] == "report" else LINE})
				var v := col(6)
				v.add_child(h)
				v.add_child(para(q.step, 28))
				v.add_child(para("From %s" % q.from, 25, Ui.INK2))
				p.add_child(v)
				body.add_child(p)

# ------------------------------------------------------------------ settings

func _settings() -> void:
	heading("Settings", "ic_settings")
	var s: Dictionary = Core.ask("m.settings")
	for k: Array in [["music", "Music", "Songs for every place and battle"], ["sound", "Sound", "Steps, bells, blades and pages"], ["partyBar", "Party bar", "Everyone's HP and MP while you walk"]]:
		var on: bool = s[k[0]]
		var t := tap(func() -> void: _set({k[0]: not on}), {"pad": 18})
		var r := row(14)
		var v := col(0)
		v.add_child(text(k[1], 33, Ui.INK, ui.bold_font))
		v.add_child(para(k[2], 26, Ui.INK2))
		r.add_child(v)
		r.add_child(text("On" if on else "Off", 28, Ui.GREEN if on else Ui.INK2, ui.bold_font))
		var w := Switch.new()
		w.on = on
		w.custom_minimum_size = Vector2(104, 56)
		w.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		w.mouse_filter = Control.MOUSE_FILTER_IGNORE
		r.add_child(w)
		t.add_child(r)
		body.add_child(t)
	var p := card({"pad": 18})
	var v := col(10)
	v.add_child(text("Text speed", 33, Ui.INK, ui.bold_font))
	var r := row(6)
	var names := ["Slow", "Normal", "Fast", "Instant"]
	for i in 4:
		r.add_child(btn(names[i], _set.bind({"textSpeed": i}), {"on": int(s.textSpeed) == i, "h": 84, "size": 27, "pad": 6, "r": 10.0}))
	v.add_child(r)
	p.add_child(v)
	body.add_child(p)

func _set(a: Dictionary) -> void:
	var s: Variant = Core.ask("m.set", a)
	if s is Dictionary:
		ui.text_speed = int(s.textSpeed)
	refresh()

# ------------------------------------------------------------------ small drawings

class Clock:
	extends Control
	func _draw() -> void:
		var c := size / 2
		var r := size.x / 2 - 2
		draw_circle(c, r, Color("8a4a1c"), true, -1.0, true)
		draw_circle(c, r - 4, Color("fff3d9"), true, -1.0, true)
		draw_line(c, c + Vector2(0, -r * 0.6), Color("2a1a30"), 2.6, true)
		draw_line(c, c + Vector2(r * 0.45, r * 0.2), Color("2a1a30"), 2.6, true)

class Fold:
	extends Control
	var open := false
	var colr := Color.WHITE
	func _draw() -> void:
		var w := size.x
		var y := size.y / 2
		var s := -6.0 if open else 6.0
		draw_polyline(PackedVector2Array([Vector2(3, y - s), Vector2(w / 2, y + s), Vector2(w - 3, y - s)]), colr, 4.0, true)

class Gem:
	extends Control
	var colr := Color.WHITE
	func _draw() -> void:
		var h := size.y - 4
		var w := minf(size.x, h * 0.62)
		var o := Vector2((size.x - w) / 2, 2)
		var P := func(x: float, y: float) -> Vector2: return o + Vector2(x * w, y * h)
		var out := PackedVector2Array([P.call(0.5, 0), P.call(1, 0.28), P.call(0.86, 0.74), P.call(0.5, 1), P.call(0.14, 0.74), P.call(0, 0.28)])
		var sh := PackedVector2Array()
		for p in out:
			sh.append(p + Vector2(2, 4))
		draw_colored_polygon(sh, Color(0.2, 0.08, 0.1, 0.25))
		draw_colored_polygon(out, colr)
		draw_colored_polygon(PackedVector2Array([out[0], P.call(0.5, 0.36), out[5]]), colr.lightened(0.55))
		draw_colored_polygon(PackedVector2Array([out[0], out[1], P.call(0.5, 0.36)]), colr.lightened(0.25))
		draw_colored_polygon(PackedVector2Array([P.call(0.5, 0.36), out[1], out[2], out[3]]), colr.darkened(0.22))
		draw_colored_polygon(PackedVector2Array([P.call(0.5, 0.36), out[3], out[4], out[5]]), colr.lightened(0.1))
		out.append(out[0])
		draw_polyline(out, Color("fff3d9"), 3.0, true)

class Bead:
	extends Control
	var open := false
	var first := false
	var last := false
	var colr := Color.WHITE
	func _init() -> void:
		resized.connect(queue_redraw)
	func _draw() -> void:
		var c := Vector2(size.x / 2, 21)
		var ln := Color("c08a4a")
		draw_line(Vector2(c.x, 0 if not first else c.y), Vector2(c.x, size.y if not last else c.y), ln, 3.0)
		var d := func(r: float) -> PackedVector2Array: return PackedVector2Array([c + Vector2(0, -r), c + Vector2(r * 0.8, 0), c + Vector2(0, r), c + Vector2(-r * 0.8, 0)])
		draw_colored_polygon(d.call(19.0), Color("8a4a1c") if open else ln)
		draw_colored_polygon(d.call(15.0), colr if open else Color("fff3d9"))
		if open:
			draw_colored_polygon(PackedVector2Array([c + Vector2(0, -15), c + Vector2(0, 0), c + Vector2(-12, 0)]), colr.lightened(0.5))

class Switch:
	extends Control
	var on := false
	func _draw() -> void:
		var r := size.y / 2
		draw_colored_polygon(Paper.shape(Rect2(Vector2.ZERO, size), r, true), Color("4a3350"))
		draw_colored_polygon(Paper.shape(Rect2(Vector2(3, 3), size - Vector2(6, 6)), r - 3, true), Color("7fb25e") if on else Color("a89aa0"))
		var c := Vector2(size.x - r if on else r, r)
		draw_circle(c + Vector2(1, 3), r - 5, Color(0.2, 0.08, 0.1, 0.35), true, -1.0, true)
		draw_circle(c, r - 5, Color("fff3d9"), true, -1.0, true)
		draw_arc(c, r - 10, 0, TAU, 28, Color("cf9d55"), 2.0, true)

## A wax seal with a word on it.
class Seal:
	extends Control
	var word := "Saved"
	var colr := Color("b5403c")
	var font: Font
	func _draw() -> void:
		var c := size / 2
		var r := size.x / 2 * 0.86
		var p := PackedVector2Array()
		var sh := PackedVector2Array()
		for i in 60:
			var a := i / 60.0 * TAU
			var q := c + Vector2.from_angle(a) * r * (1.0 + 0.045 * sin(a * 5.0 + 1.0) + 0.03 * sin(a * 9.0))
			p.append(q)
			sh.append(q + Vector2(r * 0.03, r * 0.07))
		draw_colored_polygon(sh, Color(0.15, 0.04, 0.08, 0.35))
		draw_colored_polygon(p, colr)
		draw_arc(c, r * 0.8, 0, TAU, 48, colr.darkened(0.25), maxf(2, r * 0.05), true)
		draw_arc(c - Vector2(0, r * 0.03), r * 0.8, PI, TAU, 48, colr.lightened(0.3), maxf(1, r * 0.025), true)
		var ink := Color("fff0d0")
		if word == "":
			draw_colored_polygon(PackedVector2Array([c + Vector2(0, -r * 0.42), c + Vector2(r * 0.34, 0), c + Vector2(0, r * 0.42), c + Vector2(-r * 0.34, 0)]), ink)
		elif word == "v":
			draw_polyline(PackedVector2Array([c + Vector2(-r * 0.36, 0), c + Vector2(-r * 0.08, r * 0.3), c + Vector2(r * 0.4, -r * 0.32)]), ink, r * 0.18, true)
		else:
			var fs := int(r * (0.62 if word.length() > 1 else 1.2))
			var w := font.get_string_size(word, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
			var at := c + Vector2(-w / 2, fs * 0.32)
			draw_string(font, at + Vector2(0, 2), word, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, colr.darkened(0.45))
			draw_string(font, at, word, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, ink)
