import { SIM_STEP } from './simulation';

/**
 * Bucle de juego con paso fijo y acumulador:
 * la simulación avanza siempre en pasos de SIM_STEP, multiplicados por la velocidad,
 * de modo que el resultado no depende de los FPS. El renderizado recibe un `alpha`
 * de interpolación y el tiempo real para animaciones puramente visuales.
 */
export class GameLoop {
	speed = 1;
	paused = false;
	private acc = 0;
	private last = 0;
	private raf = 0;
	private running = false;

	constructor(
		private readonly step: (dt: number) => void,
		private readonly render: (realDt: number) => void
	) {}

	start() {
		if (this.running) return;
		this.running = true;
		this.last = performance.now();
		const frame = (now: number) => {
			if (!this.running) return;
			// Limita saltos grandes (pestaña en segundo plano) para evitar la "espiral de la muerte".
			const realDt = Math.min(0.25, (now - this.last) / 1000);
			this.last = now;
			if (!this.paused) {
				this.acc += realDt * this.speed;
				let steps = 0;
				while (this.acc >= SIM_STEP && steps < 20) {
					this.step(SIM_STEP);
					this.acc -= SIM_STEP;
					steps++;
				}
				if (steps === 20) this.acc = 0;
			}
			this.render(realDt);
			this.raf = requestAnimationFrame(frame);
		};
		this.raf = requestAnimationFrame(frame);
	}

	stop() {
		this.running = false;
		cancelAnimationFrame(this.raf);
	}
}
