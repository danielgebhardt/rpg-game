extends Node
## Placeholder until the title page is drawn.
var main: Node
var ending := false
func _ready() -> void:
	Core.ask("title")
	Core.ask("new")
	main.start_game()
	JavaScriptBridge.eval("DSBooted=1;DSReady()")
	queue_free()
