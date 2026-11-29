import type { BuildingDef } from '../types';

/** Proporción del valor invertido que se devuelve al vender. */
export const SELL_REFUND = 0.6;
/** Recargo por mejorar directamente en lugar de construir otra y fusionar (no ocupa casilla). */
export const UPGRADE_PREMIUM = 1.25;

/** Valor teórico de una estructura de nivel n: equivale a 2^(n-1) estructuras de nivel 1. */
export function buildingValue(def: BuildingDef, level: number): number {
	return def.baseCost * Math.pow(2, level - 1);
}

export function sellRefund(invested: number, bonus = 0): number {
	return Math.floor(invested * (SELL_REFUND + bonus));
}

/** Mejorar de n a n+1 cuesta lo mismo que la estructura gemela (valor de nivel n) con recargo. */
export function upgradeCost(def: BuildingDef, level: number): number {
	return Math.round((buildingValue(def, level) * UPGRADE_PREMIUM) / 5) * 5;
}

/** Reparar cuesta un 35% del valor proporcional a la vida perdida. */
export function repairCost(def: BuildingDef, level: number, hp: number, maxHp: number): number {
	if (hp >= maxHp) return 0;
	return Math.max(1, Math.ceil(((maxHp - hp) / maxHp) * buildingValue(def, level) * 0.35));
}
