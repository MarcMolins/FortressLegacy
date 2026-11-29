import { getUpgrade, UPGRADES, type UpgradeNode } from '$lib/data/upgrades';
import { NO_MODIFIERS, type SimModifiers } from '../engine/modifiers';
import type { SaveData } from '../persistence/save';

export function upgradeRank(save: SaveData, id: string): number {
	const node = getUpgrade(id);
	if (!node) return 0;
	return Math.max(0, Math.min(node.maxRank, save.upgrades[id] ?? 0));
}

export type BuyCheck = { ok: true; essence: number; medals: number } | { ok: false; reason: string };

/** Comprueba si se puede comprar el siguiente rango (coste fijo y visible, sin azar). */
export function canBuyUpgrade(save: SaveData, id: string): BuyCheck {
	const node = getUpgrade(id);
	if (!node) return { ok: false, reason: 'Mejora desconocida.' };
	const rank = upgradeRank(save, id);
	if (rank >= node.maxRank) return { ok: false, reason: 'Rango máximo alcanzado.' };
	if (node.requires && upgradeRank(save, node.requires.id) < node.requires.rank) {
		const req = getUpgrade(node.requires.id)!;
		return { ok: false, reason: `Requiere ${req.name} ${node.requires.rank}.` };
	}
	const essence = node.cost[rank];
	const medals = node.medals ?? 0;
	if (save.essence < essence) return { ok: false, reason: `Necesitas ${essence} de esencia.` };
	if (save.medals < medals) return { ok: false, reason: `Necesitas ${medals} medallas.` };
	return { ok: true, essence, medals };
}

export function buyUpgrade(save: SaveData, id: string): boolean {
	const check = canBuyUpgrade(save, id);
	if (!check.ok) return false;
	save.essence -= check.essence;
	save.medals -= check.medals;
	save.upgrades[id] = upgradeRank(save, id) + 1;
	return true;
}

/** Recursos invertidos en el árbol. */
export function spentOnUpgrades(save: SaveData): { essence: number; medals: number } {
	let essence = 0;
	let medals = 0;
	for (const node of UPGRADES) {
		const r = upgradeRank(save, node.id);
		essence += node.cost.slice(0, r).reduce((a, b) => a + b, 0);
		medals += (node.medals ?? 0) * r;
	}
	return { essence, medals };
}

/** Reinicia el árbol devolviendo el 100% de lo invertido. */
export function resetUpgrades(save: SaveData): { essence: number; medals: number } {
	const refund = spentOnUpgrades(save);
	save.essence += refund.essence;
	save.medals += refund.medals;
	save.upgrades = {};
	return refund;
}

function total(save: SaveData, effect: UpgradeNode['effect']): number {
	return UPGRADES.filter((u) => u.effect === effect).reduce((s, u) => s + u.perRank * upgradeRank(save, u.id), 0);
}

/** Traduce el árbol a modificadores de la simulación. */
export function modifiersFromSave(save: SaveData): SimModifiers {
	return {
		...NO_MODIFIERS,
		startGold: Math.round(total(save, 'startGold')),
		fortressHp: Math.round(total(save, 'fortressHp')),
		fortressRegen: Math.round(total(save, 'fortressRegen')),
		damageMul: 1 + total(save, 'damagePct'),
		rangeBonus: total(save, 'rangeBonus'),
		buildingHpMul: 1 + total(save, 'buildingHpPct'),
		controlMul: 1 + total(save, 'controlPct'),
		unitHpMul: 1 + total(save, 'unitHpPct'),
		unitDamageMul: 1 + total(save, 'unitDamagePct'),
		killGoldMul: 1 + total(save, 'killGoldPct'),
		incomeMul: 1 + total(save, 'incomePct'),
		sellRefundBonus: total(save, 'sellRefund'),
		repairDiscount: total(save, 'repairDiscount'),
		heroHpMul: 1 + total(save, 'heroHpPct'),
		heroDamageMul: 1 + total(save, 'heroDamagePct'),
		heroCooldownMul: 1 - total(save, 'heroCooldownPct')
	};
}

/** Modificadores con el árbol completo (herramientas de balance). */
export function maxedModifiers(): SimModifiers {
	const save = { upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, u.maxRank])) } as unknown as SaveData;
	return modifiersFromSave(save);
}
