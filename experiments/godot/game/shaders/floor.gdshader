shader_type spatial;
// The boards of the battle stage: strips of card with scalloped edges, each lying a little over the one behind it.
render_mode specular_disabled;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 col = vec3(0.45, 0.65, 0.35);
uniform vec3 alt = vec3(0.35, 0.55, 0.3);
uniform float wave = 1.0; // 0: straight boards
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 q = wp.xz;
	vec3 c = col;
	float sh = 0.0, li = 0.0;
	float r0 = floor(q.y * 1.15);
	for (float k = 1.0; k > -1.5; k -= 1.0) {
		float row = r0 + k;
		float o = fract(sin(row * 91.7) * 437.5);
		float crest = row / 1.15 + wave * (0.16 * sin(q.x * 0.9 + o * 20.0) + 0.045 * abs(sin(q.x * 5.0 + o * 9.0)));
		if (q.y > crest) {
			c = mix(alt, col, 0.25 + 0.6 * o);
			li = smoothstep(0.045, 0.015, q.y - crest);
			break;
		}
		sh = max(sh, smoothstep(0.2, 0.0, crest - q.y));
	}
	if (wave < 0.5) {
		float b = abs(fract(q.x * 0.6 + r0 * 0.5) - 0.5);
		c *= 1.0 - 0.3 * smoothstep(0.02, 0.0, b);
	}
	c = mix(c, vec3(1.0, 0.97, 0.88), li * 0.5);
	c *= 1.0 - 0.3 * sh;
	c *= 1.0 + (texture(noise, q * 0.8).r - 0.5) * 0.22 + (texture(noise, q * 0.12).r - 0.5) * 0.2;
	ALBEDO = c;
	ROUGHNESS = 1.0;
}
