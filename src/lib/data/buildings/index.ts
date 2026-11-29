import type { BuildingDef, BuildingFamily, BuildingLevelStats } from '$lib/game/types';

export const MAX_LEVEL = 6;

/** Genera los 6 niveles a partir de una base y factores de crecimiento por nivel. */
function grow(
	names: string[],
	base: Omit<BuildingLevelStats, 'name'>,
	per: { hp?: number; damage?: number; range?: number; cooldown?: number; splash?: number },
	extra: (i: number) => Partial<BuildingLevelStats> = () => ({})
): BuildingLevelStats[] {
	return names.map((name, i) => {
		const s: BuildingLevelStats = {
			...base,
			name,
			hp: Math.round(base.hp * Math.pow(per.hp ?? 1.5, i)),
			damage: Math.round(base.damage * Math.pow(per.damage ?? 1, i)),
			range: +(base.range + (per.range ?? 0) * i).toFixed(2),
			cooldown: +(base.cooldown * Math.pow(per.cooldown ?? 1, i)).toFixed(2)
		};
		if (base.splashRadius !== undefined) s.splashRadius = +(base.splashRadius + (per.splash ?? 0) * i).toFixed(2);
		return { ...s, ...extra(i) };
	});
}

const pick = <T>(arr: T[], i: number) => arr[Math.min(i, arr.length - 1)];

// ═════════════════════════ A · OFENSIVAS ═════════════════════════

/** Daño individual, barata y versátil. Columna vertebral de las primeras regiones. */
const archer: BuildingDef = {
	id: 'archer',
	name: 'Torre de arqueros',
	family: 'offensive',
	description: 'Dispara flechas a un único objetivo. Barata y versátil; alcanza enemigos voladores.',
	baseCost: 50,
	attack: 'single',
	damageType: 'physical',
	targets: 'both',
	projectile: 'arrow',
	sprite: 'archer',
	requirement: 'Región 1: Las Tierras Verdes.',
	tags: ['Individual', 'Antiaéreo'],
	levels: [
		{ name: 'Puesto de guardia', hp: 100, damage: 8, range: 2.5, cooldown: 0.8, projectileSpeed: 11 },
		{ name: 'Atalaya', hp: 160, damage: 16, range: 2.75, cooldown: 0.76, projectileSpeed: 12, perk: '+alcance' },
		{ name: 'Torre de arqueros', hp: 260, damage: 32, range: 3, cooldown: 0.72, projectileSpeed: 13, perk: 'Disparo más rápido' },
		{ name: 'Torre de tiradores', hp: 400, damage: 64, range: 3.25, cooldown: 0.8, armorPierce: 0.35, projectileSpeed: 16, perk: 'Flechas de punzón: ignora 35% de armadura' },
		{ name: 'Fortaleza arquera', hp: 620, damage: 122, range: 3.5, cooldown: 0.75, armorPierce: 0.4, projectileSpeed: 17, perk: 'Ignora 40% de armadura' },
		{ name: 'Torre de élite', hp: 900, damage: 230, range: 3.75, cooldown: 0.7, armorPierce: 0.5, projectileSpeed: 18, perk: 'Ignora 50% de armadura' }
	]
};

/** Ataque perforante: el virote atraviesa a varios enemigos en línea e ignora armadura. */
const crossbow: BuildingDef = {
	id: 'crossbow',
	name: 'Torre de ballesteros',
	family: 'offensive',
	description: 'Lanza virotes pesados que atraviesan a varios enemigos en línea y perforan armaduras. Lenta pero de gran alcance.',
	baseCost: 70,
	attack: 'pierce',
	damageType: 'physical',
	targets: 'both',
	projectile: 'bolt',
	sprite: 'crossbow',
	requirement: 'Región 2: Bosque Maldito.',
	tags: ['Perforante', 'Largo alcance'],
	levels: grow(
		['Ballesta de campaña', 'Puesto de ballesteros', 'Torre de ballesteros', 'Bastión de virotes', 'Gran escorpión', 'Escorpión real'],
		{ hp: 120, damage: 22, range: 3.2, cooldown: 1.6, armorPierce: 0.4, projectileSpeed: 14 },
		{ hp: 1.55, damage: 1.96, range: 0.2, cooldown: 0.98 },
		(i) => ({ pierceCount: 2 + Math.floor(i / 1.5), armorPierce: +(0.4 + i * 0.06).toFixed(2), perk: pick([undefined, 'Atraviesa 2', 'Atraviesa 3', '+perforación', 'Atraviesa 5', 'Virotes reales'], i) })
	)
};

/** Daño de área. Perfora la mitad de la armadura. Solo terrestres. */
const cannon: BuildingDef = {
	id: 'cannon',
	name: 'Torre de cañón',
	family: 'offensive',
	description: 'Lanza balas que explotan en área e ignoran la mitad de la armadura. No alcanza voladores. Más daño contra enemigos ralentizados.',
	baseCost: 80,
	attack: 'splash',
	damageType: 'physical',
	targets: 'ground',
	projectile: 'cannonball',
	sprite: 'cannon',
	requirement: 'Región 3: Tierras de Hierro.',
	tags: ['Área', 'Antiarmadura'],
	levels: grow(
		['Mortero de campaña', 'Batería de piedra', 'Torre de cañón', 'Bastión de artillería', 'Gran bombarda', 'Ciudadela de asedio'],
		{ hp: 140, damage: 16, range: 2.3, cooldown: 1.8, splashRadius: 0.8, armorPierce: 0.5, projectileSpeed: 1 },
		{ damage: 2.0, range: 0.2, splash: 0.1, cooldown: 0.98, hp: 1.55 },
		(i) => ({ perk: pick([undefined, '+área', '+cadencia', '+área', '+alcance', 'Explosión devastadora'], i) })
	)
};

/** Daño prolongado: prende fuego en un área pequeña. El fuego ignora la armadura. */
const fire: BuildingDef = {
	id: 'fire',
	name: 'Torre de fuego',
	family: 'offensive',
	description: 'Lanza bolas de brea ardiente que queman a los enemigos durante varios segundos. El fuego ignora la armadura.',
	baseCost: 75,
	attack: 'splash',
	damageType: 'fire',
	targets: 'both',
	projectile: 'fireball',
	sprite: 'fire',
	requirement: 'Región 8: Tierras de Ceniza.',
	tags: ['Daño prolongado', 'Ignora armadura'],
	levels: grow(
		['Brasero', 'Torre de brea', 'Torre de fuego', 'Pira ardiente', 'Horno infernal', 'Torre del Dragón'],
		{ hp: 120, damage: 5, range: 2.4, cooldown: 1.4, splashRadius: 0.6, projectileSpeed: 1 },
		{ damage: 1.98, range: 0.18, splash: 0.08, hp: 1.55 },
		(i) => ({
			burn: { dps: Math.round(7 * Math.pow(1.98, i)), duration: 3 + i * 0.2 },
			perk: pick([undefined, '+quemadura', '+área', '+duración', 'Llamas intensas', 'Aliento de dragón'], i)
		})
	)
};

// ═════════════════════════ B · CONTROL ═════════════════════════

/** Ralentiza al impactar; cada N impactos congela (determinista). */
const ice: BuildingDef = {
	id: 'ice',
	name: 'Torre de hielo',
	family: 'control',
	description: 'Proyectiles de escarcha que ralentizan. Cada pocos impactos congela al objetivo por completo.',
	baseCost: 65,
	attack: 'single',
	damageType: 'magic',
	targets: 'both',
	projectile: 'iceshard',
	sprite: 'ice',
	requirement: 'Región 4: Montañas Heladas.',
	tags: ['Ralentiza', 'Congela'],
	levels: grow(
		['Altar de escarcha', 'Torre de escarcha', 'Torre de hielo', 'Aguja glacial', 'Bastión invernal', 'Corona de hielo'],
		{ hp: 110, damage: 5, range: 2.5, cooldown: 1.0, projectileSpeed: 10 },
		{ damage: 2, range: 0.15, hp: 1.55 },
		(i) => ({
			slow: { pct: +(0.3 + i * 0.04).toFixed(2), duration: 2 },
			freezeEvery: pick([5, 5, 4, 4, 3, 3], i),
			freezeDuration: +(0.8 + i * 0.16).toFixed(2),
			perk: pick([undefined, '+ralentización', 'Congela cada 4', '+congelación', 'Congela cada 3', 'Invierno eterno'], i)
		})
	)
};

/** Pulso periódico que ralentiza a todo lo que esté en su alcance. Debilita desde el nivel 3. */
const slow: BuildingDef = {
	id: 'slow',
	name: 'Torre de ralentización',
	family: 'control',
	description: 'Su campana emite pulsos que ralentizan a todos los enemigos terrestres cercanos. Desde el nivel 3 también reduce su armadura.',
	baseCost: 55,
	attack: 'pulse',
	damageType: 'magic',
	targets: 'ground',
	projectile: 'none',
	sprite: 'slow',
	requirement: 'Región 4: Montañas Heladas.',
	tags: ['Control de grupos', 'Debilita'],
	levels: grow(
		['Campana de aviso', 'Campanario', 'Torre de ralentización', 'Gran campanario', 'Torre del Toque Lento', 'Campanario real'],
		{ hp: 120, damage: 0, range: 1.8, cooldown: 1.2 },
		{ range: 0.2, hp: 1.5 },
		(i) => ({
			slow: { pct: +(0.25 + i * 0.05).toFixed(2), duration: 1.5 },
			weaken: i >= 2 ? +(0.1 + (i - 2) * 0.05).toFixed(2) : undefined,
			perk: pick([undefined, '+alcance', 'Debilita 10%', 'Debilita 15%', 'Debilita 20%', 'Toque real'], i)
		})
	)
};

/** Coloca trampas sobre el camino: dañan, inmovilizan y debilitan. Se rearman solas. */
const traps: BuildingDef = {
	id: 'traps',
	name: 'Torre de trampas',
	family: 'control',
	description: 'Coloca cepos en el camino dentro de su alcance. Al pisarlos, el enemigo queda inmovilizado y su armadura se debilita. Se rearman solos.',
	baseCost: 60,
	attack: 'trap',
	damageType: 'physical',
	targets: 'ground',
	projectile: 'none',
	sprite: 'traps',
	requirement: 'Región 4: Montañas Heladas.',
	tags: ['Inmoviliza', 'Debilita'],
	levels: grow(
		['Taller de cepos', 'Puesto trampero', 'Torre de trampas', 'Taller de engranajes', 'Fortín de cuchillas', 'Maestranza de trampas'],
		{ hp: 120, damage: 18, range: 2.0, cooldown: 3.0, armorPierce: 0.3 },
		{ damage: 2.05, range: 0.2, cooldown: 0.93, hp: 1.5 },
		(i) => ({
			traps: pick([2, 3, 3, 4, 5, 6], i),
			weaken: +(0.2 + i * 0.04).toFixed(2),
			root: +(0.5 + i * 0.1).toFixed(2),
			perk: pick([undefined, '3 trampas', '+daño', '4 trampas', '5 trampas', '6 trampas'], i)
		})
	)
};

// ═════════════════════════ C · UNIDADES ═════════════════════════

const barracks: BuildingDef = {
	id: 'barracks',
	name: 'Barracas de infantería',
	family: 'units',
	description: 'Entrena soldados que bloquean el camino y combaten cuerpo a cuerpo. Los caídos reaparecen tras unos segundos.',
	baseCost: 70,
	attack: 'units',
	damageType: 'physical',
	targets: 'ground',
	projectile: 'none',
	sprite: 'barracks',
	requirement: 'Región 1: Las Tierras Verdes.',
	tags: ['Bloqueo', 'Cuerpo a cuerpo'],
	levels: grow(
		['Campamento', 'Barracas', 'Barracas de infantería', 'Cuartel', 'Guarnición', 'Ciudadela de la Guardia'],
		{ hp: 160, damage: 0, range: 2.2, cooldown: 0 },
		{ range: 0.1, hp: 1.5 },
		(i) => ({
			units: {
				count: pick([2, 2, 3, 3, 3, 4], i),
				hp: Math.round(60 * Math.pow(1.75, i)),
				damage: Math.round(6 * Math.pow(1.7, i)),
				cooldown: 1,
				armor: +(0.1 + i * 0.05).toFixed(2),
				speed: 1.4,
				respawn: +(8 - i * 0.6).toFixed(1)
			},
			perk: pick([undefined, '+vida', '3 soldados', '+armadura', 'Veteranos', '4 soldados de élite'], i)
		})
	)
};

const spearmen: BuildingDef = {
	id: 'spearmen',
	name: 'Cuartel de lanceros',
	family: 'units',
	description: 'Lanceros acorazados: aguantan mucho y hacen daño doble a enemigos grandes, pero golpean despacio.',
	baseCost: 90,
	attack: 'units',
	damageType: 'physical',
	targets: 'ground',
	projectile: 'none',
	sprite: 'spearmen',
	requirement: 'Región 3: Tierras de Hierro.',
	tags: ['Muro', 'Antigrandes'],
	levels: grow(
		['Puesto de lanceros', 'Empalizada de picas', 'Cuartel de lanceros', 'Muro de picas', 'Falange', 'Guardia del Rey'],
		{ hp: 180, damage: 0, range: 2.0, cooldown: 0 },
		{ range: 0.1, hp: 1.5 },
		(i) => ({
			units: {
				count: pick([2, 2, 2, 3, 3, 3], i),
				hp: Math.round(100 * Math.pow(1.75, i)),
				damage: Math.round(8 * Math.pow(1.75, i)),
				cooldown: 1.3,
				armor: +(0.25 + i * 0.04).toFixed(2),
				speed: 1.1,
				respawn: 10,
				vsLarge: +(2 + i * 0.1).toFixed(2)
			},
			perk: pick([undefined, '+vida', '+daño vs grandes', '3 lanceros', '+armadura', 'Guardia real'], i)
		})
	)
};

const cavalry: BuildingDef = {
	id: 'cavalry',
	name: 'Cuartel de caballería',
	family: 'units',
	description: 'Jinetes rápidos con gran alcance de patrulla. El primer golpe de cada combate es una carga devastadora.',
	baseCost: 110,
	attack: 'units',
	damageType: 'physical',
	targets: 'ground',
	projectile: 'none',
	sprite: 'cavalry',
	requirement: 'Región 5: Desierto Rojo.',
	tags: ['Carga', 'Contraataque'],
	levels: grow(
		['Cuadra', 'Establo', 'Cuartel de caballería', 'Caballeriza real', 'Escuadrón de lanzas', 'Orden de caballeros'],
		{ hp: 160, damage: 0, range: 3.0, cooldown: 0 },
		{ range: 0.15, hp: 1.5 },
		(i) => ({
			units: {
				count: pick([1, 2, 2, 2, 3, 3], i),
				hp: Math.round(85 * Math.pow(1.75, i)),
				damage: Math.round(13 * Math.pow(1.75, i)),
				cooldown: 0.9,
				armor: +(0.15 + i * 0.04).toFixed(2),
				speed: 2.6,
				respawn: 12,
				charge: 3
			},
			perk: pick([undefined, '2 jinetes', '+vida', '+carga', '3 jinetes', 'Orden de caballeros'], i)
		})
	)
};

// ═════════════════════════ D · APOYO ═════════════════════════

const watchtower: BuildingDef = {
	id: 'watchtower',
	name: 'Torre de vigilancia',
	family: 'support',
	description: 'No ataca. Aumenta el alcance de las torres cercanas; las de ballesteros reciben un 50% extra.',
	baseCost: 60,
	attack: 'support',
	damageType: 'physical',
	targets: 'both',
	projectile: 'none',
	sprite: 'watchtower',
	requirement: 'Región 2: Bosque Maldito.',
	tags: ['+Alcance'],
	levels: grow(
		['Poste de vigía', 'Torre de vigilancia', 'Faro de guardia', 'Gran faro', 'Ojo del reino', 'Faro real'],
		{ hp: 120, damage: 0, range: 1.6, cooldown: 0 },
		{ range: 0.2, hp: 1.5 },
		(i) => ({ aura: { rangeAdd: +(0.3 + i * 0.14).toFixed(2) } })
	)
};

const sanctuary: BuildingDef = {
	id: 'sanctuary',
	name: 'Santuario',
	family: 'support',
	description: 'Cura a las unidades y repara las estructuras cercanas. Las unidades en su radio reciben armadura extra.',
	baseCost: 80,
	attack: 'support',
	damageType: 'magic',
	targets: 'both',
	projectile: 'none',
	sprite: 'sanctuary',
	requirement: 'Región 6: Tierras Corruptas.',
	tags: ['Curación', 'Reparación'],
	levels: grow(
		['Ermita', 'Capilla', 'Santuario', 'Templo', 'Catedral menor', 'Santuario de la Luz'],
		{ hp: 140, damage: 0, range: 1.8, cooldown: 0 },
		{ range: 0.2, hp: 1.5 },
		(i) => ({ aura: { heal: Math.round(4 * Math.pow(1.7, i)), repair: Math.round(3 * Math.pow(1.7, i)), unitArmor: +(0.1 + i * 0.03).toFixed(2) } })
	)
};

const forge: BuildingDef = {
	id: 'forge',
	name: 'Herrería',
	family: 'support',
	description: 'Afila flechas, virotes y armas: aumenta el daño físico de torres y unidades cercanas.',
	baseCost: 75,
	attack: 'support',
	damageType: 'physical',
	targets: 'both',
	projectile: 'none',
	sprite: 'forge',
	requirement: 'Región 3: Tierras de Hierro.',
	tags: ['+Daño físico'],
	levels: grow(
		['Fragua', 'Herrería', 'Herrería de guerra', 'Armería', 'Gran forja', 'Forja real'],
		{ hp: 140, damage: 0, range: 1.6, cooldown: 0 },
		{ range: 0.2, hp: 1.5 },
		(i) => ({ aura: { damagePct: +(0.12 + i * 0.035).toFixed(3) } })
	)
};

// ═════════════════════════ E · ECONÓMICAS ═════════════════════════

const goldMine: BuildingDef = {
	id: 'goldmine',
	name: 'Mina de oro',
	family: 'economy',
	description: 'No defiende. Produce oro al terminar cada oleada. Se amortiza en unas 4 oleadas.',
	baseCost: 60,
	attack: 'none',
	damageType: 'physical',
	targets: 'ground',
	projectile: 'none',
	sprite: 'goldmine',
	requirement: 'Región 1: Las Tierras Verdes.',
	tags: ['Ingresos'],
	levels: [
		{ name: 'Pozo minero', hp: 120, damage: 0, range: 0, cooldown: 0, incomePerWave: 15 },
		{ name: 'Mina de oro', hp: 180, damage: 0, range: 0, cooldown: 0, incomePerWave: 34, perk: '+13% rendimiento' },
		{ name: 'Mina reforzada', hp: 260, damage: 0, range: 0, cooldown: 0, incomePerWave: 75 },
		{ name: 'Galería profunda', hp: 380, damage: 0, range: 0, cooldown: 0, incomePerWave: 160 },
		{ name: 'Gran filón', hp: 540, damage: 0, range: 0, cooldown: 0, incomePerWave: 340 },
		{ name: 'Mina real', hp: 760, damage: 0, range: 0, cooldown: 0, incomePerWave: 720 }
	]
};

const mill: BuildingDef = {
	id: 'mill',
	name: 'Molino',
	family: 'economy',
	description: 'Produce poco por sí solo, pero aumenta mucho el rendimiento de las minas cercanas.',
	baseCost: 50,
	attack: 'support',
	damageType: 'physical',
	targets: 'ground',
	projectile: 'none',
	sprite: 'mill',
	requirement: 'Región 2: Bosque Maldito.',
	tags: ['Ingresos', '+Minas'],
	levels: grow(
		['Molino de mano', 'Molino', 'Molino de viento', 'Gran molino', 'Aceña', 'Molino real'],
		{ hp: 110, damage: 0, range: 1.5, cooldown: 0 },
		{ range: 0.2, hp: 1.5 },
		(i) => ({ incomePerWave: Math.round(6 * Math.pow(2.1, i)), aura: { incomePct: +(0.2 + i * 0.05).toFixed(2) } })
	)
};

const warehouse: BuildingDef = {
	id: 'warehouse',
	name: 'Almacén',
	family: 'economy',
	description: 'Al final de cada oleada te da un interés sobre el oro que no has gastado, hasta su capacidad. Premia ahorrar.',
	baseCost: 70,
	attack: 'none',
	damageType: 'physical',
	targets: 'ground',
	projectile: 'none',
	sprite: 'warehouse',
	requirement: 'Región 5: Desierto Rojo.',
	tags: ['Interés', 'Capacidad'],
	levels: grow(
		['Cobertizo', 'Granero', 'Almacén', 'Gran almacén', 'Lonja', 'Tesorería real'],
		{ hp: 130, damage: 0, range: 0, cooldown: 0 },
		{ hp: 1.5 },
		(i) => ({ interest: { rate: +(0.05 + i * 0.01).toFixed(2), cap: Math.round(10 * Math.pow(2.15, i)) } })
	)
};

export const BUILDINGS: Record<string, BuildingDef> = {
	archer,
	crossbow,
	cannon,
	fire,
	ice,
	slow,
	traps,
	barracks,
	spearmen,
	cavalry,
	watchtower,
	sanctuary,
	forge,
	goldmine: goldMine,
	mill,
	warehouse
};

export const FAMILY_ORDER: BuildingFamily[] = ['offensive', 'control', 'units', 'support', 'economy'];

export function getBuildingDef(id: string): BuildingDef {
	const def = BUILDINGS[id];
	if (!def) throw new Error(`Estructura desconocida: ${id}`);
	return def;
}

export const FAMILY_LABEL: Record<BuildingFamily, string> = {
	offensive: 'Ofensiva',
	control: 'Control',
	units: 'Unidades',
	support: 'Apoyo',
	economy: 'Económica'
};
