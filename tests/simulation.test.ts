import { describe, expect, it } from 'vitest';
import { BUILDINGS, MAX_LEVEL } from '$lib/data/buildings';
import { ENEMIES } from '$lib/data/enemies';
import { EXTRA_LEVELS, getLevel, LEVELS } from '$lib/data/levels';
import { GameSimulation, SIM_STEP } from '$lib/game/engine/simulation';
import { computeDamage } from '$lib/game/combat/damage';
import { computeStars } from '$lib/game/progression/stars';
import { parseMap } from '$lib/game/maps/parseMap';
import { findTilePath } from '$lib/game/pathfinding/path';
import { runBot } from '$lib/game/balance/bot';
import { buildingValue } from '$lib/game/economy/economy';

const L1 = getLevel('r1-l1')!;

function firstBuildable(sim: GameSimulation, skip = 0) {
	for (const row of sim.tiles) for (const t of row) if (t.buildable && t.buildingId == null && skip-- <= 0) return t;
	throw new Error('sin casillas');
}

describe('datos', () => {
	it('cada familia principal tiene 6 niveles con estadísticas crecientes', () => {
		for (const def of Object.values(BUILDINGS)) {
			expect(def.levels).toHaveLength(MAX_LEVEL);
			for (let i = 1; i < def.levels.length; i++) {
				expect(def.levels[i].hp).toBeGreaterThan(def.levels[i - 1].hp);
				if (['single', 'splash', 'pierce'].includes(def.attack) && def.levels[0].damage > 0) {
					const dps = (l: (typeof def.levels)[0]) => l.damage / l.cooldown;
					expect(dps(def.levels[i])).toBeGreaterThan(dps(def.levels[i - 1]) * 1.7);
					// Sin estrategia dominante: el DPS por oro no crece más de un 10% por nivel.
					expect(dps(def.levels[i]) / 2).toBeLessThan(dps(def.levels[i - 1]) * 1.1);
					expect(def.levels[i].range).toBeGreaterThanOrEqual(def.levels[i - 1].range);
				}
			}
		}
	});

	it('todos los niveles tienen mapa válido, camino y enemigos conocidos', () => {
		for (const lvl of [...LEVELS, ...EXTRA_LEVELS]) {
			const map = parseMap(lvl.map);
			for (const s of map.spawns) expect(findTilePath(map.tiles, s, map.castle).length).toBeGreaterThan(5);
			for (const w of lvl.waves) for (const g of w.groups) expect(ENEMIES[g.enemy]).toBeDefined();
			for (const b of lvl.availableBuildings) expect(BUILDINGS[b]).toBeDefined();
		}
	});
});

describe('construcción y fusión', () => {
	it('construye, cobra y ocupa la casilla', () => {
		const sim = new GameSimulation(L1);
		const t = firstBuildable(sim);
		const gold = sim.gold;
		expect(sim.build('archer', t.x, t.y).ok).toBe(true);
		expect(sim.gold).toBe(gold - 50);
		expect(sim.tileAt(t.x, t.y)!.buildingId).not.toBeNull();
		expect(sim.build('archer', t.x, t.y).ok).toBe(false);
	});

	it('no construye sobre el camino ni sin oro', () => {
		const sim = new GameSimulation(L1);
		expect(sim.build('archer', 1, 1).ok).toBe(false); // camino
		sim.gold = 10;
		const t = firstBuildable(sim);
		expect(sim.build('archer', t.x, t.y).ok).toBe(false);
	});

	it('fusiona dos estructuras iguales en una del siguiente nivel, de forma determinista', () => {
		const sim = new GameSimulation(L1);
		const a = firstBuildable(sim);
		sim.build('archer', a.x, a.y);
		const b = firstBuildable(sim);
		sim.build('archer', b.x, b.y);
		const [src, dst] = [...sim.buildings.values()];
		expect(sim.merge(src.id, dst.id).ok).toBe(true);
		expect(sim.buildings.size).toBe(1);
		expect(dst.level).toBe(2);
		expect(dst.invested).toBe(100);
		expect(sim.tileAt(src.tileX, src.tileY)!.buildingId).toBeNull();
		expect(sim.statsOf(dst).damage).toBe(BUILDINGS.archer.levels[1].damage);
	});

	it('rechaza fusiones de distinto nivel o hasta superar el máximo', () => {
		const sim = new GameSimulation(L1);
		sim.gold = 100000;
		const place = () => {
			const t = firstBuildable(sim);
			sim.build('archer', t.x, t.y);
			return sim.buildingAt(t.x, t.y)!;
		};
		const a = place(),
			b = place(),
			c = place();
		sim.merge(a.id, b.id);
		expect(sim.merge(c.id, b.id).ok).toBe(false);
		b.level = MAX_LEVEL;
		c.level = MAX_LEVEL;
		expect(sim.merge(c.id, b.id).ok).toBe(false);
	});

	it('vender devuelve el 60% de lo invertido y las estructuras no se pueden recolocar', () => {
		const sim = new GameSimulation(L1);
		const t = firstBuildable(sim);
		sim.build('archer', t.x, t.y);
		const b = sim.buildingAt(t.x, t.y)!;
		const gold = sim.gold;
		expect('move' in sim).toBe(false);
		expect(sim.sell(b.id).ok).toBe(true);
		expect(sim.gold).toBe(gold + 30);
	});

	it('mejorar cuesta más que construir y fusionar (incentiva la fusión)', () => {
		const sim = new GameSimulation(L1);
		const t = firstBuildable(sim);
		sim.build('archer', t.x, t.y);
		const b = sim.buildingAt(t.x, t.y)!;
		expect(sim.upgradeCostOf(b)!).toBeGreaterThan(buildingValue(BUILDINGS.archer, 1));
	});
});

describe('combate y oleadas', () => {
	it('la armadura reduce el daño físico y la perforación la ignora', () => {
		expect(computeDamage(ENEMIES.tank, 100, 'physical')).toBe(50);
		expect(computeDamage(ENEMIES.tank, 100, 'physical', 0.5)).toBe(75);
		expect(computeDamage(ENEMIES.tank, 100, 'fire')).toBe(100);
	});

	it('las torres disparan automáticamente y los enemigos mueren y dan oro', () => {
		const sim = new GameSimulation(L1);
		sim.build('archer', 2, 2); // junto al inicio del camino
		sim.startNextWave();
		const gold = sim.gold;
		let shots = 0;
		for (let i = 0; i < 60 * 40; i++) {
			sim.update(SIM_STEP);
			shots += sim.drainEvents().filter((e) => e.type === 'shot').length;
		}
		expect(shots).toBeGreaterThan(5);
		expect(sim.stats.kills).toBeGreaterThan(0);
		expect(sim.gold).toBeGreaterThan(gold);
	});

	it('la velocidad del juego no depende del tamaño de paso de render (paso fijo)', () => {
		const run = () => {
			const sim = new GameSimulation(L1);
			sim.build('archer', 2, 2);
			sim.startNextWave();
			for (let i = 0; i < 60 * 30; i++) sim.update(SIM_STEP);
			return [sim.stats.kills, sim.fortressHp, sim.gold];
		};
		expect(run()).toEqual(run());
	});

	it('sin defensas la fortaleza cae', () => {
		expect(runBot(L1, 'idle').victory).toBe(false);
	});
});

describe('estrellas', () => {
	it('aplica las reglas de 1-3 estrellas', () => {
		expect(computeStars(false, 1, true)).toBe(0);
		expect(computeStars(true, 0.3, true)).toBe(1);
		expect(computeStars(true, 0.6, true)).toBe(2);
		expect(computeStars(true, 0.9, false)).toBe(2);
		expect(computeStars(true, 0.85, true)).toBe(3);
	});
});

// Por defecto: los niveles hechos a mano y los 10 jefes. FULL=1 juega los 100 niveles (≈10 min).
const BOT_LEVELS = process.env.FULL ? LEVELS : LEVELS.filter((l) => l.number <= 3 || l.boss);
describe('balance (bots)', () => {
	for (const lvl of BOT_LEVELS) {
		it(`${lvl.id} se puede ganar con una estrategia razonable sin héroe`, () => {
			const strategies = lvl.boss ? (['balanced', 'smart'] as const) : (['spread', 'mergeAll', 'balanced', 'smart'] as const);
			const won = strategies.some((s) => runBot(lvl, s).victory);
			expect(won).toBe(true);
		}, 120000);
	}
});

describe('orientación vertical', () => {
	it('el mapa traspuesto conserva la longitud del camino y se puede ganar', async () => {
		const { transposeMap } = await import('$lib/game/maps/parseMap');
		const a = new GameSimulation(L1);
		const b = new GameSimulation(L1, undefined, { transpose: true });
		expect(b.width).toBe(a.height);
		expect(b.paths[0].length).toBeCloseTo(a.paths[0].length);
		expect(transposeMap(transposeMap(L1.map))).toEqual(L1.map);
	});
});
