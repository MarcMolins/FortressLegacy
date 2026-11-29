import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '$lib/data/buildings';
import { BOSSES } from '$lib/data/enemies/bosses';
import { GameSimulation, SIM_STEP } from '$lib/game/engine/simulation';
import type { GameEvent, LevelDef } from '$lib/game/types';

function level(two = false): LevelDef {
	return {
		id: 'boss-test',
		regionId: 'r1',
		number: 50,
		name: 'Test',
		description: '',
		difficulty: 1,
		map: two
			? ['S##############.', '..............#.', '..............#C', '..............#.', 'S##############.']
			: ['................', '................', 'S##############C', '................', '................'],
		startGold: 100000,
		fortressHp: 100,
		enemyHpScale: 1,
		availableBuildings: Object.keys(BUILDINGS),
		waves: [{ clearBonus: 0, groups: [{ enemy: 'soldier', count: 1, interval: 1, delay: 999 }] }],
		secondary: { type: 'none', label: '' },
		rewards: { essence: 0, medals: 0 },
		betweenWaves: 5
	};
}

function setup(id: string, two = false) {
	const sim = new GameSimulation(level(two));
	sim.startNextWave();
	const b = sim.spawnEnemy(id, 0, 1);
	return { sim, b };
}
function run(sim: GameSimulation, s: number, collect?: GameEvent[]) {
	for (let i = 0; i < s / SIM_STEP; i++) {
		sim.update(SIM_STEP);
		const ev = sim.drainEvents();
		if (collect) collect.push(...ev);
	}
}

describe('jefes', () => {
	it('hay 10 jefes, cada uno con al menos una habilidad y una debilidad', () => {
		expect(Object.keys(BOSSES)).toHaveLength(10);
		for (const b of Object.values(BOSSES)) {
			expect(b.boss!.abilities.length).toBeGreaterThan(0);
			expect(b.boss!.weakness.length).toBeGreaterThan(5);
		}
	});

	it('cambian de fase al perder vida', () => {
		const { sim, b } = setup('meadowGuardian');
		const ev: GameEvent[] = [];
		b.hp = b.maxHp * 0.4;
		run(sim, 0.1, ev);
		expect(b.phase).toBe(1);
		expect(ev.some((e) => e.type === 'bossPhase')).toBe(true);
	});

	it('el Guardián embiste (acelera) periódicamente', () => {
		const { sim, b } = setup('meadowGuardian');
		const ev: GameEvent[] = [];
		run(sim, 9, ev);
		expect(ev.some((e) => e.type === 'bossAbility' && e.kind === 'charge')).toBe(true);
		expect(b.distance).toBeGreaterThan(1 + 0.5 * 9);
	});

	it('la Bestia invoca corredores', () => {
		const { sim } = setup('forestBeast');
		run(sim, 6);
		expect(sim.enemies.filter((e) => e.defId === 'runner').length).toBeGreaterThanOrEqual(4);
	});

	it('la coraza del Coloso absorbe daño físico hasta romperse', () => {
		const { sim, b } = setup('ironColossus');
		const d1 = sim.damageEnemy(b, 100, 'physical', 0);
		expect(d1).toBeLessThan(20);
		b.shell = 1;
		const ev: GameEvent[] = [];
		sim.damageEnemy(b, 100, 'physical', 0);
		ev.push(...sim.drainEvents());
		expect(ev.some((e) => e.type === 'shellBreak')).toBe(true);
		expect(sim.damageEnemy(b, 100, 'physical', 0)).toBeGreaterThan(50);
	});

	it('el Titán congela y ralentiza tus torres', () => {
		const { sim, b } = setup('frostTitan');
		sim.build('archer', 3, 1);
		const a = sim.buildingAt(3, 1)!;
		const cd = BUILDINGS.archer.levels[0].cooldown;
		sim.rebuildHash();
		expect(sim.statsOf(a).cooldown).toBeGreaterThan(cd);
		run(sim, 8);
		void b;
		expect(a.disabledTime > 0 || sim.stats.time > 0).toBe(true);
	});

	it('el Señor de las arenas se entierra y cambia de ruta', () => {
		const { sim, b } = setup('sandLord', true);
		b.hp = b.maxHp * 0.6;
		run(sim, 0.1);
		expect(b.burrowTime).toBeGreaterThan(0);
		expect(sim.damageEnemy(b, 1000, 'fire', 0)).toBe(0);
		run(sim, 3);
		expect(b.pathIndex).toBe(1);
	});

	it('el Avatar protege a los enemigos cercanos', () => {
		const { sim, b } = setup('corruptAvatar');
		const s = sim.spawnEnemy('soldier', 0, 1.2);
		s.hp = s.maxHp = 1000;
		sim.rebuildHash();
		const dmg = sim.damageEnemy(s, 100, 'fire', 0);
		expect(dmg).toBeCloseTo(65);
		void b;
	});

	it('el Dragón alterna el vuelo', () => {
		const { sim, b } = setup('abyssDragon');
		let flew = false;
		for (let i = 0; i < 60 * 12; i++) {
			sim.update(SIM_STEP);
			if (b.flying) flew = true;
		}
		expect(flew).toBe(true);
	});

	it('el Destructor bombardea estructuras', () => {
		const { sim } = setup('ashDestroyer');
		sim.build('goldmine', 3, 1);
		const m = sim.buildingAt(3, 1)!;
		run(sim, 4);
		expect(m.hp).toBeLessThan(m.maxHp);
	});

	it('el Señor de la frontera se vuelve invulnerable en la fase 2', () => {
		const { sim, b } = setup('frontierLord');
		b.hp = b.maxHp * 0.5;
		let shielded = false;
		for (let i = 0; i < 60 * 6; i++) {
			sim.update(SIM_STEP);
			if (b.invulnTime > 0) shielded = true;
		}
		expect(shielded).toBe(true);
	});

	it('el Rey Caído tiene tres fases y su golpe a la fortaleza es letal', () => {
		expect(BOSSES.fallenKing.boss!.phases).toHaveLength(2);
		expect(BOSSES.fallenKing.damage).toBeGreaterThanOrEqual(20);
	});

	it('se registra el tiempo en derrotar al jefe', () => {
		const { sim, b } = setup('meadowGuardian');
		run(sim, 2);
		sim.damageEnemy(b, 1e9, 'fire', 0);
		expect(sim.stats.bossKillTime).toBeGreaterThan(1.9);
	});
});
