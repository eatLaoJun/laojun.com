import { createWebGLFluid } from "./vendor/webgl-fluid.js";

export function createLandingFluid(canvas: HTMLCanvasElement, surface: HTMLElement) {
	let simulation: ReturnType<typeof createWebGLFluid>;
	try {
		simulation = createWebGLFluid(canvas);
	} catch {
		return;
	}

	function coordinates(event: PointerEvent) {
		const bounds = canvas.getBoundingClientRect();
		return [event.clientX - bounds.left, event.clientY - bounds.top] as const;
	}

	surface.addEventListener("pointerdown", (event) => {
		if (event.button !== 0 || (event.target instanceof Element && event.target.closest("a, button"))) return;
		if (!surface.hasAttribute("data-running")) return;
		surface.setAttribute("data-drawn", "");
		surface.setPointerCapture(event.pointerId);
		simulation.start(event.pointerId, ...coordinates(event));
	});
	surface.addEventListener("pointermove", (event) => {
		simulation.move(event.pointerId, ...coordinates(event));
	});
	for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
		surface.addEventListener(type, (event) => simulation.end(event.pointerId));
	}
	return simulation;
}

export function mountFluid(surface: HTMLElement) {
	const canvas = surface.querySelector<HTMLCanvasElement>("canvas")!;
	const hint = surface.querySelector<HTMLElement>("[data-hint]")!;
	const play = surface.querySelector<HTMLButtonElement>("[data-play]")!;
	const remix = surface.querySelector<HTMLButtonElement>("[data-remix]")!;
	const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
	const instruction = hint.textContent;
	let engine: ReturnType<typeof createLandingFluid>;
	let paused = preference.matches;
	let visible = true;
	let failed = false;

	const unavailable = () => {
		failed = true;
		engine?.setPaused(true);
		surface.removeAttribute("data-running");
		surface.removeAttribute("data-ready");
		play.hidden = remix.hidden = true;
		hint.textContent = "当前浏览器未启用 WebGL · 静态预览";
	};

	function sync() {
		if (failed) return;
		const running = !paused && !document.hidden && visible;
		if (!engine && running) {
			engine = createLandingFluid(canvas, surface);
			if (!engine) return unavailable();
			surface.setAttribute("data-ready", "");
		}
		surface.toggleAttribute("data-running", running);
		surface.toggleAttribute("data-paused", paused);
		engine?.setPaused(!running);
		play.title = paused ? "播放流体" : "暂停流体";
		play.setAttribute("aria-label", play.title);
		remix.disabled = paused;
		hint.textContent = paused ? "光流已暂停" : instruction;
	}

	play.onclick = () => { paused = !paused; sync(); };
	remix.onclick = () => {
		if (!engine || paused) return;
		surface.setAttribute("data-drawn", "");
		for (let i = 0; i < 7; i++) {
			const x = canvas.clientWidth * (0.12 + Math.random() * 0.76);
			const y = canvas.clientHeight * (0.12 + Math.random() * 0.76);
			engine.start(-10 - i, x, y);
			engine.move(-10 - i, x + Math.random() * 125 - 62, y + Math.random() * 125 - 62);
			engine.end(-10 - i);
		}
	};
	preference.addEventListener("change", () => { paused = preference.matches; sync(); });
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	}).observe(surface);
	document.addEventListener("visibilitychange", sync);
	window.addEventListener("pageshow", sync);
	window.addEventListener("pagehide", () => engine?.setPaused(true));
	canvas.addEventListener("webglcontextlost", unavailable);
	sync();
}
