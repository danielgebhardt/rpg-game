shader_type spatial;
// The reader's desk under the little rooms: dark wood in lamplight.
render_mode specular_disabled;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float g = texture(noise, vec2(wp.x * 0.03, wp.z * 0.5)).r;
	float b = smoothstep(0.03, 0.0, abs(fract(wp.z * 0.3) - 0.5) - 0.0);
	vec3 c = mix(vec3(0.12, 0.05, 0.05), vec3(0.24, 0.11, 0.08), smoothstep(0.3, 0.7, g));
	ALBEDO = c * (1.0 - 0.5 * b);
	ROUGHNESS = 0.9;
}
