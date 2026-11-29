import type { Building, GameStats, LevelDef } from '../types';

export function secondaryMet(level: LevelDef, stats: GameStats, buildings: Iterable<Building>): boolean {
	const s = level.secondary;
	switch (s.type) {
		case 'noLeak':
			return stats.leaks === 0;
		case 'maxBuildings':
			return [...buildings].length <= s.count;
		case 'maxSpent':
			return stats.goldSpent <= s.gold;
		case 'minMergeLevel':
			return stats.highestLevel >= s.level;
		case 'noStructureLost':
			return stats.structuresLost === 0;
		case 'heroKills':
			return stats.heroKills >= s.count;
		case 'forbid':
			return !stats.builtTypes.includes(s.defId);
		case 'bossTime':
			return stats.bossKillTime != null && stats.bossKillTime <= s.seconds;
		case 'none':
			return true;
	}
}

/** 1★ completar · 2★ ≥50% de vida · 3★ ≥80% de vida y objetivo secundario. */
export function computeStars(victory: boolean, hpRatio: number, secondary: boolean): number {
	if (!victory) return 0;
	if (hpRatio >= 0.8 && secondary) return 3;
	if (hpRatio >= 0.5) return 2;
	return 1;
}
