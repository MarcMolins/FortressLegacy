import { getEnemyDef } from '$lib/data/enemies';
import { statusSpeed, tickStatus } from '../combat/status';
import { updateBoss } from './boss';
import type { GameSimulation } from '../engine/simulation';
import type { Building, Enemy, Unit } from '../types';

/**
 * IA de los enemigos. Sencilla pero con comportamientos distintos:
 *  - Caminantes: siguen el camino; si una unidad los bloquea, combaten.
 *  - Voladores: línea recta a la fortaleza, ignoran unidades y trampas.
 *  - Arqueros: disparan a unidades y estructuras cercanas mientras avanzan.
 *  - Sanadores: curan a los aliados cercanos periódicamente.
 *  - Invocadores: levantan esqueletos.
 *  - Asediadores: se detienen a derribar estructuras junto al camino.
 *  - Zapadores: se lanzan contra estructuras o unidades y explotan.
 */
export function updateEnemies(sim: GameSimulation, dt: number) {
	const unitsById = new Map<number, Unit>();
	for (const u of sim.units) unitsById.set(u.id, u);

	for (const e of sim.enemies) {
		if (!e.alive) continue;
		const def = getEnemyDef(e.defId);
		e.animTime += dt;

		// Daño continuo (quemadura)
		const burn = tickStatus(e, dt);
		if (burn > 0) {
			sim.damageEnemy(e, burn, 'fire', 0, { silent: true });
			if (!e.alive) continue;
		}

		// Jefes: fases y habilidades.
		if (def.boss && updateBoss(sim, e, def, dt)) continue;
		if (!e.alive) continue;

		// Mecha encendida: el zapador se detiene y explota.
		if (e.fuse > 0) {
			e.fuse -= dt;
			if (e.fuse <= 0) {
				sim.explode(e, 1, true);
				e.alive = false;
				sim.releaseBlock(e);
			}
			continue;
		}

		// Validar bloqueo (unidad o héroe)
		const hero = sim.hero;
		const byHero = e.blockedBy != null && hero != null && e.blockedBy === hero.id;
		if (byHero) {
			if (!hero!.alive || !hero!.blocking.includes(e.id)) e.blockedBy = null;
		} else if (e.blockedBy != null) {
			const u = unitsById.get(e.blockedBy);
			if (!u || !u.alive || u.targetId !== e.id) e.blockedBy = null;
		}
		const stunned = e.freezeTime > 0;

		// Habilidades especiales
		if (!stunned) {
			if (def.heal) {
				e.specialTimer -= dt;
				if (e.specialTimer <= 0) {
					e.specialTimer = def.heal.cooldown;
					let healed = false;
					sim.hash.query(e.x, e.y, def.heal.radius, (o) => {
						if (o.alive && o.hp < o.maxHp) {
							o.hp = Math.min(o.maxHp, o.hp + o.maxHp * def.heal!.pct);
							healed = true;
						}
					});
					if (healed) {
						e.attackAnim = 1;
						sim.events.push({ type: 'heal', x: e.x, y: e.y, radius: def.heal.radius, target: 'enemy' });
					}
				}
			}
			if (def.summon && e.summoned < def.summon.max) {
				e.specialTimer -= dt;
				if (e.specialTimer <= 0) {
					e.specialTimer = def.summon.cooldown;
					const n = Math.min(def.summon.count, def.summon.max - e.summoned);
					for (let k = 0; k < n; k++) sim.spawnEnemy(def.summon.enemy, e.pathIndex, Math.max(0, e.distance - 0.25 - k * 0.3));
					e.summoned += n;
					e.attackAnim = 1;
					sim.events.push({ type: 'summon', x: e.x, y: e.y });
				}
			}
			if (def.ranged && e.blockedBy == null) {
				e.attackCooldown -= dt;
				if (e.attackCooldown <= 0) {
					const t = rangedTarget(sim, e, def.ranged.range);
					if (t) {
						e.attackCooldown = def.ranged.cooldown;
						e.attackAnim = 1;
						e.facing = t.x >= e.x ? 1 : -1;
						sim.fireHostile(e, t, def.ranged.damage);
					} else e.attackCooldown = 0.2;
				}
			}
		}

		// Zapador: encender la mecha junto a estructuras o unidades.
		if (def.explode && !stunned) {
			const nearB = nearestBuilding(sim, e, 1.05);
			if (nearB || e.blockedBy != null) {
				e.fuse = def.explode.fuse;
				e.attackAnim = 1;
				continue;
			}
		}

		// Asediador: fijar y atacar estructuras cercanas.
		if (def.siege && !stunned) {
			let tgt = e.siegeTarget != null ? sim.buildings.get(e.siegeTarget) : undefined;
			if (!tgt) {
				e.siegeTarget = null;
				tgt = nearestBuilding(sim, e, def.siege.range);
				if (tgt) e.siegeTarget = tgt.id;
			}
			if (tgt) {
				e.attackCooldown -= dt;
				if (e.attackCooldown <= 0) {
					e.attackCooldown = def.siege.cooldown;
					e.attackAnim = 1;
					e.facing = tgt.tileX + 0.5 >= e.x ? 1 : -1;
					sim.damageBuilding(tgt, def.siege.damage);
				}
				continue;
			}
		}

		// Combate cuerpo a cuerpo con el héroe o la unidad que lo bloquea.
		if (e.blockedBy != null && hero && e.blockedBy === hero.id) {
			e.facing = hero.x >= e.x ? 1 : -1;
			if (!stunned && def.melee > 0) {
				e.attackCooldown -= dt;
				if (e.attackCooldown <= 0) {
					e.attackCooldown = 1;
					e.attackAnim = 1;
					sim.damageHero(def.melee);
				}
			}
			continue;
		}
		if (e.blockedBy != null) {
			const u = unitsById.get(e.blockedBy)!;
			e.facing = u.x >= e.x ? 1 : -1;
			if (!stunned && def.melee > 0) {
				e.attackCooldown -= dt;
				if (e.attackCooldown <= 0) {
					e.attackCooldown = 1;
					e.attackAnim = 1;
					sim.damageUnit(u, def.melee);
				}
			}
			continue;
		}

		// Avance (embestida ×4; aura de jefe cercano acelera a sus aliados)
		const path = sim.pathFor(e);
		let speedMul = statusSpeed(e) * (e.chargeTime > 0 ? 4 : 1);
		for (const b of sim.activeBosses) {
			const aura = b !== e ? getEnemyDef(b.defId).boss?.aura : undefined;
			if (aura && Math.hypot(b.x - e.x, b.y - e.y) <= aura.radius) {
				speedMul *= aura.speedMul;
				break;
			}
		}
		e.distance += def.speed * speedMul * dt;
		if (e.distance >= path.length) {
			e.alive = false;
			sim.fortressHit(def.damage);
			if (sim.isOver) return;
			continue;
		}
		const p = path.positionAt(e.distance, { x: 0, y: 0 });
		const ox = e.flying ? 0 : (((e.id * 53) % 9) - 4) * 0.035;
		const oy = e.flying ? 0 : (((e.id * 29) % 9) - 4) * 0.03;
		const nx = p.x + ox;
		if (Math.abs(nx - e.x) > 0.001) e.facing = nx > e.x ? 1 : -1;
		e.x = nx;
		e.y = p.y + oy;
	}
}

function nearestBuilding(sim: GameSimulation, e: Enemy, range: number): Building | undefined {
	let best: Building | undefined;
	let bd = Infinity;
	for (const b of sim.buildings.values()) {
		const d = Math.hypot(b.tileX + 0.5 - e.x, b.tileY + 0.5 - e.y);
		if (d <= range && d < bd) {
			bd = d;
			best = b;
		}
	}
	return best;
}

function rangedTarget(sim: GameSimulation, e: Enemy, range: number): { kind: 'unit' | 'building' | 'hero'; id: number; x: number; y: number } | null {
	let best: { kind: 'unit' | 'building' | 'hero'; id: number; x: number; y: number } | null = null;
	let bd = Infinity;
	const h = sim.hero;
	if (h && h.alive) {
		const d = Math.hypot(h.x - e.x, h.y - e.y);
		if (d <= range) {
			bd = d;
			best = { kind: 'hero', id: h.id, x: h.x, y: h.y };
		}
	}
	for (const u of sim.units) {
		if (!u.alive) continue;
		const d = Math.hypot(u.x - e.x, u.y - e.y);
		if (d <= range && d < bd) {
			bd = d;
			best = { kind: 'unit', id: u.id, x: u.x, y: u.y };
		}
	}
	if (best) return best;
	const b = nearestBuilding(sim, e, range);
	return b ? { kind: 'building', id: b.id, x: b.tileX + 0.5, y: b.tileY + 0.3 } : null;
}
