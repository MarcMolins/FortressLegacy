/** Modificadores permanentes (árbol de mejoras). Todos neutros en NO_MODIFIERS. */
export interface SimModifiers {
	startGold: number;
	fortressHp: number;
	/** Vida de la fortaleza recuperada al superar cada oleada. */
	fortressRegen: number;
	/** Daño de torres, tropas y quemaduras. */
	damageMul: number;
	rangeBonus: number;
	buildingHpMul: number;
	/** Duración de ralentizaciones, congelaciones e inmovilizaciones de estructuras. */
	controlMul: number;
	unitHpMul: number;
	unitDamageMul: number;
	killGoldMul: number;
	/** Ingresos por oleada (económicas) y bono por superar oleada. */
	incomeMul: number;
	sellRefundBonus: number;
	repairDiscount: number;
	heroHpMul: number;
	heroDamageMul: number;
	heroCooldownMul: number;
}

export const NO_MODIFIERS: SimModifiers = {
	startGold: 0,
	fortressHp: 0,
	fortressRegen: 0,
	damageMul: 1,
	rangeBonus: 0,
	buildingHpMul: 1,
	controlMul: 1,
	unitHpMul: 1,
	unitDamageMul: 1,
	killGoldMul: 1,
	incomeMul: 1,
	sellRefundBonus: 0,
	repairDiscount: 0,
	heroHpMul: 1,
	heroDamageMul: 1,
	heroCooldownMul: 1
};
