shader_type spatial;
// One piece of a paper puppet (people and monsters; joints are moved by the scene).
render_mode cull_disabled, specular_disabled, alpha_to_coverage;
uniform sampler2D tex : filter_linear_mipmap, repeat_disable;
uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 flash : source_color = vec4(1.0, 1.0, 1.0, 0.0);
uniform vec4 aura : source_color = vec4(0.0);
uniform float fade = 1.0;
uniform float glow_mul = 1.0;
varying float glow;
vec3 lin(vec3 c) { return c; }
void vertex() {
	glow = COLOR.r;
	NORMAL = normalize((vec4(0.0, 0.62, 0.78, 0.0) * MODEL_MATRIX).xyz);
}
void fragment() {
	vec4 c = texture(tex, UV);
	float hatch = fract(sin(dot(floor(FRAGCOORD.xy), vec2(12.9898, 78.233))) * 43758.5453);
	if (hatch > fade) discard;
	vec3 col = lin(c.rgb / max(c.a, 0.02)) * tint.rgb;
	col = mix(col, flash.rgb, flash.a);
	ALBEDO = col * (1.0 - 0.55 * min(glow, 1.0));
	EMISSION = col * glow * 0.8 * glow_mul + flash.rgb * flash.a * 0.8 + aura.rgb * aura.a * (0.5 + 0.5 * sin(TIME * 3.0));
	BACKLIGHT = vec3(0.16);
	ROUGHNESS = 1.0;
	ALPHA = c.a;
	ALPHA_SCISSOR_THRESHOLD = 0.5;
	ALPHA_ANTIALIASING_EDGE = 0.4;
	ALPHA_TEXTURE_COORDINATE = UV * vec2(textureSize(tex, 0));
}
