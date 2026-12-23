shader_type spatial;
// The ground, cliffs, rooms and houses: coloured card with grain, and a print chosen by the colour's alpha.
render_mode specular_disabled;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float rise = 1.0;
varying vec3 wp;
varying vec3 wn;
varying flat float pat;
vec3 lin(vec3 c) { return c; }
float line(float v, float w) { float f = abs(fract(v) - 0.5); return smoothstep(0.5 - w, 0.5 - w * 0.3, f); }
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void vertex() {
	if (VERTEX.y > 0.08) VERTEX.y = mix(0.08, VERTEX.y, rise);
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wn = NORMAL;
	pat = COLOR.a * 32.0;
}
void fragment() {
	vec3 c = COLOR.rgb;
	int p = int(pat);
	bool flat_top = wn.y > 0.5;
	vec2 q = flat_top ? wp.xz : (abs(wn.z) > abs(wn.x) ? vec2(wp.x, wp.y) : vec2(wp.z, wp.y));
	if (p == 5 || (p == 11 && wn.y > 0.2)) q = vec2(wp.x, wp.z * 1.15);
	float dark = 0.0, light = 0.0;
	if (p == 1 || p == 14) { // planks
		vec2 k = p == 14 ? q.yx : q;
		float row = floor(k.y * 3.0);
		dark = max(line(k.y * 3.0, 0.045), line(k.x * 0.5 + h21(vec2(row, 3.0)), 0.012));
		c *= 0.9 + 0.2 * h21(vec2(row, floor(k.x * 0.5 + h21(vec2(row, 3.0)) + 0.5)));
		dark += 0.25 * smoothstep(0.62, 0.7, texture(noise, vec2(k.x * 0.05, k.y * 0.9)).r);
	} else if (p == 2) { // flagstones
		vec2 g = q * 1.0; float row = floor(g.y); g.x += mod(row, 2.0) * 0.5;
		dark = max(line(g.x + 0.5, 0.035), line(g.y + 0.5, 0.035));
		light = 0.5 * max(line(g.x + 0.46, 0.02), line(g.y + 0.46, 0.02));
		c *= 0.9 + 0.2 * h21(floor(g));
	} else if (p == 3 || p == 10) { // bricks, cobbles
		vec2 g = q * vec2(2.4, 4.2); float row = floor(g.y); g.x += mod(row, 2.0) * 0.5;
		dark = max(line(g.x + 0.5, 0.05), line(g.y + 0.5, 0.08));
		light = 0.5 * line(g.y + 0.62, 0.05);
		c *= 0.88 + 0.24 * h21(floor(g));
	} else if (p == 4) { // carpet
		vec2 g = fract(q) - 0.5; float d = abs(g.x) + abs(g.y);
		light = 0.55 * smoothstep(0.03, 0.0, abs(d - 0.34)) + 0.5 * smoothstep(0.12, 0.1, d);
	} else if (p == 5) { // shingles, scalloped rows
		float row = floor(q.y * 4.0); vec2 g = vec2(q.x * 3.2 + mod(row, 2.0) * 0.5, fract(q.y * 4.0));
		float e = 0.72 + 0.26 * sqrt(max(0.0, 1.0 - pow(abs(fract(g.x) - 0.5) * 2.0, 2.0)));
		c *= 0.86 + 0.26 * h21(vec2(floor(g.x), row));
		dark = 0.8 * smoothstep(e, e + 0.03, g.y);
		light = 0.6 * smoothstep(0.06, 0.0, abs(g.y - e + 0.05));
	} else if (p == 6) { // plaster with a timber frame
		vec2 g = vec2(q.x, q.y);
		float beam = max(smoothstep(0.075, 0.06, abs(fract(g.x + 0.5) - 0.5)), smoothstep(0.06, 0.045, abs(g.y - 0.94)));
		beam = max(beam, smoothstep(0.05, 0.035, abs(g.y - 0.07)));
		c = mix(c, vec3(0.47, 0.31, 0.22), beam);
		dark = 0.35 * (1.0 - beam) * smoothstep(0.1, 0.075, abs(fract(g.x + 0.47) - 0.5));
	} else if (p == 7) { // parquet
		vec2 g = q * 2.0; vec2 id = floor(g); bool fl = mod(id.x + id.y, 2.0) > 0.5; vec2 f = fract(g); float t = fl ? f.x : f.y;
		dark = max(line(t * 3.0 + 0.5, 0.05), max(line(g.x + 0.5, 0.03), line(g.y + 0.5, 0.03)));
		c *= fl ? 1.08 : 0.92;
	} else if (p == 8) { // striped wallpaper with a dado
		float s = step(0.5, fract(q.x * 4.0)); c *= 0.92 + 0.14 * s;
		c = mix(c, vec3(0.33, 0.2, 0.17), smoothstep(0.52, 0.5, q.y)); light = 0.6 * smoothstep(0.03, 0.0, abs(q.y - 0.52));
	} else if (p == 9) { // glass and ice: long facets
		float f = floor(q.x * 0.9 + q.y * 0.7 + 0.35 * sin(q.y * 2.1)); float g = floor(q.x * 0.6 - q.y * 1.1);
		c *= 0.93 + 0.17 * h21(vec2(f, g)); light = 0.25 * line(q.x * 0.9 + q.y * 0.7 + 0.35 * sin(q.y * 2.1) + 0.5, 0.02);
	} else if (p == 11) { // canvas
		dark = 0.35 * line(q.x * 1.0, 0.02) + 0.12 * line(q.y * 9.0, 0.2);
	} else if (p == 12) { // grass card: soft patches
		float n = texture(noise, q * 0.035).r; c *= 0.955 + 0.045 * smoothstep(0.4, 0.44, n) + 0.045 * smoothstep(0.52, 0.56, n);
	} else if (p == 13) light = 0.25;
	c *= 1.0 - 0.42 * dark;
	c = mix(c, vec3(1.0, 0.95, 0.84), 0.45 * light);
	float gr = texture(noise, q * 0.9).r - 0.5, gr2 = texture(noise, q * 0.21 + 0.3).r - 0.5;
	c *= 1.0 + gr * 0.26 + gr2 * 0.12;
	ALBEDO = lin(clamp(c, 0.0, 1.0));
	ROUGHNESS = 1.0;
	if (p == 13) EMISSION = ALBEDO * 0.6;
}
