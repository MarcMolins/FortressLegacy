import type { Tile, Vec2 } from '../types';

const WALKABLE = new Set(['path', 'spawn', 'castle']);

/** BFS sobre casillas de camino desde una entrada hasta la fortaleza. */
export function findTilePath(tiles: Tile[][], from: Vec2, to: Vec2): Vec2[] {
	const h = tiles.length;
	const w = tiles[0].length;
	const prev = new Int32Array(w * h).fill(-1);
	const seen = new Uint8Array(w * h);
	const queue: number[] = [from.y * w + from.x];
	seen[queue[0]] = 1;
	const target = to.y * w + to.x;
	const dirs = [
		[1, 0],
		[-1, 0],
		[0, 1],
		[0, -1]
	];
	for (let qi = 0; qi < queue.length; qi++) {
		const cur = queue[qi];
		if (cur === target) break;
		const cx = cur % w;
		const cy = (cur - cx) / w;
		for (const [dx, dy] of dirs) {
			const nx = cx + dx;
			const ny = cy + dy;
			if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
			const ni = ny * w + nx;
			if (seen[ni] || !WALKABLE.has(tiles[ny][nx].terrain)) continue;
			seen[ni] = 1;
			prev[ni] = cur;
			queue.push(ni);
		}
	}
	if (!seen[target]) throw new Error(`No hay camino desde (${from.x},${from.y}) hasta la fortaleza`);
	const out: Vec2[] = [];
	for (let c = target; c !== -1; c = prev[c]) out.push({ x: c % w, y: Math.floor(c / w) });
	return out.reverse();
}

/** Camino continuo con longitudes acumuladas para mover enemigos por distancia. */
export class PathLine {
	readonly points: Vec2[];
	readonly cumulative: number[];
	readonly length: number;
	/** Casillas que forman el camino (para el renderer). */
	readonly tiles: Vec2[];

	/** Camino recto entre puntos (voladores). */
	static fromPoints(points: Vec2[]): PathLine {
		return new PathLine([], points);
	}

	constructor(tilePath: Vec2[], rawPoints?: Vec2[]) {
		this.tiles = tilePath;
		// Puntos en el centro de cada casilla; se eliminan los colineales.
		const pts = rawPoints ?? tilePath.map((t) => ({ x: t.x + 0.5, y: t.y + 0.5 }));
		const simplified: Vec2[] = [pts[0]];
		for (let i = 1; i < pts.length - 1; i++) {
			const a = simplified[simplified.length - 1];
			const b = pts[i];
			const c = pts[i + 1];
			const collinear = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) === 0;
			if (!collinear) simplified.push(b);
		}
		simplified.push(pts[pts.length - 1]);
		this.points = simplified;
		this.cumulative = [0];
		for (let i = 1; i < simplified.length; i++) {
			const a = simplified[i - 1];
			const b = simplified[i];
			this.cumulative.push(this.cumulative[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
		}
		this.length = this.cumulative[this.cumulative.length - 1];
	}

	/** Posición a una distancia dada (escribe en `out` para evitar asignaciones). */
	positionAt(distance: number, out: Vec2): Vec2 {
		const d = Math.max(0, Math.min(this.length, distance));
		let i = 1;
		while (i < this.cumulative.length - 1 && this.cumulative[i] < d) i++;
		const a = this.points[i - 1];
		const b = this.points[i];
		const seg = this.cumulative[i] - this.cumulative[i - 1];
		const t = seg === 0 ? 0 : (d - this.cumulative[i - 1]) / seg;
		out.x = a.x + (b.x - a.x) * t;
		out.y = a.y + (b.y - a.y) * t;
		return out;
	}
}
