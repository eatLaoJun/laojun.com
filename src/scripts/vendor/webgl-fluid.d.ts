export interface WebGLFluid {
	start(id: number, x: number, y: number): void;
	move(id: number, x: number, y: number): void;
	end(id: number): void;
	setPaused(paused: boolean): void;
}

export function createWebGLFluid(canvas: HTMLCanvasElement): WebGLFluid;
