shader_type spatial;
// Scenery: whole props drawn by the hundred. Leaves sway and flames flicker here, and things fold up from the page as you come near.
render_mode cull_disabled, specular_disabled, alpha_to_coverage;
global uniform vec3 pop_center;
global uniform float pop_r;
global uniform float pop_wave;
uniform sampler2D tex : filter_linear_mipmap, repeat_disable;
uniform float tall = 1.0; // 1: folds out of the way when it would hide the party
varying float glow;
vec3 lin(vec3 c) { return c; }
void vertex() {
	glow = COLOR.r;
	int anim = int(COLOR.g * 16.0 + 0.5);
	vec3 o = MODEL_MATRIX[3].xyz;
	float ph = o.x * 1.7 + o.z * 2.3 + VERTEX.z * 5.0;
	vec2 piv = UV2;
	vec2 d = VERTEX.xy - piv;
	float a = 0.0;
	if (anim == 3) a = sin(TIME * 1.1 + ph) * 0.022 + sin(TIME * 2.7 + ph * 1.3) * 0.009;
	if (anim == 4) a = sin(TIME * 1.6 + ph) * 0.12;
	if (anim == 5) a = sin(TIME * 9.0 + ph) * 0.3;
	if (anim == 8) a = TIME * 0.4;
	if (anim == 9) { d.y *= 1.0 + sin(TIME * 11.0 + ph) * 0.07 + sin(TIME * 17.0) * 0.05; a = sin(TIME * 7.0 + ph) * 0.05; glow *= 1.0 + 0.25 * sin(TIME * 13.0 + ph); }
	if (anim == 1 || anim == 2) d.y *= 1.0 + sin(TIME * 1.8 + ph) * 0.02;
	float c = cos(a), s = sin(a);
	VERTEX.xy = piv + vec2(d.x * c - d.y * s, d.x * s + d.y * c);
	if (anim == 6) VERTEX.y += sin(TIME * 1.7 + ph) * 0.05;
	if (anim == 7) VERTEX.x += sin(TIME * 0.9 + ph) * 0.015;
	// the pop-up: hinged at the ground
	float dist = distance(o.xz * vec2(1.0, 0.8), pop_center.xz * vec2(1.0, 0.8));
	float up = 1.0 - smoothstep(pop_r - 1.6, pop_r + 0.6, dist);
	up *= smoothstep(dist - 1.0, dist + 1.5, pop_wave);
	up = up + sin(up * 3.14159) * 0.12;
	// trees between the reader and the party bow out of the way
	vec2 rel = o.xz - pop_center.xz;
	float hide = tall * smoothstep(1.35, 0.7, abs(rel.x)) * smoothstep(0.25, 0.7, rel.y) * smoothstep(3.0, 1.9, rel.y);
	// cards lean back to face a reader who looks down on them
	vec3 cv = pop_center + vec3(0.0, 17.0, 17.0) - o;
	float pitch = atan(cv.y, length(cv.xz));
	float ang = (1.0 - up) * 1.5 - hide * 1.05 + max(0.0, pitch - 0.5) * 0.55 * up;
	float ca = cos(ang), sa = sin(ang);
	VERTEX.yz = vec2(VERTEX.y * ca + VERTEX.z * sa * 0.0, VERTEX.z * ca - VERTEX.y * sa) + vec2(0.012 * (1.0 - up), 0.0);
	NORMAL = normalize((vec4(0.0, 0.62, 0.78, 0.0) * MODEL_MATRIX).xyz);
}
void fragment() {
	vec4 c = texture(tex, UV);
	vec3 col = lin(c.rgb / max(c.a, 0.02));
	ALBEDO = col * (1.0 - 0.55 * min(glow, 1.0));
	EMISSION = col * glow * 0.8;
	BACKLIGHT = vec3(0.14);
	ROUGHNESS = 1.0;
	ALPHA = c.a;
	ALPHA_SCISSOR_THRESHOLD = 0.5;
	ALPHA_ANTIALIASING_EDGE = 0.4;
	ALPHA_TEXTURE_COORDINATE = UV * vec2(textureSize(tex, 0));
}
