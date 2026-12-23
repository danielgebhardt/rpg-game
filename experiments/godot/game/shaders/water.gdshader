shader_type spatial;
// Water as rows of scalloped paper waves sliding past each other (lava: the same, glowing).
render_mode specular_disabled;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 deep = vec3(0.13, 0.4, 0.6);
uniform vec3 pale = vec3(0.42, 0.76, 0.86);
uniform float glow = 0.0;
varying vec3 wp;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 q = wp.xz;
	vec3 c = deep;
	float sh = 0.0, li = 0.0;
	float r0 = floor(q.y * 1.7);
	// the row in front laps over the one behind: take the frontmost row whose crest is above this point
	for (float k = 1.0; k > -1.5; k -= 1.0) {
		float row = r0 + k;
		float slide = TIME * (mod(row, 2.0) < 0.5 ? 0.16 : -0.12) + row * 0.37;
		float crest = (row + 0.0) / 1.7 + 0.12 * abs(sin((q.x + slide) * 2.6)) + 0.05 * sin(TIME * 0.9 + row);
		if (q.y > crest) {
			float t = fract(sin(row * 91.7) * 437.5);
			c = mix(deep, pale, 0.18 + 0.5 * t);
			li = smoothstep(0.05, 0.0, q.y - crest);
			break;
		}
		sh = max(sh, smoothstep(0.17, 0.0, crest - q.y));
	}
	c = mix(c, vec3(1.0, 0.98, 0.92), li * 0.6);
	c *= 1.0 - 0.32 * sh;
	c *= 1.0 + (texture(noise, q * 0.9).r - 0.5) * 0.24;
	ALBEDO = lin(c);
	EMISSION = lin(c) * glow;
	ROUGHNESS = 1.0;
}
