/**
 * Tipos centrales de Fortress Legacy.
 * La simulación trabaja en unidades de casilla (1 = una casilla) y segundos.
 * Nada de este fichero depende del DOM ni de Canvas.
 */

export interface Vec2 {
	x: number;
	y: number;
}

// ───────────────────────── Terreno y cuadrícula ─────────────────────────

export type TerrainType = 'grass' | 'flowers' | 'path' | 'tree' | 'rock' | 'water' | 'spawn' | 'castle';

export interface Tile {
	x: number;
	y: number;
	terrain: TerrainType;
	/** Se puede construir encima (hierba sin obstáculos). */
	buildable: boolean;
	/** Motivo por el que no se puede construir, para el tooltip. */
	restriction: string | null;
	buildingId: number | null;
}

// ───────────────────────── Estructuras ─────────────────────────

export type BuildingFamily = 'offensive' | 'control' | 'units' | 'support' | 'economy';
export type DamageType = 'physical' | 'magic' | 'fire';
/**
 * Cómo actúa una estructura:
 *  single: proyectil a un objetivo · splash: área · pierce: atraviesa en línea
 *  pulse: efecto periódico en todo su alcance · trap: trampas sobre el camino
 *  units: genera unidades · support: aura pasiva · none: económica
 */
export type AttackKind = 'single' | 'splash' | 'pierce' | 'pulse' | 'trap' | 'units' | 'support' | 'none';
export type TargetLayer = 'ground' | 'air' | 'both';
export type TargetMode = 'first' | 'strongest' | 'closest';
export type ProjectileKind = 'arrow' | 'bolt' | 'cannonball' | 'fireball' | 'iceshard' | 'enemyArrow';

export interface UnitStats {
	count: number;
	hp: number;
	damage: number;
	cooldown: number;
	/** Reducción de daño recibido (0..1). */
	armor: number;
	speed: number;
	/** Segundos para reaparecer tras morir. */
	respawn: number;
	/** Multiplicador de daño contra enemigos grandes (tamaño ≥ 1.2). */
	vsLarge?: number;
	/** Multiplicador del primer golpe de cada combate (carga). */
	charge?: number;
}

export interface BuildingLevelStats {
	/** Nombre de la evolución (Puesto de guardia, Torre de vigilancia…). */
	name: string;
	hp: number;
	damage: number;
	/** Alcance en casillas. */
	range: number;
	/** Segundos entre ataques / pulsos / reactivación. */
	cooldown: number;
	splashRadius?: number;
	/** Fracción de armadura ignorada (0..1). */
	armorPierce?: number;
	/** Nº de enemigos que atraviesa un virote. */
	pierceCount?: number;
	slow?: { pct: number; duration: number };
	/** Cada N impactos el objetivo queda congelado (determinista). */
	freezeEvery?: number;
	freezeDuration?: number;
	burn?: { dps: number; duration: number };
	/** Reduce la armadura del enemigo (fracción) durante 3 s. */
	weaken?: number;
	/** Inmoviliza (s). */
	root?: number;
	/** Trampas simultáneas. */
	traps?: number;
	units?: UnitStats;
	/** Bonificaciones que proyecta una estructura de apoyo. */
	aura?: { damagePct?: number; rangeAdd?: number; ratePct?: number; unitArmor?: number; heal?: number; repair?: number; incomePct?: number };
	/** Oro generado al completar cada oleada. */
	incomePerWave?: number;
	/** Interés al final de cada oleada: fracción del oro guardado, con tope. */
	interest?: { rate: number; cap: number };
	projectileSpeed?: number;
	/** Texto corto con la novedad de este nivel. */
	perk?: string;
}

export interface BuildingDef {
	id: string;
	name: string;
	family: BuildingFamily;
	description: string;
	/** Coste del nivel 1. El valor de un nivel n es baseCost · 2^(n-1). */
	baseCost: number;
	attack: AttackKind;
	damageType: DamageType;
	targets: TargetLayer;
	projectile: ProjectileKind | 'none';
	/** Clave del generador de sprites. */
	sprite: string;
	/** Exactamente 6 niveles. */
	levels: BuildingLevelStats[];
	/** Texto de requisito de desbloqueo (informativo). */
	requirement: string;
	/** Etiquetas cortas de rol para la interfaz. */
	tags: string[];
}

/** Bonificaciones activas sobre una estructura (calculadas al cambiar el tablero). */
export interface BuffState {
	damagePct: number;
	rangeAdd: number;
	ratePct: number;
	unitArmor: number;
	incomePct: number;
	sources: { ruleId: string; sourceId: number; label: string; stat: 'damagePct' | 'rangeAdd' | 'ratePct' | 'unitArmor' | 'incomePct'; value: number }[];
}

export interface Building {
	id: number;
	defId: string;
	level: number;
	tileX: number;
	tileY: number;
	hp: number;
	maxHp: number;
	cooldownLeft: number;
	targetMode: TargetMode;
	/** Oro total invertido (para reembolsos). */
	invested: number;
	buffs: BuffState;
	/** Contador de impactos (congelación determinista). */
	hitCounter: number;
	/** Punto de reunión de las unidades (barracas). */
	rally: Vec2 | null;
	/** Congelada por un jefe: no ataca. */
	disabledTime: number;
	/** Aceleración temporal de cadencia (habilidades de héroe). */
	boostPct: number;
	boostTime: number;
	/** Temporizadores visuales (los lee el renderer). */
	shotAnim: number;
	mergeAnim: number;
	buildAnim: number;
	damageFlash: number;
	aimAngle: number;
	kills: number;
}

export interface Unit {
	id: number;
	barracksId: number;
	/** Índice dentro de la formación. */
	slot: number;
	x: number;
	y: number;
	hp: number;
	maxHp: number;
	alive: boolean;
	respawnLeft: number;
	cooldownLeft: number;
	targetId: number | null;
	/** Aún no ha golpeado en este combate (carga). */
	fresh: boolean;
	facing: 1 | -1;
	animTime: number;
	hitFlash: number;
	attackAnim: number;
	/** Bendición temporal (Última defensa). */
	buffTime: number;
}

export interface Trap {
	id: number;
	ownerId: number;
	x: number;
	y: number;
	armed: boolean;
	rearm: number;
	triggerAnim: number;
}

// ───────────────────────── Enemigos ─────────────────────────

export type EnemyBehavior = 'walker' | 'runner' | 'tank' | 'brute' | 'raider' | 'archer' | 'flyer' | 'healer' | 'summoner' | 'siege' | 'bomber' | 'minion' | 'boss';

export type BossAbilityKind = 'charge' | 'summon' | 'freezeTowers' | 'burrow' | 'bombard' | 'shield' | 'heal' | 'stomp' | 'flight';

export interface BossAbility {
	kind: BossAbilityKind;
	/** Segundos entre usos (0 = solo al entrar en la fase). */
	cooldown: number;
	/** Fase mínima (0 = desde el principio). */
	minPhase: number;
	/** Fase máxima en la que se usa (incluida). */
	maxPhase?: number;
	enemy?: string;
	count?: number;
	radius?: number;
	damage?: number;
	duration?: number;
	pct?: number;
}

export interface BossConfig {
	title: string;
	/** Umbrales de vida (fracción) que abren cada fase: [0.66, 0.33] → 3 fases. */
	phases: number[];
	abilities: BossAbility[];
	/** Coraza que absorbe daño hasta romperse. */
	shell?: { points: number; reduction: number };
	/** Aura que protege y acelera a los enemigos cercanos. */
	aura?: { radius: number; damageReduction: number; speedMul: number };
	/** Aura que ralentiza la cadencia de tus estructuras cercanas. */
	chill?: { radius: number; ratePenalty: number };
	weakness: string;
}

export interface EnemyDef {
	id: string;
	name: string;
	description: string;
	/** Texto breve que explica la amenaza al jugador. */
	threat: string;
	hp: number;
	/** Casillas por segundo. */
	speed: number;
	/** Daño a la fortaleza al alcanzarla. */
	damage: number;
	/** Daño cuerpo a cuerpo a unidades y estructuras. */
	melee: number;
	/** Reducción de daño físico (0..1). */
	armor: number;
	/** Reducción de daño mágico (0..1). */
	magicResist: number;
	reward: number;
	behavior: EnemyBehavior;
	flying: boolean;
	/** No puede ser bloqueado por unidades. */
	unblockable?: boolean;
	/** Ataca a distancia a unidades y estructuras. */
	ranged?: { range: number; damage: number; cooldown: number };
	heal?: { radius: number; pct: number; cooldown: number };
	summon?: { enemy: string; count: number; cooldown: number; max: number };
	/** Se detiene a atacar estructuras dentro de este radio. */
	siege?: { range: number; damage: number; cooldown: number };
	explode?: { radius: number; damage: number; fuse: number };
	boss?: BossConfig;
	weakness: string;
	priority: string;
	sprite: string;
	/** Escala visual relativa (≥1.2 cuenta como "grande"). */
	size: number;
}

export interface Enemy {
	id: number;
	defId: string;
	hp: number;
	maxHp: number;
	pathIndex: number;
	flying: boolean;
	/** Distancia recorrida a lo largo del camino (casillas). */
	distance: number;
	x: number;
	y: number;
	alive: boolean;
	// Estados alterados
	slowPct: number;
	slowTime: number;
	freezeTime: number;
	rootTime: number;
	burnDps: number;
	burnTime: number;
	weakenPct: number;
	weakenTime: number;
	/** Recibe más daño (maldición). */
	vulnPct: number;
	vulnTime: number;
	/** Unidad o héroe que lo bloquea. */
	blockedBy: number | null;
	/** Estructura que está asediando. */
	siegeTarget: number | null;
	attackCooldown: number;
	specialTimer: number;
	summoned: number;
	fuse: number;
	// Jefes
	phase: number;
	abilityTimers: number[];
	invulnTime: number;
	chargeTime: number;
	burrowTime: number;
	flightTime: number;
	shell: number;
	/** Visual */
	hitFlash: number;
	animTime: number;
	attackAnim: number;
	facing: 1 | -1;
}

// ───────────────────────── Proyectiles ─────────────────────────

export interface Projectile {
	id: number;
	kind: ProjectileKind;
	sourceId: number;
	targetId: number;
	/** Objetivo hostil (proyectiles enemigos): unidad o estructura. */
	hostileTarget?: { kind: 'unit' | 'building'; id: number; hero?: boolean };
	x: number;
	y: number;
	sx: number;
	sy: number;
	tx: number;
	ty: number;
	/** Dirección (virotes perforantes). */
	dx: number;
	dy: number;
	travelled: number;
	maxTravel: number;
	hits: number[];
	pierceLeft: number;
	/** 0..1 de progreso en proyectiles de arco. */
	t: number;
	duration: number;
	speed: number;
	damage: number;
	damageType: DamageType;
	armorPierce: number;
	splashRadius: number;
	/** Disparado por el héroe (aplica sus efectos pasivos al impactar). */
	fromHero?: boolean;
	alive: boolean;
}

// ───────────────────────── Héroes ─────────────────────────

export type HeroRole = 'Tanque' | 'Daño a distancia' | 'Apoyo' | 'Control' | 'Daño físico' | 'Debilitamiento' | 'Antiaéreo' | 'Daño de área' | 'Curación' | 'Equilibrado';

export type HeroAbilityId = 'royalShield' | 'arrowRain' | 'emergencyRepair' | 'glacialStorm' | 'charge' | 'curse' | 'piercingShot' | 'meteor' | 'restoringLight' | 'lastStand';

export type HeroPassiveId = 'bulwark' | 'hawkEye' | 'smithAura' | 'frostTouch' | 'cleave' | 'hex' | 'skyHunter' | 'embers' | 'blessing' | 'legacy';

export interface HeroDef {
	id: string;
	name: string;
	title: string;
	role: HeroRole;
	description: string;
	story: string;
	stats: {
		hp: number;
		damage: number;
		range: number;
		cooldown: number;
		speed: number;
		armor: number;
		damageType: DamageType;
		/** Cuerpo a cuerpo: bloquea enemigos. */
		melee: boolean;
		block: number;
		projectile?: ProjectileKind;
	};
	passive: { id: HeroPassiveId; name: string; description: string };
	active: { id: HeroAbilityId; name: string; description: string; cooldown: number; targeted: 'self' | 'area' | 'line' | 'point'; radius: number; range: number };
	/** Hito de campaña que lo desbloquea (null = disponible desde el inicio). */
	unlockLevel: string | null;
	unlockText: string;
	/** Desbloqueo anticipado opcional con medallas (sin azar, coste fijo). */
	medalCost: number;
	sprite: string;
	color: string;
}

export interface Hero {
	id: number;
	defId: string;
	level: number;
	x: number;
	y: number;
	targetX: number;
	targetY: number;
	hp: number;
	maxHp: number;
	alive: boolean;
	respawnLeft: number;
	attackCooldown: number;
	abilityCooldown: number;
	/** Enemigos bloqueados ahora mismo. */
	blocking: number[];
	/** Escudo/defensa activa (s). */
	shieldTime: number;
	/** Embestida en curso. */
	dash: { fromX: number; fromY: number; toX: number; toY: number; t: number } | null;
	facing: 1 | -1;
	animTime: number;
	hitFlash: number;
	attackAnim: number;
	castAnim: number;
	kills: number;
	shots: number;
}

// ───────────────────────── Niveles y oleadas ─────────────────────────

export interface SpawnGroup {
	enemy: string;
	count: number;
	/** Segundos entre apariciones dentro del grupo. */
	interval: number;
	/** Segundos desde el inicio de la oleada hasta el primer enemigo del grupo. */
	delay: number;
	/** Índice de la entrada (si hay varias). */
	spawn?: number;
}

export interface WaveDef {
	groups: SpawnGroup[];
	/** Oro por completar la oleada. */
	clearBonus: number;
}

export type SecondaryObjective =
	| { type: 'noLeak'; label: string }
	| { type: 'maxBuildings'; count: number; label: string }
	| { type: 'maxSpent'; gold: number; label: string }
	| { type: 'minMergeLevel'; level: number; label: string }
	| { type: 'heroKills'; count: number; label: string }
	| { type: 'forbid'; defId: string; label: string }
	| { type: 'bossTime'; seconds: number; label: string }
	| { type: 'noStructureLost'; label: string }
	| { type: 'none'; label: string };

export type TutorialStep = 'build' | 'merge' | 'startWave' | 'economy' | 'targeting' | 'units' | 'hero';

export interface LevelDef {
	id: string;
	regionId: string;
	/** 1..100 (0 = campo de pruebas) */
	number: number;
	name: string;
	description: string;
	difficulty: number;
	/** Mapa ASCII. Leyenda en maps/parseMap.ts */
	map: string[];
	startGold: number;
	fortressHp: number;
	/** Multiplicador de vida de los enemigos en este nivel. */
	enemyHpScale: number;
	availableBuildings: string[];
	waves: WaveDef[];
	secondary: SecondaryObjective;
	rewards: { essence: number; medals: number };
	/** Segundos de pausa entre oleadas antes de lanzar la siguiente. */
	betweenWaves: number;
	tutorial?: TutorialStep[];
	boss?: string;
	/** Enemigos que se presentan en este nivel (ficha de amenazas). */
	newEnemies?: string[];
	/** Nivel fuera de la campaña (no da recompensas ni progreso). */
	sandbox?: boolean;
	/** Consejo que se muestra al empezar (nueva mecánica, jefe…). */
	intro?: string;
	/** Rutas de diseño (para validar que el mapa no tiene atajos). */
	routes?: number[][];
	/** Receta de oleadas (herramientas de calibración). */
	recipe?: import('./campaign/waves').WaveRecipe;
}

export interface RegionDef {
	id: string;
	number: number;
	name: string;
	subtitle: string;
	palette: { grass: string; grassDark: string; path: string; accent: string };
	levels: string[];
	/** Estructuras que se desbloquean al llegar a la región. */
	unlocks: string[];
}

// ───────────────────────── Estado de partida ─────────────────────────

export type GamePhase = 'prep' | 'wave' | 'between' | 'victory' | 'defeat';

export interface GameStats {
	kills: number;
	goldSpent: number;
	goldEarned: number;
	leaks: number;
	maxBuildings: number;
	highestLevel: number;
	merges: number;
	structuresLost: number;
	unitsLost: number;
	heroKills: number;
	abilitiesUsed: number;
	/** Tipos de estructura construidos en la partida. */
	builtTypes: string[];
	/** Segundos que se tardó en derrotar al jefe (null si no hubo). */
	bossKillTime: number | null;
	time: number;
}

export type GameEvent =
	| { type: 'build'; x: number; y: number; defId: string }
	| { type: 'merge'; x: number; y: number; level: number }
	| { type: 'upgrade'; x: number; y: number; level: number }
	| { type: 'sell'; x: number; y: number; gold: number }
	| { type: 'repair'; x: number; y: number }
	| { type: 'shot'; x: number; y: number; kind: ProjectileKind }
	| { type: 'hit'; x: number; y: number; damage: number; crit: boolean }
	| { type: 'explosion'; x: number; y: number; radius: number; kind: 'cannon' | 'fire' | 'bomb' }
	| { type: 'pulse'; x: number; y: number; radius: number }
	| { type: 'freeze'; x: number; y: number }
	| { type: 'trap'; x: number; y: number }
	| { type: 'heal'; x: number; y: number; radius: number; target: 'enemy' | 'ally' }
	| { type: 'summon'; x: number; y: number }
	| { type: 'death'; x: number; y: number; defId: string; reward: number; facing: 1 | -1 }
	| { type: 'unitDeath'; x: number; y: number; defId: string }
	| { type: 'structureHit'; x: number; y: number; damage: number }
	| { type: 'destroyed'; x: number; y: number; defId: string }
	| { type: 'leak'; x: number; y: number; damage: number }
	| { type: 'gold'; x: number; y: number; amount: number }
	| { type: 'waveStart'; wave: number }
	| { type: 'waveClear'; wave: number; bonus: number; income: number }
	| { type: 'ability'; ability: HeroAbilityId; x: number; y: number; radius: number; x2?: number; y2?: number }
	| { type: 'heroDeath'; x: number; y: number }
	| { type: 'heroRespawn'; x: number; y: number }
	| { type: 'bossSpawn'; defId: string; x: number; y: number }
	| { type: 'bossPhase'; defId: string; phase: number; x: number; y: number }
	| { type: 'bossAbility'; kind: BossAbilityKind; x: number; y: number; radius: number }
	| { type: 'shellBreak'; x: number; y: number }
	| { type: 'immune'; x: number; y: number }
	| { type: 'victory' }
	| { type: 'defeat' }
	| { type: 'error'; message: string };

export interface LevelResult {
	levelId: string;
	victory: boolean;
	stars: number;
	fortressHpRatio: number;
	secondaryMet: boolean;
	stats: GameStats;
	/** Héroe usado (id de definición) o null. */
	heroId: string | null;
}
