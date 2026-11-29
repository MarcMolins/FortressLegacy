import type { Building, BuildingDef } from '../types';

export type MergeCheck = { ok: true } | { ok: false; reason: string };

/**
 * Reglas de fusión (siempre deterministas):
 *  - Mismo tipo y mismo nivel.
 *  - Estructuras distintas y disponibles.
 *  - El resultado no supera el nivel máximo de la familia.
 */
export function canMerge(a: Building, b: Building, def: BuildingDef): MergeCheck {
	if (a.id === b.id) return { ok: false, reason: 'No puedes fusionar una estructura consigo misma.' };
	if (a.defId !== b.defId) return { ok: false, reason: 'Solo se fusionan estructuras del mismo tipo.' };
	if (a.level !== b.level) return { ok: false, reason: 'Ambas estructuras deben tener el mismo nivel.' };
	if (a.level >= def.levels.length) return { ok: false, reason: 'Ya está en el nivel máximo.' };
	if (a.hp <= 0 || b.hp <= 0) return { ok: false, reason: 'Una de las estructuras está destruida.' };
	return { ok: true };
}

/** Datos de la estructura resultante. Se conserva la posición y el modo de objetivo del destino. */
export function mergeOutcome(source: Building, target: Building, def: BuildingDef) {
	const level = target.level + 1;
	const stats = def.levels[level - 1];
	return {
		level,
		hp: stats.hp,
		invested: source.invested + target.invested,
		kills: source.kills + target.kills
	};
}
