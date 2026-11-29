import type { LevelDef } from '$lib/game/types';
import { REGIONS } from '../regions';
import { REGION1_LEVELS } from './region1';
import { REGION2_LEVELS } from './region2';
import { REGION3_LEVELS } from './region3';
import { REGION4_LEVELS } from './region4';
import { REGION5_LEVELS } from './region5';
import { REGION6_LEVELS } from './region6';
import { REGION7_LEVELS } from './region7';
import { REGION8_LEVELS } from './region8';
import { REGION9_LEVELS } from './region9';
import { REGION10_LEVELS } from './region10';
import { SANDBOX } from './sandbox';

/** Registro de niveles. Cada región añade aquí su fichero de datos. */
export const LEVELS: LevelDef[] = [
	...REGION1_LEVELS,
	...REGION2_LEVELS,
	...REGION3_LEVELS,
	...REGION4_LEVELS,
	...REGION5_LEVELS,
	...REGION6_LEVELS,
	...REGION7_LEVELS,
	...REGION8_LEVELS,
	...REGION9_LEVELS,
	...REGION10_LEVELS
];

// Enemigos que aparecen por primera vez en cada nivel (ficha de «Nuevo» en el informe).
{
	const seen = new Set<string>();
	for (const l of LEVELS) {
		const here = [...new Set(l.waves.flatMap((w) => w.groups.map((g) => g.enemy)))];
		const fresh = here.filter((e) => !seen.has(e));
		if (!l.newEnemies) l.newEnemies = fresh;
		for (const e of here) seen.add(e);
	}
}

/** Niveles fuera de la campaña. */
export const EXTRA_LEVELS: LevelDef[] = [SANDBOX];

const byId = new Map([...LEVELS, ...EXTRA_LEVELS].map((l) => [l.id, l]));
for (const r of REGIONS) r.levels = LEVELS.filter((l) => l.regionId === r.id).map((l) => l.id);

export function getLevel(id: string): LevelDef | undefined {
	return byId.get(id);
}

export function nextLevelId(id: string): string | undefined {
	const i = LEVELS.findIndex((l) => l.id === id);
	return i >= 0 ? LEVELS[i + 1]?.id : undefined;
}
