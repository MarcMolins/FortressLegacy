import type { SpawnGroup, WaveDef } from '../types';

/**
 * Constructor de oleadas determinista. Cada nivel define una receta (mezcla de enemigos,
 * enemigo destacado, nº de entradas, presión) y aquí se convierte en oleadas concretas.
 * Mismo nivel → mismas oleadas siempre.
 */
export const ENEMY_COST: Record<string, number> = {
	soldier: 1,
	runner: 1,
	tank: 4.2,
	brute: 6,
	raider: 2.4,
	bowman: 2,
	flyer: 1.8,
	healer: 3,
	summoner: 4.5,
	siege: 8,
	bomber: 2.6,
	minion: 0.4
};

const INTERVAL: Record<string, number> = {
	soldier: 0.9,
	runner: 0.6,
	tank: 2.2,
	brute: 2.6,
	raider: 0.8,
	bowman: 1.3,
	flyer: 1,
	healer: 3,
	summoner: 4.5,
	siege: 5,
	bomber: 1.7,
	minion: 0.5
};

export interface WaveRecipe {
	/** Número global del nivel (1..100). */
	level: number;
	count: number;
	mix: Record<string, number>;
	/** Enemigo que protagoniza el nivel: aparece desde la oleada 2 y gana peso. */
	featured?: string;
	spawns: number;
	/** Peso de cada entrada (por longitud de ruta): las rutas cortas reciben menos grupos. */
	spawnWeights?: number[];
	pressure?: number;
	/** Jefe que aparece en la última oleada. */
	boss?: string;
}

/** Puntos de amenaza de la oleada i (0-based) del nivel L. */
export function waveBudget(level: number, i: number, count: number, pressure = 1): number {
	const base = 6 + level * 0.22;
	const growth = 1 + 0.2 * i;
	const finale = i === count - 1 ? 1.25 : 1;
	return base * growth * finale * pressure;
}

export function buildWaves(r: WaveRecipe): WaveDef[] {
	const waves: WaveDef[] = [];
	const speedUp = Math.max(0.6, 1 - r.level * 0.004);
	for (let i = 0; i < r.count; i++) {
		const budget = waveBudget(r.level, i, r.count, r.pressure);
		const weights: Record<string, number> = { ...r.mix };
		if (r.featured) {
			if (i === 0) delete weights[r.featured];
			else weights[r.featured] = (weights[r.featured] ?? 0) + i * 0.6;
		}
		// Los tipos caros entran poco a poco: en la oleada i solo hay i+2 tipos (de más barato a más caro),
		// para dar tiempo a entender cada enemigo antes de combinarlos.
		const byCost = Object.keys(weights)
			.filter((k) => weights[k] > 0)
			.sort((a, b) => ENEMY_COST[a] - ENEMY_COST[b]);
		const allowed = new Set(byCost.slice(0, i + 2));
		if (r.featured && i > 0) allowed.add(r.featured);
		const keys = byCost.filter((k) => allowed.has(k));
		const total = keys.reduce((s, k) => s + weights[k], 0) || 1;
		const groups: SpawnGroup[] = [];
		let delay = 0;
		const sw = r.spawnWeights ?? Array(r.spawns).fill(1);
		const assigned = Array(r.spawns).fill(0);
		keys.forEach((enemy, k) => {
			const share = weights[enemy] / total;
			const count = Math.max(1, Math.round((budget * share) / ENEMY_COST[enemy]));
			// Reparto ponderado y determinista entre entradas (rotando el desempate por oleada).
			let spawn = 0;
			if (r.spawns > 1) {
				let bestScore = Infinity;
				for (let o = 0; o < r.spawns; o++) {
					const sIdx = (o + i + k) % r.spawns;
					const score = (assigned[sIdx] + 1) / sw[sIdx];
					if (score < bestScore - 1e-9) {
						bestScore = score;
						spawn = sIdx;
					}
				}
				assigned[spawn]++;
			}
			groups.push({ enemy, count, interval: +(INTERVAL[enemy] * speedUp).toFixed(2), delay: +delay.toFixed(1), spawn });
			delay += Math.min(8, count * INTERVAL[enemy] * speedUp * 0.45) + 1;
		});
		// El jefe siempre entra por la ruta más larga.
		const longest = sw.indexOf(Math.max(...sw));
		if (r.boss && i === r.count - 1) groups.push({ enemy: r.boss, count: 1, interval: 1, delay: +(delay + 4).toFixed(1), spawn: Math.max(0, longest) });
		waves.push({ groups, clearBonus: i === r.count - 1 ? 0 : Math.round(20 + r.level * 0.6 + i * 5) });
	}
	return waves;
}
