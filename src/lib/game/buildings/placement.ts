import type { PathLine } from '../pathfinding/path';
import type { Vec2 } from '../types';

export interface PathSample {
	x: number;
	y: number;
	path: number;
	distance: number;
}

/** Muestras del camino terrestre cada `step` casillas (para puntos de reunión y trampas). */
export function samplePaths(paths: PathLine[], step = 0.25): PathSample[] {
	const out: PathSample[] = [];
	const tmp = { x: 0, y: 0 };
	paths.forEach((p, i) => {
		for (let d = 0.5; d < p.length - 0.4; d += step) {
			p.positionAt(d, tmp);
			out.push({ x: tmp.x, y: tmp.y, path: i, distance: d });
		}
	});
	return out;
}

/** Punto del camino más cercano a la estructura dentro de su alcance, o null. */
export function rallyPoint(samples: PathSample[], cx: number, cy: number, range: number): Vec2 | null {
	let best: PathSample | null = null;
	let bd = Infinity;
	for (const s of samples) {
		const d = Math.hypot(s.x - cx, s.y - cy);
		if (d <= range && d < bd) {
			bd = d;
			best = s;
		}
	}
	return best ? { x: best.x, y: best.y } : null;
}

/** Reparte `n` trampas a lo largo del tramo de camino que queda en alcance (determinista). */
export function trapSpots(samples: PathSample[], cx: number, cy: number, range: number, n: number): Vec2[] {
	const inRange = samples.filter((s) => Math.hypot(s.x - cx, s.y - cy) <= range).sort((a, b) => a.path - b.path || a.distance - b.distance);
	if (inRange.length === 0 || n <= 0) return [];
	if (n === 1) return [inRange[Math.floor(inRange.length / 2)]];
	const out: Vec2[] = [];
	for (let i = 0; i < n; i++) {
		const s = inRange[Math.round((i * (inRange.length - 1)) / (n - 1))];
		if (!out.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 0.4)) out.push({ x: s.x, y: s.y });
	}
	return out;
}

/** Posiciones de la formación alrededor del punto de reunión. */
export const FORMATION: Vec2[] = [
	{ x: 0, y: 0 },
	{ x: -0.32, y: 0.22 },
	{ x: 0.32, y: 0.22 },
	{ x: 0, y: -0.3 },
	{ x: -0.32, y: -0.22 },
	{ x: 0.32, y: -0.22 }
];
