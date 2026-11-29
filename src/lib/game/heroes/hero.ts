import { getEnemyDef } from '$lib/data/enemies';
import { getHeroDef, heroPowerMul, heroStatMul } from '$lib/data/heroes';
import { applyBurn, applyFreeze, applySlow, applyVuln, applyWeaken } from '../combat/status';
import type { GameSimulation } from '../engine/simulation';
import type { Enemy, Hero, HeroDef, Vec2 } from '../types';

/** Segundos que tarda en reaparecer un héroe caído. */
export const HERO_RESPAWN = 12;

export interface DelayedEffect {
	kind: 'rain' | 'meteor';
	x: number;
	y: number;
	radius: number;
	/** Tiempo hasta el siguiente impacto. */
	wait: number;
	ticks: number;
	interval: number;
	damage: number;
	burn?: { dps: number; duration: number };
}

export function createHero(sim: GameSimulation, defId: string, level: number): Hero {
	const def = getHeroDef(defId);
	const spot = heroHome(sim);
	const hp = Math.round(def.stats.hp * heroStatMul(level) * sim.modifiers.heroHpMul);
	return {
		id: sim.newId(),
		defId,
		level,
		x: spot.x,
		y: spot.y,
		targetX: spot.x,
		targetY: spot.y,
		hp,
		maxHp: hp,
		alive: true,
		respawnLeft: 0,
		attackCooldown: 0,
		abilityCooldown: 0,
		blocking: [],
		shieldTime: 0,
		dash: null,
		facing: -1,
		animTime: 0,
		hitFlash: 0,
		attackAnim: 0,
		castAnim: 0,
		kills: 0,
		shots: 0
	};
}

/** Punto de aparición: delante de la fortaleza, sobre el camino. */
export function heroHome(sim: GameSimulation): Vec2 {
	const path = sim.paths[0];
	const p = path.positionAt(Math.max(0, path.length - 1.6), { x: 0, y: 0 });
	return { x: p.x, y: p.y };
}

export function heroDamage(sim: GameSimulation, h: Hero): number {
	const def = getHeroDef(h.defId);
	return def.stats.damage * heroStatMul(h.level) * sim.modifiers.heroDamageMul * (isLastStand(h) ? 1.5 : 1);
}

function isLastStand(h: Hero) {
	return h.defId === 'arkhon' && h.shieldTime > 0;
}

function blockCap(h: Hero, def: HeroDef): number {
	if (!def.stats.melee) return 0;
	return def.stats.block + (h.defId === 'aldric' && h.shieldTime > 0 ? 2 : 0);
}

export function releaseHeroBlocks(sim: GameSimulation, h: Hero) {
	for (const e of sim.enemies) if (e.blockedBy === h.id) e.blockedBy = null;
	h.blocking = [];
}

export function damageHero(sim: GameSimulation, h: Hero, amount: number) {
	if (!h.alive) return;
	const def = getHeroDef(h.defId);
	let a = amount * (1 - def.stats.armor);
	if (h.defId === 'aldric' && h.shieldTime > 0) a *= 0.3;
	if (isLastStand(h)) a *= 0.6;
	h.hp -= a;
	h.hitFlash = 1;
	if (h.hp <= 0) {
		h.hp = 0;
		h.alive = false;
		h.respawnLeft = HERO_RESPAWN;
		h.dash = null;
		releaseHeroBlocks(sim, h);
		sim.events.push({ type: 'heroDeath', x: h.x, y: h.y });
	}
}

/** Distancia de un punto a un segmento. */
function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
	const dx = bx - ax;
	const dy = by - ay;
	const len2 = dx * dx + dy * dy || 1;
	const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
	return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

function enemiesInRadius(sim: GameSimulation, x: number, y: number, r: number): Enemy[] {
	const out: Enemy[] = [];
	sim.hash.query(x, y, r, (e) => {
		if (e.alive) out.push(e);
	});
	return out;
}

/**
 * IA del héroe: se mueve a donde le ordenas, bloquea si es cuerpo a cuerpo,
 * ataca automáticamente y aplica sus pasivas.
 */
export function updateHero(sim: GameSimulation, dt: number) {
	const h = sim.hero;
	if (!h) return;
	const def = getHeroDef(h.defId);
	h.hitFlash = Math.max(0, h.hitFlash - dt * 6);
	h.attackAnim = Math.max(0, h.attackAnim - dt * 4);
	h.castAnim = Math.max(0, h.castAnim - dt * 2);
	if (h.abilityCooldown > 0) h.abilityCooldown = Math.max(0, h.abilityCooldown - dt);

	if (!h.alive) {
		h.respawnLeft -= dt;
		if (h.respawnLeft <= 0) {
			const home = heroHome(sim);
			h.alive = true;
			h.hp = h.maxHp;
			h.x = h.targetX = home.x;
			h.y = h.targetY = home.y;
			sim.events.push({ type: 'heroRespawn', x: h.x, y: h.y });
		}
		return;
	}
	if (h.shieldTime > 0) h.shieldTime = Math.max(0, h.shieldTime - dt);

	// Embestida en curso
	if (h.dash) {
		h.dash.t = Math.min(1, h.dash.t + dt / 0.25);
		h.x = h.dash.fromX + (h.dash.toX - h.dash.fromX) * h.dash.t;
		h.y = h.dash.fromY + (h.dash.toY - h.dash.fromY) * h.dash.t;
		if (h.dash.t >= 1) {
			h.targetX = h.x;
			h.targetY = h.y;
			h.dash = null;
		}
		return;
	}

	// Pasivas continuas
	const power = heroPowerMul(h.level);
	if (def.passive.id === 'blessing') {
		const heal = 4 * power * dt;
		h.hp = Math.min(h.maxHp, h.hp + heal);
		for (const u of sim.units) if (u.alive && Math.hypot(u.x - h.x, u.y - h.y) <= 2) u.hp = Math.min(u.maxHp, u.hp + heal);
	}

	// Validar bloqueos
	h.blocking = h.blocking.filter((id) => {
		const e = sim.enemies.find((x) => x.id === id);
		return !!e && e.alive && e.blockedBy === h.id && Math.hypot(e.x - h.x, e.y - h.y) < 1.2;
	});

	// Movimiento
	const dx = h.targetX - h.x;
	const dy = h.targetY - h.y;
	const dist = Math.hypot(dx, dy);
	if (dist > 0.04) {
		if (h.blocking.length) releaseHeroBlocks(sim, h);
		const step = Math.min(dist, def.stats.speed * dt);
		h.x += (dx / dist) * step;
		h.y += (dy / dist) * step;
		if (Math.abs(dx) > 0.02) h.facing = dx > 0 ? 1 : -1;
		h.animTime += dt;
		return;
	}
	h.animTime = 0;
	if (def.passive.id === 'bulwark' && h.blocking.length === 0) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.02 * dt);

	// Bloquear (cuerpo a cuerpo)
	const cap = blockCap(h, def);
	if (cap > h.blocking.length) {
		for (const e of enemiesInRadius(sim, h.x, h.y, 0.55)) {
			if (h.blocking.length >= cap) break;
			const ed = getEnemyDef(e.defId);
			if (e.flying || ed.unblockable || e.chargeTime > 0 || e.blockedBy != null) continue;
			e.blockedBy = h.id;
			h.blocking.push(e.id);
		}
	}

	// Ataque automático
	h.attackCooldown -= dt;
	if (h.attackCooldown > 0) return;
	const target = pickTarget(sim, h, def);
	if (!target) {
		h.attackCooldown = 0;
		return;
	}
	h.attackCooldown = def.stats.cooldown;
	h.attackAnim = 1;
	h.facing = target.x >= h.x ? 1 : -1;
	h.shots++;
	let dmg = heroDamage(sim, h);
	if (def.passive.id === 'hawkEye' && h.shots % 4 === 0) dmg *= 2;
	if (def.passive.id === 'skyHunter' && target.flying) dmg *= 2;
	if (def.stats.melee) {
		sim.damageEnemy(target, dmg, def.stats.damageType, 0, { byHero: true });
		if (def.passive.id === 'cleave') {
			let extra = 0;
			for (const o of enemiesInRadius(sim, target.x, target.y, 0.8)) {
				if (o.id === target.id || o.flying || extra >= 2) continue;
				extra++;
				sim.damageEnemy(o, dmg * 0.6, 'physical', 0, { byHero: true });
			}
		}
	} else {
		sim.fireHeroProjectile(h, def, target, dmg);
	}
}

function pickTarget(sim: GameSimulation, h: Hero, def: HeroDef): Enemy | null {
	if (def.stats.melee) {
		for (const id of h.blocking) {
			const e = sim.enemies.find((x) => x.id === id);
			if (e && e.alive) return e;
		}
		let best: Enemy | null = null;
		let bd = Infinity;
		for (const e of enemiesInRadius(sim, h.x, h.y, def.stats.range + 0.3)) {
			if (e.flying) continue;
			const d = Math.hypot(e.x - h.x, e.y - h.y);
			if (d < bd) {
				bd = d;
				best = e;
			}
		}
		return best;
	}
	let best: Enemy | null = null;
	let bestScore = -Infinity;
	for (const e of enemiesInRadius(sim, h.x, h.y, def.stats.range)) {
		let score = -(sim.pathFor(e).length - e.distance);
		if (def.passive.id === 'skyHunter' && e.flying) score += 1000;
		if (score > bestScore) {
			bestScore = score;
			best = e;
		}
	}
	return best;
}

/** Efectos al impactar un proyectil del héroe. */
export function heroOnHit(sim: GameSimulation, target: Enemy) {
	const h = sim.hero;
	if (!h || !target.alive) return;
	const def = getHeroDef(h.defId);
	if (def.passive.id === 'frostTouch') applySlow(target, 0.3, 2);
	if (def.passive.id === 'hex') applyWeaken(target, 0.15, 3);
	if (def.passive.id === 'embers') applyBurn(target, 6 * heroStatMul(h.level), 2);
}

export type CastResult = { ok: true } | { ok: false; reason: string };

/** Lanza la habilidad activa hacia (x, y) (ignorado en habilidades sobre sí mismo). */
export function castAbility(sim: GameSimulation, x: number, y: number): CastResult {
	const h = sim.hero;
	if (!h) return { ok: false, reason: 'No hay héroe en esta partida.' };
	if (!h.alive) return { ok: false, reason: `${getHeroDef(h.defId).name} está recuperándose.` };
	if (h.abilityCooldown > 0) return { ok: false, reason: `Habilidad en enfriamiento (${Math.ceil(h.abilityCooldown)} s).` };
	if (sim.isOver) return { ok: false, reason: 'La partida ha terminado.' };
	const def = getHeroDef(h.defId);
	const a = def.active;
	const power = heroPowerMul(h.level);
	const dmg = heroDamage(sim, h);
	// Limitar el punto objetivo al alcance de la habilidad.
	let tx = x;
	let ty = y;
	if (a.targeted !== 'self') {
		const d = Math.hypot(x - h.x, y - h.y) || 1;
		if (a.targeted === 'line') {
			const len = a.id === 'piercingShot' ? a.range : Math.min(a.range, d);
			tx = h.x + ((x - h.x) / d) * len;
			ty = h.y + ((y - h.y) / d) * len;
		} else if (d > a.range) {
			tx = h.x + ((x - h.x) / d) * a.range;
			ty = h.y + ((y - h.y) / d) * a.range;
		}
	}
	sim.rebuildHash();
	switch (a.id) {
		case 'royalShield': {
			h.shieldTime = 6;
			const cap = blockCap(h, def);
			releaseHeroBlocks(sim, h);
			for (const e of enemiesInRadius(sim, h.x, h.y, a.radius)) {
				if (h.blocking.length >= cap) break;
				if (e.flying || getEnemyDef(e.defId).unblockable) continue;
				sim.releaseBlock(e);
				e.blockedBy = h.id;
				h.blocking.push(e.id);
			}
			break;
		}
		case 'arrowRain':
			sim.delayed.push({ kind: 'rain', x: tx, y: ty, radius: a.radius, wait: 0.05, ticks: 8, interval: 0.25, damage: dmg * 0.8 * power });
			break;
		case 'emergencyRepair':
			for (const b of sim.buildings.values()) {
				if (Math.hypot(b.tileX + 0.5 - h.x, b.tileY + 0.5 - h.y) > a.radius) continue;
				b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.5 * power);
				b.boostPct = 0.3;
				b.boostTime = 8;
			}
			break;
		case 'glacialStorm':
			for (const e of enemiesInRadius(sim, tx, ty, a.radius)) {
				applyFreeze(e, 2 * power);
				applySlow(e, 0.5, 6);
				sim.damageEnemy(e, dmg * 2 * power, 'magic', 0, { byHero: true });
			}
			break;
		case 'charge': {
			h.dash = { fromX: h.x, fromY: h.y, toX: tx, toY: ty, t: 0 };
			releaseHeroBlocks(sim, h);
			for (const e of [...sim.enemies]) {
				if (!e.alive || e.flying) continue;
				if (distToSegment(e.x, e.y, h.x, h.y, tx, ty) > a.radius) continue;
				sim.damageEnemy(e, dmg * 3 * power, 'physical', 0.3, { byHero: true });
				if (e.alive) {
					sim.releaseBlock(e);
					e.distance = Math.max(0, e.distance - 0.7);
				}
			}
			break;
		}
		case 'curse':
			for (const e of enemiesInRadius(sim, tx, ty, a.radius)) {
				applyWeaken(e, 0.4, 6);
				applyVuln(e, 0.3 * power, 6);
			}
			break;
		case 'piercingShot':
			for (const e of [...sim.enemies]) {
				if (!e.alive) continue;
				if (distToSegment(e.x, e.y - (e.flying ? 0.75 : 0), h.x, h.y, tx, ty) > a.radius) continue;
				sim.damageEnemy(e, dmg * 5 * power * (e.flying ? 2 : 1), 'physical', 0.5, { byHero: true });
			}
			break;
		case 'meteor':
			sim.delayed.push({ kind: 'meteor', x: tx, y: ty, radius: a.radius, wait: 0.8, ticks: 1, interval: 0, damage: dmg * 6 * power, burn: { dps: 12 * power, duration: 3 } });
			break;
		case 'restoringLight':
			for (const u of sim.units) if (u.alive && Math.hypot(u.x - h.x, u.y - h.y) <= a.radius) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.6);
			h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.6);
			for (const b of sim.buildings.values()) if (Math.hypot(b.tileX + 0.5 - h.x, b.tileY + 0.5 - h.y) <= a.radius) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.25 * power);
			sim.fortressHp = Math.min(sim.fortressMaxHp, sim.fortressHp + 2);
			break;
		case 'lastStand':
			h.shieldTime = 8;
			for (const u of sim.units) if (u.alive && Math.hypot(u.x - h.x, u.y - h.y) <= a.radius) u.buffTime = 8;
			sim.fortressShield = 4;
			break;
	}
	h.abilityCooldown = a.cooldown * sim.modifiers.heroCooldownMul;
	h.castAnim = 1;
	sim.stats.abilitiesUsed++;
	const self = a.targeted === 'self';
	sim.events.push({
		type: 'ability',
		ability: a.id,
		x: self ? h.x : a.targeted === 'line' ? h.x : tx,
		y: self ? h.y : a.targeted === 'line' ? h.y : ty,
		radius: a.radius,
		x2: a.targeted === 'line' ? tx : undefined,
		y2: a.targeted === 'line' ? ty : undefined
	});
	return { ok: true };
}

/** Efectos diferidos (lluvia de flechas, meteoro). */
export function updateDelayed(sim: GameSimulation, dt: number) {
	if (!sim.delayed.length) return;
	for (const d of sim.delayed) {
		d.wait -= dt;
		while (d.wait <= 0 && d.ticks > 0) {
			d.ticks--;
			d.wait += d.interval || 1;
			for (const e of enemiesInRadius(sim, d.x, d.y, d.radius)) {
				if (d.kind === 'meteor') {
					sim.damageEnemy(e, d.damage, 'fire', 0, { byHero: true, splash: true });
					if (e.alive && d.burn) applyBurn(e, d.burn.dps, d.burn.duration);
				} else sim.damageEnemy(e, d.damage, 'physical', 0, { byHero: true, silent: true });
			}
			if (d.kind === 'meteor') sim.events.push({ type: 'explosion', x: d.x, y: d.y, radius: d.radius, kind: 'bomb' });
		}
	}
	sim.delayed = sim.delayed.filter((d) => d.ticks > 0);
}
