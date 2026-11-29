import type { AttackKind, BuildingFamily, DamageType } from '$lib/game/types';

export type BuffStat = 'damagePct' | 'rangeAdd' | 'ratePct' | 'unitArmor' | 'incomePct';

/**
 * Sinergias de proximidad (auras). Reglas claras y con límites:
 *  1. Una estructura solo recibe una regla dada de su fuente MÁS fuerte (dos herrerías no se suman).
 *  2. Reglas distintas sí se suman, pero cada estadística tiene un tope global (BUFF_CAPS).
 *  3. El alcance del aura es el alcance de la estructura de apoyo; fusionarla aumenta el
 *     bono y el radio, pero mantener dos separadas cubre más estructuras.
 */
export interface SynergyRule {
	id: string;
	label: string;
	description: string;
	source: string;
	targets: { defIds?: string[]; families?: BuildingFamily[]; damageTypes?: DamageType[]; attacks?: AttackKind[] };
	stat: BuffStat;
	/** Multiplica el valor del aura de la fuente. */
	factor: number;
}

export const SYNERGIES: SynergyRule[] = [
	{
		id: 'forge',
		label: 'Herrería',
		description: 'Más daño físico para torres y unidades cercanas.',
		source: 'forge',
		targets: { damageTypes: ['physical'], attacks: ['single', 'splash', 'pierce', 'trap', 'units'] },
		stat: 'damagePct',
		factor: 1
	},
	{
		id: 'watch',
		label: 'Torre de vigilancia',
		description: 'Más alcance para las torres cercanas.',
		source: 'watchtower',
		targets: { attacks: ['single', 'splash', 'pierce', 'pulse', 'trap'] },
		stat: 'rangeAdd',
		factor: 1
	},
	{
		id: 'watch-crossbow',
		label: 'Vigía de ballesteros',
		description: 'Los ballesteros reciben un 50% extra del alcance de la vigilancia.',
		source: 'watchtower',
		targets: { defIds: ['crossbow'] },
		stat: 'rangeAdd',
		factor: 0.5
	},
	{
		id: 'sanctuary',
		label: 'Bendición del santuario',
		description: 'Las unidades de las barracas cercanas reciben armadura extra.',
		source: 'sanctuary',
		targets: { families: ['units'] },
		stat: 'unitArmor',
		factor: 1
	},
	{
		id: 'mill',
		label: 'Molino',
		description: 'Las minas cercanas producen más oro.',
		source: 'mill',
		targets: { defIds: ['goldmine'] },
		stat: 'incomePct',
		factor: 1
	}
];

export const BUFF_CAPS: Record<BuffStat, number> = {
	damagePct: 0.4,
	rangeAdd: 1.2,
	ratePct: 0.3,
	unitArmor: 0.3,
	incomePct: 0.6
};

/** Sinergia de combate (no es un aura): los enemigos ralentizados o congelados reciben más daño de área. */
export const SLOWED_SPLASH_BONUS = 0.25;
/** Armadura máxima total que puede tener una unidad. */
export const MAX_UNIT_ARMOR = 0.7;

export const COMBAT_SYNERGIES = [
	{ id: 'ice-cannon', label: 'Hielo + Cañón', description: `Los enemigos ralentizados o congelados reciben +${SLOWED_SPLASH_BONUS * 100}% de daño de área.` },
	{ id: 'weaken-physical', label: 'Debilitar + Físico', description: 'Campanas y trampas reducen la armadura: flechas, virotes, cañones y unidades golpean más fuerte.' }
];
