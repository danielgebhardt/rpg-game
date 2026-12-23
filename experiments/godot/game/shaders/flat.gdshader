shader_type canvas_item;
// Pictures are kept premultiplied: draw them so.
render_mode blend_premul_alpha;
void fragment() { COLOR = texture(TEXTURE, UV) * vec4(COLOR.rgb * COLOR.a, COLOR.a); }
