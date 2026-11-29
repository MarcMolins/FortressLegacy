import { getBuildingDef } from '$lib/data/buildings';
import { GameSimulation, SIM_STEP, type SimModifiers } from '../engine/simulation';
import type { LevelDef, LevelResult } from '../types';

/**
 * Jugadores automáticos para las herramientas de balance.
 * No pretenden jugar bien: sirven para comprobar que un nivel no es imposible
 * con estrategias razonables y que ninguna estrategia trivial lo gana todo.
 */
export type BotStrategy = 'idle' | 'spread' | 'mergeAll' | 'balanced' | 'mixed' | 'smart';

/** Casillas construibles ordenadas por cobertura del camino para un alcance dado. */
export function rankTiles(sim: GameSimulation, range: number) {
	const pathPts: { x: number; y: number; w: number }[] = [];
	for (const p of sim.paths) {
		const n = p.tiles.length;
		p.tiles.forEach((t, i) => pathPts.push({ x: t.x + 0.5, y: t.y + 0.5, w: 1 + (i / n) * 0.3 }));
	}
	const out: { x: number; y: number; score: number }[] = [];
	for (const row of sim.tiles)
		for (const t of row) {
			if (!t.buildable) continue;
			let score = 0;
			for (const p of pathPts) if (Math.hypot(p.x - t.x - 0.5, p.y - t.y - 0.35) <= range) score += p.w;
			if (score > 0) out.push({ x: t.x, y: t.y, score });
		}
	return out.sort((a, b) => b.score - a.score);
}

/** Estrategia variada: alterna familias disponibles y fusiona parejas. */
const MIX = ['archer', 'barracks', 'cannon', 'crossbow', 'ice', 'forge', 'archer', 'fire', 'slow', 'spearmen', 'watchtower'];
let mixCursor = 0;
function actMixed(sim: GameSimulation) {
	let merged = true;
	while (merged) {
		merged = false;
		for (const b of [...sim.buildings.values()].sort((a, c) => a.level - c.level)) {
			if (b.level >= 4) continue;
			const p = sim.mergePartners(b)[0];
			if (p) {
				sim.merge(b.id, p.id);
				merged = true;
				break;
			}
		}
	}
	const pool = MIX.filter((d) => sim.level.availableBuildings.includes(d));
	for (let guard = 0; guard < 40; guard++) {
		const defId = pool[mixCursor % pool.length];
		const def = getBuildingDef(defId);
		if (sim.gold < def.baseCost) break;
		const range = def.attack === 'support' ? 1.2 : Math.max(1.5, def.levels[0].range);
		const spot = rankTiles(sim, range).find((r) => sim.tileAt(r.x, r.y)?.buildingId == null);
		if (!spot || !sim.build(defId, spot.x, spot.y).ok) break;
		mixCursor++;
	}
}

/**
 * Bot «razonable»: cubre todas las rutas (incluidas las de vuelo), se aparta del camino
 * si hay asediadores/zapadores/arqueros, mezcla arqueros con cañones y herrerías y fusiona
 * hasta nivel 5 manteniendo cobertura. Sirve de referencia para «ningún nivel es imposible».
 */
function smartRank(sim: GameSimulation, range: number, keepAway: boolean) {
	const pts: { x: number; y: number; w: number; path: number }[] = [];
	// En niveles de jefe, la ruta del jefe (la más larga) pesa más: hay que defenderla entera.
	const longest = sim.level.boss ? sim.paths.reduce((m, p, i) => (p.length > sim.paths[m].length ? i : m), 0) : -1;
	const seen = new Set<string>();
	sim.paths.forEach((p, pi) => {
		p.tiles.forEach((t) => {
			const k = `${t.x},${t.y}`;
			// Las casillas compartidas por varias rutas cuentan una sola vez.
			if (seen.has(k)) return;
			seen.add(k);
			pts.push({ x: t.x + 0.5, y: t.y + 0.5, w: pi === longest ? 1.6 : 1, path: pi });
		});
	});
	const tmp = { x: 0, y: 0 };
	sim.flyPaths.forEach((p, pi) => {
		for (let d = 0; d < p.length; d += 1) {
			p.positionAt(d, tmp);
			pts.push({ x: tmp.x, y: tmp.y, w: 0.6, path: 100 + pi });
		}
	});
	const out: { x: number; y: number; score: number }[] = [];
	for (const row of sim.tiles)
		for (const t of row) {
			if (!t.buildable) continue;
			let score = 0;
			let nearest = Infinity;
			const covered = new Set<number>();
			for (const p of pts) {
				const d = Math.hypot(p.x - t.x - 0.5, p.y - t.y - 0.35);
				if (p.path < 100) nearest = Math.min(nearest, d);
				if (d <= range) {
					score += p.w;
					covered.add(p.path);
				}
			}
			score *= 1 + 0.25 * (covered.size - 1);
			if (keepAway && nearest < 1.45) score *= 0.35;
			if (score > 0) out.push({ x: t.x, y: t.y, score });
		}
	return out.sort((a, b) => b.score - a.score);
}

let smartCache: { sim: GameSimulation; archer: ReturnType<typeof smartRank>; support: ReturnType<typeof smartRank> } | null = null;
function actSmart(sim: GameSimulation) {
	const enemies = new Set(sim.level.waves.flatMap((w) => w.groups.map((g) => g.enemy)));
	const keepAway = ['siege', 'bomber', 'bowman', 'ashDestroyer', 'abyssDragon', 'fallenKing', 'frostTitan', 'frontierLord'].some((e) => enemies.has(e));
	if (!smartCache || smartCache.sim !== sim)
		smartCache = { sim, archer: smartRank(sim, 2.8, keepAway), support: smartRank(sim, 1.2, keepAway) };
	const avail = (id: string) => sim.level.availableBuildings.includes(id);
	// Fusiones: hasta nivel 5, manteniendo al menos 2 torres por ruta.
	const minTowers = sim.paths.length * 2 + 1;
	let merged = true;
	while (merged) {
		merged = false;
		const list = [...sim.buildings.values()].filter((b) => getBuildingDef(b.defId).attack !== 'support').sort((a, b) => a.level - b.level);
		for (const b of list) {
			if (b.level >= 5) continue;
			if (b.level >= 2 && sim.buildings.size <= minTowers) continue;
			const p = sim.mergePartners(b)[0];
			if (p) {
				sim.merge(b.id, p.id);
				merged = true;
				break;
			}
		}
	}
	const armored = ['tank', 'brute', 'siege'].some((e) => enemies.has(e));
	const towers = [...sim.buildings.values()];
	const count = (id: string) => towers.filter((b) => b.defId === id).length;
	for (let guard = 0; guard < 30; guard++) {
		let defId = 'archer';
		if (avail('cannon') && armored && count('cannon') * 3 < count('archer')) defId = 'cannon';
		else if (avail('forge') && count('forge') * 6 < towers.length - 2) defId = 'forge';
		else if (avail('ice') && count('ice') * 6 < towers.length - 3) defId = 'ice';
		const def = getBuildingDef(defId);
		if (sim.gold < def.baseCost) break;
		const ranked = def.attack === 'support' ? smartCache.support : smartCache.archer;
		const spot = ranked.find((r) => sim.tileAt(r.x, r.y)?.buildingId == null);
		if (!spot || !sim.build(defId, spot.x, spot.y).ok) break;
		towers.push(sim.buildingAt(spot.x, spot.y)!);
	}
	// Reparar lo dañado si sobra oro.
	for (const b of sim.buildings.values()) if (b.hp < b.maxHp * 0.5 && sim.gold > sim.repairCostOf(b) + 60) sim.repair(b.id);
}

function act(sim: GameSimulation, strategy: BotStrategy, ranked: ReturnType<typeof rankTiles>) {
	if (strategy === 'idle') return;
	if (strategy === 'smart') return actSmart(sim);
	if (strategy === 'mixed') return actMixed(sim);
	const archerCost = getBuildingDef('archer').baseCost;
	const wantMerge = strategy === 'mergeAll' || strategy === 'balanced';
	// Fusiona primero (gratis) si la estrategia lo pide.
	if (wantMerge) {
		let merged = true;
		while (merged) {
			merged = false;
			const list = [...sim.buildings.values()].filter((b) => b.defId === 'archer').sort((a, b) => a.level - b.level);
			for (const b of list) {
				const partners = sim.mergePartners(b);
				// 'balanced' no fusiona más allá de nivel 4 si quedan pocas torres.
				if (strategy === 'balanced' && b.level >= 3 && sim.buildings.size <= 4) continue;
				if (partners.length) {
					// Conserva la torre mejor colocada.
					const keep = [b, partners[0]].sort((x, y) => score(ranked, y) - score(ranked, x));
					sim.merge(keep[1].id, keep[0].id);
					merged = true;
					break;
				}
			}
		}
	}
	while (sim.gold >= archerCost) {
		const spot = ranked.find((r) => sim.tileAt(r.x, r.y)?.buildingId == null);
		if (!spot) break;
		if (!sim.build('archer', spot.x, spot.y).ok) break;
	}
}

function score(ranked: ReturnType<typeof rankTiles>, b: { tileX: number; tileY: number }) {
	return ranked.find((r) => r.x === b.tileX && r.y === b.tileY)?.score ?? 0;
}

/** Héroe opcional para el bot: se queda junto a la fortaleza y lanza su habilidad sobre el enemigo más avanzado. */
function heroThink(sim: GameSimulation) {
	if (!sim.hero || sim.hero.hp <= 0) return;
	let best: { x: number; y: number; d: number } | null = null;
	for (const e of sim.enemies) {
		if (e.hp <= 0) continue;
		const left = sim.pathFor(e).length - e.distance;
		if (!best || left < best.d) best = { x: e.x, y: e.y, d: left };
	}
	if (best) sim.castAbility(best.x, best.y);
}

export function runBot(
	level: LevelDef,
	strategy: BotStrategy,
	modifiers?: SimModifiers,
	maxSeconds = 1800,
	hero: { id: string; level: number } | null = null
): LevelResult {
	const sim = new GameSimulation(level, modifiers, { hero });
	const ranked = rankTiles(sim, getBuildingDef('archer').levels[0].range);
	let thinkTimer = 0;
	act(sim, strategy, ranked);
	sim.startNextWave();
	const maxSteps = Math.ceil(maxSeconds / SIM_STEP);
	for (let i = 0; i < maxSteps && !sim.isOver; i++) {
		sim.update(SIM_STEP);
		thinkTimer += SIM_STEP;
		if (thinkTimer >= 2) {
			thinkTimer = 0;
			act(sim, strategy, ranked);
			if (hero) heroThink(sim);
		}
		if (sim.phase === 'between') {
			act(sim, strategy, ranked);
			sim.startNextWave();
		}
		sim.drainEvents();
	}
	return sim.result();
}
