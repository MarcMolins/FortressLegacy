import type { TerrainType, Tile, Vec2 } from '../types';

/**
 * Leyenda de los mapas ASCII:
 *  .  hierba (construible)        ,  flores (construible)
 *  #  camino                      S  entrada enemiga
 *  C  fortaleza                   T  árbol (bloquea)
 *  r  roca (bloquea)              ~  agua (bloquea)
 */
const LEGEND: Record<string, TerrainType> = {
	'.': 'grass',
	',': 'flowers',
	'#': 'path',
	S: 'spawn',
	C: 'castle',
	T: 'tree',
	r: 'rock',
	'~': 'water'
};

const RESTRICTION: Partial<Record<TerrainType, string>> = {
	path: 'No se puede construir sobre el camino.',
	spawn: 'Entrada enemiga.',
	castle: 'Tu fortaleza.',
	tree: 'Un árbol bloquea la casilla.',
	rock: 'Una roca bloquea la casilla.',
	water: 'No se puede construir sobre el agua.'
};

export interface ParsedMap {
	width: number;
	height: number;
	tiles: Tile[][]; // tiles[y][x]
	spawns: Vec2[];
	castle: Vec2;
}

export function parseMap(rows: string[]): ParsedMap {
	if (rows.length === 0) throw new Error('Mapa vacío');
	const width = rows[0].length;
	const spawns: Vec2[] = [];
	let castle: Vec2 | null = null;
	const tiles = rows.map((row, y) => {
		if (row.length !== width) throw new Error(`Fila ${y} con longitud ${row.length}, se esperaba ${width}`);
		return [...row].map((ch, x): Tile => {
			const terrain = LEGEND[ch];
			if (!terrain) throw new Error(`Carácter de mapa desconocido '${ch}' en (${x},${y})`);
			if (terrain === 'spawn') spawns.push({ x, y });
			if (terrain === 'castle') castle = { x, y };
			const buildable = terrain === 'grass' || terrain === 'flowers';
			return { x, y, terrain, buildable, restriction: buildable ? null : (RESTRICTION[terrain] ?? null), buildingId: null };
		});
	});
	if (!castle) throw new Error('El mapa no tiene fortaleza (C)');
	if (spawns.length === 0) throw new Error('El mapa no tiene entradas (S)');
	return { width, height: rows.length, tiles, spawns, castle };
}

/**
 * Traspone un mapa (intercambia filas y columnas). Se usa en pantallas verticales:
 * la topología del nivel es idéntica, pero aprovecha la altura del móvil.
 */
export function transposeMap(rows: string[]): string[] {
	const w = rows[0].length;
	return Array.from({ length: w }, (_, x) => rows.map((row) => row[x]).join(''));
}
