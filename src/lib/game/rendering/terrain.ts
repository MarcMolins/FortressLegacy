import type { RegionDef, Tile } from '../types';
import { makeCanvas, p, PAL, r } from './sprites/pixel';

export const TILE = 16;

/** Ruido determinista por casilla (el escenario es idéntico en cada carga). */
export function hash(x: number, y: number, salt = 0): number {
	let h = (x * 374761393 + y * 668265263 + salt * 2147483647) | 0;
	h = (h ^ (h >>> 13)) * 1274126177;
	h = h ^ (h >>> 16);
	return (h >>> 0) / 4294967295;
}

const PATHLIKE = new Set(['path', 'spawn', 'castle']);

function shade(hex: string, amt: number): string {
	const n = parseInt(hex.slice(1), 16);
	const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt)));
	return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

/**
 * Pre-renderiza el suelo del mapa una sola vez (hierba, caminos, agua, marcas de parcela).
 * Los objetos con volumen (árboles, rocas, edificios) se dibujan después ordenados por Y.
 */
export function bakeTerrain(tiles: Tile[][], region: RegionDef): HTMLCanvasElement {
	const h = tiles.length;
	const w = tiles[0].length;
	const { c, ctx } = makeCanvas(w * TILE, h * TILE);
	const pal = region.palette;
	const grassL = shade(pal.grass, 14);
	const pathD = shade(pal.path, -26);
	const pathL = shade(pal.path, 16);
	const at = (x: number, y: number) => tiles[y]?.[x];
	const isPath = (x: number, y: number) => {
		const t = at(x, y);
		return t ? PATHLIKE.has(t.terrain) : false;
	};
	const isWater = (x: number, y: number) => at(x, y)?.terrain === 'water';

	// 1) Hierba base con variación suave por casilla.
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const v = hash(x, y, 1);
			r(ctx, x * TILE, y * TILE, TILE, TILE, v > 0.7 ? shade(pal.grass, 4) : v < 0.2 ? shade(pal.grass, -4) : pal.grass);
		}
	// Motas y matojos.
	for (let py = 0; py < h * TILE; py++)
		for (let px = 0; px < w * TILE; px++) {
			const v = hash(px, py, 7);
			if (v > 0.985) p(ctx, px, py, pal.grassDark);
			else if (v < 0.012) p(ctx, px, py, grassL);
			else if (v > 0.978 && v < 0.98) {
				p(ctx, px, py, pal.grassDark);
				p(ctx, px, py - 1, pal.grassDark);
			}
		}

	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const t = tiles[y][x];
			const X = x * TILE;
			const Y = y * TILE;
			if (PATHLIKE.has(t.terrain)) {
				// 2) Camino con bordes irregulares.
				r(ctx, X, Y, TILE, TILE, pal.path);
				const n = !isPath(x, y - 1);
				const s = !isPath(x, y + 1);
				const wv = !isPath(x - 1, y);
				const e = !isPath(x + 1, y);
				for (let i = 0; i < TILE; i++) {
					const j = Math.floor(hash(x * 31 + i, y, 3) * 3);
					if (n) r(ctx, X + i, Y, 1, 1 + j, pal.grass);
					if (n) p(ctx, X + i, Y + 1 + j, pathD);
					if (s) r(ctx, X + i, Y + TILE - 1 - j, 1, 1 + j, pal.grass);
					if (s) p(ctx, X + i, Y + TILE - 2 - j, pathL);
					if (wv) r(ctx, X, Y + i, 1 + j, 1, pal.grass);
					if (wv) p(ctx, X + 1 + j, Y + i, pathD);
					if (e) r(ctx, X + TILE - 1 - j, Y + i, 1 + j, 1, pal.grass);
				}
				// huellas y guijarros
				for (let k = 0; k < 5; k++) {
					const px = X + 3 + Math.floor(hash(x, y, 20 + k) * 10);
					const py = Y + 3 + Math.floor(hash(x, y, 40 + k) * 10);
					p(ctx, px, py, k % 2 ? pathD : pathL);
				}
			} else if (t.terrain === 'water') {
				// 3) Agua con orilla.
				r(ctx, X, Y, TILE, TILE, PAL.water);
				for (let k = 0; k < 3; k++) {
					const px = X + 2 + Math.floor(hash(x, y, 60 + k) * 10);
					const py = Y + 3 + Math.floor(hash(x, y, 70 + k) * 10);
					r(ctx, px, py, 3, 1, PAL.waterL);
				}
				if (!isWater(x, y - 1)) r(ctx, X, Y, TILE, 2, PAL.beige);
				if (!isWater(x, y + 1)) r(ctx, X, Y + TILE - 1, TILE, 1, shade(PAL.water, -30));
				if (!isWater(x - 1, y)) r(ctx, X, Y, 1, TILE, PAL.beige);
				if (!isWater(x + 1, y)) r(ctx, X + TILE - 1, Y, 1, TILE, PAL.beige);
			} else if (t.terrain === 'flowers') {
				const colors = [PAL.beige, PAL.cloth, PAL.ice, PAL.gold];
				for (let k = 0; k < 7; k++) {
					const px = X + 2 + Math.floor(hash(x, y, 80 + k) * 12);
					const py = Y + 2 + Math.floor(hash(x, y, 90 + k) * 12);
					p(ctx, px, py + 1, pal.grassDark);
					p(ctx, px, py, colors[k % colors.length]);
				}
			}
			// 4) Marcas de parcela en las esquinas de las casillas construibles.
			if (t.buildable) {
				ctx.globalAlpha = 0.22;
				const m = PAL.beige;
				r(ctx, X + 1, Y + 1, 2, 1, m);
				r(ctx, X + 1, Y + 1, 1, 2, m);
				r(ctx, X + TILE - 3, Y + 1, 2, 1, m);
				r(ctx, X + TILE - 2, Y + 1, 1, 2, m);
				r(ctx, X + 1, Y + TILE - 2, 2, 1, m);
				r(ctx, X + 1, Y + TILE - 3, 1, 2, m);
				r(ctx, X + TILE - 3, Y + TILE - 2, 2, 1, m);
				r(ctx, X + TILE - 2, Y + TILE - 3, 1, 2, m);
				ctx.globalAlpha = 1;
			}
		}
	return c;
}
