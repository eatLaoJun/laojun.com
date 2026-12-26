export interface Background {
	setPaused(paused: boolean): void;
	dispose(): void;
}

export function animate(
	canvas: HTMLCanvasElement,
	paused: boolean,
	resize: () => void,
	draw: (seconds: number, now: number) => void,
): Background {
	let request = 0;
	let last = 0;
	let resized = true;

	function frame(now: number) {
		request = 0;
		if (resized) {
			resize();
			resized = false;
		}
		const dt = last && !paused ? Math.min((now - last) / 1000, 0.05) : 0;
		last = now;
		draw(dt, now);
		if (!paused) request = requestAnimationFrame(frame);
	}

	// A paused scene still needs a still frame after a screen rotation.
	const observer = new ResizeObserver(() => {
		resized = true;
		if (!request) request = requestAnimationFrame(frame);
	});
	observer.observe(canvas);
	request = requestAnimationFrame(frame);

	return {
		setPaused(value) {
			if (paused === value) return;
			paused = value;
			last = 0;
			if (!paused && !request) request = requestAnimationFrame(frame);
		},
		dispose() {
			observer.disconnect();
			cancelAnimationFrame(request);
		},
	};
}
