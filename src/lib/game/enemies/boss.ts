import { getEnemyDef } from '$lib/data/enemies';
import type { GameSimulation } from '../engine/simulation';
import type { BossAbility, Enemy, EnemyDef } from '../types';

/**
 * IA de los jefes. Cada habilidad tiene su propio temporizador; las fases se abren por
 * umbrales de vida y cambian el repertorio. Todo es determinista.
 * Devuelve true si el jefe no debe moverse este paso (enterrado, etc.).
 */
export function updateBoss(sim: GameSimulation, e: Enemy, def: EnemyDef, dt: number): boolean {
	const cfg = def.boss!;
	if (e.invulnTime > 0) e.invulnTime = Math.max(0, e.invulnTime - dt);
	if (e.chargeTime > 0) {
		e.chargeTime = Math.max(0, e.chargeTime - dt);
		// Durante la embestida arrolla a las unidades del camino.
		for (const u of sim.units) if (u.alive && Math.hypot(u.x - e.x, u.y - e.y) < 0.6) sim.damageUnit(u, chargeDamage(def) * dt * 4);
	}
	if (e.flightTime > 0) {
		e.flightTime -= dt;
		if (e.flightTime <= 0) setFlying(sim, e, false);
	}
	if (e.burrowTime > 0) {
		e.burrowTime -= dt;
		if (e.burrowTime <= 0) {
			// Reaparece en otra ruta a la misma distancia de la fortaleza (o en su entrada si es más corta):
			// cambia de frente, pero nunca ataja.
			const remaining = sim.pathFor(e).length - e.distance;
			for (let k = 1; k < sim.paths.length; k++) {
				const idx = (e.pathIndex + k) % sim.paths.length;
				if (sim.paths[idx].length >= remaining) {
					e.pathIndex = idx;
					break;
				}
			}
			e.distance = sim.pathFor(e).length - remaining;
			const p = sim.pathFor(e).positionAt(e.distance, { x: 0, y: 0 });
			e.x = p.x;
			e.y = p.y;
			sim.events.push({ type: 'bossAbility', kind: 'burrow', x: e.x, y: e.y, radius: 1 });
		}
		return true;
	}

	// Cambio de fase
	const ratio = e.hp / e.maxHp;
	const phase = cfg.phases.filter((t) => ratio <= t).length;
	if (phase > e.phase) {
		e.phase = phase;
		sim.events.push({ type: 'bossPhase', defId: e.defId, phase: phase + 1, x: e.x, y: e.y });
		cfg.abilities.forEach((a, i) => {
			if (a.cooldown === 0 && a.minPhase === phase) use(sim, e, def, a);
			// Al cambiar de fase, las habilidades nuevas se usan pronto.
			if (a.minPhase === phase && a.cooldown > 0) e.abilityTimers[i] = Math.min(e.abilityTimers[i] ?? a.cooldown, 1.5);
		});
		if (e.burrowTime > 0) return true;
	}

	// Habilidades con enfriamiento
	if (e.freezeTime <= 0) {
		cfg.abilities.forEach((a, i) => {
			if (a.cooldown === 0 || e.phase < a.minPhase || (a.maxPhase != null && e.phase > a.maxPhase)) return;
			e.abilityTimers[i] = (e.abilityTimers[i] ?? a.cooldown * 0.6) - dt;
			if (e.abilityTimers[i] <= 0) {
				if (use(sim, e, def, a)) e.abilityTimers[i] = a.cooldown;
				else e.abilityTimers[i] = 0.5;
			}
		});
	}
	return false;
}

function chargeDamage(def: EnemyDef): number {
	return def.boss?.abilities.find((a) => a.kind === 'charge')?.damage ?? 30;
}

function setFlying(sim: GameSimulation, e: Enemy, flying: boolean) {
	const frac = e.distance / sim.pathFor(e).length;
	e.flying = flying;
	if (flying) sim.releaseBlock(e);
	e.distance = frac * sim.pathFor(e).length;
}

/** Ejecuta una habilidad. Devuelve false si no tenía objetivo (se reintenta pronto). */
function use(sim: GameSimulation, e: Enemy, def: EnemyDef, a: BossAbility): boolean {
	switch (a.kind) {
		case 'charge':
			if (e.flying) return false;
			sim.releaseBlock(e);
			e.chargeTime = a.duration ?? 1.2;
			break;
		case 'summon': {
			const n = a.count ?? 2;
			for (let k = 0; k < n; k++) {
				const m = sim.spawnEnemy(a.enemy ?? 'minion', e.pathIndex, Math.max(0, e.distance - 0.3 - k * 0.25));
				if (m.flying !== getEnemyDef(m.defId).flying) m.flying = getEnemyDef(m.defId).flying;
			}
			sim.events.push({ type: 'summon', x: e.x, y: e.y });
			break;
		}
		case 'freezeTowers': {
			let any = false;
			for (const b of sim.buildings.values()) {
				if (Math.hypot(b.tileX + 0.5 - e.x, b.tileY + 0.5 - e.y) > (a.radius ?? 2.5)) continue;
				b.disabledTime = Math.max(b.disabledTime, a.duration ?? 3);
				any = true;
			}
			if (!any) return false;
			break;
		}
		case 'burrow':
			sim.releaseBlock(e);
			e.burrowTime = a.duration ?? 2.5;
			break;
		case 'bombard': {
			if (e.flying) return false;
			let best: { id: number; d: number } | null = null;
			for (const b of sim.buildings.values()) {
				const d = Math.hypot(b.tileX + 0.5 - e.x, b.tileY + 0.5 - e.y);
				if (d <= (a.radius ?? 3) && (!best || d < best.d)) best = { id: b.id, d };
			}
			if (!best) return false;
			const b = sim.buildings.get(best.id)!;
			sim.events.push({ type: 'explosion', x: b.tileX + 0.5, y: b.tileY + 0.5, radius: 0.9, kind: 'fire' });
			sim.damageBuilding(b, a.damage ?? 80);
			break;
		}
		case 'shield':
			e.invulnTime = a.duration ?? 3;
			break;
		case 'heal': {
			// No puede curarse por encima del umbral de su fase actual.
			const cap = e.phase > 0 ? def.boss!.phases[e.phase - 1] : 1;
			if (e.hp >= e.maxHp * cap) return false;
			e.hp = Math.min(e.maxHp * cap, e.hp + e.maxHp * (a.pct ?? 0.05));
			sim.events.push({ type: 'heal', x: e.x, y: e.y, radius: 1.2, target: 'enemy' });
			break;
		}
		case 'stomp': {
			const r = a.radius ?? 1.6;
			let any = false;
			for (const u of sim.units) if (u.alive && Math.hypot(u.x - e.x, u.y - e.y) <= r) (sim.damageUnit(u, a.damage ?? 40), (any = true));
			const h = sim.hero;
			if (h && h.alive && Math.hypot(h.x - e.x, h.y - e.y) <= r) (sim.damageHero(a.damage ?? 40), (any = true));
			if (!any) return false;
			break;
		}
		case 'flight':
			if (e.flying) return false;
			setFlying(sim, e, true);
			e.flightTime = a.duration ?? 5;
			break;
	}
	e.attackAnim = 1;
	sim.events.push({ type: 'bossAbility', kind: a.kind, x: e.x, y: e.y, radius: a.radius ?? 1.5 });
	return true;
}
