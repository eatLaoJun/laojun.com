import { animate } from "./animate";
import { programFor } from "./program";

const vertex = `#version 300 es
void main() {
	vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
	gl_Position = vec4(p, 0.0, 1.0);
}`;

// Iridescent silk: offset the highlight for each colour layer along a shared fold.
const fragment = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
uniform vec3 cursor;
out vec4 color;

vec3 film(float t) {
	vec3 weight = pow(0.5 + 0.5 * cos(t + vec3(0.0, 2.094, 4.189)), vec3(3.0));
	return mat3(vec3(1.0, 0.31, 0.075), vec3(0.04, 0.82, 1.0), vec3(0.74, 0.09, 0.95)) * weight;
}

void main() {
	vec2 uv = gl_FragCoord.xy / size;
	vec2 p = (uv - 0.5) * size / max(size.y, size.x * 0.6);
	float t = time * 0.31;
	float light = dot(cursor.xy - 0.5, vec2(3.5, 2.0));
	light += (0.65 + cursor.z * 2.6) * exp(-5.0 * length(uv - cursor.xy));

	float x = p.x + 0.23 * p.y;
	float y = p.y - 0.39 * x;
	y += 0.19 * sin(3.4 * x + t) + 0.054 * sin(7.4 * x - t * 1.4 + 2.3 * y);
	float fold = 3.8 * y + 1.05 * atan(2.5 * y - 0.48 * sin(t + 3.0 * x));
	float slope = 0.18 * cos(5.0 * x + 1.7 * t) + 0.24 * sin(3.0 * y + t);
	float phase = fold * 3.14159 - t;
	vec3 rgb = vec3(0.0);

	for (int i = 0; i < 12; i++) {
		float k = float(i) / 11.0 - 0.5;
		float flow = sin(8.0 * x + fold * 1.3 + 2.8 * k - t * 1.3);
		float crease = phase + k * (1.2 + 3.6 * slope) + flow * 0.20;
		float distanceToEdge = abs(sin(crease));
		float rim = 0.7 * exp(-22.0 * distanceToEdge) + 0.32 * exp(-4.3 * distanceToEdge);
		float sheen = pow(max(0.0, cos(crease - 0.72)), 4.0);
		float intensity = (0.24 + 0.76 * pow(0.5 + 0.5 * flow, 2.0)) * (rim + 0.18 * sheen);
		rgb += film(4.7 * k + 3.0 * x + 1.3 * fold + 1.2 * t + light) * intensity;
	}
	float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) - 0.5;
	rgb = 1.0 - exp(-rgb * 0.83);
	color = vec4(rgb + vec3(0.018, 0.022, 0.045) + grain * 0.03, 1.0);
}`;

export function mount(canvas: HTMLCanvasElement, paused: boolean) {
	const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false });
	if (!gl) return;
	const { program, uniforms } = programFor(gl, vertex, fragment);
	gl.useProgram(program);

	const cursor = [0.5, 0.5, 0];
	const target = [...cursor];
	let time = 0;

	function move(event: PointerEvent) {
		const bounds = canvas.getBoundingClientRect();
		target[0] = (event.clientX - bounds.left) / bounds.width;
		target[1] = 1 - (event.clientY - bounds.top) / bounds.height;
		target[2] = event.buttons & 1;
	}
	function reset() {
		target[0] = target[1] = 0.5;
		target[2] = 0;
	}
	canvas.addEventListener("pointermove", move);
	canvas.addEventListener("pointerdown", move);
	canvas.addEventListener("pointerup", move);
	canvas.addEventListener("pointerleave", reset);
	canvas.addEventListener("pointercancel", reset);

	const resize = () => {
		const { clientWidth: w, clientHeight: h } = canvas;
		const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(1_600_000 / (w * h)));
		canvas.width = Math.max(1, Math.round(w * ratio));
		canvas.height = Math.max(1, Math.round(h * ratio));
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.uniform2f(uniforms.size, canvas.width, canvas.height);
	};

	return animate(canvas, paused, resize, (dt) => {
		time += dt;
		for (let i = 0; i < cursor.length; i++) {
			cursor[i] += (target[i] - cursor[i]) * (1 - Math.exp(-dt * 6));
		}
		gl.uniform1f(uniforms.time, time);
		gl.uniform3fv(uniforms.cursor, cursor);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	});
}
