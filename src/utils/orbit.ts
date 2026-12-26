export const orbitDefaults = { x: 3, y: 2, phase: 24, count: 32 };
export type OrbitSettings = typeof orbitDefaults;
const turn = Math.PI * 2;

// Keep the samples fixed over a cycle. Only the horizontal phase varies,
// so every frame shares the same SVG commands and the same y coordinates.
export function createOrbit({ x, y, phase, count }: OrbitSettings) {
	const steps = 64 * Math.max(x, y);
	const samples = Array.from({ length: steps }, (_, j) => {
		const t = j * turn / steps;
		return { s: Math.sin(x * t), c: Math.cos(x * t), y: Math.sin(y * t) };
	});
	return Array.from({ length: count }, (_, i) => {
		const ratio = i / Math.max(1, count - 1);
		const offset = phase * Math.PI / 180 + ratio * 1.34;
		const radius = 101 - ratio * 26;
		const rows = samples.map(p => " " + (radius * p.y).toFixed(1));
		function path(progress: number) {
			const angle = offset + turn * progress;
			const u = radius * Math.cos(angle);
			const v = radius * Math.sin(angle);
			let d = "";
			for (let j = 0; j < steps; j++) {
				const p = samples[j];
				d += (j ? "L" : "M") + (u * p.s + v * p.c).toFixed(1) + rows[j];
			}
			return d + "Z";
		}
		return { path, stroke: `hsl(${269 + ratio * 123} 100% ${73 - ratio * 8}%)` };
	});
}
