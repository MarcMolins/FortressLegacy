import { getLevel, LEVELS } from '$lib/data/levels';
import { getHeroDef, HEROES, heroLevelFromXp } from '$lib/data/heroes';
import type { LevelResult } from '../types';
import type { SaveData } from '../persistence/save';

/** Un nivel está disponible si es el primero o si el anterior está completado. */
export function isLevelUnlocked(save: SaveData, levelId: string): boolean {
	if (getLevel(levelId)?.sandbox) return true;
	const i = LEVELS.findIndex((l) => l.id === levelId);
	if (i <= 0) return i === 0;
	return save.levels[LEVELS[i - 1].id]?.completed === true;
}

export interface RewardSummary {
	essence: number;
	medals: number;
	newStars: number;
	firstClear: boolean;
	heroXp: number;
	heroLevel: { from: number; to: number } | null;
	newHeroes: string[];
}

export function isHeroUnlocked(save: SaveData, heroId: string): boolean {
	const def = getHeroDef(heroId);
	if (!def.unlockLevel) return true;
	if (save.unlockedHeroes.includes(heroId)) return true;
	return save.levels[def.unlockLevel]?.completed === true;
}

export function heroXp(save: SaveData, heroId: string): number {
	return save.heroes[heroId]?.xp ?? 0;
}

export function heroLevel(save: SaveData, heroId: string): number {
	return heroLevelFromXp(heroXp(save, heroId));
}

/** Desbloqueo anticipado con medallas (coste fijo y conocido). */
export function unlockHeroWithMedals(save: SaveData, heroId: string): boolean {
	const def = getHeroDef(heroId);
	if (isHeroUnlocked(save, heroId) || save.medals < def.medalCost) return false;
	save.medals -= def.medalCost;
	save.unlockedHeroes.push(heroId);
	return true;
}

/** Experiencia de una partida: bajas del héroe + bonificación por resultado. */
export function xpForResult(result: LevelResult): number {
	if (!result.heroId) return 0;
	return result.stats.heroKills * 2 + (result.victory ? 40 + result.stars * 10 : 15);
}

/**
 * Aplica el resultado al guardado. Las recompensas se conceden una sola vez por nivel
 * y por estrella nueva: repetir niveles nunca es obligatorio para progresar.
 */
export function applyResult(save: SaveData, result: LevelResult): RewardSummary {
	const level = LEVELS.find((l) => l.id === result.levelId);
	const prev = save.levels[result.levelId] ?? { completed: false, stars: 0, bestTime: null, secondaryDone: false };
	const summary: RewardSummary = { essence: 0, medals: 0, newStars: 0, firstClear: false, heroXp: 0, heroLevel: null, newHeroes: [] };
	if (!level) return summary;
	if (level.sandbox) return summary;
	save.lastLevelId = result.levelId;
	// Experiencia del héroe (también en derrota: nunca se pierde progreso).
	if (result.heroId) {
		const before = heroXp(save, result.heroId);
		const gained = xpForResult(result);
		save.heroes[result.heroId] = { xp: before + gained };
		summary.heroXp = gained;
		const from = heroLevelFromXp(before);
		const to = heroLevelFromXp(before + gained);
		if (to > from) summary.heroLevel = { from, to };
	}
	if (!result.victory) return summary;
	summary.firstClear = !prev.completed;
	summary.newStars = Math.max(0, result.stars - prev.stars);
	if (summary.firstClear) summary.essence += level.rewards.essence;
	summary.essence += summary.newStars * 5;
	if (result.secondaryMet && !prev.secondaryDone) summary.medals += level.rewards.medals;
	save.essence += summary.essence;
	save.medals += summary.medals;
	const wasUnlocked = HEROES.filter((h) => isHeroUnlocked(save, h.id)).map((h) => h.id);
	save.levels[result.levelId] = {
		completed: true,
		stars: Math.max(prev.stars, result.stars),
		bestTime: prev.bestTime == null ? result.stats.time : Math.min(prev.bestTime, result.stats.time),
		secondaryDone: prev.secondaryDone || result.secondaryMet
	};
	for (const h of HEROES) {
		if (!wasUnlocked.includes(h.id) && isHeroUnlocked(save, h.id)) {
			summary.newHeroes.push(h.id);
			save.unlockedHeroes.push(h.id);
		}
	}
	return summary;
}

export function totalStars(save: SaveData): number {
	return Object.values(save.levels).reduce((s, l) => s + l.stars, 0);
}
