import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '$lib/data/buildings';
import { getHeroDef, HERO_XP, HEROES, heroLevelFromXp } from '$lib/data/heroes';
import { GameSimulation, SIM_STEP } from '$lib/game/engine/simulation';
import { applyResult, isHeroUnlocked, unlockHeroWithMedals } from '$lib/game/progression/campaign';
import { defaultSave, loadSave, type StorageAdapter } from '$lib/game/persistence/save';
import type { LevelDef, LevelResult } from '$lib/game/types';

function level(over: Partial<LevelDef> = {}): LevelDef {
	return {
		id: 'r1-l1',
		regionId: 'r1',
		number: 1,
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

function withHero(id: string, lv = 1) {
	const sim = new GameSimulation(level(), undefined, { hero: { id, level: lv } });
	sim.startNextWave();
	return sim;
}
const run = (sim: GameSimulation, s: number) => {
	for (let i = 0; i < s / SIM_STEP; i++) sim.update(SIM_STEP);
};
function tough(sim: GameSimulation, id: string, d: number) {
	const e = sim.spawnEnemy(id, 0, d);
	e.hp = e.maxHp = 1e6;
	return e;
}

describe('héroes: datos', () => {
	it('hay 10 héroes con habilidad activa, pasiva y desbloqueo conocido', () => {
		expect(HEROES).toHaveLength(10);
		expect(new Set(HEROES.map((h) => h.active.id)).size).toBe(10);
		expect(new Set(HEROES.map((h) => h.passive.id)).size).toBe(10);
		for (const h of HEROES) expect(h.unlockText.length).toBeGreaterThan(5);
	});
	it('la experiencia sube de nivel de forma determinista', () => {
		expect(heroLevelFromXp(0)).toBe(1);
		expect(heroLevelFromXp(HERO_XP[3])).toBe(4);
		expect(heroLevelFromXp(1e9)).toBe(10);
	});
});

describe('héroes: combate', () => {
	it('se mueve a donde se le ordena y ataca automáticamente', () => {
		const sim = withHero('lyra');
		sim.moveHero(5, 1.5);
		run(sim, 6);
		expect(Math.hypot(sim.hero!.x - 5, sim.hero!.y - 1.5)).toBeLessThan(0.1);
		const e = tough(sim, 'soldier', 3);
		run(sim, 2);
		expect(e.hp).toBeLessThan(e.maxHp);
	});

	it('los héroes cuerpo a cuerpo bloquean enemigos', () => {
		const sim = withHero('aldric');
		sim.moveHero(6.5, 2.5);
		run(sim, 6);
		const a = tough(sim, 'soldier', 3);
		const b = tough(sim, 'soldier', 3.4);
		run(sim, 6);
		expect(a.blockedBy).toBe(sim.hero!.id);
		expect(b.blockedBy).toBe(sim.hero!.id);
	});

	it('el héroe muere, se desbloquean sus enemigos y reaparece', () => {
		const sim = withHero('lyra');
		sim.damageHero(1e6);
		expect(sim.hero!.alive).toBe(false);
		run(sim, 13);
		expect(sim.hero!.alive).toBe(true);
	});

	it('no se puede lanzar una habilidad en enfriamiento', () => {
		const sim = withHero('freya');
		expect(sim.castAbility(5, 2.5).ok).toBe(true);
		expect(sim.castAbility(5, 2.5).ok).toBe(false);
		run(sim, getHeroDef('freya').active.cooldown + 0.1);
		expect(sim.castAbility(5, 2.5).ok).toBe(true);
	});
});

describe('héroes: habilidades', () => {
	const near = (sim: GameSimulation) => {
		sim.hero!.x = sim.hero!.targetX = 6;
		sim.hero!.y = sim.hero!.targetY = 2.5;
	};

	it('Escudo real reduce el daño y atrae enemigos', () => {
		const sim = withHero('aldric');
		near(sim);
		const e = tough(sim, 'soldier', 4.8);
		sim.rebuildHash();
		sim.castAbility(0, 0);
		expect(e.blockedBy).toBe(sim.hero!.id);
		const hp = sim.hero!.hp;
		sim.damageHero(100);
		expect(hp - sim.hero!.hp).toBeCloseTo(100 * 0.6 * 0.3);
	});

	it('Lluvia de flechas golpea varias veces en área', () => {
		const sim = withHero('lyra');
		near(sim);
		const e = tough(sim, 'tank', 6);
		sim.castAbility(e.x, e.y);
		run(sim, 2.2);
		expect(e.maxHp - e.hp).toBeGreaterThan(8 * 18 * 0.8 * 0.5 * 0.9);
	});

	it('Reparación de emergencia repara y acelera estructuras', () => {
		const sim = withHero('borin');
		near(sim);
		sim.build('archer', 6, 1);
		const b = sim.buildingAt(6, 1)!;
		b.hp = 10;
		const cd = sim.statsOf(b).cooldown;
		sim.castAbility(0, 0);
		expect(b.hp).toBeGreaterThan(10);
		expect(sim.statsOf(b).cooldown).toBeLessThan(cd);
	});

	it('Tormenta glacial congela el área', () => {
		const sim = withHero('freya');
		near(sim);
		const e = tough(sim, 'soldier', 7);
		sim.castAbility(e.x, e.y);
		expect(e.freezeTime).toBeGreaterThan(0);
	});

	it('Embestida daña en línea y desplaza al héroe', () => {
		const sim = withHero('kael');
		near(sim);
		const e = tough(sim, 'soldier', 7.5);
		sim.castAbility(9, 2.5);
		run(sim, 0.3);
		expect(e.hp).toBeLessThan(e.maxHp);
		expect(sim.hero!.x).toBeGreaterThan(8.9);
	});

	it('Maldición debilita y vuelve vulnerables a los enemigos', () => {
		const sim = withHero('morgana');
		near(sim);
		const e = tough(sim, 'tank', 6);
		sim.castAbility(e.x, e.y);
		expect(e.weakenPct).toBeGreaterThan(0);
		const before = e.hp;
		sim.damageEnemy(e, 100, 'fire', 0);
		expect(before - e.hp).toBeCloseTo(100 * 1.3);
	});

	it('Disparo perforante hace doble daño a voladores', () => {
		const sim = withHero('theron');
		near(sim);
		const g = tough(sim, 'soldier', 8);
		const sim2 = withHero('theron');
		near(sim2);
		sim.castAbility(12, 2.5);
		expect(g.hp).toBeLessThan(g.maxHp);
		const ground = g.maxHp - g.hp;
		const f = sim2.spawnEnemy('flyer', 0, 0);
		f.hp = f.maxHp = 1e6;
		f.x = 8;
		f.y = 2.5 + 0.75;
		sim2.castAbility(12, 2.5);
		expect(f.maxHp - f.hp).toBeCloseTo(ground * 2);
	});

	it('Meteoro cae tras un retraso y quema', () => {
		const sim = withHero('ignis');
		near(sim);
		const e = tough(sim, 'soldier', 7);
		sim.castAbility(e.x, e.y);
		expect(e.hp).toBe(e.maxHp);
		run(sim, 1);
		expect(e.hp).toBeLessThan(e.maxHp);
		expect(e.burnTime).toBeGreaterThan(0);
	});

	it('Luz restauradora cura, repara y devuelve vida a la fortaleza', () => {
		const sim = withHero('selene');
		near(sim);
		sim.fortressHp = 50;
		sim.build('barracks', 6, 1);
		const u = sim.units[0];
		u.hp = 1;
		sim.castAbility(0, 0);
		expect(u.hp).toBeGreaterThan(1);
		expect(sim.fortressHp).toBe(52);
	});

	it('Última defensa protege la fortaleza y potencia unidades', () => {
		const sim = withHero('arkhon');
		near(sim);
		sim.build('barracks', 6, 1);
		sim.castAbility(0, 0);
		expect(sim.units[0].buffTime).toBeGreaterThan(0);
		const hp = sim.fortressHp;
		sim.fortressHit(5);
		expect(sim.fortressHp).toBe(hp);
	});
});

describe('héroes: progresión', () => {
	const result = (over: Partial<LevelResult> = {}): LevelResult => ({
		levelId: 'r1-l1',
		victory: true,
		stars: 3,
		fortressHpRatio: 1,
		secondaryMet: true,
		heroId: 'aldric',
		stats: { kills: 10, goldSpent: 0, goldEarned: 0, leaks: 0, maxBuildings: 1, highestLevel: 1, merges: 0, structuresLost: 0, unitsLost: 0, heroKills: 20, abilitiesUsed: 1, builtTypes: [], bossKillTime: null, time: 60 },
		...over
	});

	it('el héroe gana experiencia incluso en derrota', () => {
		const s = defaultSave();
		const r = applyResult(s, result({ victory: false, stars: 0 }));
		expect(r.heroXp).toBeGreaterThan(0);
		expect(s.heroes.aldric.xp).toBe(r.heroXp);
	});

	it('Aldric está disponible desde el inicio; los demás por hito o medallas', () => {
		const s = defaultSave();
		expect(isHeroUnlocked(s, 'aldric')).toBe(true);
		expect(isHeroUnlocked(s, 'lyra')).toBe(false);
		expect(unlockHeroWithMedals(s, 'lyra')).toBe(false);
		s.medals = 3;
		expect(unlockHeroWithMedals(s, 'lyra')).toBe(true);
		expect(s.medals).toBe(0);
		expect(isHeroUnlocked(s, 'lyra')).toBe(true);
	});

	it('completar el hito desbloquea al héroe', () => {
		// r1-l10 aún no está configurado: el hito se comprueba por id de nivel.
		const s = defaultSave();
		expect(isHeroUnlocked(s, 'lyra')).toBe(false);
		s.levels['r1-l10'] = { completed: true, stars: 1, bestTime: 1, secondaryDone: false };
		expect(isHeroUnlocked(s, 'lyra')).toBe(true);
	});

	it('el guardado v1 migra a v2 con Aldric desbloqueado', () => {
		const store = new Map<string, string>();
		const st: StorageAdapter = { read: (k) => store.get(k) ?? null, write: (k, v) => void store.set(k, v), remove: (k) => void store.delete(k) };
		st.write('fortress-legacy:save', JSON.stringify({ version: 1, essence: 7, unlockedHeroes: [] }));
		const s = loadSave(st);
		expect(s.version).toBe(2);
		expect(s.essence).toBe(7);
		expect(s.unlockedHeroes).toContain('aldric');
		expect(s.selectedHero).toBe('aldric');
	});

});
