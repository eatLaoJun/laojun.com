import type { Background } from "./animate";

const storageKey = "laojun:home-background";
type Scene = Background & { remix?: () => void };

async function renderer(name: string) {
	switch (name) {
		case "antigravity": return (await import("./antigravity")).mount;
		case "glowing-ridges": return (await import("./glowing-ridges")).mount;
		case "fluid": {
			const { createLandingFluid } = await import("../landing-fluid");
			return (canvas: HTMLCanvasElement, paused: boolean): Scene | undefined => {
				const fluid = createLandingFluid(canvas, canvas);
				if (!fluid) return;
				fluid.setPaused(paused);
				return {
					setPaused: fluid.setPaused,
					dispose: () => fluid.setPaused(true),
					remix() {
						for (let i = 0; i < 7; i++) {
							const x = canvas.clientWidth * (0.12 + Math.random() * 0.76);
							const y = canvas.clientHeight * (0.12 + Math.random() * 0.76);
							fluid.start(-10 - i, x, y);
							fluid.move(-10 - i, x + Math.random() * 125 - 62, y + Math.random() * 125 - 62);
							fluid.end(-10 - i);
						}
					},
				};
			};
		}
		default: return (await import("./gradient-ascii")).mount;
	}
}

export function mountHomeStage(stage: HTMLElement) {
	const holder = stage.querySelector<HTMLElement>(".scene")!;
	const controls = stage.querySelector<HTMLElement>(".controls")!;
	const hint = stage.querySelector<HTMLElement>(".hint")!;
	const picker = controls.querySelector("details")!;
	const trigger = picker.querySelector("summary")!;
	const play = controls.querySelector<HTMLButtonElement>("[data-play]")!;
	const remix = controls.querySelector<HTMLButtonElement>("[data-remix]")!;
	const choices = Array.from(picker.querySelectorAll<HTMLButtonElement>("[data-scene]"));
	const motion = matchMedia("(prefers-reduced-motion: reduce)");
	let selected = choices[0];
	let paused = motion.matches;
	let visible = true;
	let canvas: HTMLCanvasElement | undefined;
	let scene: Scene | undefined;

	function running() {
		return !paused && visible && !document.hidden;
	}

	function sync() {
		const active = running();
		scene?.setPaused(!active);
		canvas?.toggleAttribute("data-running", !!scene && active);
		stage.toggleAttribute("data-paused", paused);
		play.title = paused ? "播放背景动画" : "暂停背景动画";
		play.setAttribute("aria-label", play.title);
		play.hidden = !scene;
		remix.hidden = !scene?.remix;
		remix.disabled = !active;
		hint.textContent = !scene ? "静态预览" : paused ? "动画已暂停" : selected.dataset.hint!;
	}

	function release() {
		scene?.dispose();
		scene = undefined;
		if (!canvas) return;
		const old = canvas;
		canvas = undefined;
		old.remove();
		// Each scene owns its context, including all textures and pointer listeners.
		const gl = old.getContext("webgl2") || old.getContext("webgl");
		if (gl && !gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
	}

	function fallback() {
		release();
		stage.toggleAttribute("data-fallback", true);
		sync();
	}

	async function select(choice: HTMLButtonElement) {
		selected = choice;
		const name = choice.dataset.scene!;
		for (const item of choices) item.setAttribute("aria-pressed", String(item === choice));
		for (const el of [holder, trigger]) el.querySelector<HTMLElement>("[data-swatch]")!.dataset.swatch = name;
		release();
		stage.removeAttribute("data-fallback");
		const next = document.createElement("canvas");
		canvas = next;
		holder.append(next);
		next.addEventListener("webglcontextlost", (event) => {
			if (canvas !== next) return;
			event.preventDefault();
			scene?.dispose();
			scene = undefined;
			stage.toggleAttribute("data-fallback", true);
			sync();
		});
		next.addEventListener("webglcontextrestored", () => {
			if (canvas === next) void select(choice);
		});
		try {
			const mount = await renderer(name);
			// A later selection may have finished loading before this module.
			if (canvas !== next) return;
			scene = mount(next, !running());
			if (!scene) return fallback();
			sync();
		} catch (error) {
			if (canvas !== next) return;
			console.warn("Background unavailable:", name, error);
			fallback();
		}
	}

	function closePicker() {
		picker.open = false;
		trigger.focus({ preventScroll: true });
	}

	for (const choice of choices) {
		choice.addEventListener("click", () => {
			closePicker();
			if (choice === selected && scene) return;
			try {
				localStorage.setItem(storageKey, choice.dataset.scene!);
			} catch { /* Storage is optional. */ }
			void select(choice);
		});
	}
	picker.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && picker.open) closePicker();
	});
	document.addEventListener("pointerdown", (event) => {
		if (picker.open && !picker.contains(event.target as Node)) picker.open = false;
	});
	picker.addEventListener("focusout", (event) => {
		if (event.relatedTarget && !picker.contains(event.relatedTarget as Node)) picker.open = false;
	});
	play.onclick = () => { paused = !paused; sync(); };
	remix.onclick = () => scene?.remix?.();
	motion.addEventListener("change", () => { paused = motion.matches; sync(); });
	document.addEventListener("visibilitychange", sync);
	window.addEventListener("pagehide", () => scene?.setPaused(true));
	window.addEventListener("pageshow", sync);
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	}).observe(stage);

	try {
		const saved = localStorage.getItem(storageKey);
		selected = choices.find(choice => choice.dataset.scene === saved) ?? choices[0];
	} catch { /* Use the default when storage is unavailable. */ }
	controls.hidden = false;
	void select(selected);
}
