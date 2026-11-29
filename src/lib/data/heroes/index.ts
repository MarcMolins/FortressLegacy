import type { HeroDef } from '$lib/game/types';

/**
 * Los 10 héroes. Todos se desbloquean con hitos concretos de campaña (sin azar ni fragmentos).
 * Opcionalmente se pueden adelantar con un número fijo de medallas.
 * Ninguno es imprescindible: todos los niveles se pueden superar sin héroe.
 */
export const HEROES: HeroDef[] = [
	{
		id: 'aldric',
		name: 'Aldric',
		title: 'Caballero defensor',
		role: 'Tanque',
		description: 'Muro viviente. Bloquea a dos enemigos a la vez y aguanta lo que otros no pueden.',
		story: 'Último capitán de la guardia del Trono antes de la Caída. Juró no volver a abandonar una muralla, y cada fortaleza que levantas le recuerda la que perdió.',
		stats: { hp: 420, damage: 12, range: 0.65, cooldown: 1, speed: 1.6, armor: 0.4, damageType: 'physical', melee: true, block: 2 },
		passive: { id: 'bulwark', name: 'Baluarte', description: 'Bloquea hasta 2 enemigos a la vez y regenera vida fuera de combate.' },
		active: { id: 'royalShield', name: 'Escudo real', description: 'Durante 6 s recibe un 70% menos de daño y atrae a los enemigos cercanos, bloqueando hasta 4.', cooldown: 25, targeted: 'self', radius: 2, range: 0 },
		unlockLevel: null,
		unlockText: 'Disponible desde el inicio.',
		medalCost: 0,
		sprite: 'aldric',
		color: '#4a6f99'
	},
	{
		id: 'lyra',
		name: 'Lyra',
		title: 'Arquera del bosque',
		role: 'Daño a distancia',
		description: 'Gran alcance y precisión. Cada cuarto disparo es crítico.',
		story: 'Creció entre los robles del Bosque Maldito antes de que la sombra lo tomara. Conoce cada sendero y no falla dos veces.',
		stats: { hp: 190, damage: 18, range: 3.4, cooldown: 0.7, speed: 1.9, armor: 0.1, damageType: 'physical', melee: false, block: 0, projectile: 'arrow' },
		passive: { id: 'hawkEye', name: 'Ojo de halcón', description: 'Cada 4.º disparo inflige el doble de daño.' },
		active: { id: 'arrowRain', name: 'Lluvia de flechas', description: 'Durante 2 s cae una lluvia de flechas en un área, golpeando a todos los enemigos 8 veces.', cooldown: 18, targeted: 'area', radius: 1.5, range: 5 },
		unlockLevel: 'r1-l10',
		unlockText: 'Completa el nivel 10 (Región 1).',
		medalCost: 3,
		sprite: 'lyra',
		color: '#55803b'
	},
	{
		id: 'borin',
		name: 'Borin',
		title: 'Maestro herrero',
		role: 'Apoyo',
		description: 'Las estructuras cercanas a Borin golpean más fuerte. Repara defensas en apuros.',
		story: 'Forjó las puertas de media docena de castillos. Dice que una torre bien remachada vale más que diez espadas, y suele tener razón.',
		stats: { hp: 320, damage: 14, range: 0.65, cooldown: 1.1, speed: 1.4, armor: 0.3, damageType: 'physical', melee: true, block: 1 },
		passive: { id: 'smithAura', name: 'Martillo y yunque', description: 'Las estructuras a 2.5 casillas de Borin hacen un 15% más de daño (respeta el tope de sinergias).' },
		active: { id: 'emergencyRepair', name: 'Reparación de emergencia', description: 'Repara un 50% de la vida de las estructuras en un radio de 3 y acelera su cadencia un 30% durante 8 s.', cooldown: 30, targeted: 'self', radius: 3, range: 0 },
		unlockLevel: 'r2-l10',
		unlockText: 'Completa el nivel 20 (Región 2).',
		medalCost: 6,
		sprite: 'borin',
		color: '#9c7a34'
	},
	{
		id: 'freya',
		name: 'Freya',
		title: 'Maga de hielo',
		role: 'Control',
		description: 'Sus ataques ralentizan. Su tormenta congela oleadas enteras.',
		story: 'Guardiana de los pasos de las Montañas Heladas. Habla poco y nunca con prisa: sabe que el frío termina alcanzando a todos.',
		stats: { hp: 180, damage: 10, range: 2.9, cooldown: 1, speed: 1.7, armor: 0.1, damageType: 'magic', melee: false, block: 0, projectile: 'iceshard' },
		passive: { id: 'frostTouch', name: 'Toque gélido', description: 'Sus ataques ralentizan un 30% durante 2 s.' },
		active: { id: 'glacialStorm', name: 'Tormenta glacial', description: 'Congela 2 s a todos los enemigos de un área y después los ralentiza un 50% durante 4 s.', cooldown: 22, targeted: 'area', radius: 2, range: 5 },
		unlockLevel: 'r3-l10',
		unlockText: 'Completa el nivel 30 (Región 3).',
		medalCost: 9,
		sprite: 'freya',
		color: '#7fb3c6'
	},
	{
		id: 'kael',
		name: 'Kael',
		title: 'Guerrero errante',
		role: 'Daño físico',
		description: 'Sus golpes alcanzan a varios enemigos a la vez. Embiste a través de las líneas enemigas.',
		story: 'Mercenario del Desierto Rojo que cambió de bando al ver arder su aldea. Pelea como vive: sin mirar atrás.',
		stats: { hp: 330, damage: 26, range: 0.7, cooldown: 0.9, speed: 2, armor: 0.25, damageType: 'physical', melee: true, block: 1 },
		passive: { id: 'cleave', name: 'Tajo amplio', description: 'Cada golpe alcanza también a 2 enemigos cercanos.' },
		active: { id: 'charge', name: 'Embestida', description: 'Carga hasta un punto: inflige el triple de daño a todos los enemigos que atraviesa y los hace retroceder.', cooldown: 15, targeted: 'line', radius: 0.6, range: 3.5 },
		unlockLevel: 'r4-l10',
		unlockText: 'Completa el nivel 40 (Región 4).',
		medalCost: 12,
		sprite: 'kael',
		color: '#a23e30'
	},
	{
		id: 'morgana',
		name: 'Morgana',
		title: 'Hechicera de la penumbra',
		role: 'Debilitamiento',
		description: 'Reduce la armadura enemiga y hace que reciban más daño de todas las fuentes.',
		story: 'Estudió la corrupción para entenderla y casi la consume. Ahora la vuelve contra quienes la trajeron.',
		stats: { hp: 180, damage: 12, range: 2.9, cooldown: 1, speed: 1.7, armor: 0.1, damageType: 'magic', melee: false, block: 0, projectile: 'iceshard' },
		passive: { id: 'hex', name: 'Maleficio', description: 'Sus ataques reducen la armadura del objetivo un 15% durante 3 s.' },
		active: { id: 'curse', name: 'Maldición', description: 'Durante 6 s, los enemigos de un área pierden un 40% de armadura y reciben un 30% más de daño.', cooldown: 20, targeted: 'area', radius: 1.8, range: 5 },
		unlockLevel: 'r5-l10',
		unlockText: 'Completa el nivel 50 (Región 5).',
		medalCost: 15,
		sprite: 'morgana',
		color: '#7a3a6a'
	},
	{
		id: 'theron',
		name: 'Theron',
		title: 'Cazador de bestias',
		role: 'Antiaéreo',
		description: 'Especialista contra voladores: doble daño y el mayor alcance de todos los héroes.',
		story: 'Rastreó a los dragones del Reino Hundido durante veinte inviernos. Lleva sus escamas como recordatorio de que todo lo que vuela, cae.',
		stats: { hp: 210, damage: 22, range: 3.9, cooldown: 1.1, speed: 1.8, armor: 0.15, damageType: 'physical', melee: false, block: 0, projectile: 'bolt' },
		passive: { id: 'skyHunter', name: 'Cazador del cielo', description: 'Inflige el doble de daño a enemigos voladores y los prioriza.' },
		active: { id: 'piercingShot', name: 'Disparo perforante', description: 'Un virote atraviesa todo en línea recta (6 casillas): daño enorme, doble contra voladores.', cooldown: 14, targeted: 'line', radius: 0.45, range: 6 },
		unlockLevel: 'r6-l10',
		unlockText: 'Completa el nivel 60 (Región 6).',
		medalCost: 18,
		sprite: 'theron',
		color: '#5a5a2e'
	},
	{
		id: 'ignis',
		name: 'Ignis',
		title: 'Mago de fuego',
		role: 'Daño de área',
		description: 'Bolas de fuego que queman en área. Su meteoro arrasa grupos enteros.',
		story: 'Lo expulsaron de la academia por incendiar la biblioteca. Las Tierras de Ceniza le parecieron, por fin, un sitio a su medida.',
		stats: { hp: 175, damage: 14, range: 2.9, cooldown: 1.4, speed: 1.7, armor: 0.1, damageType: 'fire', melee: false, block: 0, projectile: 'fireball' },
		passive: { id: 'embers', name: 'Brasas', description: 'Sus ataques explotan en un área pequeña y queman 2 s.' },
		active: { id: 'meteor', name: 'Meteoro', description: 'Tras 0.8 s cae un meteoro: gran daño de fuego en área y quemadura.', cooldown: 24, targeted: 'area', radius: 1.6, range: 5 },
		unlockLevel: 'r7-l10',
		unlockText: 'Completa el nivel 70 (Región 7).',
		medalCost: 21,
		sprite: 'ignis',
		color: '#e57c2c'
	},
	{
		id: 'selene',
		name: 'Selene',
		title: 'Sacerdotisa de la Luz',
		role: 'Curación',
		description: 'Mantiene vivas a tus unidades y en pie a tus defensas.',
		story: 'Custodia la última llama del Santuario de la Luz. Donde camina, las heridas se cierran y las piedras recuerdan su forma.',
		stats: { hp: 230, damage: 9, range: 2.7, cooldown: 1, speed: 1.7, armor: 0.15, damageType: 'magic', melee: false, block: 0, projectile: 'iceshard' },
		passive: { id: 'blessing', name: 'Bendición', description: 'Cura 4 de vida por segundo a las unidades a 2 casillas y a sí misma.' },
		active: { id: 'restoringLight', name: 'Luz restauradora', description: 'Cura un 60% a unidades y héroe en un radio de 3, repara un 25% las estructuras y devuelve 2 de vida a la fortaleza.', cooldown: 30, targeted: 'self', radius: 3, range: 0 },
		unlockLevel: 'r8-l10',
		unlockText: 'Completa el nivel 80 (Región 8).',
		medalCost: 24,
		sprite: 'selene',
		color: '#e6d6ad'
	},
	{
		id: 'arkhon',
		name: 'Arkhon',
		title: 'Guardián legendario',
		role: 'Equilibrado',
		description: 'Buen daño, buena defensa y un aura que acelera las estructuras cercanas.',
		story: 'Nadie sabe cuántos siglos lleva guardando el Trono. Despierta solo cuando el reino está a punto de caer.',
		stats: { hp: 400, damage: 22, range: 0.7, cooldown: 1, speed: 1.7, armor: 0.35, damageType: 'physical', melee: true, block: 2 },
		passive: { id: 'legacy', name: 'Legado', description: 'Las estructuras a 2.5 casillas disparan un 12% más rápido.' },
		active: { id: 'lastStand', name: 'Última defensa', description: 'Durante 8 s, Arkhon y las unidades en un radio de 3 hacen un 50% más de daño y reciben un 40% menos. La fortaleza no recibe daño durante 4 s.', cooldown: 35, targeted: 'self', radius: 3, range: 0 },
		unlockLevel: 'r9-l10',
		unlockText: 'Completa el nivel 90 (Región 9).',
		medalCost: 30,
		sprite: 'arkhon',
		color: '#d6ac52'
	}
];

export const HERO_MAX_LEVEL = 10;
/** Experiencia total necesaria para cada nivel (índice = nivel - 1). */
export const HERO_XP: number[] = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];

export function heroLevelFromXp(xp: number): number {
	let lv = 1;
	for (let i = 0; i < HERO_XP.length; i++) if (xp >= HERO_XP[i]) lv = i + 1;
	return lv;
}

/** Multiplicador de vida y daño por nivel (+7% por nivel). */
export function heroStatMul(level: number): number {
	return 1 + 0.07 * (level - 1);
}

/** Potencia de la habilidad activa por nivel (+5% por nivel). */
export function heroPowerMul(level: number): number {
	return 1 + 0.05 * (level - 1);
}

const byId = new Map(HEROES.map((h) => [h.id, h]));
export function getHeroDef(id: string): HeroDef {
	const d = byId.get(id);
	if (!d) throw new Error(`Héroe desconocido: ${id}`);
	return d;
}
