import { getEnemyDef } from '$lib/data/enemies';
import type { GameEvent } from '../types';
import { PAL } from './sprites/pixel';

/** Efectos puramente visuales (no afectan a la simulación). Coordenadas en casillas. */
export interface Particle {
	x: number;
	y: number;
	z: number;
	vx: number;
	vy: number;
	vz: number;
	life: number;
	max: number;
	color: string;
	size: number;
}

export interface FloatText {
	x: number;
	y: number;
	text: string;
	color: string;
	life: number;
	max: number;
	big: boolean;
	/** Número de daño (más pequeño y breve). */
	small?: boolean;
}

/** Preferencias visuales del jugador (ajustes). */
export interface EffectOptions {
	showDamage: boolean;
	screenShake: boolean;
	reducedEffects: boolean;
}

export interface Corpse {
	defId: string;
	x: number;
	y: number;
	facing: 1 | -1;
	life: number;
}

export interface Ring {
	x: number;
	y: number;
	radius: number;
	life: number;
	max: number;
	color: string;
}

const MAX_PARTICLES = 600;

export class Effects {
	particles: Particle[] = [];
	texts: FloatText[] = [];
	corpses: Corpse[] = [];
	rings: Ring[] = [];
	private _shake = 0;
	castleFlash = 0;
	options: EffectOptions = { showDamage: true, screenShake: true, reducedEffects: false };

	get shake() {
		return this.options.screenShake ? this._shake : 0;
	}
	set shake(v: number) {
		this._shake = v;
	}

	burst(x: number, y: number, n: number, colors: string[], speed = 2, up = 3, size = 1, life = 0.6) {
		if (this.options.reducedEffects) n = Math.ceil(n / 3);
		for (let i = 0; i < n && this.particles.length < MAX_PARTICLES; i++) {
			const a = Math.random() * Math.PI * 2;
			const s = speed * (0.4 + Math.random() * 0.6);
			this.particles.push({
				x,
				y,
				z: 0.2,
				vx: Math.cos(a) * s,
				vy: Math.sin(a) * s * 0.6,
				vz: up * (0.5 + Math.random()),
				life: life * (0.6 + Math.random() * 0.4),
				max: life,
				color: colors[i % colors.length],
				size
			});
		}
	}

	text(x: number, y: number, text: string, color: string, big = false) {
		this.texts.push({ x, y, text, color, life: big ? 1.6 : 1, max: big ? 1.6 : 1, big });
	}

	handle(e: GameEvent) {
		switch (e.type) {
			case 'build':
				this.burst(e.x, e.y + 0.3, 14, ['#c9b48a', '#a08a62', PAL.beige], 2.2, 1.5);
				break;
			case 'merge':
			case 'upgrade':
				this.rings.push({ x: e.x, y: e.y + 0.2, radius: 1.3, life: 0.6, max: 0.6, color: PAL.gold });
				this.burst(e.x, e.y, 26, [PAL.gold, PAL.fireL, '#fff3c8'], 1.4, 5, 1, 0.9);
				this.text(e.x, e.y - 1.6, `¡Nivel ${e.level}!`, PAL.fireL, true);
				break;
			case 'sell':
				this.burst(e.x, e.y + 0.3, 12, ['#a08a62', PAL.stoneD], 2, 2);
				this.text(e.x, e.y - 1, `+${e.gold}`, PAL.gold);
				break;
			case 'hit':
				this.burst(e.x, e.y, 3, ['#d8c8b0', PAL.enemyRed], 1.5, 1.5, 1, 0.3);
				// Números de daño: solo golpes apreciables y con tope, para no ensuciar la pantalla.
				if (this.options.showDamage && e.damage >= 6 && this.texts.length < 40) {
					this.texts.push({ x: e.x + (Math.random() - 0.5) * 0.3, y: e.y - 0.2, text: String(Math.round(e.damage)), color: e.crit ? '#ffd27a' : '#f4ead2', life: 0.6, max: 0.6, big: false, small: true });
				}
				break;
			case 'explosion':
				this.rings.push({ x: e.x, y: e.y, radius: e.radius, life: 0.35, max: 0.35, color: e.kind === 'fire' ? PAL.fire : PAL.fireL });
				if (e.kind === 'fire') this.burst(e.x, e.y, 14, [PAL.fire, PAL.fireL, '#fff0b0'], 1.8, 3.5, 1, 0.6);
				else this.burst(e.x, e.y, e.kind === 'bomb' ? 34 : 18, [PAL.fire, PAL.fireL, '#5a524a', '#8a8278'], e.kind === 'bomb' ? 3.4 : 2.6, 3, 1, 0.7);
				this.shake = Math.max(this.shake, e.kind === 'bomb' ? 0.25 : e.kind === 'cannon' ? 0.08 : 0);
				break;
			case 'pulse':
				this.rings.push({ x: e.x, y: e.y + 0.2, radius: e.radius, life: 0.6, max: 0.6, color: '#9cc8d8' });
				break;
			case 'freeze':
				this.burst(e.x, e.y - 0.3, 10, ['#e8fbff', PAL.ice], 1.6, 2, 1, 0.5);
				this.text(e.x, e.y - 1.1, '¡Congelado!', '#bfe8f6');
				break;
			case 'trap':
				this.burst(e.x, e.y, 8, [PAL.steel, '#fff3c8', PAL.enemyRed], 1.6, 3, 1, 0.4);
				break;
			case 'heal':
				this.rings.push({ x: e.x, y: e.y + 0.1, radius: e.radius, life: 0.5, max: 0.5, color: e.target === 'enemy' ? '#8ad06a' : '#f4e2a0' });
				this.burst(e.x, e.y - 0.2, 6, e.target === 'enemy' ? ['#8ad06a', '#d8ffb8'] : ['#f4e2a0', '#ffffff'], 0.6, 4, 1, 0.6);
				break;
			case 'summon':
				this.rings.push({ x: e.x, y: e.y + 0.1, radius: 0.9, life: 0.5, max: 0.5, color: '#b37ad0' });
				this.burst(e.x, e.y, 14, ['#b37ad0', '#4a2f5a', '#e8e2d0'], 1.4, 2.5, 1, 0.6);
				break;
			case 'unitDeath':
				this.burst(e.x, e.y - 0.2, 10, ['#4a6f99', PAL.steel, PAL.beige], 1.8, 2.5);
				break;
			case 'structureHit':
				this.burst(e.x, e.y, 4, [PAL.stoneL, PAL.stoneD, '#a08a62'], 1.4, 2, 1, 0.4);
				break;
			case 'destroyed':
				this.burst(e.x, e.y, 36, [PAL.stoneL, PAL.stone, PAL.stoneD, PAL.woodD, '#5a524a'], 2.8, 4, 2, 0.9);
				this.rings.push({ x: e.x, y: e.y + 0.2, radius: 1, life: 0.5, max: 0.5, color: '#8a8278' });
				this.text(e.x, e.y - 1.4, '¡Destruida!', '#ff7a6a', true);
				this.shake = Math.max(this.shake, 0.18);
				break;
			case 'ability':
				this.ability(e);
				break;
			case 'heroDeath':
				this.burst(e.x, e.y - 0.3, 22, ['#f4c25a', PAL.steel, PAL.beige], 2, 3, 1, 0.8);
				this.text(e.x, e.y - 1.4, 'Héroe caído', '#ff7a6a', true);
				break;
			case 'heroRespawn':
				this.rings.push({ x: e.x, y: e.y + 0.1, radius: 1, life: 0.6, max: 0.6, color: '#f4c25a' });
				this.burst(e.x, e.y - 0.3, 16, ['#f4c25a', '#ffffff'], 1, 4, 1, 0.8);
				break;
			case 'bossSpawn': {
				const def = getEnemyDef(e.defId);
				this.text(e.x, e.y - 2, `¡${def.name}!`, '#ff9a6a', true);
				this.shake = Math.max(this.shake, 0.3);
				this.rings.push({ x: e.x, y: e.y, radius: 2, life: 1, max: 1, color: '#ff6a40' });
				break;
			}
			case 'bossPhase':
				this.text(e.x, e.y - 2.4, `Fase ${e.phase}`, '#ffb070', true);
				this.rings.push({ x: e.x, y: e.y, radius: 1.8, life: 0.8, max: 0.8, color: '#ffb070' });
				this.shake = Math.max(this.shake, 0.2);
				break;
			case 'bossAbility':
				switch (e.kind) {
					case 'stomp':
						this.rings.push({ x: e.x, y: e.y + 0.1, radius: e.radius, life: 0.5, max: 0.5, color: '#c9b48a' });
						this.burst(e.x, e.y, 20, ['#c9b48a', '#a08a62', PAL.stoneD], 2.6, 2, 1, 0.6);
						this.shake = Math.max(this.shake, 0.15);
						break;
					case 'freezeTowers':
						this.rings.push({ x: e.x, y: e.y, radius: e.radius, life: 0.9, max: 0.9, color: '#bfe8f6' });
						this.burst(e.x, e.y, 30, ['#e8fbff', PAL.ice], 3, 3, 1, 0.9);
						break;
					case 'shield':
						this.rings.push({ x: e.x, y: e.y - 0.4, radius: 1.2, life: 0.8, max: 0.8, color: PAL.gold });
						this.text(e.x, e.y - 2.2, 'Invulnerable', '#f4e2a0');
						break;
					case 'burrow':
						this.burst(e.x, e.y, 26, ['#c9955a', '#a8743f', '#e0bf8a'], 2.4, 3, 1, 0.8);
						break;
					case 'charge':
						this.text(e.x, e.y - 2, '¡Embestida!', '#ffb070');
						break;
					case 'flight':
						this.burst(e.x, e.y, 18, ['#8a8f80', '#c8c2b0'], 2.4, 3, 1, 0.6);
						break;
					case 'summon':
						break;
				}
				break;
			case 'shellBreak':
				this.burst(e.x, e.y - 0.6, 40, [PAL.steel, PAL.steelD, '#fff3c8'], 3, 4, 2, 1);
				this.text(e.x, e.y - 2.2, '¡Coraza rota!', '#fff3c8', true);
				this.shake = Math.max(this.shake, 0.2);
				break;
			case 'immune':
				this.text(e.x, e.y, 'Inmune', '#f4e2a0');
				break;
			case 'repair':
				this.burst(e.x, e.y - 0.3, 12, [PAL.gold, '#ffffff', PAL.stoneL], 1, 4, 1, 0.7);
				break;
			case 'death': {
				const def = getEnemyDef(e.defId);
				this.corpses.push({ defId: e.defId, x: e.x, y: e.y, facing: e.facing, life: 0.7 });
				this.burst(e.x, e.y - 0.2, 8 + Math.round(def.size * 4), [PAL.enemyRedD, '#5a524a', PAL.beige], 1.8, 2.5);
				this.text(e.x, e.y - 1, `+${e.reward}`, PAL.gold);
				break;
			}
			case 'leak':
				this.castleFlash = 1;
				this.shake = Math.max(this.shake, 0.22);
				this.text(e.x, e.y - 2, `-${e.damage}`, '#ff7a6a', true);
				this.burst(e.x, e.y - 0.5, 12, [PAL.stoneL, PAL.stoneD, PAL.enemyRed], 2.2, 3);
				break;
			case 'gold':
				this.text(e.x, e.y - 0.6, `+${e.amount}`, PAL.gold, true);
				this.burst(e.x, e.y, 8, [PAL.gold, PAL.fireL], 1, 4, 1, 0.7);
				break;
		}
	}

	/** Efectos visuales de las habilidades de héroe. */
	private ability(e: Extract<GameEvent, { type: 'ability' }>) {
		const ring = (color: string, life = 0.6, r = e.radius) => this.rings.push({ x: e.x, y: e.y + 0.1, radius: r, life, max: life, color });
		switch (e.ability) {
			case 'royalShield':
				ring('#9cc8f0', 0.8);
				this.burst(e.x, e.y - 0.4, 18, ['#9cc8f0', '#ffffff'], 1.2, 4, 1, 0.8);
				this.text(e.x, e.y - 1.8, 'Escudo real', '#bfe0ff', true);
				break;
			case 'arrowRain':
				ring('#e6d6ad', 2.2);
				for (let k = 0; k < 40; k++) {
					const a = Math.random() * Math.PI * 2;
					const r = Math.sqrt(Math.random()) * e.radius;
					this.particles.push({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r * 0.7, z: 2 + Math.random() * 3, vx: 0.4, vy: 0, vz: -2, life: 0.4 + Math.random() * 1.8, max: 2, color: k % 3 ? PAL.woodL : PAL.steel, size: 1 });
				}
				break;
			case 'emergencyRepair':
				ring(PAL.gold, 0.8);
				this.burst(e.x, e.y, 24, [PAL.gold, '#ffffff', PAL.stoneL], 2.4, 4, 1, 0.9);
				this.text(e.x, e.y - 1.8, '¡Reparación!', PAL.gold, true);
				break;
			case 'glacialStorm':
				ring('#e8fbff', 0.9);
				ring(PAL.ice, 1.2, e.radius * 0.7);
				this.burst(e.x, e.y, 40, ['#e8fbff', PAL.ice, '#ffffff'], 2.4, 3, 1, 1);
				break;
			case 'charge':
				if (e.x2 != null && e.y2 != null)
					for (let k = 0; k <= 10; k++) this.burst(e.x + ((e.x2 - e.x) * k) / 10, e.y + ((e.y2! - e.y) * k) / 10, 2, ['#c8a070', PAL.beige, '#8c2f2a'], 1.2, 2, 1, 0.5);
				this.shake = Math.max(this.shake, 0.12);
				break;
			case 'curse':
				ring('#b37ad0', 0.9);
				this.burst(e.x, e.y, 30, ['#b37ad0', '#4a2f5a', '#e0b0ff'], 1.4, 2, 1, 1);
				break;
			case 'piercingShot':
				if (e.x2 != null && e.y2 != null)
					for (let k = 0; k <= 24; k++) this.particles.push({ x: e.x + ((e.x2 - e.x) * k) / 24, y: e.y + ((e.y2 - e.y) * k) / 24, z: 0.6, vx: 0, vy: 0, vz: 0, life: 0.35, max: 0.35, color: k % 2 ? '#fff3c8' : PAL.steel, size: 2 });
				break;
			case 'meteor':
				ring('#ff6a30', 0.85);
				for (let k = 0; k < 12; k++) this.particles.push({ x: e.x - 1.5 + k * 0.12, y: e.y - 0.3, z: 4 - k * 0.3, vx: 1.6, vy: 0.2, vz: -3, life: 0.6, max: 0.6, color: k % 2 ? PAL.fireL : PAL.fire, size: 2 });
				break;
			case 'restoringLight':
				ring('#fff6c0', 0.9);
				this.burst(e.x, e.y - 0.3, 34, ['#fff6c0', '#ffffff', PAL.gold], 2, 5, 1, 1.1);
				this.text(e.x, e.y - 1.8, 'Luz restauradora', '#fff6c0', true);
				break;
			case 'lastStand':
				ring(PAL.gold, 1);
				ring('#ffffff', 0.6, e.radius * 0.6);
				this.burst(e.x, e.y - 0.3, 36, [PAL.gold, '#f4e2a0', '#ffffff'], 2.2, 4, 1, 1);
				this.text(e.x, e.y - 1.8, '¡Última defensa!', PAL.gold, true);
				this.shake = Math.max(this.shake, 0.1);
				break;
		}
	}

	update(dt: number) {
		this._shake = Math.max(0, this._shake - dt);
		this.castleFlash = Math.max(0, this.castleFlash - dt * 3);
		for (const p of this.particles) {
			p.life -= dt;
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.vz -= 14 * dt;
			p.z += p.vz * dt * 0.1;
			if (p.z < 0) {
				p.z = 0;
				p.vz *= -0.3;
				p.vx *= 0.6;
				p.vy *= 0.6;
			}
		}
		for (const t of this.texts) {
			t.life -= dt;
			t.y -= dt * (t.big ? 0.5 : 0.8);
		}
		for (const c of this.corpses) c.life -= dt;
		for (const r of this.rings) r.life -= dt;
		this.particles = this.particles.filter((p) => p.life > 0);
		this.texts = this.texts.filter((t) => t.life > 0);
		this.corpses = this.corpses.filter((c) => c.life > 0);
		this.rings = this.rings.filter((r) => r.life > 0);
	}
}
