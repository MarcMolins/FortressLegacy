import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '$lib/data/buildings';
import { getLevel, LEVELS } from '$lib/data/levels';
import { HEROES } from '$lib/data/heroes';
import { getUpgrade, TOTAL_UPGRADE_ESSENCE, TOTAL_UPGRADE_MEDALS, UPGRADES } from '$lib/data/upgrades';
import { runBot } from '$lib/game/balance/bot';
import { GameSimulation, NO_MODIFIERS, SIM_STEP, type SimModifiers } from '$lib/game/engine/simulation';
import { defaultSave, validateSave } from '$lib/game/persistence/save';
import { applyResult } from '$lib/game/progression/campaign';
import { progressSummary } from '$lib/game/progression/progress';
import { buyUpgrade, canBuyUpgrade, maxedModifiers, modifiersFromSave, resetUpgrades, spentOnUpgrades, upgradeRank } from '$lib/game/progression/upgrades';
import type { LevelDef } from '$lib/game/types';

function level(over: Partial<LevelDef> = {}): LevelDef {
	return {
		id: 'r1-l1',
		regionId: 'r1',
		number: 1,
		name: 'Test',
		description: '',
		difficulty: 1,
		map: ['................', '................', 'S##############C', '................', '................'],
		startGold: 1000,
		fortressHp: 20,
		enemyHpScale: 1,
		availableBuildings: Object.keys(BUILDINGS),
		waves: [{ clearBonus: 20, groups: [{ enemy: 'soldier', count: 1, interval: 1, delay: 0 }] }, { clearBonus: 0, groups: [{ enemy: 'soldier', count: 1, interval: 1, delay: 999 }] }],
		secondary: { type: 'none', label: '' },
		rewards: { essence: 0, medals: 0 },
		betweenWaves: 5,
		...over
	};
}
const run = (sim: GameSimulation, s: number) => {
	for (let i = 0; i < s / SIM_STEP && !sim.isOver; i++) sim.update(SIM_STEP);
};
const mods = (m: Partial<SimModifiers>): SimModifiers => ({ ...NO_MODIFIERS, ...m });
const rich = () => {
	const s = defaultSave();
	s.essence = 100000;
	s.medals = 1000;
	return s;
};

describe('árbol de mejoras: datos', () => {
	it('ids únicos, requisitos válidos y costes crecientes', () => {
		expect(new Set(UPGRADES.map((u) => u.id)).size).toBe(UPGRADES.length);
		for (const u of UPGRADES) {
			expect(u.cost.length).toBe(u.maxRank);
			for (let i = 1; i < u.cost.length; i++) expect(u.cost[i]).toBeGreaterThan(u.cost[i - 1]);
			if (u.requires) {
				const req = getUpgrade(u.requires.id)!;
				expect(req).toBeTruthy();
				expect(req.branch).toBe(u.branch);
				expect(u.requires.rank).toBeLessThanOrEqual(req.maxRank);
			}
		}
	});

	it('la campaña da esencia de sobra para el árbol completo sin repetir niveles', () => {
		const clears = LEVELS.reduce((s, l) => s + l.rewards.essence, 0);
		const starEssence = LEVELS.length * 3 * 5;
		expect(clears + starEssence).toBeGreaterThanOrEqual(TOTAL_UPGRADE_ESSENCE);
		// Solo completando niveles (sin perseguir estrellas) se cubre la mayor parte.
		expect(clears / TOTAL_UPGRADE_ESSENCE).toBeGreaterThan(0.75);
		// Las medallas de objetivos secundarios bastan para las mejoras de élite.
		const medals = LEVELS.reduce((s, l) => s + l.rewards.medals, 0);
		expect(medals).toBeGreaterThanOrEqual(TOTAL_UPGRADE_MEDALS);
	});
});

describe('árbol de mejoras: compra y reinicio', () => {
	it('cobra el coste fijo y sube de rango', () => {
		const s = rich();
		const node = getUpgrade('walls')!;
		expect(buyUpgrade(s, 'walls')).toBe(true);
		expect(upgradeRank(s, 'walls')).toBe(1);
		expect(s.essence).toBe(100000 - node.cost[0]);
	});

	it('respeta requisitos, rango máximo y recursos', () => {
		const s = rich();
		expect(canBuyUpgrade(s, 'masonry').ok).toBe(false);
		buyUpgrade(s, 'walls');
		buyUpgrade(s, 'walls');
		expect(canBuyUpgrade(s, 'masonry').ok).toBe(true);
		for (let i = 0; i < 10; i++) buyUpgrade(s, 'walls');
		expect(upgradeRank(s, 'walls')).toBe(getUpgrade('walls')!.maxRank);
		const poor = defaultSave();
		expect(canBuyUpgrade(poor, 'walls').ok).toBe(false);
		poor.essence = 9999;
		poor.upgrades = { walls: 5, masonry: 4, masons: 3 };
		const r = canBuyUpgrade(poor, 'restoration');
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.reason).toContain('medallas');
	});

	it('reiniciar devuelve el 100% de esencia y medallas', () => {
		const s = rich();
		for (const u of UPGRADES) for (let i = 0; i < u.maxRank; i++) buyUpgrade(s, u.id);
		const spent = spentOnUpgrades(s);
		expect(spent.essence).toBe(TOTAL_UPGRADE_ESSENCE);
		expect(spent.medals).toBe(TOTAL_UPGRADE_MEDALS);
		resetUpgrades(s);
		expect(s.essence).toBe(100000);
		expect(s.medals).toBe(1000);
		expect(Object.keys(s.upgrades)).toHaveLength(0);
	});

	it('sin mejoras los modificadores son neutros; el guardado conserva los rangos', () => {
		expect(modifiersFromSave(defaultSave())).toEqual(NO_MODIFIERS);
		const s = rich();
		buyUpgrade(s, 'treasury');
		const loaded = validateSave(JSON.parse(JSON.stringify(s)));
		expect(upgradeRank(loaded, 'treasury')).toBe(1);
		expect(modifiersFromSave(loaded).startGold).toBe(15);
	});
});

describe('árbol de mejoras: efectos en la simulación', () => {
	it('fortaleza, oro inicial y vida de estructuras', () => {
		const sim = new GameSimulation(level(), mods({ fortressHp: 6, startGold: 50, buildingHpMul: 1.5 }));
		expect(sim.fortressMaxHp).toBe(26);
		expect(sim.gold).toBe(1050);
		sim.build('archer', 3, 1);
		const b = sim.buildingAt(3, 1)!;
		expect(b.maxHp).toBe(Math.round(BUILDINGS.archer.levels[0].hp * 1.5));
	});

	it('venta, reparación, daño, alcance y control', () => {
		const base = new GameSimulation(level());
		const up = new GameSimulation(level(), mods({ sellRefundBonus: 0.1, repairDiscount: 0.3, damageMul: 1.2, rangeBonus: 0.3, controlMul: 1.5 }));
		for (const s of [base, up]) {
			s.build('archer', 3, 1);
			s.build('ice', 5, 1);
		}
		const [ba, ua] = [base.buildingAt(3, 1)!, up.buildingAt(3, 1)!];
		expect(up.sellValueOf(ua)).toBeGreaterThan(base.sellValueOf(ba));
		ba.hp = 1;
		ua.hp = 1;
		expect(up.repairCostOf(ua)).toBeLessThan(base.repairCostOf(ba));
		expect(up.statsOf(ua).damage).toBeCloseTo(base.statsOf(ba).damage * 1.2);
		expect(up.statsOf(ua).range).toBeCloseTo(base.statsOf(ba).range + 0.3);
		const [bi, ui] = [base.statsOf(base.buildingAt(5, 1)!), up.statsOf(up.buildingAt(5, 1)!)];
		expect(ui.slow!.duration).toBeCloseTo(bi.slow!.duration * 1.5);
	});

	it('botín, ingresos y regeneración de la fortaleza', () => {
		const a = new GameSimulation(level(), NO_MODIFIERS);
		const b = new GameSimulation(level(), mods({ killGoldMul: 2, incomeMul: 2, fortressRegen: 2 }));
		for (const s of [a, b]) {
			s.fortressHp = 10;
			s.build('archer', 3, 1);
			s.startNextWave();
		}
		const ga = a.gold;
		const gb = b.gold;
		run(a, 40);
		run(b, 40);
		expect(a.wavesCleared).toBe(1);
		expect(b.wavesCleared).toBe(1);
		expect(b.gold - gb).toBeGreaterThan((a.gold - ga) * 1.8);
		expect(a.fortressHp).toBe(10);
		expect(b.fortressHp).toBe(12);
	});

	it('tropas y héroe', () => {
		const a = new GameSimulation(level(), NO_MODIFIERS, { hero: { id: 'lyra', level: 1 } });
		const b = new GameSimulation(level(), mods({ unitHpMul: 1.5, heroHpMul: 1.2, heroCooldownMul: 0.8 }), { hero: { id: 'lyra', level: 1 } });
		for (const s of [a, b]) s.build('barracks', 3, 1);
		expect(b.units[0].maxHp).toBe(Math.round(a.units[0].maxHp * 1.5));
		expect(b.hero!.maxHp).toBe(Math.round(a.hero!.maxHp * 1.2));
		for (const s of [a, b]) {
			s.startNextWave();
			s.spawnEnemy('soldier', 0, 3);
			s.castAbility(4, 2.5);
		}
		expect(b.hero!.abilityCooldown).toBeCloseTo(a.hero!.abilityCooldown * 0.8);
	});

	it('el campo de pruebas y la campaña sin mejoras siguen siendo neutrales', () => {
		const sim = new GameSimulation(getLevel('sandbox')!);
		expect(sim.modifiers).toEqual(NO_MODIFIERS);
	});

	it('con el árbol completo los bots juegan mejor en un jefe tardío', () => {
		const lvl = getLevel('r9-l10')!;
		const plain = Math.max(...(['balanced', 'smart'] as const).map((s) => (runBot(lvl, s).victory ? runBot(lvl, s).fortressHpRatio : -1)));
		const maxed = Math.max(...(['balanced', 'smart'] as const).map((s) => {
			const r = runBot(lvl, s, maxedModifiers());
			return r.victory ? r.fortressHpRatio : -1;
		}));
		expect(maxed).toBeGreaterThanOrEqual(plain);
		expect(maxed).toBeGreaterThan(0);
	}, 120000);
});

describe('pantalla de progreso', () => {
	it('casi 0% al empezar y 100% con todo completado', () => {
		const s = defaultSave();
		// Solo cuenta Aldric, disponible desde el principio.
		expect(progressSummary(s).percent).toBe(1);
		expect(progressSummary(s).nextHero?.id).toBe(HEROES.find((h) => h.unlockLevel)!.id);
		for (const l of LEVELS) s.levels[l.id] = { completed: true, stars: 3, bestTime: 100, secondaryDone: true };
		for (const u of UPGRADES) s.upgrades[u.id] = u.maxRank;
		const p = progressSummary(s);
		expect(p.percent).toBe(100);
		expect(p.nextHero).toBeNull();
		expect(p.regions.every((r) => r.bossDefeated && r.completed === 10)).toBe(true);
	});

	it('las recompensas no se duplican al repetir niveles (sin grind)', () => {
		const s = defaultSave();
		const lvl = LEVELS[0];
		const res = { levelId: lvl.id, victory: true, stars: 3, fortressHpRatio: 1, secondaryMet: true, heroId: null, stats: { time: 60 } } as never;
		applyResult(s, res);
		const e = s.essence;
		applyResult(s, res);
		expect(s.essence).toBe(e);
	});
});
