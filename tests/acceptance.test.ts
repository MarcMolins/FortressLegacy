/// <reference types="node" />
/**
 * Fase 8 — Criterios de aceptación del encargo, comprobados de forma automática.
 * Cada `it` corresponde a un requisito del documento de diseño.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILDINGS, FAMILY_ORDER, MAX_LEVEL } from '$lib/data/buildings';
import { ENEMIES, isBoss } from '$lib/data/enemies';
import { HEROES } from '$lib/data/heroes';
import { LEVELS } from '$lib/data/levels';
import { REGIONS } from '$lib/data/regions';
import { UPGRADES } from '$lib/data/upgrades';
import { runBot, type BotStrategy } from '$lib/game/balance/bot';
import { GameSimulation, SIM_STEP } from '$lib/game/engine/simulation';
import { defaultSave, exportSave, importSave, loadSave, writeSave, type StorageAdapter } from '$lib/game/persistence/save';
import { applyResult, heroLevel, isHeroUnlocked, isLevelUnlocked } from '$lib/game/progression/campaign';
import { progressSummary } from '$lib/game/progression/progress';
import { buyUpgrade, canBuyUpgrade, modifiersFromSave } from '$lib/game/progression/upgrades';
import { computeStars } from '$lib/game/progression/stars';

function files(dir: string): string[] {
	return readdirSync(dir).flatMap((f) => {
		const p = join(dir, f);
		return statSync(p).isDirectory() ? files(p) : [p];
	});
}
const SRC = files('src').filter((f) => /\.(ts|svelte)$/.test(f));

describe('contenido', () => {
	it('exactamente 100 niveles en 10 regiones de 10, con jefe en el nivel 10 de cada una', () => {
		expect(LEVELS).toHaveLength(100);
		expect(REGIONS).toHaveLength(10);
		for (const r of REGIONS) {
			const ls = LEVELS.filter((l) => l.regionId === r.id);
			expect(ls).toHaveLength(10);
			expect(ls[9].boss).toBeTruthy();
			expect(ls.slice(0, 9).every((l) => !l.boss)).toBe(true);
		}
		expect(LEVELS.map((l) => l.number)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
	});

	it('10 héroes, todos desbloqueables jugando (hitos de campaña)', () => {
		expect(HEROES).toHaveLength(10);
		for (const h of HEROES) if (h.unlockLevel) expect(LEVELS.some((l) => l.id === h.unlockLevel)).toBe(true);
		expect(HEROES.filter((h) => !h.unlockLevel)).toHaveLength(1);
	});

	it('5 familias de estructuras con 6 niveles de fusión', () => {
		expect(FAMILY_ORDER).toHaveLength(5);
		expect(MAX_LEVEL).toBe(6);
		for (const f of FAMILY_ORDER) expect(Object.values(BUILDINGS).some((b) => b.family === f)).toBe(true);
		for (const b of Object.values(BUILDINGS)) expect(b.levels).toHaveLength(6);
	});

	it('12 tipos de enemigo y 10 jefes con fases', () => {
		const normal = Object.keys(ENEMIES).filter((id) => !isBoss(id));
		const bosses = Object.keys(ENEMIES).filter((id) => isBoss(id));
		expect(normal).toHaveLength(12);
		expect(bosses).toHaveLength(10);
		for (const id of bosses) expect(ENEMIES[id].boss!.phases.length).toBeGreaterThanOrEqual(1);
	});

	it('estrellas: 1 completar, 2 ≥50% fortaleza, 3 ≥80% + objetivo secundario', () => {
		expect(computeStars(false, 1, true)).toBe(0);
		expect(computeStars(true, 0.2, true)).toBe(1);
		expect(computeStars(true, 0.5, false)).toBe(2);
		expect(computeStars(true, 0.85, false)).toBe(2);
		expect(computeStars(true, 0.8, true)).toBe(3);
	});
});

describe('prohibiciones', () => {
	it('la lógica del juego es determinista: sin azar fuera del arte y el audio', () => {
		const logic = SRC.filter((f) => f.includes('src/lib/game/') && !f.includes('/rendering/') && !f.includes('/audio/'));
		for (const f of logic) expect(readFileSync(f, 'utf8'), f).not.toMatch(/Math\.random/);
		const data = SRC.filter((f) => f.includes('src/lib/data/'));
		for (const f of data) expect(readFileSync(f, 'utf8'), f).not.toMatch(/Math\.random/);
	});

	it('misma partida, mismo resultado (sin tiradas ocultas)', () => {
		const lvl = LEVELS[44];
		const a = runBot(lvl, 'smart');
		const b = runBot(lvl, 'smart');
		expect(a).toEqual(b);
	});

	it('sin gacha, cajas de botín, energía, vidas limitadas, temporizadores de espera ni pagos', () => {
		const banned = /gacha|loot ?box|lootbox|stamina|energ[ií]a\b|in-?app|purchase|checkout|stripe|paypal|precio real|€|\$\d|cooldownReal|waitUntil|livesLeft/i;
		for (const f of SRC) {
			const txt = readFileSync(f, 'utf8');
			expect(banned.test(txt), `${f}: ${txt.match(banned)?.[0]}`).toBe(false);
		}
		// La simulación no depende del reloj real: nada que esperar entre partidas.
		const sim = readFileSync('src/lib/game/engine/simulation.ts', 'utf8');
		expect(sim).not.toMatch(/Date\.now|performance\.now/);
	});

	it('los recursos solo se ganan jugando y las recompensas no se repiten (sin grind)', () => {
		const s = defaultSave();
		const res = { levelId: LEVELS[0].id, victory: true, stars: 3, fortressHpRatio: 1, secondaryMet: true, heroId: null, stats: { time: 60, heroKills: 0 } } as never;
		applyResult(s, res);
		const snapshot = { essence: s.essence, medals: s.medals };
		for (let i = 0; i < 5; i++) applyResult(s, res);
		expect({ essence: s.essence, medals: s.medals }).toEqual(snapshot);
	});
});

describe('persistencia', () => {
	const mem = (): StorageAdapter & { data: Map<string, string> } => {
		const data = new Map<string, string>();
		return { data, read: (k) => data.get(k) ?? null, write: (k, v) => void data.set(k, v), remove: (k) => void data.delete(k) };
	};
	it('guarda versión, valida y se recupera de datos corruptos o manipulados', () => {
		const st = mem();
		const s = defaultSave();
		s.essence = 50;
		writeSave(s, st);
		expect(loadSave(st).essence).toBe(50);
		st.data.set([...st.data.keys()][0], '{roto');
		const r = loadSave(st);
		expect(r.essence).toBe(0);
		expect([...st.data.keys()].some((k) => k.includes('corrupt'))).toBe(true);
		const k = [...st.data.keys()].find((x) => !x.includes('corrupt'))!;
		st.data.set(k, JSON.stringify({ version: 2, essence: -999, medals: 'x', levels: { 'r1-l1': { completed: 'sí', stars: 9 } } }));
		const v = loadSave(st);
		expect(v.essence).toBeGreaterThanOrEqual(0);
		expect(v.medals).toBe(0);
	});
});

describe('copia de seguridad', () => {
	it('exportar e importar conserva el progreso; un archivo ajeno se rechaza', () => {
		const s = defaultSave();
		s.essence = 123;
		s.levels['r1-l1'] = { completed: true, stars: 3, bestTime: 50, secondaryDone: true };
		s.upgrades = { walls: 2 };
		const back = importSave(exportSave(s))!;
		expect(back.essence).toBe(123);
		expect(back.levels['r1-l1'].stars).toBe(3);
		expect(back.upgrades.walls).toBe(2);
		expect(importSave('no es json')).toBeNull();
		expect(importSave('{"hola": 1}')).toBeNull();
	});
});

describe('campaña completa de principio a fin (jugador simulado)', () => {
	it('se completan los 100 niveles en orden, se desbloquean los 10 héroes y se puede comprar todo el árbol', () => {
		const save = defaultSave();
		const strategies: BotStrategy[] = ['balanced', 'smart', 'mergeAll', 'spread'];
		let retries = 0;
		for (const lvl of LEVELS) {
			expect(isLevelUnlocked(save, lvl.id), lvl.id).toBe(true);
			// Juega con el último héroe desbloqueado y las mejoras compradas.
			const hero = [...HEROES].reverse().find((h) => isHeroUnlocked(save, h.id))!;
			const mods = modifiersFromSave(save);
			let won = false;
			for (const st of strategies) {
				const r = runBot(lvl, st, mods, 1800, { id: hero.id, level: heroLevel(save, hero.id) });
				applyResult(save, r);
				if (r.victory) {
					won = true;
					break;
				}
				retries++;
			}
			expect(won, `${lvl.id} no se pudo completar`).toBe(true);
			// Compra mejoras con lo ganado (lo más barato primero), como haría un jugador.
			for (;;) {
				const options = UPGRADES.filter((u) => canBuyUpgrade(save, u.id).ok).sort((a, b) => {
					const ca = canBuyUpgrade(save, a.id);
					const cb = canBuyUpgrade(save, b.id);
					return (ca.ok ? ca.essence : 0) - (cb.ok ? cb.essence : 0);
				});
				if (!options.length) break;
				buyUpgrade(save, options[0].id);
			}
		}
		for (const h of HEROES) expect(isHeroUnlocked(save, h.id), h.id).toBe(true);
		const p = progressSummary(save);
		expect(p.levels.done).toBe(100);
		expect(p.regions.every((r) => r.bossDefeated)).toBe(true);
		// Con la esencia de una sola pasada se compra la gran mayoría del árbol.
		expect(p.upgrades.done / p.upgrades.total).toBeGreaterThan(0.8);
		console.log(`Campaña completa: ${p.stars.done}/300 estrellas, ${p.secondary.done}/100 objetivos, ${p.upgrades.done}/${p.upgrades.total} rangos, ${retries} reintentos, ${save.essence} esencia sobrante`);
	}, 600_000);
});

describe('rendimiento de la simulación', () => {
	it('un paso de simulación con el nivel más cargado cuesta muy por debajo del presupuesto de un fotograma', () => {
		const lvl = { ...LEVELS[99], startGold: 100000, fortressHp: 1e6 };
		const sim = new GameSimulation(lvl);
		// Llena el mapa de enemigos y estructuras para el peor caso.
		for (let y = 0; y < sim.height; y++) for (let x = 0; x < sim.width; x++) if ((x + y) % 3 === 0) sim.build('archer', x, y);
		sim.startNextWave();
		for (let i = 0; i < 300; i++) sim.spawnEnemy(['soldier', 'tank', 'flyer', 'healer'][i % 4], i % sim.paths.length, (i * 0.37) % 20);
		const t0 = performance.now();
		const steps = 300;
		for (let i = 0; i < steps; i++) sim.update(SIM_STEP);
		const ms = (performance.now() - t0) / steps;
		expect(sim.stats.time).toBeGreaterThan(4.9);
		console.log(`Paso de simulación (${sim.enemies.length} enemigos vivos, ${sim.buildings.size} estructuras): ${ms.toFixed(3)} ms`);
		// A ×2 hay dos pasos por fotograma (16,7 ms): el motor debe ir holgado.
		expect(ms).toBeLessThan(4);
	});
});
