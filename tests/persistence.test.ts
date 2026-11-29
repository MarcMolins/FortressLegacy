import { describe, expect, it } from 'vitest';
import { defaultSave, loadSave, SAVE_VERSION, validateSave, writeSave, type StorageAdapter } from '$lib/game/persistence/save';
import { applyResult, isLevelUnlocked } from '$lib/game/progression/campaign';
import type { LevelResult } from '$lib/game/types';

function memory(): StorageAdapter & { store: Map<string, string> } {
	const store = new Map<string, string>();
	return { store, read: (k) => store.get(k) ?? null, write: (k, v) => void store.set(k, v), remove: (k) => void store.delete(k) };
}

const win = (levelId: string, stars: number, secondaryMet = stars === 3): LevelResult => ({
	levelId,
	victory: true,
	stars,
	fortressHpRatio: 1,
	secondaryMet,
	stats: { kills: 10, goldSpent: 0, goldEarned: 0, leaks: 0, maxBuildings: 1, highestLevel: 1, merges: 0, structuresLost: 0, unitsLost: 0, heroKills: 0, abilitiesUsed: 0, builtTypes: [], bossKillTime: null, time: 120 },
	heroId: null
});

describe('persistencia', () => {
	it('guarda y carga con versión', () => {
		const st = memory();
		const s = defaultSave();
		s.essence = 42;
		writeSave(s, st);
		const loaded = loadSave(st);
		expect(loaded.essence).toBe(42);
		expect(loaded.version).toBe(SAVE_VERSION);
	});

	it('recupera datos corruptos sin romper y conserva copia', () => {
		const st = memory();
		st.write('fortress-legacy:save', '{no es json');
		const loaded = loadSave(st);
		expect(loaded.essence).toBe(0);
		expect([...st.store.keys()].some((k) => k.includes('corrupt'))).toBe(true);
	});

	it('valida y descarta campos inválidos', () => {
		const v = validateSave({ essence: -5, levels: { 'r1-l1': { completed: true, stars: 9 } }, settings: { sfxVolume: 4 } });
		expect(v.essence).toBe(0);
		expect(v.levels['r1-l1'].stars).toBe(0);
		expect(v.settings.sfxVolume).toBe(0.7);
	});
});

describe('progresión de campaña', () => {
	it('desbloquea niveles en orden y no repite recompensas', () => {
		const s = defaultSave();
		expect(isLevelUnlocked(s, 'r1-l1')).toBe(true);
		expect(isLevelUnlocked(s, 'r1-l2')).toBe(false);
		const first = applyResult(s, win('r1-l1', 2));
		expect(first.firstClear).toBe(true);
		expect(first.essence).toBeGreaterThan(0);
		expect(isLevelUnlocked(s, 'r1-l2')).toBe(true);
		const again = applyResult(s, win('r1-l1', 2));
		expect(again.essence).toBe(0);
		const better = applyResult(s, win('r1-l1', 3));
		expect(better.newStars).toBe(1);
		expect(better.medals).toBe(1);
		expect(s.levels['r1-l1'].stars).toBe(3);
	});
});
