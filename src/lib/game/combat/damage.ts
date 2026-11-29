import type { DamageType, EnemyDef } from '../types';

/**
 * Daño final tras armadura y resistencias.
 * - Físico: reducido por armadura (menos el debilitamiento), que la perforación ignora parcialmente.
 * - Mágico: reducido por resistencia mágica.
 * - Fuego: ignora la armadura.
 * Siempre inflige al menos 1 punto (salvo cantidades fraccionarias de daño continuo).
 */
export function computeDamage(enemy: EnemyDef, amount: number, type: DamageType, armorPierce = 0, weaken = 0): number {
	let mitigation = 0;
	if (type === 'physical') {
		const armor = Math.max(0, enemy.armor - weaken);
		mitigation = armor * (1 - Math.min(1, Math.max(0, armorPierce)));
	} else if (type === 'magic') mitigation = enemy.magicResist;
	const out = amount * (1 - mitigation);
	return amount >= 1 ? Math.max(1, out) : out;
}
