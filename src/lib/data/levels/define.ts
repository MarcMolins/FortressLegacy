import { buildMap, type DecorStyle, type MapSpec } from '$lib/game/campaign/mapgen';
import { buildWaves } from '$lib/game/campaign/waves';
import { parseMap } from '$lib/game/maps/parseMap';
import { findTilePath } from '$lib/game/pathfinding/path';
import type { LevelDef, SecondaryObjective } from '$lib/game/types';
import { REGIONS } from '../regions';
import { CALIBRATION } from './calibration';

/**
 * Receta de nivel. Cada uno de los 100 niveles se define con:
 *  - su propio mapa (rutas dibujadas a mano),
 *  - su mezcla de enemigos y el enemigo que protagoniza,
 *  - presión, objetivo secundario y, si toca, jefe y consejo inicial.
 */
export interface LevelSpec {
	name: string;
	description: string;
	/** Rutas: [x0,y0, x1,y1, …] terminando en la fortaleza. */
	paths: number[][];
	water?: number[][];
	mix: Record<string, number>;
	featured?: string;
	pressure?: number;
	secondary: SecondaryObjective;
	boss?: string;
	intro?: string;
	gold?: number;
	/** Restringe las estructuras disponibles en este nivel. */
	only?: string[];
}

/** Estructura de dificultad de cada bloque de 10 niveles. */
const DIFFICULTY = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const WAVES = [5, 6, 7, 7, 8, 8, 8, 9, 9, 8];

export interface RegionSetup {
	region: number;
	size: [number, number];
	style: DecorStyle;
}

export function defineRegion(setup: RegionSetup, specs: LevelSpec[], startAt = 1): LevelDef[] {
	const region = REGIONS[setup.region - 1];
	const unlocks = REGIONS.slice(0, setup.region).flatMap((r) => r.unlocks);
	return specs.map((spec, k) => {
		const i = startAt - 1 + k;
		const number = (setup.region - 1) * 10 + i + 1;
		const id = `${region.id}-l${i + 1}`;
		const map: MapSpec = { w: setup.size[0], h: setup.size[1], paths: spec.paths, water: spec.water, style: setup.style, seed: number * 97 };
		const rows = buildMap(map);
		// Peso de cada entrada (en el orden en que las lee el juego) = longitud de su ruta al cuadrado.
		const parsed = parseMap(rows);
		const spawnWeights = parsed.spawns.map((s) => Math.pow(findTilePath(parsed.tiles, s, parsed.castle).length, 2));
		const recipe = { level: number, count: WAVES[i], mix: spec.mix, featured: spec.featured, spawns: spec.paths.length, spawnWeights, pressure: (spec.pressure ?? 1) * (CALIBRATION[id] ?? 1), boss: spec.boss };
		return {
			id,
			regionId: region.id,
			number,
			name: spec.name,
			description: spec.description,
			difficulty: DIFFICULTY[i],
			map: rows,
			startGold: spec.gold ?? 140 + number * 5 + (spec.boss ? 100 + number * 3 : 0),
			fortressHp: 20,
			enemyHpScale: +(1 + (number - 1) * 0.009).toFixed(3),
			availableBuildings: spec.only ?? unlocks,
			betweenWaves: 12,
			waves: buildWaves(recipe),
			recipe: { ...recipe, pressure: spec.pressure ?? 1 },
			secondary: spec.secondary,
			rewards: { essence: 10 + Math.round(number / 3) + (spec.boss ? 15 : 0), medals: spec.boss ? 2 : 1 },
			boss: spec.boss,
			intro: spec.intro,
			routes: spec.paths
		};
	});
}

export const noLeak: SecondaryObjective = { type: 'noLeak', label: 'Ningún enemigo alcanza la fortaleza' };
export const noLoss: SecondaryObjective = { type: 'noStructureLost', label: 'No pierdas ninguna estructura' };
export const maxB = (count: number): SecondaryObjective => ({ type: 'maxBuildings', count, label: `Termina con ${count} estructuras o menos` });
export const maxSpent = (gold: number): SecondaryObjective => ({ type: 'maxSpent', gold, label: `Gasta como máximo ${gold} de oro` });
export const merge = (level: number): SecondaryObjective => ({ type: 'minMergeLevel', level, label: `Consigue una estructura de nivel ${level}` });
export const heroKills = (count: number): SecondaryObjective => ({ type: 'heroKills', count, label: `Derrota ${count} enemigos con tu héroe` });
export const forbid = (defId: string, name: string): SecondaryObjective => ({ type: 'forbid', defId, label: `No construyas ${name}` });
export const bossTime = (seconds: number): SecondaryObjective => ({ type: 'bossTime', seconds, label: `Derrota al jefe en menos de ${seconds} segundos` });
