import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '$lib/data/buildings';
import { ENEMIES } from '$lib/data/enemies';
import { BOSSES } from '$lib/data/enemies/bosses';
import { HEROES } from '$lib/data/heroes';
import { getLevel, LEVELS } from '$lib/data/levels';
import { REGIONS } from '$lib/data/regions';
import { pathTiles } from '$lib/game/campaign/mapgen';
import { parseMap } from '$lib/game/maps/parseMap';
import { findTilePath } from '$lib/game/pathfinding/path';

describe('campaña: estructura', () => {
	it('hay exactamente 100 niveles en 10 regiones de 10', () => {
		expect(LEVELS).toHaveLength(100);
		expect(REGIONS).toHaveLength(10);
		for (const r of REGIONS) expect(r.levels).toHaveLength(10);
		expect(LEVELS.map((l) => l.number)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
	});

	it('cada región termina con su jefe y hay 10 jefes distintos', () => {
		const bosses = REGIONS.map((r) => getLevel(r.levels[9])!.boss);
		expect(new Set(bosses).size).toBe(10);
		for (const b of bosses) expect(BOSSES[b!]).toBeDefined();
	});

	it('todos los héroes se pueden desbloquear con un nivel que existe', () => {
		for (const h of HEROES) if (h.unlockLevel) expect(getLevel(h.unlockLevel)).toBeDefined();
	});

	it('los niveles usan solo enemigos y estructuras existentes y tienen nombre propio', () => {
		const names = new Set<string>();
		for (const l of LEVELS) {
			names.add(l.name);
			for (const w of l.waves) for (const g of w.groups) expect(ENEMIES[g.enemy], `${l.id}: ${g.enemy}`).toBeDefined();
			for (const b of l.availableBuildings) expect(BUILDINGS[b]).toBeDefined();
		}
		expect(names.size).toBe(100);
	});

	it('la dificultad crece por mecánicas: cada región presenta enemigos nuevos', () => {
		const firstSeen = new Map<string, number>();
		for (const l of LEVELS) for (const w of l.waves) for (const g of w.groups) if (!firstSeen.has(g.enemy) && !BOSSES[g.enemy]) firstSeen.set(g.enemy, l.number);
		expect(firstSeen.get('raider')).toBeGreaterThan(10);
		expect(firstSeen.get('brute')).toBeGreaterThan(20);
		expect(firstSeen.get('healer')).toBeGreaterThan(50);
		expect(firstSeen.get('flyer')).toBeGreaterThan(60);
		expect(firstSeen.get('siege')).toBeGreaterThan(70);
	});
});

describe('campaña: mapas', () => {
	for (const l of LEVELS) {
		it(`${l.id} «${l.name}»: rutas válidas y sin atajos`, () => {
			const map = parseMap(l.map);
			expect(map.spawns.length).toBeGreaterThan(0);
			let buildable = 0;
			for (const row of map.tiles) for (const t of row) if (t.buildable) buildable++;
			expect(buildable).toBeGreaterThan(40);
			for (const s of map.spawns) expect(findTilePath(map.tiles, s, map.castle).length).toBeGreaterThan(5);
			// Los niveles definidos por rutas: el camino más corto debe coincidir con la ruta diseñada.
			for (const route of l.routes ?? []) {
				const designed = pathTiles(route);
				const [sx, sy] = designed[0];
				const bfs = findTilePath(map.tiles, { x: sx, y: sy }, map.castle);
				expect(bfs.length, `${l.id} ruta desde (${sx},${sy})`).toBe(designed.length);
			}
		});
	}
});
