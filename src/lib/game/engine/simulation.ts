import { getBuildingDef } from '$lib/data/buildings';
import { BOSSES } from '$lib/data/enemies/bosses';
import { getEnemyDef } from '$lib/data/enemies';

const BOSS_IDS: Record<string, true> = Object.fromEntries(Object.keys(BOSSES).map((k) => [k, true]));
import { BUFF_CAPS, SLOWED_SPLASH_BONUS } from '$lib/data/synergies';
import { SpatialHash } from '$lib/utils/spatialHash';
import { computeBuffs, emptyBuffs } from '../buildings/auras';
import { rallyPoint, samplePaths, trapSpots, type PathSample } from '../buildings/placement';
import { computeDamage } from '../combat/damage';
import { applyBurn, applyFreeze, applyRoot, applySlow, applyWeaken, isSlowed } from '../combat/status';
import { buildingValue, repairCost, sellRefund, upgradeCost } from '../economy/economy';
import { updateEnemies } from '../enemies/behaviors';
import { getHeroDef } from '$lib/data/heroes';
import { castAbility, createHero, damageHero, heroOnHit, updateDelayed, updateHero, type CastResult, type DelayedEffect } from '../heroes/hero';
import { parseMap, transposeMap } from '../maps/parseMap';
import { canMerge, mergeOutcome } from '../merge/merge';
import { findTilePath, PathLine } from '../pathfinding/path';
import { computeStars, secondaryMet } from '../progression/stars';
import type {
	Building,
	BuildingDef,
	BuildingLevelStats,
	DamageType,
	Enemy,
	GameEvent,
	Hero,
	HeroDef,
	GamePhase,
	GameStats,
	LevelDef,
	LevelResult,
	Projectile,
	ProjectileKind,
	TargetMode,
	Tile,
	Trap,
	Unit,
	Vec2
} from '../types';
import { syncUnits, unitStats, updateUnits } from '../units/units';
import { buildSchedule, waveEnemyCount, type ScheduledSpawn } from '../waves/spawner';

/** Paso fijo de simulación: 60 Hz, independiente de los FPS. */
export const SIM_STEP = 1 / 60;

/** Bonificaciones permanentes que se aplicarán desde el árbol de mejoras (Fase 6). */
export { NO_MODIFIERS, type SimModifiers } from './modifiers';
import { NO_MODIFIERS, type SimModifiers } from './modifiers';

export type CommandResult = { ok: true } | { ok: false; reason: string };

const fail = (reason: string): CommandResult => ({ ok: false, reason });

export interface DamageOptions {
	splash?: boolean;
	sourceId?: number | null;
	/** No genera evento de impacto (daño continuo). */
	silent?: boolean;
	/** Daño causado por el héroe (estadísticas y objetivos secundarios). */
	byHero?: boolean;
}

export interface SimOptions {
	transpose?: boolean;
	hero?: { id: string; level: number } | null;
}

/**
 * Simulación completa de un nivel. Sin DOM, sin Canvas: se puede ejecutar en tests
 * y en herramientas de balance a velocidad arbitraria.
 *
 * Los subsistemas (enemigos, unidades, auras) viven en sus propios módulos y usan los
 * métodos marcados como «API interna» de esta clase.
 */
export class GameSimulation {
	readonly level: LevelDef;
	readonly width: number;
	readonly height: number;
	readonly tiles: Tile[][];
	readonly paths: PathLine[];
	/** Rutas en línea recta de cada entrada a la fortaleza (enemigos voladores). */
	readonly flyPaths: PathLine[];
	readonly pathSamples: PathSample[];
	readonly castle: Vec2;
	readonly spawns: Vec2[];
	readonly modifiers: SimModifiers;
	/** El mapa está traspuesto (orientación vertical en móviles). */
	readonly transposed: boolean;

	buildings = new Map<number, Building>();
	enemies: Enemy[] = [];
	units: Unit[] = [];
	traps: Trap[] = [];
	projectiles: Projectile[] = [];
	hero: Hero | null = null;
	delayed: DelayedEffect[] = [];
	/** La fortaleza no recibe daño mientras sea > 0 (Última defensa). */
	fortressShield = 0;
	/** Eventos generados desde el último `drainEvents()` (render, audio, HUD). */
	events: GameEvent[] = [];

	gold: number;
	fortressHp: number;
	readonly fortressMaxHp: number;
	/** Fracción de oro acumulada por el bonus de botín. */
	private goldFrac = 0;
	phase: GamePhase = 'prep';
	/** Oleadas completadas. La oleada en curso es `wavesCleared` (0-based). */
	wavesCleared = 0;
	waveTime = 0;
	betweenTimer = 0;
	/** Tiempo total de simulación (incluida preparación). */
	clock = 0;
	stats: GameStats = { kills: 0, goldSpent: 0, goldEarned: 0, leaks: 0, maxBuildings: 0, highestLevel: 0, merges: 0, structuresLost: 0, unitsLost: 0, heroKills: 0, abilitiesUsed: 0, builtTypes: [], bossKillTime: null, time: 0 };
	/** Jefes vivos (se actualiza cada paso; para auras). */
	activeBosses: Enemy[] = [];
	private bossSpawnAt = 0;
	private lastImmune = 0;

	private schedule: ScheduledSpawn[] = [];
	private scheduleCursor = 0;
	private nextId = 1;
	readonly hash: SpatialHash<Enemy>;
	private readonly tmp: Vec2 = { x: 0, y: 0 };
	private supportTimer = 0;

	constructor(level: LevelDef, modifiers: SimModifiers = NO_MODIFIERS, options: SimOptions = {}) {
		this.level = level;
		this.modifiers = { ...NO_MODIFIERS, ...modifiers };
		this.transposed = !!options.transpose;
		const map = parseMap(this.transposed ? transposeMap(level.map) : level.map);
		this.width = map.width;
		this.height = map.height;
		this.tiles = map.tiles;
		this.castle = map.castle;
		this.spawns = map.spawns;
		this.paths = map.spawns.map((s) => new PathLine(findTilePath(map.tiles, s, map.castle)));
		this.flyPaths = map.spawns.map((s) =>
			PathLine.fromPoints([
				{ x: s.x + 0.5, y: s.y + 0.5 },
				{ x: map.castle.x + 0.5, y: map.castle.y + 0.3 }
			])
		);
		this.pathSamples = samplePaths(this.paths);
		this.gold = level.startGold + modifiers.startGold;
		this.fortressMaxHp = level.fortressHp + modifiers.fortressHp;
		this.fortressHp = this.fortressMaxHp;
		this.hash = new SpatialHash<Enemy>(this.width, this.height, 2);
		if (options.hero) this.hero = createHero(this, options.hero.id, options.hero.level);
	}

	// ───────────────────────── Consultas ─────────────────────────

	get totalWaves(): number {
		return this.level.waves.length;
	}

	get currentWaveIndex(): number {
		return Math.min(this.wavesCleared, this.totalWaves - 1);
	}

	get enemiesRemaining(): number {
		if (this.phase !== 'wave') return 0;
		const pending = this.schedule.length - this.scheduleCursor;
		let alive = 0;
		for (const e of this.enemies) if (e.alive) alive++;
		return pending + alive;
	}

	get isOver(): boolean {
		return this.phase === 'victory' || this.phase === 'defeat';
	}

	newId(): number {
		return this.nextId++;
	}

	tileAt(x: number, y: number): Tile | undefined {
		return this.tiles[y]?.[x];
	}

	buildingAt(x: number, y: number): Building | undefined {
		const id = this.tileAt(x, y)?.buildingId;
		return id != null ? this.buildings.get(id) : undefined;
	}

	pathFor(e: Enemy): PathLine {
		return e.flying ? this.flyPaths[e.pathIndex] : this.paths[e.pathIndex];
	}

	/** Centro de la estructura en coordenadas de casilla. */
	centerOf(b: Building): Vec2 {
		return { x: b.tileX + 0.5, y: b.tileY + 0.5 };
	}

	/**
	 * Estadísticas efectivas: nivel + mejoras permanentes + sinergias (con topes).
	 * Es el único punto donde se combinan bonificaciones.
	 */
	statsOf(b: Building): BuildingLevelStats {
		const def = getBuildingDef(b.defId);
		const base = def.levels[b.level - 1];
		const bf = b.buffs;
		let heroDmg = 0;
		let heroRate = 0;
		const h = this.hero;
		if (h && h.alive && Math.hypot(b.tileX + 0.5 - h.x, b.tileY + 0.5 - h.y) <= 2.5) {
			if (h.defId === 'borin') heroDmg = 0.15;
			if (h.defId === 'arkhon') heroRate = 0.12;
		}
		let chill = 0;
		for (const boss of this.activeBosses) {
			const c = getEnemyDef(boss.defId).boss?.chill;
			if (c && Math.hypot(b.tileX + 0.5 - boss.x, b.tileY + 0.5 - boss.y) <= c.radius) chill = Math.max(chill, c.ratePenalty);
		}
		const dmgPct = Math.min(BUFF_CAPS.damagePct, bf.damagePct + heroDmg);
		const ratePct = Math.min(BUFF_CAPS.ratePct, bf.ratePct + heroRate) + (b.boostTime > 0 ? b.boostPct : 0);
		const dmgMul = this.modifiers.damageMul * (1 + dmgPct);
		const offensive = def.attack !== 'support' && def.attack !== 'none' && def.attack !== 'units';
		const ctl = this.modifiers.controlMul;
		return {
			...base,
			slow: base.slow ? { ...base.slow, duration: base.slow.duration * ctl } : undefined,
			freezeDuration: base.freezeDuration != null ? base.freezeDuration * ctl : undefined,
			root: base.root != null ? base.root * ctl : undefined,
			damage: base.damage * dmgMul,
			range: base.range > 0 && offensive ? base.range + this.modifiers.rangeBonus + bf.rangeAdd : base.range,
			cooldown: (base.cooldown / (1 + ratePct)) * (1 + chill),
			incomePerWave: base.incomePerWave != null ? Math.round(base.incomePerWave * (1 + bf.incomePct)) : undefined,
			burn: base.burn ? { ...base.burn, dps: base.burn.dps * this.modifiers.damageMul } : undefined
		};
	}

	buildCost(defId: string): number {
		return getBuildingDef(defId).baseCost;
	}

	upgradeCostOf(b: Building): number | null {
		const def = getBuildingDef(b.defId);
		return b.level >= def.levels.length ? null : upgradeCost(def, b.level);
	}

	repairCostOf(b: Building): number {
		const c = repairCost(getBuildingDef(b.defId), b.level, b.hp, b.maxHp);
		return c > 0 ? Math.max(1, Math.ceil(c * (1 - this.modifiers.repairDiscount))) : 0;
	}

	/** Vida máxima de una estructura de ese nivel (con mejoras permanentes). */
	buildingMaxHp(defId: string, level: number): number {
		return Math.round(getBuildingDef(defId).levels[level - 1].hp * this.modifiers.buildingHpMul);
	}

	sellValueOf(b: Building): number {
		return sellRefund(b.invested, this.modifiers.sellRefundBonus);
	}

	mergePartners(b: Building): Building[] {
		const def = getBuildingDef(b.defId);
		return [...this.buildings.values()].filter((o) => canMerge(b, o, def).ok);
	}

	unitsOf(b: Building): Unit[] {
		return this.units.filter((u) => u.barracksId === b.id);
	}

	canBuildAt(defId: string, x: number, y: number): CommandResult {
		if (this.isOver) return fail('La partida ha terminado.');
		const tile = this.tileAt(x, y);
		if (!tile) return fail('Fuera del mapa.');
		if (!this.level.availableBuildings.includes(defId)) return fail('Estructura no disponible en este nivel.');
		if (!tile.buildable) return fail(tile.restriction ?? 'No se puede construir aquí.');
		if (tile.buildingId != null) return fail('La casilla ya está ocupada.');
		if (this.gold < this.buildCost(defId)) return fail('No tienes oro suficiente.');
		return { ok: true };
	}

	// ───────────────────────── Comandos del jugador ─────────────────────────

	build(defId: string, x: number, y: number): CommandResult {
		const check = this.canBuildAt(defId, x, y);
		if (!check.ok) return this.reject(check);
		const def = getBuildingDef(defId);
		const cost = def.baseCost;
		this.spend(cost);
		const b: Building = {
			id: this.newId(),
			defId,
			level: 1,
			tileX: x,
			tileY: y,
			hp: this.buildingMaxHp(defId, 1),
			maxHp: this.buildingMaxHp(defId, 1),
			cooldownLeft: 0.3,
			targetMode: 'first',
			invested: cost,
			buffs: emptyBuffs(),
			hitCounter: 0,
			rally: null,
			boostPct: 0,
			boostTime: 0,
			disabledTime: 0,
			shotAnim: 0,
			mergeAnim: 0,
			buildAnim: 1,
			damageFlash: 0,
			aimAngle: 0,
			kills: 0
		};
		this.buildings.set(b.id, b);
		this.tiles[y][x].buildingId = b.id;
		this.trackBuildings(b);
		if (!this.stats.builtTypes.includes(defId)) this.stats.builtTypes.push(defId);
		this.boardChanged();
		this.events.push({ type: 'build', x: x + 0.5, y: y + 0.5, defId });
		return { ok: true };
	}

	merge(sourceId: number, targetId: number): CommandResult {
		if (this.isOver) return fail('La partida ha terminado.');
		const src = this.buildings.get(sourceId);
		const dst = this.buildings.get(targetId);
		if (!src || !dst) return this.reject(fail('Estructura no encontrada.'));
		const def = getBuildingDef(dst.defId);
		const check = canMerge(src, dst, def);
		if (!check.ok) return this.reject(check);
		const out = mergeOutcome(src, dst, def);
		this.removeBuilding(src);
		dst.level = out.level;
		dst.hp = dst.maxHp = Math.round(out.hp * this.modifiers.buildingHpMul);
		dst.invested = out.invested;
		dst.kills = out.kills;
		dst.mergeAnim = 1;
		this.stats.merges++;
		this.trackBuildings(dst);
		this.boardChanged(true);
		this.events.push({ type: 'merge', x: dst.tileX + 0.5, y: dst.tileY + 0.5, level: dst.level });
		return { ok: true };
	}

	upgrade(id: number): CommandResult {
		if (this.isOver) return fail('La partida ha terminado.');
		const b = this.buildings.get(id);
		if (!b) return this.reject(fail('Estructura no encontrada.'));
		const cost = this.upgradeCostOf(b);
		if (cost == null) return this.reject(fail('Ya está en el nivel máximo.'));
		if (this.gold < cost) return this.reject(fail('No tienes oro suficiente.'));
		this.spend(cost);
		const def = getBuildingDef(b.defId);
		b.level++;
		b.hp = b.maxHp = this.buildingMaxHp(def.id, b.level);
		b.invested += cost;
		b.mergeAnim = 1;
		this.trackBuildings(b);
		this.boardChanged(true);
		this.events.push({ type: 'upgrade', x: b.tileX + 0.5, y: b.tileY + 0.5, level: b.level });
		return { ok: true };
	}

	sell(id: number): CommandResult {
		if (this.isOver) return fail('La partida ha terminado.');
		const b = this.buildings.get(id);
		if (!b) return this.reject(fail('Estructura no encontrada.'));
		const refund = this.sellValueOf(b);
		this.removeBuilding(b);
		this.gold += refund;
		this.boardChanged();
		this.events.push({ type: 'sell', x: b.tileX + 0.5, y: b.tileY + 0.5, gold: refund });
		return { ok: true };
	}

	repair(id: number): CommandResult {
		if (this.isOver) return fail('La partida ha terminado.');
		const b = this.buildings.get(id);
		if (!b) return this.reject(fail('Estructura no encontrada.'));
		if (b.hp >= b.maxHp) return this.reject(fail('La estructura no está dañada.'));
		const cost = this.repairCostOf(b);
		if (this.gold < cost) return this.reject(fail('No tienes oro suficiente.'));
		this.spend(cost);
		b.hp = b.maxHp;
		this.events.push({ type: 'repair', x: b.tileX + 0.5, y: b.tileY + 0.5 });
		return { ok: true };
	}

	/** Asigna (o quita) el héroe antes de empezar la primera oleada. */
	setHero(hero: { id: string; level: number } | null): CommandResult {
		if (this.phase !== 'prep' || this.wavesCleared > 0) return fail('El héroe se elige antes de la primera oleada.');
		if (this.hero) for (const e of this.enemies) if (e.blockedBy === this.hero.id) e.blockedBy = null;
		this.hero = hero ? createHero(this, hero.id, hero.level) : null;
		return { ok: true };
	}

	/** Ordena al héroe moverse a un punto del mapa. */
	moveHero(x: number, y: number): CommandResult {
		const h = this.hero;
		if (!h) return fail('No hay héroe.');
		if (!h.alive) return this.reject(fail('El héroe está recuperándose.'));
		if (h.dash) return fail('El héroe está embistiendo.');
		h.targetX = Math.max(0.3, Math.min(this.width - 0.3, x));
		h.targetY = Math.max(0.3, Math.min(this.height - 0.3, y));
		return { ok: true };
	}

	castAbility(x: number, y: number): CastResult {
		const r = castAbility(this, x, y);
		if (!r.ok) this.events.push({ type: 'error', message: r.reason });
		return r;
	}

	setTargetMode(id: number, mode: TargetMode): void {
		const b = this.buildings.get(id);
		if (b) b.targetMode = mode;
	}

	get earlyCallBonus(): number {
		return this.phase === 'between' ? Math.floor(this.betweenTimer * 1.5) : 0;
	}

	startNextWave(): CommandResult {
		if (this.phase !== 'prep' && this.phase !== 'between') return fail('Ya hay una oleada en curso.');
		if (this.wavesCleared >= this.totalWaves) return fail('No quedan oleadas.');
		const bonus = this.earlyCallBonus;
		if (bonus > 0) {
			this.earn(bonus);
			this.events.push({ type: 'gold', x: this.castle.x + 0.5, y: this.castle.y, amount: bonus });
		}
		this.phase = 'wave';
		this.waveTime = 0;
		this.schedule = buildSchedule(this.level.waves[this.wavesCleared]);
		this.scheduleCursor = 0;
		this.events.push({ type: 'waveStart', wave: this.wavesCleared + 1 });
		return { ok: true };
	}

	// ───────────────────────── Bucle ─────────────────────────

	update(dt: number): void {
		if (this.isOver) return;
		this.clock += dt;
		this.tickVisualTimers(dt);

		if (this.phase === 'prep') {
			updateUnits(this, dt);
			updateHero(this, dt);
			return;
		}
		if (this.fortressShield > 0) this.fortressShield = Math.max(0, this.fortressShield - dt);
		this.stats.time += dt;

		if (this.phase === 'between') {
			this.betweenTimer -= dt;
			this.updateProjectiles(dt);
			updateUnits(this, dt);
			updateHero(this, dt);
			this.updateSupport(dt);
			this.cleanup();
			if (this.betweenTimer <= 0) this.startNextWave();
			return;
		}

		this.waveTime += dt;
		this.spawnDue();
		this.rebuildHash();
		updateEnemies(this, dt);
		if (this.isOver) return;
		this.rebuildHash();
		updateUnits(this, dt);
		updateHero(this, dt);
		updateDelayed(this, dt);
		this.updateBuildings(dt);
		this.updateTraps(dt);
		this.updateSupport(dt);
		this.updateProjectiles(dt);
		this.cleanup();
		this.checkWaveClear();
	}

	drainEvents(): GameEvent[] {
		const out = this.events;
		this.events = [];
		return out;
	}

	result(): LevelResult {
		const victory = this.phase === 'victory';
		const hpRatio = Math.max(0, this.fortressHp) / this.fortressMaxHp;
		const sec = victory && secondaryMet(this.level, this.stats, this.buildings.values());
		return {
			levelId: this.level.id,
			victory,
			stars: computeStars(victory, hpRatio, sec),
			fortressHpRatio: hpRatio,
			secondaryMet: sec,
			stats: { ...this.stats },
			heroId: this.hero?.defId ?? null
		};
	}

	// ───────────────────────── API interna (subsistemas) ─────────────────────────

	/** Crea un enemigo en un punto de su ruta. */
	spawnEnemy(defId: string, pathIndex: number, distance = 0): Enemy {
		const def = getEnemyDef(defId);
		const flying = def.flying;
		const path = flying ? this.flyPaths[pathIndex] : this.paths[pathIndex];
		const p = path.positionAt(distance, { x: 0, y: 0 });
		// Los jefes tienen vida fija por región; el resto escala con el nivel.
		const hp = def.boss ? def.hp : def.hp * this.level.enemyHpScale;
		const e: Enemy = {
			id: this.newId(),
			defId,
			hp,
			maxHp: hp,
			pathIndex,
			flying,
			distance,
			x: p.x,
			y: p.y,
			alive: true,
			slowPct: 0,
			slowTime: 0,
			freezeTime: 0,
			rootTime: 0,
			burnDps: 0,
			burnTime: 0,
			weakenPct: 0,
			weakenTime: 0,
			vulnPct: 0,
			vulnTime: 0,
			blockedBy: null,
			siegeTarget: null,
			attackCooldown: 0.5,
			specialTimer: def.summon ? def.summon.cooldown * 0.5 : def.heal ? def.heal.cooldown * 0.5 : 0,
			summoned: 0,
			fuse: 0,
			phase: 0,
			abilityTimers: [],
			invulnTime: 0,
			chargeTime: 0,
			burrowTime: 0,
			flightTime: 0,
			shell: def.boss?.shell?.points ?? 0,
			hitFlash: 0,
			animTime: (this.nextId % 10) / 10,
			attackAnim: 0,
			facing: 1
		};
		this.enemies.push(e);
		if (def.boss) {
			this.bossSpawnAt = this.stats.time;
			this.events.push({ type: 'bossSpawn', defId, x: e.x, y: e.y });
		}
		return e;
	}

	/** Aplica daño a un enemigo. Devuelve el daño final. */
	damageEnemy(e: Enemy, amount: number, type: DamageType, armorPierce: number, opts: DamageOptions = {}): number {
		if (!e.alive || e.burrowTime > 0) return 0;
		const def = getEnemyDef(e.defId);
		if (e.invulnTime > 0) {
			if (!opts.silent && this.clock - this.lastImmune > 0.4) {
				this.lastImmune = this.clock;
				this.events.push({ type: 'immune', x: e.x, y: e.y - 1 });
			}
			return 0;
		}
		let dmg = computeDamage(def, amount, type, armorPierce, e.weakenPct);
		// Coraza de jefe: absorbe gran parte del daño hasta romperse.
		if (e.shell > 0 && def.boss?.shell) {
			const red = type === 'physical' ? def.boss.shell.reduction : def.boss.shell.reduction * 0.4;
			e.shell -= amount;
			dmg *= 1 - red;
			if (e.shell <= 0) {
				e.shell = 0;
				this.events.push({ type: 'shellBreak', x: e.x, y: e.y });
			}
		}
		// Aura protectora de jefes cercanos (no se aplica a sí mismos).
		for (const boss of this.activeBosses) {
			if (boss === e) continue;
			const aura = getEnemyDef(boss.defId).boss?.aura;
			if (aura && Math.hypot(boss.x - e.x, boss.y - e.y) <= aura.radius) {
				dmg *= 1 - aura.damageReduction;
				break;
			}
		}
		if (opts.splash && isSlowed(e)) dmg *= 1 + SLOWED_SPLASH_BONUS;
		if (e.vulnTime > 0) dmg *= 1 + e.vulnPct;
		e.hp -= dmg;
		if (!opts.silent) {
			e.hitFlash = 1;
			this.events.push({ type: 'hit', x: e.x, y: e.y - 0.4, damage: dmg, crit: def.armor > 0 && (armorPierce > 0 || e.weakenPct > 0) });
		}
		if (e.hp <= 0) {
			if (opts.byHero && this.hero) {
				this.stats.heroKills++;
				this.hero.kills++;
			}
			this.killEnemy(e, opts.sourceId ?? null);
		}
		return dmg;
	}

	killEnemy(e: Enemy, sourceId: number | null) {
		if (!e.alive) return;
		const def = getEnemyDef(e.defId);
		e.alive = false;
		this.stats.kills++;
		if (def.boss) this.stats.bossKillTime = this.stats.time - this.bossSpawnAt;
		this.goldFrac += def.reward * this.modifiers.killGoldMul;
		const reward = Math.floor(this.goldFrac);
		this.goldFrac -= reward;
		this.earn(reward);
		if (sourceId != null) {
			const src = this.buildings.get(sourceId);
			if (src) src.kills++;
		}
		this.releaseBlock(e);
		this.events.push({ type: 'death', x: e.x, y: e.y, defId: e.defId, reward: def.reward, facing: e.facing });
		// Un zapador abatido explota igualmente, pero solo hiere a las unidades cercanas.
		if (def.explode && e.fuse <= 0) this.explode(e, 0.5, false);
	}

	releaseBlock(e: Enemy) {
		if (e.blockedBy != null && this.hero && e.blockedBy === this.hero.id) {
			this.hero.blocking = this.hero.blocking.filter((id) => id !== e.id);
		} else if (e.blockedBy != null) {
			const u = this.units.find((x) => x.id === e.blockedBy);
			if (u && u.targetId === e.id) u.targetId = null;
		}
		e.blockedBy = null;
	}

	/** Explosión de zapador. */
	explode(e: Enemy, mul: number, hitsStructures: boolean) {
		const def = getEnemyDef(e.defId);
		if (!def.explode) return;
		const r = def.explode.radius;
		const dmg = def.explode.damage * mul;
		this.events.push({ type: 'explosion', x: e.x, y: e.y, radius: r, kind: 'bomb' });
		for (const u of this.units) if (u.alive && Math.hypot(u.x - e.x, u.y - e.y) <= r) this.damageUnit(u, dmg);
		if (this.hero?.alive && Math.hypot(this.hero.x - e.x, this.hero.y - e.y) <= r) this.damageHero(dmg);
		if (hitsStructures)
			for (const b of [...this.buildings.values()]) {
				const c = this.centerOf(b);
				if (Math.hypot(c.x - e.x, c.y - e.y) <= r + 0.3) this.damageBuilding(b, dmg);
			}
	}

	damageUnit(u: Unit, amount: number) {
		if (!u.alive) return;
		const b = this.buildings.get(u.barracksId);
		const st = b ? unitStats(this, b) : null;
		const armor = st ? st.armor : 0;
		u.hp -= amount * (1 - armor) * (u.buffTime > 0 ? 0.6 : 1);
		u.hitFlash = 1;
		if (u.hp <= 0) {
			u.alive = false;
			u.hp = 0;
			u.respawnLeft = st ? st.respawn : 10;
			this.stats.unitsLost++;
			for (const e of this.enemies) if (e.blockedBy === u.id) e.blockedBy = null;
			u.targetId = null;
			this.events.push({ type: 'unitDeath', x: u.x, y: u.y, defId: b?.defId ?? 'barracks' });
		}
	}

	damageBuilding(b: Building, amount: number) {
		if (!this.buildings.has(b.id)) return;
		b.hp -= amount;
		b.damageFlash = 1;
		this.events.push({ type: 'structureHit', x: b.tileX + 0.5, y: b.tileY + 0.3, damage: amount });
		if (b.hp <= 0) {
			this.removeBuilding(b);
			this.stats.structuresLost++;
			this.boardChanged();
			this.events.push({ type: 'destroyed', x: b.tileX + 0.5, y: b.tileY + 0.5, defId: b.defId });
		}
	}

	fortressHit(damage: number) {
		if (this.fortressShield > 0) damage = 0;
		this.fortressHp -= damage;
		this.stats.leaks++;
		this.events.push({ type: 'leak', x: this.castle.x + 0.5, y: this.castle.y + 0.5, damage });
		if (this.fortressHp <= 1e-6) {
			this.fortressHp = 0;
			this.phase = 'defeat';
			this.events.push({ type: 'defeat' });
		}
	}

	/** Proyectil enemigo hacia una unidad o estructura. */
	damageHero(amount: number) {
		if (this.hero) damageHero(this, this.hero, amount);
	}

	/** Proyectil del héroe hacia un enemigo. */
	fireHeroProjectile(h: Hero, def: HeroDef, target: Enemy, damage: number) {
		const kind = def.stats.projectile ?? 'arrow';
		const p = this.blankProjectile(kind, h.x, h.y - 0.6);
		p.fromHero = true;
		p.targetId = target.id;
		p.damage = damage;
		p.damageType = def.stats.damageType;
		p.speed = kind === 'bolt' ? 15 : 12;
		p.tx = target.x;
		p.ty = target.y;
		if (kind === 'fireball') {
			p.duration = 0.3 + Math.hypot(target.x - h.x, target.y - h.y) * 0.12;
			p.splashRadius = 0.6;
		}
		this.projectiles.push(p);
		this.events.push({ type: 'shot', x: h.x, y: h.y, kind });
	}

	fireHostile(e: Enemy, target: { kind: 'unit' | 'building' | 'hero'; id: number; x: number; y: number }, damage: number) {
		this.projectiles.push({
			...this.blankProjectile('enemyArrow', e.x, e.y - 0.4),
			sourceId: e.id,
			targetId: -1,
			hostileTarget: { kind: target.kind as 'unit' | 'building', id: target.id, hero: target.kind === 'hero' },
			tx: target.x,
			ty: target.y,
			speed: 8,
			damage
		});
		this.events.push({ type: 'shot', x: e.x, y: e.y, kind: 'enemyArrow' });
	}

	// ───────────────────────── Internos ─────────────────────────

	private reject(r: CommandResult): CommandResult {
		if (!r.ok) this.events.push({ type: 'error', message: r.reason });
		return r;
	}

	private spend(amount: number) {
		this.gold -= amount;
		this.stats.goldSpent += amount;
	}

	earn(amount: number) {
		this.gold += amount;
		this.stats.goldEarned += amount;
	}

	private removeBuilding(b: Building) {
		this.buildings.delete(b.id);
		this.tiles[b.tileY][b.tileX].buildingId = null;
		for (const u of this.units) if (u.barracksId === b.id) for (const e of this.enemies) if (e.blockedBy === u.id) e.blockedBy = null;
		this.units = this.units.filter((u) => u.barracksId !== b.id);
		this.traps = this.traps.filter((t) => t.ownerId !== b.id);
		for (const e of this.enemies) if (e.siegeTarget === b.id) e.siegeTarget = null;
	}

	/**
	 * Se llama cuando cambia el tablero: recalcula sinergias, puntos de reunión,
	 * unidades y trampas. Nunca se ejecuta por frame.
	 */
	private boardChanged(levelChanged = false) {
		computeBuffs(this.buildings.values());
		for (const b of this.buildings.values()) {
			const def = getBuildingDef(b.defId);
			const st = def.levels[b.level - 1];
			const c = this.centerOf(b);
			if (def.attack === 'units') {
				b.rally = rallyPoint(this.pathSamples, c.x, c.y, st.range);
				syncUnits(this, b, levelChanged);
			} else if (def.attack === 'trap') {
				this.placeTraps(b, def);
			}
		}
	}

	private placeTraps(b: Building, def: BuildingDef) {
		const st = this.statsOf(b);
		const c = this.centerOf(b);
		const spots = trapSpots(this.pathSamples, c.x, c.y, st.range, st.traps ?? 0);
		const existing = this.traps.filter((t) => t.ownerId === b.id);
		const same = existing.length === spots.length && existing.every((t, i) => Math.abs(t.x - spots[i].x) < 1e-6 && Math.abs(t.y - spots[i].y) < 1e-6);
		if (same) return;
		void def;
		this.traps = this.traps.filter((t) => t.ownerId !== b.id);
		for (const s of spots) this.traps.push({ id: this.newId(), ownerId: b.id, x: s.x, y: s.y, armed: true, rearm: 0, triggerAnim: 0 });
	}

	private trackBuildings(b: Building) {
		this.stats.maxBuildings = Math.max(this.stats.maxBuildings, this.buildings.size);
		this.stats.highestLevel = Math.max(this.stats.highestLevel, b.level);
	}

	private tickVisualTimers(dt: number) {
		for (const b of this.buildings.values()) {
			if (b.shotAnim > 0) b.shotAnim = Math.max(0, b.shotAnim - dt * 5);
			if (b.mergeAnim > 0) b.mergeAnim = Math.max(0, b.mergeAnim - dt * 1.6);
			if (b.buildAnim > 0) b.buildAnim = Math.max(0, b.buildAnim - dt * 3);
			if (b.damageFlash > 0) b.damageFlash = Math.max(0, b.damageFlash - dt * 5);
			if (b.boostTime > 0) b.boostTime = Math.max(0, b.boostTime - dt);
			if (b.disabledTime > 0) b.disabledTime = Math.max(0, b.disabledTime - dt);
		}
		for (const e of this.enemies) {
			if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6);
			if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt * 4);
		}
		for (const u of this.units) {
			if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 6);
			if (u.attackAnim > 0) u.attackAnim = Math.max(0, u.attackAnim - dt * 4);
			if (u.buffTime > 0) u.buffTime = Math.max(0, u.buffTime - dt);
		}
		for (const t of this.traps) if (t.triggerAnim > 0) t.triggerAnim = Math.max(0, t.triggerAnim - dt * 3);
	}

	private spawnDue() {
		while (this.scheduleCursor < this.schedule.length && this.schedule[this.scheduleCursor].time <= this.waveTime) {
			const s = this.schedule[this.scheduleCursor++];
			this.spawnEnemy(s.enemy, Math.min(s.spawn, this.paths.length - 1));
		}
	}

	rebuildHash() {
		this.hash.clear();
		this.activeBosses.length = 0;
		for (const e of this.enemies) {
			if (!e.alive) continue;
			if (e.defId in BOSS_IDS) this.activeBosses.push(e);
			if (e.burrowTime > 0) continue;
			this.hash.insert(e);
		}
	}

	findTarget(cx: number, cy: number, range: number, mode: TargetMode, layer: 'ground' | 'air' | 'both'): Enemy | null {
		let best: Enemy | null = null;
		let bestScore = -Infinity;
		this.hash.query(cx, cy, range, (e, d2) => {
			if (!e.alive) return;
			if ((layer === 'ground' && e.flying) || (layer === 'air' && !e.flying)) return;
			let score: number;
			if (mode === 'first') score = -(this.pathFor(e).length - e.distance);
			else if (mode === 'strongest') score = e.hp * 1000 - d2;
			else score = -d2;
			if (score > bestScore) {
				bestScore = score;
				best = e;
			}
		});
		return best;
	}

	private updateBuildings(dt: number) {
		for (const b of this.buildings.values()) {
			const def = getBuildingDef(b.defId);
			const a = def.attack;
			if (a !== 'single' && a !== 'splash' && a !== 'pierce' && a !== 'pulse') continue;
			if (b.disabledTime > 0) continue;
			b.cooldownLeft -= dt;
			if (b.cooldownLeft > 0) continue;
			const st = this.statsOf(b);
			const cx = b.tileX + 0.5;
			const cy = b.tileY + 0.35;
			if (a === 'pulse') {
				let any = false;
				this.hash.query(cx, cy, st.range, (e) => {
					if (!e.alive || e.flying) return;
					any = true;
					if (st.slow) applySlow(e, st.slow.pct, st.slow.duration);
					if (st.weaken) applyWeaken(e, st.weaken);
				});
				if (any) {
					b.cooldownLeft = st.cooldown;
					b.shotAnim = 1;
					this.events.push({ type: 'pulse', x: cx, y: cy, radius: st.range });
				} else b.cooldownLeft = 0.15;
				continue;
			}
			const target = this.findTarget(cx, cy, st.range, b.targetMode, def.targets);
			if (!target) {
				b.cooldownLeft = 0;
				continue;
			}
			b.cooldownLeft = st.cooldown;
			b.shotAnim = 1;
			b.aimAngle = Math.atan2(target.y - cy, target.x - cx);
			this.fire(b, def, st, target, cx, cy);
		}
	}

	private blankProjectile(kind: ProjectileKind, x: number, y: number): Projectile {
		return {
			id: this.newId(),
			kind,
			sourceId: -1,
			targetId: -1,
			x,
			y,
			sx: x,
			sy: y,
			tx: x,
			ty: y,
			dx: 0,
			dy: 0,
			travelled: 0,
			maxTravel: 0,
			hits: [],
			pierceLeft: 0,
			t: 0,
			duration: 0,
			speed: 12,
			damage: 0,
			damageType: 'physical',
			armorPierce: 0,
			splashRadius: 0,
			alive: true
		};
	}

	private fire(b: Building, def: BuildingDef, st: BuildingLevelStats, target: Enemy, cx: number, cy: number) {
		const sy = cy - 0.55;
		let kind = def.projectile as ProjectileKind;
		if (def.id === 'archer' && b.level >= 4) kind = 'bolt';
		const p = this.blankProjectile(kind, cx, sy);
		p.sourceId = b.id;
		p.targetId = target.id;
		p.damage = st.damage;
		p.damageType = def.damageType;
		p.armorPierce = st.armorPierce ?? 0;
		p.splashRadius = st.splashRadius ?? 0;
		p.speed = st.projectileSpeed ?? 12;
		if (kind === 'cannonball' || kind === 'fireball') {
			const dist = Math.hypot(target.x - cx, target.y - cy);
			p.duration = (kind === 'fireball' ? 0.3 : 0.35) + dist * 0.12;
			const def2 = getEnemyDef(target.defId);
			const lead = target.flying ? 0 : def2.speed * (1 - target.slowPct) * p.duration;
			const pos = this.pathFor(target).positionAt(target.distance + lead, { x: 0, y: 0 });
			p.tx = pos.x;
			p.ty = pos.y;
		} else if (def.attack === 'pierce') {
			const dx = target.x - cx;
			const dy = target.y - 0.15 - sy;
			const len = Math.hypot(dx, dy) || 1;
			p.dx = dx / len;
			p.dy = dy / len;
			p.maxTravel = st.range + 0.8;
			p.pierceLeft = st.pierceCount ?? 1;
			p.tx = cx + p.dx * p.maxTravel;
			p.ty = sy + p.dy * p.maxTravel;
		} else {
			p.tx = target.x;
			p.ty = target.y;
		}
		this.projectiles.push(p);
		this.events.push({ type: 'shot', x: cx, y: sy, kind });
	}

	private enemyById(id: number): Enemy | undefined {
		for (let i = this.enemies.length - 1; i >= 0; i--) if (this.enemies[i].id === id) return this.enemies[i];
		return undefined;
	}

	private updateProjectiles(dt: number) {
		for (const p of this.projectiles) {
			if (!p.alive) continue;
			if (p.kind === 'cannonball' || p.kind === 'fireball') {
				p.t += dt / p.duration;
				const t = Math.min(1, p.t);
				p.x = p.sx + (p.tx - p.sx) * t;
				p.y = p.sy + (p.ty - p.sy) * t;
				if (p.t >= 1) {
					p.alive = false;
					this.splash(p);
				}
				continue;
			}
			if (p.kind === 'bolt' && p.maxTravel > 0) {
				// Virote perforante: línea recta, golpea a cada enemigo una sola vez.
				const step = p.speed * dt;
				p.x += p.dx * step;
				p.y += p.dy * step;
				p.travelled += step;
				this.hash.query(p.x, p.y + 0.15, 0.38, (e) => {
					if (!p.alive || !e.alive || p.hits.includes(e.id)) return;
					p.hits.push(e.id);
					this.damageEnemy(e, p.damage, p.damageType, p.armorPierce, { sourceId: p.sourceId });
					if (--p.pierceLeft <= 0) p.alive = false;
				});
				if (p.travelled >= p.maxTravel) p.alive = false;
				continue;
			}
			// Proyectiles guiados (flechas, escarcha, flechas enemigas)
			let reached = false;
			if (p.hostileTarget) {
				const tgt = p.hostileTarget;
				if (tgt.hero && this.hero?.alive) {
					p.tx = this.hero.x;
					p.ty = this.hero.y - 0.3;
				} else if (tgt.kind === 'unit') {
					const u = this.units.find((x) => x.id === tgt.id);
					if (u && u.alive) {
						p.tx = u.x;
						p.ty = u.y - 0.2;
					}
				}
			} else {
				const target = this.enemyById(p.targetId);
				if (target && target.alive) {
					p.tx = target.x;
					p.ty = target.y - 0.15;
				}
			}
			const dx = p.tx - p.x;
			const dy = p.ty - p.y;
			const dist = Math.hypot(dx, dy);
			const stepLen = p.speed * dt;
			if (dist <= stepLen) reached = true;
			else {
				p.x += (dx / dist) * stepLen;
				p.y += (dy / dist) * stepLen;
			}
			if (!reached) continue;
			p.alive = false;
			if (p.hostileTarget) {
				const tgt = p.hostileTarget;
				if (tgt.hero) this.damageHero(p.damage);
				else if (tgt.kind === 'unit') {
					const u = this.units.find((x) => x.id === tgt.id);
					if (u) this.damageUnit(u, p.damage);
				} else {
					const b = this.buildings.get(tgt.id);
					if (b) this.damageBuilding(b, p.damage);
				}
				continue;
			}
			const target = this.enemyById(p.targetId);
			if (!target || !target.alive) continue;
			if (p.fromHero) {
				this.damageEnemy(target, p.damage, p.damageType, p.armorPierce, { byHero: true });
				heroOnHit(this, target);
				continue;
			}
			this.damageEnemy(target, p.damage, p.damageType, p.armorPierce, { sourceId: p.sourceId });
			if (p.kind === 'iceshard') this.applyIce(p, target);
		}
	}

	private applyIce(p: Projectile, target: Enemy) {
		const src = this.buildings.get(p.sourceId);
		if (!src || !target.alive) return;
		const st = this.statsOf(src);
		if (st.slow) applySlow(target, st.slow.pct, st.slow.duration);
		src.hitCounter++;
		if (st.freezeEvery && src.hitCounter % st.freezeEvery === 0) {
			applyFreeze(target, st.freezeDuration ?? 1);
			this.events.push({ type: 'freeze', x: target.x, y: target.y });
		}
	}

	private splash(p: Projectile) {
		const fire = p.kind === 'fireball';
		this.events.push({ type: 'explosion', x: p.tx, y: p.ty, radius: p.splashRadius, kind: fire ? 'fire' : 'cannon' });
		const hits: Enemy[] = [];
		this.hash.query(p.tx, p.ty, p.splashRadius, (e) => {
			if (e.alive && (fire || !e.flying)) hits.push(e);
		});
		if (p.fromHero) {
			for (const e of hits) {
				this.damageEnemy(e, p.damage, p.damageType, 0, { splash: true, byHero: true });
				heroOnHit(this, e);
			}
			return;
		}
		const src = fire ? this.buildings.get(p.sourceId) : undefined;
		const burn = src ? this.statsOf(src).burn : undefined;
		for (const e of hits) {
			this.damageEnemy(e, p.damage, p.damageType, p.armorPierce, { splash: true, sourceId: p.sourceId });
			if (burn && e.alive) applyBurn(e, burn.dps, burn.duration);
		}
	}

	private updateTraps(dt: number) {
		for (const t of this.traps) {
			const owner = this.buildings.get(t.ownerId);
			if (!owner) continue;
			if (!t.armed) {
				t.rearm -= dt;
				if (t.rearm <= 0) t.armed = true;
				continue;
			}
			let victim: Enemy | null = null;
			this.hash.query(t.x, t.y, 0.4, (e) => {
				if (!victim && e.alive && !e.flying) victim = e;
			});
			if (!victim) continue;
			const st = this.statsOf(owner);
			const v = victim as Enemy;
			if (st.root) applyRoot(v, st.root);
			if (st.weaken) applyWeaken(v, st.weaken);
			this.damageEnemy(v, st.damage, 'physical', st.armorPierce ?? 0, { sourceId: owner.id });
			t.armed = false;
			t.rearm = st.cooldown;
			t.triggerAnim = 1;
			owner.shotAnim = 1;
			this.events.push({ type: 'trap', x: t.x, y: t.y });
		}
	}

	/** Santuarios: curan unidades y reparan estructuras una vez por segundo. */
	private updateSupport(dt: number) {
		this.supportTimer -= dt;
		if (this.supportTimer > 0) return;
		this.supportTimer = 1;
		for (const b of this.buildings.values()) {
			const st = getBuildingDef(b.defId).levels[b.level - 1];
			if (!st.aura?.heal && !st.aura?.repair) continue;
			const c = this.centerOf(b);
			let did = false;
			if (st.aura.heal)
				for (const u of this.units)
					if (u.alive && u.hp < u.maxHp && Math.hypot(u.x - c.x, u.y - c.y) <= st.range) {
						u.hp = Math.min(u.maxHp, u.hp + st.aura.heal);
						did = true;
					}
			if (st.aura.repair)
				for (const o of this.buildings.values()) {
					if (o.hp >= o.maxHp) continue;
					if (Math.hypot(o.tileX - b.tileX, o.tileY - b.tileY) <= st.range) {
						o.hp = Math.min(o.maxHp, o.hp + st.aura.repair);
						did = true;
					}
				}
			if (did) this.events.push({ type: 'heal', x: c.x, y: c.y, radius: st.range, target: 'ally' });
		}
	}

	private cleanup() {
		if (this.enemies.some((e) => !e.alive)) this.enemies = this.enemies.filter((e) => e.alive);
		if (this.projectiles.some((p) => !p.alive)) this.projectiles = this.projectiles.filter((p) => p.alive);
	}

	private checkWaveClear() {
		if (this.phase !== 'wave') return;
		if (this.scheduleCursor < this.schedule.length || this.enemies.length > 0) return;
		const wave = this.level.waves[this.wavesCleared];
		let income = 0;
		let interestRate = 0;
		let interestCap = 0;
		for (const b of this.buildings.values()) {
			const st = this.statsOf(b);
			if (st.incomePerWave) {
				income += st.incomePerWave;
				this.events.push({ type: 'gold', x: b.tileX + 0.5, y: b.tileY, amount: st.incomePerWave });
			}
			if (st.interest) {
				interestRate = Math.max(interestRate, st.interest.rate);
				interestCap += st.interest.cap;
			}
		}
		// Interés de almacenes: tasa de la mejor, capacidad sumada (no se acumulan tasas).
		const interest = interestRate > 0 ? Math.min(Math.floor(this.gold * interestRate), interestCap) : 0;
		if (interest > 0) this.events.push({ type: 'gold', x: this.castle.x + 0.5, y: this.castle.y - 0.5, amount: interest });
		income = Math.round(income * this.modifiers.incomeMul);
		const bonus = Math.round(wave.clearBonus * this.modifiers.incomeMul);
		this.earn(bonus + income + interest);
		if (this.modifiers.fortressRegen > 0 && this.fortressHp < this.fortressMaxHp) {
			this.fortressHp = Math.min(this.fortressMaxHp, this.fortressHp + this.modifiers.fortressRegen);
			this.events.push({ type: 'heal', x: this.castle.x + 0.5, y: this.castle.y + 0.5, radius: 1.5, target: 'enemy' });
		}
		this.wavesCleared++;
		this.events.push({ type: 'waveClear', wave: this.wavesCleared, bonus, income: income + interest });
		if (this.wavesCleared >= this.totalWaves) {
			this.phase = 'victory';
			this.events.push({ type: 'victory' });
		} else {
			this.phase = 'between';
			this.betweenTimer = this.level.betweenWaves;
		}
	}

	waveSize(index: number): number {
		const w = this.level.waves[index];
		return w ? waveEnemyCount(w) : 0;
	}

	valueOf(defId: string, level: number): number {
		return buildingValue(getBuildingDef(defId), level);
	}

	/** Posición de un enemigo a cierta distancia de su ruta (sin asignar). */
	positionOn(e: Enemy, distance: number): Vec2 {
		return this.pathFor(e).positionAt(distance, this.tmp);
	}
}
