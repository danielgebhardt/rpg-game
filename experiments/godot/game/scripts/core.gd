extends Node
## The bridge to the original game's rules (core.js, see core/README.md) and to the browser's file loading.

var _ds: JavaScriptObject
var _net: JavaScriptObject
var _cb: JavaScriptObject
var _waiting := {}
var _next := 1

func _ready() -> void:
	if not OS.has_feature("web"):
		push_error("This build runs in a browser: the game's rules are JavaScript.")
		return
	_ds = JavaScriptBridge.get_interface("DS")
	_net = JavaScriptBridge.get_interface("DSNet")
	_cb = JavaScriptBridge.create_callback(_on_file)
	_net.setHandler(_cb)

func tick(ms: float) -> Array:
	var s: String = _ds.tick(ms)
	return JSON.parse_string(s) if s != "" else []

func ask(method: String, args := {}) -> Variant:
	var s: String = _ds.req(method, JSON.stringify(args))
	var r: Variant = JSON.parse_string(s)
	if r is Dictionary and r.has("error"):
		push_warning("core %s: %s" % [method, r.error])
		print("core error ", method, " ", r.error)
		return null
	return r

func reply(id: Variant, value: Variant = null) -> void:
	_ds.reply(int(id), JSON.stringify(value))

func sfx(n: String) -> void:
	ask("sfx", {"name": n})

## The paper ground for a MapView: {pos, nor, col, props, water, ...}
func terrain(map: Dictionary) -> Dictionary:
	var r: Dictionary = JSON.parse_string(_ds.terrain(JSON.stringify(map)))
	var buf: JavaScriptObject = _ds.buf
	r.pos = JavaScriptBridge.js_buffer_to_packed_byte_array(buf.pos).to_vector3_array()
	r.nor = JavaScriptBridge.js_buffer_to_packed_byte_array(buf.nor).to_vector3_array()
	r.col = JavaScriptBridge.js_buffer_to_packed_byte_array(buf.col).to_color_array()
	return r

## Fetches a picture as raw premultiplied RGBA: calls back with {w, h, bytes} or null.
func fetch_image(url: String, done: Callable) -> void:
	var id := _next
	_next += 1
	_waiting[id] = done
	_net.image(id, url)

func fetch_text(url: String, done: Callable) -> void:
	var id := _next
	_next += 1
	_waiting[id] = done
	_net.text(id, url)

func _on_file(a: Array) -> void:
	var id := int(a[0])
	var done: Callable = _waiting.get(id, Callable())
	_waiting.erase(id)
	if not done.is_valid():
		return
	if a[1] == null:
		done.call(null)
	elif a.size() == 2:
		done.call(a[1])
	else:
		done.call({"w": int(a[1]), "h": int(a[2]), "bytes": JavaScriptBridge.js_buffer_to_packed_byte_array(a[3])})

func insets() -> Vector4:
	var s: String = _net.insets()
	var p := s.split(",")
	return Vector4(float(p[0]), float(p[1]), float(p[2]), float(p[3]))

## Tells the test tools what the game is waiting for ('choose', 'say' or nothing).
func hint(what: String) -> void:
	JavaScriptBridge.eval("globalThis.DSAsk=%s" % JSON.stringify(what))
