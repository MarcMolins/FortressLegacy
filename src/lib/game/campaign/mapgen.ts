import { hash } from '../rendering/terrain';

/**
 * Generador de mapas a partir de rutas dibujadas a mano.
 * Cada ruta es una lista de puntos [x0,y0, x1,y1, …] unidos por tramos rectos;
 * el primero es la entrada (S) y el último la fortaleza (C), común a todas las rutas.
 * La decoración (árboles, rocas, agua, flores) es determinista según la semilla.
 */
export type DecorStyle = 'meadow' | 'forest' | 'iron' | 'snow' | 'desert' | 'corrupt' | 'sunken' | 'ash' | 'dark' | 'throne';

export interface MapSpec {
	w: number;
	h: number;
	paths: number[][];
	style: DecorStyle;
	seed: number;
	/** Rectángulos de agua [x, y, ancho, alto]. */
	water?: number[][];
}

const DENSITY: Record<DecorStyle, { tree: number; rock: number; flower: number }> = {
	meadow: { tree: 0.1, rock: 0.03, flower: 0.06 },
	forest: { tree: 0.2, rock: 0.02, flower: 0.03 },
	iron: { tree: 0.05, rock: 0.1, flower: 0.01 },
	snow: { tree: 0.09, rock: 0.09, flower: 0 },
	desert: { tree: 0.04, rock: 0.08, flower: 0 },
	corrupt: { tree: 0.12, rock: 0.05, flower: 0.02 },
	sunken: { tree: 0.06, rock: 0.04, flower: 0.03 },
	ash: { tree: 0.06, rock: 0.11, flower: 0 },
	dark: { tree: 0.12, rock: 0.07, flower: 0.01 },
	throne: { tree: 0.05, rock: 0.08, flower: 0.02 }
};

export function pathTiles(points: number[]): [number, number][] {
	const out: [number, number][] = [];
	for (let i = 0; i + 3 < points.length; i += 2) {
		const [x0, y0, x1, y1] = [points[i], points[i + 1], points[i + 2], points[i + 3]];
		if (x0 !== x1 && y0 !== y1) throw new Error(`Tramo no recto: (${x0},${y0})→(${x1},${y1})`);
		const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
		for (let k = i === 0 ? 0 : 1; k <= n; k++) out.push([x0 + Math.sign(x1 - x0) * k, y0 + Math.sign(y1 - y0) * k]);
	}
	return out;
}

export function buildMap(spec: MapSpec): string[] {
	const { w, h } = spec;
	const g: string[][] = Array.from({ length: h }, () => Array(w).fill('.'));
	const onPath = new Set<string>();
	let castle: [number, number] | null = null;
	for (const pts of spec.paths) {
		const tiles = pathTiles(pts);
		for (const [x, y] of tiles) {
			if (x < 0 || y < 0 || x >= w || y >= h) throw new Error(`Ruta fuera del mapa: (${x},${y})`);
			g[y][x] = '#';
			onPath.add(`${x},${y}`);
		}
		const end = tiles[tiles.length - 1];
		if (castle && (castle[0] !== end[0] || castle[1] !== end[1])) throw new Error('Todas las rutas deben acabar en la misma fortaleza');
		castle = end;
	}
	for (const pts of spec.paths) g[pts[1]][pts[0]] = 'S';
	g[castle![1]][castle![0]] = 'C';

	const near = (x: number, y: number) => {
		for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (onPath.has(`${x + dx},${y + dy}`)) return true;
		return false;
	};
	for (const [rx, ry, rw, rh] of spec.water ?? [])
		for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) if (g[y]?.[x] === '.' && !near(x, y)) g[y][x] = '~';

	const d = DENSITY[spec.style];
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			if (g[y][x] !== '.') continue;
			const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 ? 2.2 : 1;
			const v = hash(x, y, spec.seed);
			const adjacent = near(x, y);
			// Junto al camino solo hay flores: las casillas construibles útiles no se tapan.
			if (!adjacent && v < d.tree * edge) g[y][x] = 'T';
			else if (!adjacent && v < (d.tree + d.rock) * edge) g[y][x] = 'r';
			else if (v > 1 - d.flower) g[y][x] = ',';
		}
	// Las casillas de la fortaleza y las entradas siempre libres alrededor.
	return g.map((row) => row.join(''));
}
