import { getLevel, LEVELS } from '$lib/data/levels';
import { REGIONS } from '$lib/data/regions';
import { HEROES } from '$lib/data/heroes';
import { UPGRADES } from '$lib/data/upgrades';
import type { SaveData } from '../persistence/save';
import { isHeroUnlocked, isLevelUnlocked } from './campaign';
import { upgradeRank } from './upgrades';

export interface RegionProgress {
	id: string;
	number: number;
	name: string;
	completed: number;
	stars: number;
	secondary: number;
	total: number;
	bossDefeated: boolean;
	unlocked: boolean;
}

export interface ProgressSummary {
	levels: { done: number; total: number };
	stars: { done: number; total: number };
	secondary: { done: number; total: number };
	heroes: { done: number; total: number };
	upgrades: { done: number; total: number };
	/** Porcentaje global ponderado (niveles 40%, estrellas 25%, objetivos 15%, héroes 10%, mejoras 10%). */
	percent: number;
	regions: RegionProgress[];
	/** Próximo héroe que se desbloquea jugando. */
	nextHero: { id: string; name: string; levelName: string; levelNumber: number } | null;
	totalTime: number;
}

export function progressSummary(save: SaveData): ProgressSummary {
	const lv = (id: string) => save.levels[id];
	const done = LEVELS.filter((l) => lv(l.id)?.completed).length;
	const stars = LEVELS.reduce((s, l) => s + (lv(l.id)?.stars ?? 0), 0);
	const secondary = LEVELS.filter((l) => lv(l.id)?.secondaryDone).length;
	const heroes = HEROES.filter((h) => isHeroUnlocked(save, h.id)).length;
	const ranksTotal = UPGRADES.reduce((s, u) => s + u.maxRank, 0);
	const ranks = UPGRADES.reduce((s, u) => s + upgradeRank(save, u.id), 0);
	const regions: RegionProgress[] = REGIONS.map((r) => {
		const ls = LEVELS.filter((l) => l.regionId === r.id);
		const boss = ls.find((l) => l.boss);
		return {
			id: r.id,
			number: r.number,
			name: r.name,
			completed: ls.filter((l) => lv(l.id)?.completed).length,
			stars: ls.reduce((s, l) => s + (lv(l.id)?.stars ?? 0), 0),
			secondary: ls.filter((l) => lv(l.id)?.secondaryDone).length,
			total: ls.length,
			bossDefeated: !!boss && !!lv(boss.id)?.completed,
			unlocked: isLevelUnlocked(save, ls[0].id)
		};
	});
	const next = HEROES.find((h) => !isHeroUnlocked(save, h.id) && h.unlockLevel);
	const nextLevel = next?.unlockLevel ? getLevel(next.unlockLevel) : undefined;
	const frac = (a: number, b: number) => (b > 0 ? a / b : 0);
	const percent =
		100 *
		(0.4 * frac(done, LEVELS.length) +
			0.25 * frac(stars, LEVELS.length * 3) +
			0.15 * frac(secondary, LEVELS.length) +
			0.1 * frac(heroes, HEROES.length) +
			0.1 * frac(ranks, ranksTotal));
	return {
		levels: { done, total: LEVELS.length },
		stars: { done: stars, total: LEVELS.length * 3 },
		secondary: { done: secondary, total: LEVELS.length },
		heroes: { done: heroes, total: HEROES.length },
		upgrades: { done: ranks, total: ranksTotal },
		percent: Math.floor(percent * 10) / 10,
		regions,
		nextHero: next && nextLevel ? { id: next.id, name: next.name, levelName: nextLevel.name, levelNumber: nextLevel.number } : null,
		totalTime: LEVELS.reduce((s, l) => s + (lv(l.id)?.bestTime ?? 0), 0)
	};
}
