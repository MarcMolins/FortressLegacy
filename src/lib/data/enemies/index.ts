import { BOSSES } from './bosses';
import type { EnemyDef } from '$lib/game/types';

type Base = Omit<EnemyDef, 'magicResist' | 'flying' | 'size' | 'melee'> & Partial<Pick<EnemyDef, 'magicResist' | 'flying' | 'size' | 'melee'>>;
const def = (d: Base): EnemyDef => ({ magicResist: 0, flying: false, size: 1, melee: 5, ...d });

export const ENEMIES: Record<string, EnemyDef> = {
	soldier: def({
		id: 'soldier',
		name: 'Soldado',
		description: 'Infantería del ejército invasor. Avanza a paso constante.',
		threat: 'Amenaza básica. Peligroso solo en grandes grupos.',
		priority: 'Baja',
		hp: 40,
		speed: 1,
		damage: 1,
		armor: 0,
		reward: 4,
		behavior: 'walker',
		weakness: 'Cualquier torre',
		sprite: 'soldier'
	}),
	runner: def({
		id: 'runner',
		name: 'Corredor',
		description: 'Explorador ligero que corre el doble de rápido que un soldado.',
		threat: 'Muy rápido: atraviesa defensas lentas. Coloca torres al principio del camino.',
		priority: 'Media',
		hp: 22,
		speed: 2,
		damage: 1,
		melee: 3,
		armor: 0,
		reward: 4,
		behavior: 'runner',
		weakness: 'Torres rápidas, hielo y unidades',
		sprite: 'runner',
		size: 0.9
	}),
	tank: def({
		id: 'tank',
		name: 'Acorazado',
		description: 'Guerrero con armadura de placas. Lento, resistente y muy dañino si llega a la fortaleza.',
		threat: 'Armadura del 50%: las flechas pierden la mitad del daño. Concentra el fuego.',
		priority: 'Alta',
		hp: 170,
		speed: 0.6,
		damage: 3,
		melee: 10,
		armor: 0.5,
		reward: 12,
		behavior: 'tank',
		weakness: 'Tiradores (nv. 4+), ballesteros, cañones, fuego y lanceros',
		sprite: 'tank',
		size: 1.25
	}),
	brute: def({
		id: 'brute',
		name: 'Bruto',
		description: 'Mole con una maza enorme. Aplasta a las unidades que intentan bloquearlo.',
		threat: 'Golpea muy fuerte a las unidades. Sus golpes vacían barracas pequeñas.',
		priority: 'Alta',
		hp: 260,
		speed: 0.7,
		damage: 3,
		melee: 22,
		armor: 0.2,
		reward: 14,
		behavior: 'brute',
		weakness: 'Lanceros, hielo y fuego',
		sprite: 'brute',
		size: 1.35
	}),
	raider: def({
		id: 'raider',
		name: 'Asaltante',
		description: 'Saqueador ágil que esquiva a los soldados y no se deja bloquear.',
		threat: 'Imposible de bloquear: atraviesa las líneas de unidades. Necesitas torres.',
		priority: 'Media',
		hp: 70,
		speed: 1.5,
		damage: 2,
		melee: 0,
		armor: 0.1,
		reward: 7,
		behavior: 'raider',
		unblockable: true,
		weakness: 'Torres de arqueros, trampas y ralentización',
		sprite: 'raider'
	}),
	bowman: def({
		id: 'bowman',
		name: 'Arquero enemigo',
		description: 'Dispara mientras camina a unidades y estructuras cercanas al camino.',
		threat: 'Daña tus estructuras y unidades a distancia. Elimínalo antes de que llegue a tus defensas.',
		priority: 'Alta',
		hp: 45,
		speed: 0.9,
		damage: 1,
		melee: 3,
		armor: 0,
		reward: 7,
		behavior: 'archer',
		ranged: { range: 2.2, damage: 8, cooldown: 1.6 },
		weakness: 'Torres de largo alcance y caballería',
		sprite: 'bowman'
	}),
	flyer: def({
		id: 'flyer',
		name: 'Gárgola',
		description: 'Criatura alada que vuela en línea recta hacia la fortaleza ignorando el camino.',
		threat: 'Vuela: ignora el camino, las unidades y las trampas. Solo la alcanzan torres antiaéreas.',
		priority: 'Alta',
		hp: 50,
		speed: 1.2,
		damage: 2,
		melee: 0,
		armor: 0,
		reward: 6,
		behavior: 'flyer',
		flying: true,
		weakness: 'Arqueros, ballesteros, hielo y fuego',
		sprite: 'flyer'
	}),
	healer: def({
		id: 'healer',
		name: 'Sanador',
		description: 'Clérigo corrupto que cura a los enemigos cercanos cada pocos segundos.',
		threat: 'Cura un 10% de la vida a sus aliados cercanos. Elimínalo primero.',
		priority: 'Muy alta',
		hp: 60,
		speed: 0.85,
		damage: 1,
		melee: 3,
		armor: 0,
		magicResist: 0.2,
		reward: 9,
		behavior: 'healer',
		heal: { radius: 1.6, pct: 0.1, cooldown: 2.5 },
		weakness: 'Ballesteros y modo de objetivo «Cercano»',
		sprite: 'healer'
	}),
	summoner: def({
		id: 'summoner',
		name: 'Invocador',
		description: 'Nigromante que levanta esqueletos a su paso.',
		threat: 'Invoca 2 esqueletos cada 6 s. Cuanto más vive, más enemigos hay.',
		priority: 'Muy alta',
		hp: 90,
		speed: 0.7,
		damage: 2,
		melee: 4,
		armor: 0,
		magicResist: 0.3,
		reward: 12,
		behavior: 'summoner',
		summon: { enemy: 'minion', count: 2, cooldown: 6, max: 8 },
		weakness: 'Daño físico concentrado',
		sprite: 'summoner'
	}),
	siege: def({
		id: 'siege',
		name: 'Asediador',
		description: 'Ariete blindado empujado por sapadores. Se detiene a derribar las estructuras junto al camino.',
		threat: 'Prioriza tus estructuras: las golpea hasta destruirlas. Mantén defensas lejos del camino o elimínalo pronto.',
		priority: 'Muy alta',
		hp: 320,
		speed: 0.5,
		damage: 5,
		melee: 12,
		armor: 0.35,
		reward: 18,
		behavior: 'siege',
		siege: { range: 1.3, damage: 40, cooldown: 2 },
		weakness: 'Cañones, fuego y trampas',
		sprite: 'siege',
		size: 1.4
	}),
	bomber: def({
		id: 'bomber',
		name: 'Zapador explosivo',
		description: 'Carga un barril de pólvora y se lanza contra tus estructuras y unidades.',
		threat: 'Explota junto a estructuras o unidades causando mucho daño en área. Si muere antes, solo hiere a las unidades cercanas.',
		priority: 'Muy alta',
		hp: 50,
		speed: 1.3,
		damage: 3,
		melee: 0,
		armor: 0,
		reward: 8,
		behavior: 'bomber',
		explode: { radius: 1.3, damage: 120, fuse: 0.5 },
		weakness: 'Torres de largo alcance',
		sprite: 'bomber'
	}),
	minion: def({
		id: 'minion',
		name: 'Esqueleto',
		description: 'Siervo invocado. Débil, pero llega en número.',
		threat: 'Invocado por los nigromantes. Poca vida y poca recompensa.',
		priority: 'Baja',
		hp: 18,
		speed: 1.1,
		damage: 1,
		melee: 3,
		armor: 0,
		reward: 1,
		behavior: 'minion',
		weakness: 'Daño en área',
		sprite: 'minion',
		size: 0.85
	})
};

Object.assign(ENEMIES, BOSSES);

export function isBoss(id: string): boolean {
	return !!ENEMIES[id]?.boss;
}

export function getEnemyDef(id: string): EnemyDef {
	const def = ENEMIES[id];
	if (!def) throw new Error(`Enemigo desconocido: ${id}`);
	return def;
}
