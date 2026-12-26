import { createOrbit, orbitDefaults } from "../utils/orbit";

const svgNS = "http://www.w3.org/2000/svg";
const cycleSeconds = 16;

export function mountOrbit(plot: SVGSVGElement) {
	const panel = plot.closest<HTMLElement>("[data-orbit-panel]");
	const group = plot.querySelector("g")!;
	const form = panel?.querySelector("form");
	const toggle = panel?.querySelector<HTMLButtonElement>("[data-toggle]");
	const timeline = panel?.querySelector<HTMLInputElement>("[data-time]");
	const speed = panel?.querySelector<HTMLSelectElement>("[data-speed]");
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const controls = Array.from(form?.querySelectorAll("input") ?? []);
	let settings = { ...orbitDefaults, count: group.childElementCount };
	let lines = createOrbit(settings);
	let paths = Array.from(group.querySelectorAll("path"));
	let playing = !reduced.matches;
	let visible = false;
	let progress = 0;
	let last = 0;
	let frame = 0;
	const duration = () => speed ? cycleSeconds / Number(speed.value) : cycleSeconds * 1.8;

	function draw() {
		for (let i = 0; i < paths.length; i++) {
			paths[i].setAttribute("d", lines[i].path(progress));
		}
		if (timeline) {
			const percent = progress * 100;
			timeline.value = String(percent);
			timeline.style.setProperty("--progress", percent + "%");
		}
	}

	function tick(time: number) {
		if (!last) last = time;
		const elapsed = time - last;
		if (elapsed >= (panel ? 1000 / 30 : 1000 / 16) - 1) {
			progress = (progress + Math.min(elapsed, 150) / (duration() * 1000)) % 1;
			draw();
			last = time;
		}
		frame = requestAnimationFrame(tick);
	}

	function sync() {
		cancelAnimationFrame(frame);
		last = 0;
		if (playing && visible && !document.hidden) frame = requestAnimationFrame(tick);
		if (toggle) {
			toggle.toggleAttribute("data-paused", !playing);
			toggle.setAttribute("aria-label", playing ? "暂停动画" : "播放动画");
			toggle.title = playing ? "暂停动画" : "播放动画";
		}
	}

	function configure() {
		for (const input of controls) {
			settings[input.id as keyof typeof settings] = input.valueAsNumber;
			form!.querySelector<HTMLOutputElement>('output[for="' + input.id + '"]')!.value = input.value;
		}
		lines = createOrbit(settings);
		if (paths.length !== lines.length) {
			paths = lines.map(line => {
				const node = document.createElementNS(svgNS, "path");
				node.setAttribute("stroke", line.stroke);
				return node;
			});
			group.replaceChildren(...paths);
		}
		draw();
	}

	function save(animated: boolean) {
		const art = plot.cloneNode(true) as SVGSVGElement;
		art.setAttribute("width", "1800");
		art.setAttribute("height", "1220");
		if (animated) {
			// Export native SVG animation, without scripts, starting on the visible frame.
			const frames = 24;
			art.querySelectorAll("path").forEach((node, i) => {
				const values = Array.from({ length: frames }, (_, j) => lines[i].path(progress + j / frames));
				values.push(values[0]);
				const motion = document.createElementNS(svgNS, "animate");
				motion.setAttribute("attributeName", "d");
				motion.setAttribute("values", values.join(";"));
				motion.setAttribute("dur", duration() + "s");
				motion.setAttribute("repeatCount", "indefinite");
				node.append(motion);
			});
		}
		const file = new Blob([new XMLSerializer().serializeToString(art)], { type: "image/svg+xml" });
		const link = document.createElement("a");
		link.href = URL.createObjectURL(file);
		link.download = animated ? "laojun-orbit-loop.svg" : "laojun-orbit.svg";
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 10000);
	}

	toggle?.addEventListener("click", () => { playing = !playing; sync(); });
	timeline?.addEventListener("input", () => {
		playing = false;
		progress = timeline.valueAsNumber / 100;
		sync();
		draw();
	});
	form?.addEventListener("input", configure);
	form?.addEventListener("reset", () => {
		progress = 0;
		if (speed) speed.value = "1";
		sync();
		requestAnimationFrame(configure);
	});
	panel?.querySelector("#export")?.addEventListener("click", () => save(false));
	panel?.querySelector("#export-loop")?.addEventListener("click", () => save(true));
	reduced.addEventListener("change", () => { playing = !reduced.matches; sync(); });
	document.addEventListener("visibilitychange", sync);
	window.addEventListener("pagehide", () => cancelAnimationFrame(frame));
	window.addEventListener("pageshow", sync);
	new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(plot);
	sync();
}
