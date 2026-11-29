/**
 * Árbol de mejoras permanentes (Fase 6).
 *
 * Reglas de diseño:
 * - Todo se compra con recursos ganados jugando (esencia; las mejoras de élite, además, con medallas).
 * - Costes fijos y visibles. Sin azar, sin tiempos de espera.
 * - Reiniciar el árbol es gratis y devuelve todo: experimentar nunca castiga.
 * - La campaña se puede completar sin ninguna mejora (lo verifican los bots); las mejoras
 *   facilitan las estrellas y los objetivos secundarios, no son un muro.
 * - Completar la campaña da algo más de esencia de la que cuesta el árbol entero: no hay que repetir niveles.
 */

export type UpgradeEffect =
	| 'fortressHp'
	| 'fortressRegen'
	| 'buildingHpPct'
	| 'damagePct'
	| 'rangeBonus'
	| 'controlPct'
	| 'unitHpPct'
	| 'unitDamagePct'
	| 'startGold'
	| 'killGoldPct'
	| 'incomePct'
	| 'sellRefund'
	| 'repairDiscount'
	| 'heroHpPct'
	| 'heroDamagePct'
	| 'heroCooldownPct';

export interface UpgradeNode {
	id: string;
	branch: BranchId;
	name: string;
	/** Descripción con `{v}` sustituido por el valor total del rango. */
	description: string;
	effect: UpgradeEffect;
	/** Valor que aporta cada rango. */
	perRank: number;
	maxRank: number;
	/** Coste en esencia del rango r (1-based) = cost[r-1]. */
	cost: number[];
	/** Medallas por rango (mejoras de élite). */
	medals?: number;
	/** Requisito: otro nodo con al menos ese rango. */
	requires?: { id: string; rank: number };
	/** Formato del valor para la interfaz. */
	format: 'int' | 'pct' | 'tiles';
}

export type BranchId = 'fortress' | 'offense' | 'control' | 'economy' | 'heroes';

export interface Branch {
	id: BranchId;
	name: string;
	description: string;
	color: string;
}

export const BRANCHES: Branch[] = [
	{ id: 'fortress', name: 'Fortaleza', description: 'Murallas, mampostería y reparaciones.', color: '#c9b48a' },
	{ id: 'offense', name: 'Ofensiva', description: 'Daño y alcance de todas las torres.', color: '#e07a4f' },
	{ id: 'control', name: 'Control y tropas', description: 'Hielo, cepos y soldados.', color: '#7fb7d9' },
	{ id: 'economy', name: 'Economía', description: 'Oro inicial, botín e ingresos.', color: '#e8c25a' },
	{ id: 'heroes', name: 'Héroes', description: 'Vida, daño y habilidades de tu héroe.', color: '#b58fe0' }
];

const ramp = (base: number, n: number, step = base) => Array.from({ length: n }, (_, i) => base + step * i);

export const UPGRADES: UpgradeNode[] = [
	// Fortaleza
	{ id: 'walls', branch: 'fortress', name: 'Murallas', description: '+{v} de vida de la fortaleza.', effect: 'fortressHp', perRank: 2, maxRank: 5, cost: ramp(10, 5), format: 'int' },
	{ id: 'masonry', branch: 'fortress', name: 'Mampostería', description: '+{v} de vida de todas las estructuras.', effect: 'buildingHpPct', perRank: 0.08, maxRank: 4, cost: ramp(20, 4), requires: { id: 'walls', rank: 2 }, format: 'pct' },
	{ id: 'masons', branch: 'fortress', name: 'Canteros', description: 'Reparar estructuras cuesta un {v} menos.', effect: 'repairDiscount', perRank: 0.15, maxRank: 3, cost: ramp(25, 3), requires: { id: 'masonry', rank: 2 }, format: 'pct' },
	{ id: 'restoration', branch: 'fortress', name: 'Restauración', description: 'La fortaleza recupera {v} de vida al superar cada oleada.', effect: 'fortressRegen', perRank: 1, maxRank: 2, cost: [75, 125], medals: 4, requires: { id: 'masons', rank: 3 }, format: 'int' },

	// Ofensiva
	{ id: 'marksmanship', branch: 'offense', name: 'Puntería', description: '+{v} de daño de torres y tropas.', effect: 'damagePct', perRank: 0.03, maxRank: 5, cost: ramp(15, 5), format: 'pct' },
	{ id: 'lookouts', branch: 'offense', name: 'Vigías', description: '+{v} casillas de alcance de las torres ofensivas.', effect: 'rangeBonus', perRank: 0.1, maxRank: 3, cost: ramp(30, 3), requires: { id: 'marksmanship', rank: 2 }, format: 'tiles' },
	{ id: 'mastery', branch: 'offense', name: 'Maestría de armas', description: '+{v} de daño adicional (élite).', effect: 'damagePct', perRank: 0.04, maxRank: 2, cost: [100, 150], medals: 5, requires: { id: 'lookouts', rank: 3 }, format: 'pct' },

	// Control y tropas
	{ id: 'frost', branch: 'control', name: 'Escarcha', description: 'Ralentizaciones, congelaciones y cepos duran un {v} más.', effect: 'controlPct', perRank: 0.08, maxRank: 4, cost: ramp(15, 4), format: 'pct' },
	{ id: 'drill', branch: 'control', name: 'Instrucción', description: '+{v} de vida de las tropas.', effect: 'unitHpPct', perRank: 0.08, maxRank: 4, cost: ramp(15, 4), format: 'pct' },
	{ id: 'steel', branch: 'control', name: 'Acero templado', description: '+{v} de daño de las tropas.', effect: 'unitDamagePct', perRank: 0.06, maxRank: 4, cost: ramp(20, 4), requires: { id: 'drill', rank: 2 }, format: 'pct' },
	{ id: 'permafrost', branch: 'control', name: 'Permafrost', description: 'Control un {v} más duradero (élite).', effect: 'controlPct', perRank: 0.1, maxRank: 2, cost: [90, 140], medals: 4, requires: { id: 'frost', rank: 4 }, format: 'pct' },

	// Economía
	{ id: 'treasury', branch: 'economy', name: 'Tesoro', description: '+{v} de oro inicial.', effect: 'startGold', perRank: 15, maxRank: 5, cost: ramp(10, 5), format: 'int' },
	{ id: 'plunder', branch: 'economy', name: 'Botín', description: '+{v} de oro por enemigo abatido.', effect: 'killGoldPct', perRank: 0.05, maxRank: 4, cost: ramp(20, 4), requires: { id: 'treasury', rank: 2 }, format: 'pct' },
	{ id: 'trade', branch: 'economy', name: 'Comercio', description: 'Vender devuelve un {v} más de lo invertido.', effect: 'sellRefund', perRank: 0.05, maxRank: 3, cost: ramp(15, 3), requires: { id: 'treasury', rank: 1 }, format: 'pct' },
	{ id: 'taxes', branch: 'economy', name: 'Recaudación', description: '+{v} de ingresos de minas, molinos, almacenes y bonos de oleada.', effect: 'incomePct', perRank: 0.08, maxRank: 3, cost: [75, 110, 150], medals: 3, requires: { id: 'plunder', rank: 4 }, format: 'pct' },

	// Héroes
	{ id: 'vigor', branch: 'heroes', name: 'Vigor', description: '+{v} de vida del héroe.', effect: 'heroHpPct', perRank: 0.06, maxRank: 4, cost: ramp(15, 4), format: 'pct' },
	{ id: 'fury', branch: 'heroes', name: 'Furia', description: '+{v} de daño del héroe.', effect: 'heroDamagePct', perRank: 0.06, maxRank: 4, cost: ramp(15, 4), requires: { id: 'vigor', rank: 1 }, format: 'pct' },
	{ id: 'focus', branch: 'heroes', name: 'Concentración', description: 'La habilidad del héroe se recarga un {v} más rápido.', effect: 'heroCooldownPct', perRank: 0.05, maxRank: 3, cost: [75, 110, 150], medals: 3, requires: { id: 'fury', rank: 3 }, format: 'pct' }
];

export function getUpgrade(id: string): UpgradeNode | undefined {
	return UPGRADES.find((u) => u.id === id);
}

export function formatUpgradeValue(node: UpgradeNode, rank: number): string {
	const v = node.perRank * rank;
	if (node.format === 'pct') return `${Math.round(v * 100)}%`;
	if (node.format === 'tiles') return v.toFixed(1);
	return String(Math.round(v));
}

export function describeUpgrade(node: UpgradeNode, rank: number): string {
	return node.description.replace('{v}', formatUpgradeValue(node, Math.max(1, rank)));
}

export const TOTAL_UPGRADE_ESSENCE = UPGRADES.reduce((s, u) => s + u.cost.slice(0, u.maxRank).reduce((a, b) => a + b, 0), 0);
export const TOTAL_UPGRADE_MEDALS = UPGRADES.reduce((s, u) => s + (u.medals ?? 0) * u.maxRank, 0);
