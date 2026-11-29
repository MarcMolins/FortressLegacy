/**
 * Rejilla espacial uniforme para consultas de alcance O(k) en lugar de O(n).
 * Se reconstruye una vez por tick de simulación (sin asignaciones si el tamaño no cambia).
 */
export class SpatialHash<T extends { x: number; y: number }> {
	private cells: T[][];
	private readonly cols: number;
	private readonly rows: number;

	constructor(
		width: number,
		height: number,
		private readonly cellSize = 2
	) {
		this.cols = Math.ceil(width / cellSize) + 1;
		this.rows = Math.ceil(height / cellSize) + 1;
		this.cells = Array.from({ length: this.cols * this.rows }, () => []);
	}

	clear(): void {
		for (const c of this.cells) c.length = 0;
	}

	insert(item: T): void {
		const cx = Math.min(this.cols - 1, Math.max(0, Math.floor(item.x / this.cellSize)));
		const cy = Math.min(this.rows - 1, Math.max(0, Math.floor(item.y / this.cellSize)));
		this.cells[cy * this.cols + cx].push(item);
	}

	/** Llama a `fn` con cada elemento dentro del radio. */
	query(x: number, y: number, radius: number, fn: (item: T, distSq: number) => void): void {
		const r2 = radius * radius;
		const x0 = Math.max(0, Math.floor((x - radius) / this.cellSize));
		const x1 = Math.min(this.cols - 1, Math.floor((x + radius) / this.cellSize));
		const y0 = Math.max(0, Math.floor((y - radius) / this.cellSize));
		const y1 = Math.min(this.rows - 1, Math.floor((y + radius) / this.cellSize));
		for (let cy = y0; cy <= y1; cy++) {
			for (let cx = x0; cx <= x1; cx++) {
				for (const it of this.cells[cy * this.cols + cx]) {
					const dx = it.x - x;
					const dy = it.y - y;
					const d2 = dx * dx + dy * dy;
					if (d2 <= r2) fn(it, d2);
				}
			}
		}
	}
}
