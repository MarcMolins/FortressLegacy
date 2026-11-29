import { Ambient } from './ambient';
import { getBuildingDef } from '$lib/data/buildings';
import { getEnemyDef } from '$lib/data/enemies';
import { REGIONS } from '$lib/data/regions';
import type { GameSimulation } from '../engine/simulation';
import type { Building, Enemy, GameEvent, Hero, Unit } from '../types';
import { getHeroDef } from '$lib/data/heroes';
import { Effects } from './effects';
import { ENEMY_WALK_FRAMES, UNIT_SPRITE } from './sprites/enemies';
import { PAL, type Sprite } from './sprites/pixel';
import { sprites } from './sprites/registry';
import { bakeTerrain, hash, TILE } from './terrain';

/** Estado de interacción que la interfaz comparte con el renderer. */
export interface ViewState {
	hover: { x: number; y: number } | null;
	selectedId: number | null;
	placing: string | null;
	drag: { id: number; x: number; y: number } | null;
	mergeMode: boolean;
	heroSelected: boolean;
	/** Apuntando una habilidad: posición del puntero en casillas (float). */
	aim: { x: number; y: number } | null;
}

interface Drawable {
	y: number;
	draw: () => void;
}

interface Prop {
	sprite: Sprite;
	x: number;
	y: number;
	sortY: number;
}

/**
 * Renderer en dos capas:
 *  1. Mundo en un búfer de baja resolución (16 px por casilla) → pixel art nítido al escalar.
 *  2. Capa de interfaz en alta resolución (alcances, textos flotantes, selección).
 */
export class Renderer {
	readonly effects = new Effects();
	private readonly ctx: CanvasRenderingContext2D;
	private readonly buffer: HTMLCanvasElement;
	private readonly bctx: CanvasRenderingContext2D;
	private readonly terrain: HTMLCanvasElement;
	private readonly props: Prop[] = [];
	private scale = 1;
	private ox = 0;
	private oy = 0;
	private cssW = 0;
	private cssH = 0;
	private dpr = 1;
	private time = 0;
	private wavePulse = 0;
	private readonly marginColor: string;
	private readonly ambient: Ambient;

	constructor(
		private readonly canvas: HTMLCanvasElement,
		private readonly sim: GameSimulation
	) {
		this.ctx = canvas.getContext('2d')!;
		const region = REGIONS.find((r) => r.id === sim.level.regionId) ?? REGIONS[0];
		this.terrain = bakeTerrain(sim.tiles, region);
		this.marginColor = region.palette.grassDark;
		this.buffer = document.createElement('canvas');
		this.buffer.width = sim.width * TILE;
		this.buffer.height = sim.height * TILE;
		this.bctx = this.buffer.getContext('2d')!;
		this.bctx.imageSmoothingEnabled = false;
		this.ambient = new Ambient(region.id, this.buffer.width, this.buffer.height);
		for (const row of sim.tiles)
			for (const t of row) {
				const cx = t.x * TILE + 8;
				const by = t.y * TILE + 14;
				const v = Math.floor(hash(t.x, t.y, 5) * 6);
				if (t.terrain === 'tree') {
					const h9 = hash(t.x, t.y, 9);
					const rid = region.id;
					const s =
						rid === 'r4' ? sprites.snowPine(v)
						: rid === 'r5' ? sprites.cactus(v)
						: rid === 'r6' ? (h9 > 0.5 ? sprites.deadTree(v, '#4a3e46') : sprites.oak(v))
						: rid === 'r8' ? sprites.deadTree(v, '#2e2622')
						: rid === 'r9' || rid === 'r10' ? (h9 > 0.6 ? sprites.deadTree(v) : sprites.pine(v))
						: h9 > 0.45 ? sprites.pine(v) : sprites.oak(v);
					this.props.push({ sprite: s, x: cx + Math.round((hash(t.x, t.y, 11) - 0.5) * 4), y: by, sortY: t.y + 0.9 });
				} else if (t.terrain === 'rock') {
					this.props.push({ sprite: sprites.rock(v), x: cx, y: by, sortY: t.y + 0.8 });
				} else if (t.terrain === 'spawn') {
					this.props.push({ sprite: sprites.spawn(), x: cx, y: by + 1, sortY: t.y + 0.5 });
				}
			}
	}

	// ───────────────────────── Geometría ─────────────────────────

	resize(cssW: number, cssH: number, dpr: number) {
		this.cssW = cssW;
		this.cssH = cssH;
		this.dpr = dpr;
		this.canvas.width = Math.round(cssW * dpr);
		this.canvas.height = Math.round(cssH * dpr);
		const worldW = this.sim.width * TILE;
		const worldH = this.sim.height * TILE;
		// Escala libre (no entera) para aprovechar toda la pantalla; el búfer de baja resolución
		// mantiene los píxeles cuadrados y nítidos.
		const s = Math.min((cssW * dpr) / worldW, (cssH * dpr) / worldH);
		this.scale = s;
		this.ox = Math.round((cssW * dpr - worldW * s) / 2);
		this.oy = Math.round((cssH * dpr - worldH * s) / 2);
	}

	/** Coordenadas CSS del lienzo → coordenadas de casilla (float). */
	screenToWorld(px: number, py: number): { x: number; y: number } {
		return {
			x: (px * this.dpr - this.ox) / (this.scale * TILE),
			y: (py * this.dpr - this.oy) / (this.scale * TILE)
		};
	}

	/** Coordenadas de casilla → coordenadas CSS (para colocar elementos HTML sobre el mapa). */
	worldToScreen(x: number, y: number): { x: number; y: number } {
		return {
			x: (x * TILE * this.scale + this.ox) / this.dpr,
			y: (y * TILE * this.scale + this.oy) / this.dpr
		};
	}

	handleEvents(events: GameEvent[]) {
		for (const e of events) {
			this.effects.handle(e);
			if (e.type === 'victory') this.celebrate = { kind: 'victory', left: 4, next: 0 };
			if (e.type === 'defeat') this.celebrate = { kind: 'defeat', left: 3, next: 0 };
		}
	}

	/** Fuegos artificiales sobre la fortaleza al ganar; humo y llamas al perder. */
	private celebrate: { kind: 'victory' | 'defeat'; left: number; next: number } | null = null;
	private updateCelebration(dt: number) {
		const c = this.celebrate;
		if (!c) return;
		c.left -= dt;
		c.next -= dt;
		if (c.left <= 0) {
			this.celebrate = null;
			return;
		}
		if (c.next > 0) return;
		const cx = this.sim.castle.x + 0.5;
		const cy = this.sim.castle.y + 0.3;
		const fx = this.effects;
		if (c.kind === 'victory') {
			c.next = 0.28;
			const x = cx + (Math.random() - 0.5) * 5;
			const y = cy - 1.5 - Math.random() * 2;
			const palette = [
				[PAL.gold, PAL.fireL, '#fff3c8'],
				['#ff7a6a', '#ffd0c0', PAL.gold],
				['#9fd6ff', '#ffffff', '#c8e8ff']
			][Math.floor(Math.random() * 3)];
			fx.burst(x, y, 30, palette, 3.5, 1.5, 1, 1.1);
			fx.rings.push({ x, y, radius: 1.2, life: 0.5, max: 0.5, color: palette[0] });
		} else {
			c.next = 0.18;
			const x = cx + (Math.random() - 0.5) * 1.6;
			fx.burst(x, cy - 0.3, 8, ['#3a3430', '#5a524a', PAL.fire, '#2a2420'], 0.8, 4, 2, 1.2);
		}
	}

	// ───────────────────────── Dibujo ─────────────────────────

	render(view: ViewState, realDt: number) {
		this.time += realDt;
		this.effects.update(realDt);
		this.updateCelebration(realDt);
		if (!this.effects.options.reducedEffects) this.ambient.update(realDt);
		const target = this.sim.phase === 'wave' ? 1 : 0;
		this.wavePulse += (target - this.wavePulse) * Math.min(1, realDt * 2);
		this.drawWorld(view);
		this.composite(view);
	}

	private drawWorld(view: ViewState) {
		const b = this.bctx;
		const sim = this.sim;
		b.drawImage(this.terrain, 0, 0);

		// Sombras de nubes a la deriva (ambiente).
		b.fillStyle = this.ambient.clouds ?? 'rgba(0,0,0,0)';
		for (let i = 0; i < (this.ambient.clouds ? 3 : 0); i++) {
			const cx = ((this.time * (4 + i * 2) + i * 140) % (this.buffer.width + 120)) - 60;
			const cy = 30 + i * 52;
			for (let k = 0; k < 4; k++) {
				b.beginPath();
				b.ellipse(cx + k * 14, cy + (k % 2) * 6, 22, 10, 0, 0, Math.PI * 2);
				b.fill();
			}
		}

		// Trampas sobre el camino
		for (const t of sim.traps) {
			const x = Math.round(t.x * TILE);
			const y = Math.round(t.y * TILE + 2);
			const snap = t.triggerAnim > 0;
			b.fillStyle = 'rgba(25,20,10,0.35)';
			b.fillRect(x - 3, y, 7, 2);
			b.fillStyle = t.armed ? PAL.steelD : PAL.stoneDD;
			b.fillRect(x - 3, y - 1, 7, 2);
			b.fillStyle = t.armed ? PAL.steel : PAL.stoneD;
			if (t.armed && !snap) {
				for (let k = -3; k <= 3; k += 2) b.fillRect(x + k, y - 2, 1, 1);
			} else {
				b.fillRect(x - 1, y - 3, 3, 2);
			}
		}

		const items: Drawable[] = [];
		for (const p of this.props) items.push({ y: p.sortY, draw: () => this.blit(p.sprite, p.x, p.y) });

		// Fortaleza
		const castle = sprites.castle();
		const cx = sim.castle.x * TILE + 8;
		const cy = sim.castle.y * TILE + 15;
		items.push({
			y: sim.castle.y + 0.95,
			draw: () => {
				this.shadow(cx, cy, 18, 4);
				this.blit(castle, cx, cy);
				if (this.effects.castleFlash > 0) {
					b.globalAlpha = this.effects.castleFlash * 0.5;
					b.globalCompositeOperation = 'source-atop';
					b.fillStyle = '#ff3020';
					b.fillRect(cx - castle.ax, cy - castle.ay, castle.canvas.width, castle.canvas.height);
					b.globalCompositeOperation = 'source-over';
					b.globalAlpha = 1;
				}
			}
		});

		// Estructuras
		for (const bd of sim.buildings.values()) {
			if (view.drag && view.drag.id === bd.id) {
				items.push({ y: bd.tileY + 0.85, draw: () => this.drawBuilding(bd, bd.tileX, bd.tileY, 0.35) });
				continue;
			}
			items.push({ y: bd.tileY + 0.85, draw: () => this.drawBuilding(bd, bd.tileX, bd.tileY, 1) });
		}

		// Cadáveres
		for (const c of this.effects.corpses) items.push({ y: c.y - 0.01, draw: () => this.drawCorpse(c) });

		// Unidades aliadas
		for (const u of sim.units) {
			if (!u.alive) continue;
			const owner = sim.buildings.get(u.barracksId);
			if (!owner) continue;
			items.push({ y: u.y, draw: () => this.drawUnit(u, owner.defId) });
		}

		// Héroe
		const hero = sim.hero;
		if (hero && hero.alive) items.push({ y: hero.y + 0.01, draw: () => this.drawHero(hero, view.heroSelected) });

		// Enemigos (los voladores se dibujan después, por encima de todo)
		const flyers: typeof sim.enemies = [];
		for (const e of sim.enemies) {
			if (!e.alive) continue;
			if (e.flying) {
				flyers.push(e);
				continue;
			}
			items.push({ y: e.y, draw: () => this.drawEnemy(e) });
		}

		items.sort((a, c) => a.y - c.y);
		for (const it of items) it.draw();
		for (const e of flyers) this.drawEnemy(e);

		// Proyectiles
		for (const pr of sim.projectiles) {
			if (!pr.alive) continue;
			if (pr.kind === 'cannonball' || pr.kind === 'fireball') {
				const t = Math.min(1, pr.t);
				const arc = Math.sin(Math.PI * t) * (0.9 + Math.hypot(pr.tx - pr.sx, pr.ty - pr.sy) * 0.25);
				const gx = Math.round(pr.x * TILE);
				const gy = Math.round(pr.y * TILE + 3);
				const by = Math.round(gy - 3 - arc * TILE);
				b.fillStyle = 'rgba(0,0,0,0.25)';
				b.fillRect(gx - 1, gy, 3, 1);
				if (pr.kind === 'fireball') {
					b.fillStyle = PAL.fire;
					b.fillRect(gx - 2, by - 1, 4, 4);
					b.fillStyle = PAL.fireL;
					b.fillRect(gx - 1, by, 2, 2);
					if (Math.random() < 0.5) this.effects.burst(pr.x, pr.y - arc - 0.15, 1, [PAL.fire, PAL.fireL, '#5a524a'], 0.4, 1, 1, 0.4);
				} else {
					b.fillStyle = PAL.black;
					b.fillRect(gx - 1, by, 3, 3);
					b.fillStyle = PAL.steelD;
					b.fillRect(gx - 1, by, 1, 1);
				}
			} else if (pr.kind === 'iceshard') {
				const x = Math.round(pr.x * TILE);
				const y = Math.round(pr.y * TILE);
				b.fillStyle = '#e8fbff';
				b.fillRect(x - 1, y - 1, 2, 2);
				b.fillStyle = PAL.ice;
				b.fillRect(x - 2, y, 1, 1);
				b.fillRect(x + 1, y - 2, 1, 1);
			} else {
				const dx = pr.maxTravel > 0 ? pr.dx : pr.tx - pr.x;
				const dy = pr.maxTravel > 0 ? pr.dy : pr.ty - pr.y;
				const len = Math.hypot(dx, dy) || 1;
				const ux = dx / len;
				const uy = dy / len;
				const n = pr.kind === 'bolt' ? 7 : 5;
				const enemy = pr.kind === 'enemyArrow';
				for (let i = 0; i < n; i++) {
					b.fillStyle = i === 0 ? (pr.kind === 'bolt' ? PAL.steel : PAL.stoneL) : i === n - 1 ? (enemy ? PAL.enemyRed : PAL.beige) : enemy ? PAL.enemyDark : PAL.woodL;
					b.fillRect(Math.round(pr.x * TILE - ux * i), Math.round(pr.y * TILE - uy * i), 1, 1);
				}
			}
		}

		// Partículas
		for (const p of this.effects.particles) {
			b.globalAlpha = Math.min(1, p.life / (p.max * 0.5));
			b.fillStyle = p.color;
			b.fillRect(Math.round(p.x * TILE), Math.round(p.y * TILE - p.z * TILE), p.size, p.size);
		}
		b.globalAlpha = 1;

		// Clima de la región (por encima de todo lo del mundo).
		if (!this.effects.options.reducedEffects) this.ambient.draw(b);
		// Gradación de color de la región y luz cálida de preparación: se aplican sobre el
		// búfer de baja resolución (mucho más barato que pintar la pantalla completa).
		if (this.ambient.grade) {
			b.fillStyle = this.ambient.grade;
			b.fillRect(0, 0, this.buffer.width, this.buffer.height);
		}
		if (this.wavePulse < 1) {
			b.fillStyle = `rgba(255,214,140,${(0.05 * (1 - this.wavePulse)).toFixed(3)})`;
			b.fillRect(0, 0, this.buffer.width, this.buffer.height);
		}

		// Fantasma de arrastre / colocación
		if (view.drag) {
			const bd = sim.buildings.get(view.drag.id);
			if (bd) this.drawBuilding(bd, view.drag.x, view.drag.y, 0.75);
		} else if (view.placing && view.hover && sim.tileAt(view.hover.x, view.hover.y)) {
			const ok = sim.canBuildAt(view.placing, view.hover.x, view.hover.y).ok;
			const def = getBuildingDef(view.placing);
			const s = sprites.building(def.sprite, 1);
			b.globalAlpha = ok ? 0.7 : 0.35;
			this.blit(s, view.hover.x * TILE + 8, view.hover.y * TILE + 14);
			b.globalAlpha = 1;
		}
	}

	private drawBuilding(bd: Building, tx: number, ty: number, alpha: number) {
		const b = this.bctx;
		const def = getBuildingDef(bd.defId);
		const s = sprites.building(def.sprite, bd.level);
		const x = tx * TILE + 8;
		const y = ty * TILE + 14;
		b.globalAlpha = alpha;
		this.shadow(x, y, 7 + Math.min(bd.level, 5), 2.5);
		const pop = Math.max(bd.buildAnim, bd.mergeAnim);
		const recoil = bd.shotAnim > 0.5 ? 1 : 0;
		if (pop > 0) {
			const sy = 1 + Math.sin(pop * Math.PI) * 0.18;
			const sx = 1 - Math.sin(pop * Math.PI) * 0.1;
			b.save();
			b.translate(x, y);
			b.scale(sx, sy);
			b.drawImage(s.canvas, -s.ax, -s.ay);
			if (bd.mergeAnim > 0.3) {
				b.globalAlpha = alpha * (bd.mergeAnim - 0.3);
				b.drawImage(whiteOf(s), -s.ax, -s.ay);
			}
			b.restore();
		} else {
			this.blit(s, x, y + recoil);
			// Estandarte ondeante en estructuras de nivel 4+; destellos en nivel máximo.
			if (bd.level >= 4 && alpha >= 1) {
				const top = Math.round(y - s.ay + recoil) - 1;
				const px = Math.round(x - s.ax) + 1;
				const wave = Math.floor(this.time * 6 + bd.id) % 2;
				b.fillStyle = '#3a2a1a';
				b.fillRect(px, top - 4, 1, 5);
				b.fillStyle = bd.level >= 6 ? PAL.gold : bd.level >= 5 ? '#4a7ab0' : '#b5483a';
				b.fillRect(px + 1, top - 4, 3, 2);
				b.fillRect(px + 2 + wave, top - 2, 2 - wave, 1);
				if (bd.level >= 6) {
					const t = (this.time * 1.3 + bd.id * 0.37) % 1;
					if (t < 0.25) {
						b.fillStyle = '#fff3c8';
						const sx = Math.round(x + Math.sin(bd.id * 7.1) * 5);
						const sy = Math.round(y - s.ay * (0.4 + 0.4 * ((bd.id * 0.61) % 1)));
						b.fillRect(sx, sy - 1, 1, 3);
						b.fillRect(sx - 1, sy, 3, 1);
					}
				}
			}
		}
		if (bd.disabledTime > 0) {
			b.globalAlpha = alpha * 0.55;
			b.drawImage(tintOf(s, '#bfe8f6'), Math.round(x - s.ax), Math.round(y - s.ay));
			b.globalAlpha = alpha;
		}
		if (bd.damageFlash > 0) {
			b.globalAlpha = alpha * bd.damageFlash * 0.6;
			b.drawImage(tintOf(s, '#ff4a30'), Math.round(x - s.ax), Math.round(y - s.ay + recoil));
		}
		b.globalAlpha = 1;
		if (alpha >= 1 && bd.hp < bd.maxHp) {
			const w = 12;
			const top = y + 2;
			b.fillStyle = '#1c1916';
			b.fillRect(x - w / 2 - 1, top, w + 2, 3);
			b.fillStyle = bd.hp / bd.maxHp > 0.5 ? '#d6ac52' : '#e05038';
			b.fillRect(x - w / 2, top + 1, Math.max(1, Math.round((w * bd.hp) / bd.maxHp)), 1);
		}
	}

	private drawEnemy(e: Enemy) {
		const b = this.bctx;
		const def = getEnemyDef(e.defId);
		if (e.burrowTime > 0) {
			// Enterrado: solo un montículo de arena que se mueve.
			const gx = Math.round(e.x * TILE);
			const gy = Math.round(e.y * TILE + 3);
			b.fillStyle = '#a8743f';
			b.fillRect(gx - 6, gy - 2, 12, 3);
			b.fillStyle = '#c9955a';
			b.fillRect(gx - 4, gy - 4, 8, 2);
			if (Math.random() < 0.3) this.effects.burst(e.x, e.y, 2, ['#c9955a', '#a8743f'], 1, 2, 1, 0.5);
			return;
		}
		if (e.chargeTime > 0 && Math.random() < 0.6) this.effects.burst(e.x, e.y, 2, ['#c9b48a', '#a08a62'], 1.4, 1.5, 1, 0.5);
		const set = sprites.enemy(def.sprite);
		const moving = e.freezeTime <= 0 && e.rootTime <= 0 && e.blockedBy == null && e.siegeTarget == null && e.fuse <= 0;
		const frame = e.flying ? Math.floor(e.animTime * 8) % ENEMY_WALK_FRAMES : moving ? Math.floor(e.animTime * def.speed * 7 * (1 - e.slowPct)) % ENEMY_WALK_FRAMES : 0;
		const spr = set.walk[frame];
		const lunge = e.attackAnim > 0.5 ? e.facing * 1 : 0;
		const x = Math.round(e.x * TILE) + lunge;
		const ground = Math.round(e.y * TILE + 3);
		const y = e.flying ? ground - 12 + Math.round(Math.sin(e.animTime * 4) * 1.5) : ground;
		this.shadow(Math.round(e.x * TILE), ground, (e.flying ? 3 : 4) * def.size, e.flying ? 1.2 : 1.6);
		this.blit(spr, x, y, e.facing === -1);
		// Estados
		const tint = e.invulnTime > 0 ? '#f4e2a0' : e.freezeTime > 0 ? null : e.burnTime > 0 ? '#ff8a30' : e.slowTime > 0 ? '#7fc8e8' : e.weakenTime > 0 ? '#b37ad0' : null;
		if (tint) {
			b.globalAlpha = 0.35;
			this.blitCanvas(tintOf(spr, tint), spr, x, y, e.facing === -1);
			b.globalAlpha = 1;
		}
		if (e.hitFlash > 0) {
			b.globalAlpha = e.hitFlash * 0.75;
			this.blit(set.flash[frame], x, y, e.facing === -1);
			b.globalAlpha = 1;
		}
		if (e.freezeTime > 0) {
			const fw = Math.round(10 * Math.min(def.size, 2.2));
			b.globalAlpha = 0.6;
			b.fillStyle = '#cfefff';
			b.fillRect(x - fw / 2, y - fw * 1.3, fw, fw * 1.3);
			b.globalAlpha = 0.9;
			b.fillStyle = '#ffffff';
			b.fillRect(x - 4, y - 12, 1, 4);
			b.fillRect(x + 3, y - 6, 1, 3);
			b.globalAlpha = 1;
		}
		if (e.rootTime > 0) {
			b.fillStyle = PAL.steel;
			b.fillRect(x - 3, y - 1, 1, 2);
			b.fillRect(x + 2, y - 1, 1, 2);
		}
		if (e.burnTime > 0 && Math.random() < 0.25) this.effects.burst(e.x, e.y - 0.3, 1, [PAL.fire, PAL.fireL], 0.3, 2.5, 1, 0.45);
		if (e.fuse > 0) {
			b.fillStyle = Math.floor(e.fuse * 16) % 2 ? '#ffffff' : '#ff3020';
			b.fillRect(x - 1, y - spr.ay + 1, 2, 2);
		}
		if (e.hp < e.maxHp && !def.boss) {
			const w = Math.round(10 * def.size);
			const top = y - 19 - Math.round((def.size - 1) * 6);
			b.fillStyle = '#1c1916';
			b.fillRect(x - w / 2 - 1, top - 1, w + 2, 3);
			b.fillStyle = '#5a1a18';
			b.fillRect(x - w / 2, top, w, 1);
			b.fillStyle = e.hp / e.maxHp > 0.5 ? '#9ac24a' : e.hp / e.maxHp > 0.25 ? '#e0b040' : '#e05038';
			b.fillRect(x - w / 2, top, Math.max(1, Math.round((w * e.hp) / e.maxHp)), 1);
		}
		if (e.weakenTime > 0) {
			b.fillStyle = '#b37ad0';
			b.fillRect(x + 5, y - 16, 1, 3);
			b.fillRect(x + 4, y - 14, 3, 1);
		}
	}

	private drawHero(h: Hero, selected: boolean) {
		const b = this.bctx;
		const set = sprites.hero(h.defId);
		const moving = h.animTime > 0;
		const frame = moving ? Math.floor(h.animTime * 9) % ENEMY_WALK_FRAMES : 0;
		const spr = set.walk[frame];
		const x = Math.round(h.x * TILE) + (h.attackAnim > 0.5 ? h.facing : 0);
		const y = Math.round(h.y * TILE + 3) - (h.castAnim > 0.6 ? 2 : 0);
		// anillo del héroe
		b.strokeStyle = selected ? '#f4c25a' : 'rgba(244,194,90,0.55)';
		b.lineWidth = 1;
		b.beginPath();
		b.ellipse(Math.round(h.x * TILE) + 0.5, Math.round(h.y * TILE + 3) + 0.5, 7, 3, 0, 0, Math.PI * 2);
		b.stroke();
		this.shadow(Math.round(h.x * TILE), Math.round(h.y * TILE + 3), 5, 1.8);
		this.blit(spr, x, y, h.facing === -1);
		if (h.shieldTime > 0) {
			b.globalAlpha = 0.3 + Math.sin(this.time * 8) * 0.1;
			this.blitCanvas(tintOf(spr, h.defId === 'arkhon' ? '#f4e2a0' : '#9cc8f0'), spr, x, y, h.facing === -1);
			b.globalAlpha = 1;
		}
		if (h.hitFlash > 0) {
			b.globalAlpha = h.hitFlash * 0.7;
			this.blit(set.flash[frame], x, y, h.facing === -1);
			b.globalAlpha = 1;
		}
		const w = 14;
		const top = y - 31;
		b.fillStyle = '#1c1916';
		b.fillRect(x - w / 2 - 1, top - 1, w + 2, 4);
		b.fillStyle = '#3a2a10';
		b.fillRect(x - w / 2, top, w, 2);
		b.fillStyle = h.hp / h.maxHp > 0.35 ? '#f4c25a' : '#e05038';
		b.fillRect(x - w / 2, top, Math.max(1, Math.round((w * h.hp) / h.maxHp)), 2);
	}

	private drawUnit(u: Unit, barracksDefId: string) {
		const b = this.bctx;
		const set = sprites.enemy(UNIT_SPRITE[barracksDefId] ?? 'infantry');
		const moving = u.animTime > 0 && u.attackAnim <= 0;
		const frame = moving ? Math.floor(u.animTime * 9) % ENEMY_WALK_FRAMES : 0;
		const spr = set.walk[frame];
		const x = Math.round(u.x * TILE) + (u.attackAnim > 0.5 ? u.facing : 0);
		const y = Math.round(u.y * TILE + 3);
		this.shadow(Math.round(u.x * TILE), y, barracksDefId === 'cavalry' ? 7 : 4, 1.5);
		this.blit(spr, x, y, u.facing === -1);
		if (u.hitFlash > 0) {
			b.globalAlpha = u.hitFlash * 0.7;
			this.blit(set.flash[frame], x, y, u.facing === -1);
			b.globalAlpha = 1;
		}
		if (u.hp < u.maxHp) {
			const w = 8;
			const top = y - (barracksDefId === 'cavalry' ? 21 : 17);
			b.fillStyle = '#1c1916';
			b.fillRect(x - w / 2 - 1, top - 1, w + 2, 3);
			b.fillStyle = '#7fb3e6';
			b.fillRect(x - w / 2, top, Math.max(1, Math.round((w * u.hp) / u.maxHp)), 1);
		}
	}

	private blitCanvas(c: HTMLCanvasElement, s: Sprite, x: number, y: number, flip: boolean) {
		const b = this.bctx;
		if (flip) {
			b.save();
			b.translate(Math.round(x), Math.round(y));
			b.scale(-1, 1);
			b.drawImage(c, -s.ax, -s.ay);
			b.restore();
		} else b.drawImage(c, Math.round(x - s.ax), Math.round(y - s.ay));
	}

	private drawCorpse(c: { defId: string; x: number; y: number; facing: 1 | -1; life: number }) {
		const b = this.bctx;
		const set = sprites.enemy(getEnemyDef(c.defId).sprite);
		const s = set.walk[0];
		const t = 1 - c.life / 0.7;
		b.save();
		b.globalAlpha = Math.min(1, c.life * 2.5);
		b.translate(Math.round(c.x * TILE), Math.round(c.y * TILE + 3));
		b.rotate(c.facing * Math.min(1, t * 3) * (Math.PI / 2) * -1);
		b.scale(c.facing, 1);
		b.drawImage(s.canvas, -s.ax, -s.ay);
		b.restore();
	}

	private shadow(x: number, y: number, rx: number, ry: number) {
		const b = this.bctx;
		b.fillStyle = 'rgba(25,20,10,0.28)';
		b.beginPath();
		b.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
		b.fill();
	}

	private blit(s: Sprite, x: number, y: number, flip = false) {
		const b = this.bctx;
		if (flip) {
			b.save();
			b.translate(Math.round(x), Math.round(y));
			b.scale(-1, 1);
			b.drawImage(s.canvas, -s.ax, -s.ay);
			b.restore();
		} else {
			b.drawImage(s.canvas, Math.round(x - s.ax), Math.round(y - s.ay));
		}
	}

	// ───────────────────────── Capa de alta resolución ─────────────────────────

	private composite(view: ViewState) {
		const ctx = this.ctx;
		const sim = this.sim;
		const W = this.canvas.width;
		const H = this.canvas.height;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.fillStyle = this.marginColor;
		ctx.fillRect(0, 0, W, H);

		let sx = 0;
		let sy = 0;
		if (this.effects.shake > 0) {
			const m = this.effects.shake * 20 * this.dpr;
			sx = (Math.random() - 0.5) * m;
			sy = (Math.random() - 0.5) * m;
		}
		const k = this.scale;
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(this.buffer, this.ox + sx, this.oy + sy, this.buffer.width * k, this.buffer.height * k);

		// A partir de aquí: coordenadas de casilla.
		const T = TILE * k;
		ctx.setTransform(T, 0, 0, T, this.ox + sx, this.oy + sy);
		const px = 1 / T; // un píxel de pantalla

		const showGrid = view.placing !== null || view.drag !== null;
		if (showGrid) {
			ctx.lineWidth = px * 1.5 * this.dpr;
			for (const row of sim.tiles)
				for (const t of row) {
					if (!t.buildable || t.buildingId != null) continue;
					ctx.strokeStyle = 'rgba(240,226,190,0.2)';
					ctx.strokeRect(t.x + 0.08, t.y + 0.08, 0.84, 0.84);
				}
		}

		// Casilla bajo el puntero
		const hv = view.drag ? { x: view.drag.x, y: view.drag.y } : view.hover;
		if (hv && sim.tileAt(hv.x, hv.y)) {
			let color = 'rgba(240,226,190,0.5)';
			if (view.placing) color = sim.canBuildAt(view.placing, hv.x, hv.y).ok ? 'rgba(150,210,110,0.85)' : 'rgba(230,90,70,0.85)';
			if (view.drag) {
				const target = sim.buildingAt(hv.x, hv.y);
				const src = sim.buildings.get(view.drag.id);
				const tile = sim.tileAt(hv.x, hv.y)!;
				if (target && src && target.id !== src.id) color = sim.mergePartners(src).includes(target) ? 'rgba(240,200,90,0.95)' : 'rgba(230,90,70,0.85)';
				else if (target && target.id === src?.id) color = 'rgba(240,226,190,0.5)';
				else color = 'rgba(230,90,70,0.85)';
				void tile;
			}
			ctx.lineWidth = px * 2 * this.dpr;
			ctx.strokeStyle = color;
			roundRect(ctx, hv.x + 0.04, hv.y + 0.04, 0.92, 0.92, 0.12);
			ctx.stroke();
		}

		// Alcances
		const rangeAt = (x: number, y: number, range: number, strong: boolean) => {
			if (range <= 0) return;
			ctx.beginPath();
			ctx.arc(x + 0.5, y + 0.35, range, 0, Math.PI * 2);
			ctx.fillStyle = strong ? 'rgba(250,236,190,0.10)' : 'rgba(250,236,190,0.06)';
			ctx.fill();
			ctx.setLineDash([0.12, 0.08]);
			ctx.lineWidth = px * 1.5 * this.dpr;
			ctx.strokeStyle = 'rgba(250,236,190,0.6)';
			ctx.stroke();
			ctx.setLineDash([]);
		};
		if (view.placing && view.hover && sim.tileAt(view.hover.x, view.hover.y)) {
			rangeAt(view.hover.x, view.hover.y, getBuildingDef(view.placing).levels[0].range + sim.modifiers.rangeBonus, true);
		}
		const sel = view.selectedId != null ? sim.buildings.get(view.selectedId) : undefined;
		if (view.drag) {
			const bd = sim.buildings.get(view.drag.id);
			if (bd) rangeAt(view.drag.x, view.drag.y, sim.statsOf(bd).range, true);
		} else if (sel) {
			rangeAt(sel.tileX, sel.tileY, sim.statsOf(sel).range, true);
			// esquinas de selección
			ctx.strokeStyle = PAL.fireL;
			ctx.lineWidth = px * 2.5 * this.dpr;
			const x0 = sel.tileX + 0.02;
			const y0 = sel.tileY + 0.02;
			const L = 0.25;
			for (const [cx, cy, dx, dy] of [
				[x0, y0, 1, 1],
				[x0 + 0.96, y0, -1, 1],
				[x0, y0 + 0.96, 1, -1],
				[x0 + 0.96, y0 + 0.96, -1, -1]
			]) {
				ctx.beginPath();
				ctx.moveTo(cx + dx * L, cy);
				ctx.lineTo(cx, cy);
				ctx.lineTo(cx, cy + dy * L);
				ctx.stroke();
			}
		}

		// Sinergias: enlaces entre la estructura seleccionada y sus fuentes / beneficiarias
		if (sel && !view.drag) {
			const links: [Building, Building][] = [];
			for (const o of sim.buildings.values()) {
				if (o.buffs.sources.some((src) => src.sourceId === sel.id)) links.push([sel, o]);
			}
			for (const src of sel.buffs.sources) {
				const o = sim.buildings.get(src.sourceId);
				if (o) links.push([o, sel]);
			}
			ctx.lineWidth = px * 2 * this.dpr;
			ctx.setLineDash([0.1, 0.08]);
			ctx.lineDashOffset = -this.time * 0.6;
			for (const [a, c] of links) {
				ctx.beginPath();
				ctx.moveTo(a.tileX + 0.5, a.tileY - 0.2);
				ctx.quadraticCurveTo((a.tileX + c.tileX) / 2 + 0.5, Math.min(a.tileY, c.tileY) - 0.9, c.tileX + 0.5, c.tileY - 0.2);
				ctx.strokeStyle = 'rgba(30,22,10,0.8)';
				ctx.lineWidth = px * 4.5 * this.dpr;
				ctx.stroke();
				ctx.strokeStyle = 'rgba(244,194,90,0.95)';
				ctx.lineWidth = px * 2 * this.dpr;
				ctx.stroke();
			}
			ctx.setLineDash([]);
			ctx.lineDashOffset = 0;
			// Insignias de bonificación sobre las estructuras enlazadas
			for (const [a, c] of links) {
				const other = a.id === sel.id ? c : a;
				const src = c.buffs.sources.find((x) => x.sourceId === a.id);
				if (!src) continue;
				const label = src.stat === 'rangeAdd' ? `+${src.value.toFixed(1)}` : `+${Math.round(src.value * 100)}%`;
				ctx.save();
				ctx.setTransform(1, 0, 0, 1, 0, 0);
				const sp = this.toScreen(other.tileX + 0.5, other.tileY - 0.25);
				const fs = Math.max(11, Math.round(T * 0.24));
				ctx.font = `800 ${fs}px ui-sans-serif, system-ui, sans-serif`;
				const w = ctx.measureText(label).width + fs * 0.7;
				ctx.fillStyle = 'rgba(40,52,24,0.92)';
				ctx.strokeStyle = '#b8dc7a';
				ctx.lineWidth = 1.5;
				ctx.beginPath();
				ctx.roundRect(sp.x + sx - w / 2, sp.y + sy - fs * 0.75, w, fs * 1.5, 4);
				ctx.fill();
				ctx.stroke();
				ctx.fillStyle = '#d8f0a8';
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.fillText(label, sp.x + sx, sp.y + sy + 1);
				ctx.restore();
			}
			// Punto de reunión de las unidades
			if (sel.rally) {
				ctx.fillStyle = 'rgba(127,179,230,0.25)';
				ctx.beginPath();
				ctx.ellipse(sel.rally.x, sel.rally.y + 0.1, 0.5, 0.3, 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.strokeStyle = '#7fb3e6';
				ctx.lineWidth = px * 2 * this.dpr;
				ctx.stroke();
				ctx.fillStyle = '#4a6f99';
				ctx.fillRect(sel.rally.x - 0.02, sel.rally.y - 0.6, 0.05, 0.7);
				ctx.fillRect(sel.rally.x + 0.03, sel.rally.y - 0.6, 0.25, 0.18);
			}
		}

		// Héroe: destino y apuntado de habilidad
		const h = sim.hero;
		if (h && h.alive) {
			const hdef = getHeroDef(h.defId);
			if (Math.hypot(h.targetX - h.x, h.targetY - h.y) > 0.1) {
				ctx.strokeStyle = 'rgba(244,194,90,0.8)';
				ctx.lineWidth = px * 2 * this.dpr;
				ctx.setLineDash([0.08, 0.08]);
				ctx.beginPath();
				ctx.moveTo(h.x, h.y + 0.15);
				ctx.lineTo(h.targetX, h.targetY + 0.15);
				ctx.stroke();
				ctx.setLineDash([]);
				ctx.beginPath();
				ctx.ellipse(h.targetX, h.targetY + 0.15, 0.25, 0.14, 0, 0, Math.PI * 2);
				ctx.stroke();
			}
			if (view.heroSelected && !view.aim && !hdef.stats.melee) rangeAt(h.x - 0.5, h.y - 0.35, hdef.stats.range, false);
			if (view.aim) {
				const a = hdef.active;
				ctx.lineWidth = px * 2 * this.dpr;
				if (a.targeted === 'self') {
					ctx.fillStyle = 'rgba(244,194,90,0.12)';
					ctx.strokeStyle = 'rgba(244,194,90,0.9)';
					ctx.beginPath();
					ctx.arc(h.x, h.y, a.radius, 0, Math.PI * 2);
					ctx.fill();
					ctx.stroke();
				} else {
					const d = Math.hypot(view.aim.x - h.x, view.aim.y - h.y) || 1;
					const len = a.targeted === 'line' ? (a.id === 'piercingShot' ? a.range : Math.min(a.range, d)) : Math.min(a.range, d);
					const tx = h.x + ((view.aim.x - h.x) / d) * len;
					const ty = h.y + ((view.aim.y - h.y) / d) * len;
					ctx.strokeStyle = 'rgba(244,194,90,0.35)';
					ctx.setLineDash([0.1, 0.1]);
					ctx.beginPath();
					ctx.arc(h.x, h.y, a.range, 0, Math.PI * 2);
					ctx.stroke();
					ctx.setLineDash([]);
					ctx.fillStyle = 'rgba(244,120,60,0.18)';
					ctx.strokeStyle = 'rgba(255,190,90,0.95)';
					if (a.targeted === 'line') {
						ctx.lineWidth = a.radius * 2;
						ctx.strokeStyle = 'rgba(255,170,80,0.3)';
						ctx.beginPath();
						ctx.moveTo(h.x, h.y);
						ctx.lineTo(tx, ty);
						ctx.stroke();
						ctx.lineWidth = px * 2 * this.dpr;
						ctx.strokeStyle = 'rgba(255,190,90,0.95)';
						ctx.stroke();
					} else {
						ctx.beginPath();
						ctx.arc(tx, ty, a.radius, 0, Math.PI * 2);
						ctx.fill();
						ctx.stroke();
					}
				}
			}
		}

		// Compañeros de fusión
		const mergeSrc = view.drag ? sim.buildings.get(view.drag.id) : view.mergeMode ? sel : undefined;
		if (mergeSrc) {
			const pulse = 0.5 + Math.sin(this.time * 6) * 0.5;
			for (const o of sim.mergePartners(mergeSrc)) {
				const x = o.tileX + 0.5;
				const y = o.tileY - 1.25 - pulse * 0.12;
				ctx.fillStyle = `rgba(240,200,90,${0.7 + pulse * 0.3})`;
				ctx.beginPath();
				ctx.moveTo(x, y - 0.22);
				ctx.lineTo(x + 0.16, y);
				ctx.lineTo(x, y + 0.22);
				ctx.lineTo(x - 0.16, y);
				ctx.closePath();
				ctx.fill();
				ctx.strokeStyle = 'rgba(60,40,10,0.9)';
				ctx.lineWidth = px * 1.5 * this.dpr;
				ctx.stroke();
				ctx.strokeStyle = `rgba(240,200,90,${0.35 + pulse * 0.4})`;
				ctx.lineWidth = px * 2 * this.dpr;
				roundRect(ctx, o.tileX + 0.06, o.tileY + 0.06, 0.88, 0.88, 0.12);
				ctx.stroke();
			}
		}

		// Insignia de nivel sobre las estructuras de nivel ≥2
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		for (const bd of sim.buildings.values()) {
			if (view.drag?.id === bd.id) continue;
			const x = bd.tileX + 0.84;
			const y = bd.tileY + 0.82;
			ctx.fillStyle = 'rgba(28,25,22,0.85)';
			ctx.beginPath();
			ctx.arc(x, y, 0.17, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = bd.level >= 6 ? PAL.gold : bd.level >= 4 ? '#c8c1ad' : '#9c7a54';
			ctx.lineWidth = px * 1.5 * this.dpr;
			ctx.stroke();
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			const s = this.toScreen(x, y);
			ctx.fillStyle = '#f2e6c8';
			ctx.font = `700 ${Math.round(T * 0.22)}px ui-sans-serif, system-ui, sans-serif`;
			ctx.fillText(String(bd.level), s.x + sx, s.y + sy + 0.5);
			ctx.restore();
		}

		// Ondas (fusión, explosiones)
		for (const r of this.effects.rings) {
			const t = 1 - r.life / r.max;
			ctx.beginPath();
			ctx.ellipse(r.x, r.y, r.radius * (0.3 + t * 0.9), r.radius * (0.3 + t * 0.9) * 0.6, 0, 0, Math.PI * 2);
			ctx.strokeStyle = r.color;
			ctx.globalAlpha = 1 - t;
			ctx.lineWidth = px * 3 * this.dpr;
			ctx.stroke();
			ctx.globalAlpha = 1;
		}

		// Textos flotantes (en píxeles de pantalla para que sean nítidos)
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		for (const t of this.effects.texts) {
			const s = this.toScreen(t.x, t.y);
			const size = Math.round((t.big ? 0.42 : t.small ? 0.22 : 0.3) * T);
			ctx.font = `800 ${size}px ui-sans-serif, system-ui, sans-serif`;
			ctx.globalAlpha = Math.min(1, t.life / (t.max * 0.4));
			ctx.lineWidth = Math.max(2, size * 0.18);
			ctx.strokeStyle = 'rgba(28,22,16,0.9)';
			ctx.strokeText(t.text, s.x + sx, s.y + sy);
			ctx.fillStyle = t.color;
			ctx.fillText(t.text, s.x + sx, s.y + sy);
		}
		ctx.globalAlpha = 1;

		// Ambiente: cálido en preparación, sombrío durante el combate (viñeta en caché:
		// solo se regenera al cambiar el tamaño o de forma apreciable la intensidad).
		const a = Math.round(this.wavePulse * 20) / 20;
		const key = `${W}x${H}:${a}`;
		if (this.vignetteKey !== key) {
			this.vignetteKey = key;
			const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
			g.addColorStop(0, 'rgba(0,0,0,0)');
			g.addColorStop(1, `rgba(${Math.round(60 + 30 * a)},${Math.round(40 - 20 * a)},${Math.round(20 - 10 * a)},${0.28 + 0.2 * a})`);
			this.vignette = g;
		}
		ctx.fillStyle = this.vignette!;
		ctx.fillRect(0, 0, W, H);
	}
	private vignetteKey = '';
	private vignette: CanvasGradient | null = null;

	private toScreen(x: number, y: number) {
		const T = TILE * this.scale;
		return { x: this.ox + x * T, y: this.oy + y * T };
	}
}

const tintCache = new Map<string, WeakMap<HTMLCanvasElement, HTMLCanvasElement>>();
/** Silueta del sprite en un color (estados alterados, daño). */
function tintOf(s: Sprite, color: string): HTMLCanvasElement {
	let m = tintCache.get(color);
	if (!m) tintCache.set(color, (m = new WeakMap()));
	let c = m.get(s.canvas);
	if (!c) {
		c = document.createElement('canvas');
		c.width = s.canvas.width;
		c.height = s.canvas.height;
		const x = c.getContext('2d')!;
		x.drawImage(s.canvas, 0, 0);
		x.globalCompositeOperation = 'source-in';
		x.fillStyle = color;
		x.fillRect(0, 0, c.width, c.height);
		m.set(s.canvas, c);
	}
	return c;
}

const whiteCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function whiteOf(s: Sprite): HTMLCanvasElement {
	let c = whiteCache.get(s.canvas);
	if (!c) {
		c = document.createElement('canvas');
		c.width = s.canvas.width;
		c.height = s.canvas.height;
		const x = c.getContext('2d')!;
		x.drawImage(s.canvas, 0, 0);
		x.globalCompositeOperation = 'source-in';
		x.fillStyle = '#fff6dc';
		x.fillRect(0, 0, c.width, c.height);
		whiteCache.set(s.canvas, c);
	}
	return c;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
}
