import { describe, expect, it } from 'vitest';
import { BUILDINGS, MAX_LEVEL } from '$lib/data/buildings';
import { ENEMIES } from '$lib/data/enemies';
import { BUFF_CAPS } from '$lib/data/synergies';
import { GameSimulation, SIM_STEP } from '$lib/game/engine/simulation';
import type { LevelDef } from '$lib/game/types';

/** Mapa de pruebas: camino recto en la fila 2, de izquierda a derecha. */
function testLevel(over: Partial<LevelDef> = {}): LevelDef {
	return {
		id: 'test',
		regionId: 'r1',
		number: 0,
		name: 'Test',
		description: '',
		difficulty: 1,
		map: ['................', '................', 'S##############C', '................', '................'],
		startGold: 100000,
		fortressHp: 100,
		enemyHpScale: 1,
		availableBuildings: Object.keys(BUILDINGS),
		waves: [{ clearBonus: 0, groups: [{ enemy: 'soldier', count: 1, interval: 1, delay: 999 }] }],
		secondary: { type: 'none', label: '' },
		rewards: { essence: 0, medals: 0 },
		betweenWaves: 5,
		...over
	};
}

function run(sim: GameSimulation, seconds: number) {
	for (let i = 0; i < seconds / SIM_STEP; i++) sim.update(SIM_STEP);
}

function started(over: Partial<LevelDef> = {}) {
	const sim = new GameSimulation(testLevel(over));
	sim.startNextWave();
	return sim;
}

describe('catálogo de la Fase 3', () => {
	it('hay 16 estructuras en 5 familias, todas con 6 niveles', () => {
		const defs = Object.values(BUILDINGS);
		expect(defs.length).toBe(16);
		expect(new Set(defs.map((d) => d.family)).size).toBe(5);
		for (const d of defs) expect(d.levels).toHaveLength(MAX_LEVEL);
	});
	it('hay 12 tipos de enemigo con comportamientos distintos', () => {
		expect(new Set(Object.values(ENEMIES).filter((e) => !e.boss).map((e) => e.behavior)).size).toBe(12);
	});
});

describe('control', () => {
	it('la torre de hielo ralentiza y congela de forma determinista', () => {
		const sim = started();
		sim.build('ice', 4, 1);
		const e = sim.spawnEnemy('tank', 0, 1);
		e.hp = e.maxHp = 1e6;
		let froze = 0;
		for (let i = 0; i < 60 * 8; i++) {
			sim.update(SIM_STEP);
			froze += sim.drainEvents().filter((x) => x.type === 'freeze').length;
		}
		expect(froze).toBeGreaterThan(0);
		expect(e.distance).toBeLessThan(0.6 * 8 + 1 - 0.5);
	});

	it('la campana ralentiza a todos y debilita la armadura desde el nivel 3', () => {
		const sim = started();
		sim.build('slow', 3, 1);
		const b = sim.buildingAt(3, 1)!;
		b.level = 3;
		const e = sim.spawnEnemy('tank', 0, 2.5);
		e.hp = e.maxHp = 1e6;
		run(sim, 0.5);
		expect(e.slowPct).toBeGreaterThan(0);
		expect(e.weakenPct).toBeGreaterThan(0);
	});

	it('las trampas se colocan en el camino, inmovilizan y se rearman', () => {
		const sim = started();
		sim.build('traps', 6, 1);
		expect(sim.traps.length).toBe(2);
		for (const t of sim.traps) expect(Math.abs(t.y - 2.5)).toBeLessThan(0.01);
		const e = sim.spawnEnemy('soldier', 0, 1);
		e.hp = e.maxHp = 1e6;
		let triggers = 0;
		for (let i = 0; i < 60 * 12; i++) {
			sim.update(SIM_STEP);
			triggers += sim.drainEvents().filter((x) => x.type === 'trap').length;
		}
		expect(triggers).toBeGreaterThanOrEqual(2);
	});
});

describe('ofensivas', () => {
	it('el virote atraviesa a varios enemigos en línea', () => {
		const sim = started();
		sim.build('crossbow', 8, 2 - 1);
		for (let k = 0; k < 3; k++) {
			const e = sim.spawnEnemy('soldier', 0, 7 + k * 0.3);
			e.hp = e.maxHp = 1e6;
		}
		run(sim, 1.2);
		const hit = sim.enemies.filter((e) => e.hp < e.maxHp).length;
		expect(hit).toBeGreaterThanOrEqual(2);
	});

	it('el fuego quema con el tiempo e ignora la armadura', () => {
		const sim = started();
		sim.build('fire', 4, 1);
		const e = sim.spawnEnemy('tank', 0, 3.5);
		e.hp = e.maxHp = 1e6;
		run(sim, 0.9);
		expect(e.burnTime).toBeGreaterThan(0);
		const before = e.hp;
		const burned = e.burnDps;
		// Sin torres: solo quema durante 1 s
		sim.sell(sim.buildingAt(4, 1)!.id);
		run(sim, 1);
		expect(before - e.hp).toBeCloseTo(burned, 0);
	});

	it('los enemigos ralentizados reciben más daño de área (sinergia hielo + cañón)', () => {
		const a = started();
		const b = started();
		const ea = a.spawnEnemy('soldier', 0, 4);
		const eb = b.spawnEnemy('soldier', 0, 4);
		ea.hp = eb.hp = ea.maxHp = eb.maxHp = 1000;
		eb.slowTime = 5;
		eb.slowPct = 0.3;
		const da = a.damageEnemy(ea, 100, 'physical', 0, { splash: true });
		const db = b.damageEnemy(eb, 100, 'physical', 0, { splash: true });
		expect(db).toBeCloseTo(da * 1.25);
	});
});

describe('unidades', () => {
	it('las barracas generan soldados que bloquean y combaten', () => {
		const sim = started();
		sim.build('barracks', 6, 1);
		expect(sim.units.length).toBe(2);
		const e = sim.spawnEnemy('soldier', 0, 1);
		run(sim, 5);
		expect(e.blockedBy).not.toBeNull();
		run(sim, 6);
		expect(e.alive).toBe(false);
		expect(sim.stats.leaks).toBe(0);
	});

	it('los asaltantes no se dejan bloquear', () => {
		const sim = started();
		sim.build('barracks', 6, 1);
		const e = sim.spawnEnemy('raider', 0, 1);
		e.hp = e.maxHp = 1e6;
		run(sim, 6);
		expect(e.blockedBy).toBeNull();
		expect(e.distance).toBeGreaterThan(6);
	});

	it('las unidades muertas reaparecen y fusionar barracas mejora a las unidades', () => {
		const sim = started();
		sim.build('barracks', 6, 1);
		sim.build('barracks', 7, 1);
		const [a, b] = [...sim.buildings.values()];
		const u = sim.unitsOf(a)[0];
		sim.damageUnit(u, 1e6);
		expect(u.alive).toBe(false);
		run(sim, 9);
		expect(u.alive).toBe(true);
		sim.merge(a.id, b.id);
		expect(sim.unitsOf(b)[0].maxHp).toBe(BUILDINGS.barracks.levels[1].units!.hp);
	});

	it('los lanceros hacen daño extra a enemigos grandes', () => {
		const sim = started();
		sim.build('spearmen', 6, 1);
		const e = sim.spawnEnemy('brute', 0, 5.5);
		e.hp = e.maxHp = 1e6;
		run(sim, 3);
		const st = BUILDINGS.spearmen.levels[0].units!;
		const perHit = st.damage * st.vsLarge! * (1 - (ENEMIES.brute.armor));
		expect(e.maxHp - e.hp).toBeGreaterThanOrEqual(perHit - 1e-6);
	});
});

describe('sinergias', () => {
	it('la herrería aumenta el daño físico cercano, sin acumularse entre herrerías y con tope', () => {
		const sim = started();
		sim.build('archer', 5, 1);
		const t = sim.buildingAt(5, 1)!;
		const base = sim.statsOf(t).damage;
		sim.build('forge', 5, 0);
		const one = sim.statsOf(t).damage;
		expect(one).toBeGreaterThan(base);
		sim.build('forge', 6, 0);
		expect(sim.statsOf(t).damage).toBeCloseTo(one);
		sim.buildingAt(5, 0)!.level = 6;
		sim.build('watchtower', 4, 0); // fuerza recálculo
		expect(t.buffs.damagePct).toBeLessThanOrEqual(BUFF_CAPS.damagePct);
	});

	it('la vigilancia da más alcance y extra a los ballesteros', () => {
		const sim = started();
		sim.build('archer', 5, 1);
		sim.build('crossbow', 6, 0);
		const a = sim.buildingAt(5, 1)!;
		const c = sim.buildingAt(6, 0)!;
		const ra = sim.statsOf(a).range;
		const rc = sim.statsOf(c).range;
		sim.build('watchtower', 6, 1);
		expect(sim.statsOf(a).range - ra).toBeCloseTo(BUILDINGS.watchtower.levels[0].aura!.rangeAdd!);
		expect(sim.statsOf(c).range - rc).toBeCloseTo(BUILDINGS.watchtower.levels[0].aura!.rangeAdd! * 1.5);
	});

	it('el santuario cura unidades y repara estructuras', () => {
		const sim = started();
		sim.build('archer', 5, 1);
		sim.build('sanctuary', 5, 0);
		const a = sim.buildingAt(5, 1)!;
		a.hp = 10;
		run(sim, 2.1);
		expect(a.hp).toBeGreaterThan(10);
	});
});

describe('enemigos especiales', () => {
	it('el asediador destruye estructuras junto al camino', () => {
		const sim = started();
		sim.build('goldmine', 4, 1);
		const e = sim.spawnEnemy('siege', 0, 1);
		e.hp = e.maxHp = 1e6;
		run(sim, 20);
		expect(sim.buildingAt(4, 1)).toBeUndefined();
		expect(sim.stats.structuresLost).toBe(1);
	});

	it('el zapador explota contra estructuras', () => {
		const sim = started();
		sim.build('goldmine', 5, 1);
		const m = sim.buildingAt(5, 1)!;
		sim.spawnEnemy('bomber', 0, 1);
		run(sim, 6);
		expect(m.hp).toBeLessThan(m.maxHp);
	});

	it('los voladores van en línea recta e ignoran a las unidades', () => {
		const sim = new GameSimulation(testLevel({ map: ['S#..............', '.#..............', '.##############.', '..............#.', '..............#C'] }));
		sim.startNextWave();
		const e = sim.spawnEnemy('flyer', 0, 0);
		expect(sim.flyPaths[0].length).toBeLessThan(sim.paths[0].length);
		run(sim, 1);
		expect(e.blockedBy).toBeNull();
	});

	it('el sanador cura a sus aliados', () => {
		const sim = started();
		const t = sim.spawnEnemy('tank', 0, 2);
		sim.spawnEnemy('healer', 0, 2.2);
		t.hp = t.maxHp * 0.5;
		run(sim, 2);
		expect(t.hp).toBeGreaterThan(t.maxHp * 0.5);
	});

	it('el invocador levanta esqueletos con un máximo', () => {
		const sim = started();
		const s = sim.spawnEnemy('summoner', 0, 0.5);
		s.hp = s.maxHp = 1e6;
		run(sim, 13);
		expect(sim.enemies.filter((e) => e.defId === 'minion').length).toBeGreaterThanOrEqual(2);
		expect(s.summoned).toBeLessThanOrEqual(ENEMIES.summoner.summon!.max);
	});

	it('el arquero enemigo dispara a estructuras cercanas', () => {
		const sim = started();
		sim.build('goldmine', 4, 1);
		const m = sim.buildingAt(4, 1)!;
		const e = sim.spawnEnemy('bowman', 0, 2);
		e.hp = e.maxHp = 1e6;
		run(sim, 4);
		expect(m.hp).toBeLessThan(m.maxHp);
	});
});

describe('economía', () => {
	it('el molino aumenta las minas cercanas y el almacén da interés con tope', () => {
		const sim = started({ waves: [{ clearBonus: 0, groups: [{ enemy: 'soldier', count: 1, interval: 1, delay: 0 }] }, { clearBonus: 0, groups: [] }] });
		sim.build('goldmine', 5, 0);
		const mine = sim.buildingAt(5, 0)!;
		const base = sim.statsOf(mine).incomePerWave!;
		sim.build('mill', 6, 0);
		expect(sim.statsOf(mine).incomePerWave!).toBeGreaterThan(base);
		sim.build('warehouse', 7, 0);
		sim.gold = 100000;
		sim.enemies[0]?.hp; // la oleada tiene 1 soldado
		run(sim, 0.1);
		for (const e of sim.enemies) sim.damageEnemy(e, 1e6, 'fire', 0);
		const g = sim.gold;
		run(sim, 0.1);
		const cap = BUILDINGS.warehouse.levels[0].interest!.cap;
		const gain = sim.gold - g;
		expect(gain).toBeLessThanOrEqual(sim.statsOf(mine).incomePerWave! + BUILDINGS.mill.levels[0].incomePerWave! + cap);
		expect(gain).toBeGreaterThanOrEqual(cap);
	});

	it('reparar cuesta oro y restaura la vida', () => {
		const sim = started();
		sim.build('archer', 5, 1);
		const a = sim.buildingAt(5, 1)!;
		a.hp = a.maxHp / 2;
		const g = sim.gold;
		expect(sim.repair(a.id).ok).toBe(true);
		expect(a.hp).toBe(a.maxHp);
		expect(sim.gold).toBeLessThan(g);
	});
});
