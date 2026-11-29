import { getBuildingDef } from '$lib/data/buildings';
import { getEnemyDef } from '$lib/data/enemies';
import { MAX_UNIT_ARMOR } from '$lib/data/synergies';
import { FORMATION } from '../buildings/placement';
import type { GameSimulation } from '../engine/simulation';
import type { Building, Enemy, Unit, UnitStats, Vec2 } from '../types';

/** Estadísticas efectivas de las unidades de una barraca (nivel + herrería + santuario). */
export function unitStats(sim: GameSimulation, b: Building): UnitStats {
	const base = getBuildingDef(b.defId).levels[b.level - 1].units!;
	return {
		...base,
		hp: Math.round(base.hp * sim.modifiers.unitHpMul),
		damage: base.damage * sim.modifiers.damageMul * sim.modifiers.unitDamageMul * (1 + b.buffs.damagePct),
		armor: Math.min(MAX_UNIT_ARMOR, base.armor + b.buffs.unitArmor)
	};
}

/** Punto donde forma la unidad: reunión en el camino o, si no hay, delante de la barraca. */
export function homeOf(b: Building, slot: number): Vec2 {
	const base = b.rally ?? { x: b.tileX + 0.5, y: b.tileY + 1.05 };
	const o = FORMATION[slot % FORMATION.length];
	return { x: base.x + o.x, y: base.y + o.y };
}

/** Ajusta el número de unidades de una barraca tras construir, fusionar o mover. */
export function syncUnits(sim: GameSimulation, b: Building, levelChanged: boolean) {
	const st = unitStats(sim, b);
	const mine = sim.units.filter((u) => u.barracksId === b.id);
	for (const u of mine) {
		if (levelChanged) {
			u.maxHp = st.hp;
			u.hp = st.hp;
			u.alive = true;
			u.respawnLeft = 0;
		}
	}
	for (let slot = mine.length; slot < st.count; slot++) {
		sim.units.push({
			id: sim.newId(),
			barracksId: b.id,
			slot,
			x: b.tileX + 0.5,
			y: b.tileY + 0.7,
			hp: st.hp,
			maxHp: st.hp,
			alive: true,
			respawnLeft: 0,
			cooldownLeft: 0,
			targetId: null,
			fresh: true,
			facing: 1,
			animTime: slot * 0.3,
			hitFlash: 0,
			attackAnim: 0,
			buffTime: 0
		});
	}
	if (mine.length > st.count) {
		const extra = new Set(mine.slice(st.count).map((u) => u.id));
		for (const e of sim.enemies) if (e.blockedBy != null && extra.has(e.blockedBy)) e.blockedBy = null;
		sim.units = sim.units.filter((u) => !extra.has(u.id));
	}
}

const ENGAGE = 1.15;
const CONTACT = 0.42;

/**
 * IA de las unidades:
 *  - Forman en el punto de reunión.
 *  - Buscan el enemigo terrestre bloqueable más cercano libre dentro de su radio y lo interceptan.
 *  - Al contacto lo bloquean (el enemigo se detiene) y combaten; si no queda enemigo libre, ayudan.
 *  - Los asaltantes no se dejan bloquear, pero se les puede golpear al pasar.
 *  - Fuera de combate se regeneran; al morir reaparecen en la barraca.
 */
export function updateUnits(sim: GameSimulation, dt: number) {
	if (sim.units.length === 0) return;
	const claims = new Map<number, number>();
	for (const u of sim.units) if (u.alive && u.targetId != null) claims.set(u.targetId, (claims.get(u.targetId) ?? 0) + 1);
	const byId = new Map<number, Enemy>();
	for (const e of sim.enemies) if (e.alive) byId.set(e.id, e);

	for (const u of sim.units) {
		const b = sim.buildings.get(u.barracksId);
		if (!b) continue;
		const st = unitStats(sim, b);
		u.maxHp = st.hp;
		if (!u.alive) {
			u.respawnLeft -= dt;
			if (u.respawnLeft <= 0) {
				u.alive = true;
				u.hp = st.hp;
				u.x = b.tileX + 0.5;
				u.y = b.tileY + 0.7;
				u.fresh = true;
			}
			continue;
		}
		u.animTime += dt;
		const home = homeOf(b, u.slot);
		const reach = ENGAGE * (st.charge ? 1.4 : 1);

		// Validar objetivo actual
		let target = u.targetId != null ? byId.get(u.targetId) : undefined;
		if (target && (Math.hypot(target.x - home.x, target.y - home.y) > reach + 0.9 || target.flying)) {
			if (target.blockedBy === u.id) target.blockedBy = null;
			target = undefined;
		}
		if (!target && u.targetId != null) {
			claims.set(u.targetId, Math.max(0, (claims.get(u.targetId) ?? 1) - 1));
			u.targetId = null;
		}

		// Buscar objetivo: primero enemigos libres, después ayudar.
		if (!target) {
			let best: Enemy | undefined;
			let bestScore = Infinity;
			for (const e of byId.values()) {
				if (e.flying) continue;
				const d = Math.hypot(e.x - home.x, e.y - home.y);
				if (d > reach) continue;
				const def = getEnemyDef(e.defId);
				const free = !def.unblockable && e.chargeTime <= 0 && e.blockedBy == null && !claims.get(e.id);
				const score = d + (free ? 0 : 2);
				if (score < bestScore) {
					bestScore = score;
					best = e;
				}
			}
			if (best) {
				target = best;
				u.targetId = best.id;
				claims.set(best.id, (claims.get(best.id) ?? 0) + 1);
			}
		}

		const speed = st.speed;
		if (target) {
			const dx = target.x - u.x;
			const dy = target.y - u.y;
			const d = Math.hypot(dx, dy);
			if (Math.abs(dx) > 0.02) u.facing = dx > 0 ? 1 : -1;
			if (d > CONTACT) {
				const s = Math.min(d - CONTACT * 0.8, speed * dt);
				u.x += (dx / d) * s;
				u.y += (dy / d) * s;
			} else {
				const def = getEnemyDef(target.defId);
				if (!def.unblockable && target.chargeTime <= 0 && !target.flying && target.blockedBy == null) target.blockedBy = u.id;
				u.cooldownLeft -= dt;
				if (u.cooldownLeft <= 0) {
					u.cooldownLeft = st.cooldown;
					let dmg = st.damage * (u.buffTime > 0 ? 1.5 : 1);
					if (st.vsLarge && def.size >= 1.2) dmg *= st.vsLarge;
					if (st.charge && u.fresh) dmg *= st.charge;
					u.fresh = false;
					u.attackAnim = 1;
					sim.damageEnemy(target, dmg, 'physical', 0, { sourceId: b.id });
					if (!target.alive) {
						u.targetId = null;
					}
				}
			}
		} else {
			u.fresh = true;
			const dx = home.x - u.x;
			const dy = home.y - u.y;
			const d = Math.hypot(dx, dy);
			if (d > 0.03) {
				const s = Math.min(d, speed * dt);
				u.x += (dx / d) * s;
				u.y += (dy / d) * s;
				if (Math.abs(dx) > 0.02) u.facing = dx > 0 ? 1 : -1;
			} else {
				u.animTime = 0;
			}
			u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.04 * dt);
		}
	}
}
