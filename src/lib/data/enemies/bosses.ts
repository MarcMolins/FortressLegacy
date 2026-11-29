import type { EnemyDef } from '$lib/game/types';

/**
 * Los 10 jefes regionales. No son enemigos normales con más vida:
 * cada uno tiene fases (por umbral de vida), patrones reconocibles y una debilidad.
 */
const boss = (d: Omit<EnemyDef, 'behavior' | 'flying' | 'magicResist' | 'priority'> & Partial<Pick<EnemyDef, 'magicResist' | 'flying'>>): EnemyDef => ({
	behavior: 'boss',
	flying: false,
	magicResist: 0.2,
	priority: 'Jefe',
	...d
});

export const BOSSES: Record<string, EnemyDef> = {
	meadowGuardian: boss({
		id: 'meadowGuardian',
		name: 'Guardián de las praderas',
		description: 'Un viejo coloso de piedra y musgo despertado por la invasión.',
		threat: 'Embiste a toda velocidad cada pocos segundos y aplasta a las unidades cercanas en su segunda fase.',
		hp: 1500,
		speed: 0.5,
		damage: 15,
		melee: 20,
		armor: 0.2,
		reward: 120,
		weakness: 'Unidades que lo frenen entre embestidas y torres fusionadas',
		sprite: 'meadowGuardian',
		size: 2,
		boss: {
			title: 'Jefe de Las Tierras Verdes',
			phases: [0.5],
			weakness: 'Frénalo con unidades entre embestidas.',
			abilities: [
				{ kind: 'charge', cooldown: 9, minPhase: 0, duration: 1.3, damage: 30 },
				{ kind: 'stomp', cooldown: 10, minPhase: 1, radius: 1.6, damage: 45 }
			]
		}
	}),
	forestBeast: boss({
		id: 'forestBeast',
		name: 'Bestia del bosque',
		description: 'Lobo gigante de la sombra que guía a la manada maldita.',
		threat: 'Invoca corredores sin parar; en la segunda fase invoca más y embiste.',
		hp: 1900,
		speed: 0.6,
		damage: 15,
		melee: 25,
		armor: 0.1,
		reward: 160,
		weakness: 'Daño en área y control cerca del camino',
		sprite: 'forestBeast',
		size: 2,
		boss: {
			title: 'Jefe del Bosque Maldito',
			phases: [0.5],
			weakness: 'Área cerca de su posición para limpiar la manada.',
			abilities: [
				{ kind: 'summon', cooldown: 7, minPhase: 0, maxPhase: 0, enemy: 'runner', count: 4 },
				{ kind: 'summon', cooldown: 5.5, minPhase: 1, enemy: 'runner', count: 6 },
				{ kind: 'charge', cooldown: 10, minPhase: 1, duration: 1, damage: 25 }
			]
		}
	}),
	ironColossus: boss({
		id: 'ironColossus',
		name: 'Coloso de hierro',
		description: 'Gólem acorazado forjado en las minas de las Tierras de Hierro.',
		threat: 'Su coraza absorbe el 85% del daño físico hasta romperse. Después se vuelve más rápido.',
		hp: 2400,
		speed: 0.42,
		damage: 15,
		melee: 35,
		armor: 0.3,
		reward: 200,
		weakness: 'Fuego y magia contra la coraza; cañones y perforación después',
		sprite: 'ironColossus',
		size: 2.1,
		boss: {
			title: 'Jefe de las Tierras de Hierro',
			phases: [0.5],
			weakness: 'Rompe la coraza con fuego o magia.',
			shell: { points: 1400, reduction: 0.85 },
			abilities: [{ kind: 'stomp', cooldown: 9, minPhase: 0, radius: 1.6, damage: 60 }]
		}
	}),
	frostTitan: boss({
		id: 'frostTitan',
		name: 'Titán helado',
		description: 'Gigante de hielo eterno que baja de las cumbres con la tormenta.',
		threat: 'Su aura ralentiza la cadencia de tus torres y congela estructuras enteras durante segundos.',
		hp: 3200,
		speed: 0.42,
		damage: 15,
		melee: 40,
		armor: 0.25,
		reward: 240,
		weakness: 'Torres de largo alcance fuera de su aura; fuego',
		sprite: 'frostTitan',
		size: 2.2,
		boss: {
			title: 'Jefe de las Montañas Heladas',
			phases: [0.5],
			weakness: 'Ataca desde lejos: su aura solo alcanza 2,8 casillas.',
			chill: { radius: 2.8, ratePenalty: 0.5 },
			abilities: [
				{ kind: 'freezeTowers', cooldown: 11, minPhase: 0, radius: 2.5, duration: 3 },
				{ kind: 'freezeTowers', cooldown: 7, minPhase: 1, radius: 3, duration: 3 },
				{ kind: 'stomp', cooldown: 9, minPhase: 1, radius: 1.8, damage: 50 }
			]
		}
	}),
	sandLord: boss({
		id: 'sandLord',
		name: 'Señor de las arenas',
		description: 'Caudillo del Desierto Rojo que domina las dunas y los túneles.',
		threat: 'Se entierra al perder vida y reaparece por otra ruta. Invoca asaltantes.',
		hp: 2600,
		speed: 0.55,
		damage: 15,
		melee: 35,
		armor: 0.2,
		reward: 280,
		weakness: 'Defensas repartidas en todas las rutas',
		sprite: 'sandLord',
		size: 2,
		boss: {
			title: 'Jefe del Desierto Rojo',
			phases: [0.66, 0.33],
			weakness: 'Cubre todas las rutas: cambia de camino dos veces.',
			abilities: [
				{ kind: 'burrow', cooldown: 0, minPhase: 1, duration: 2.5 },
				{ kind: 'burrow', cooldown: 0, minPhase: 2, duration: 2.5 },
				{ kind: 'summon', cooldown: 9, minPhase: 0, enemy: 'raider', count: 4 },
				{ kind: 'summon', cooldown: 8, minPhase: 2, enemy: 'brute', count: 1 }
			]
		}
	}),
	corruptAvatar: boss({
		id: 'corruptAvatar',
		name: 'Avatar de la corrupción',
		description: 'Encarnación de la plaga que pudre las Tierras Corruptas.',
		threat: 'Los enemigos cercanos reciben un 35% menos de daño y se mueven más rápido. Invoca esqueletos y se cura.',
		hp: 4000,
		speed: 0.45,
		damage: 15,
		melee: 30,
		armor: 0.15,
		reward: 320,
		weakness: 'Separar a sus escoltas: daño en área antes de que se reúnan',
		sprite: 'corruptAvatar',
		size: 2,
		boss: {
			title: 'Jefe de las Tierras Corruptas',
			phases: [0.5],
			weakness: 'Mata a su escolta lejos de él.',
			aura: { radius: 2.2, damageReduction: 0.35, speedMul: 1.25 },
			abilities: [
				{ kind: 'summon', cooldown: 6, minPhase: 0, enemy: 'minion', count: 4 },
				{ kind: 'heal', cooldown: 10, minPhase: 1, pct: 0.05 }
			]
		}
	}),
	abyssDragon: boss({
		id: 'abyssDragon',
		name: 'Dragón abisal',
		description: 'Bestia escamosa que surge de las aguas del Reino Hundido.',
		threat: 'Alterna el vuelo (solo antiaéreos le alcanzan) con ataques en tierra, donde quema tus estructuras.',
		hp: 3400,
		speed: 0.6,
		damage: 15,
		melee: 40,
		armor: 0.25,
		reward: 360,
		weakness: 'Antiaéreo para las fases de vuelo; Theron',
		sprite: 'abyssDragon',
		size: 2.2,
		boss: {
			title: 'Jefe del Reino Hundido',
			phases: [0.5],
			weakness: 'Mezcla antiaéreo y defensa terrestre.',
			abilities: [
				{ kind: 'flight', cooldown: 10, minPhase: 0, duration: 5 },
				{ kind: 'bombard', cooldown: 4, minPhase: 0, radius: 2.4, damage: 70 },
				{ kind: 'flight', cooldown: 7, minPhase: 1, duration: 6 }
			]
		}
	}),
	ashDestroyer: boss({
		id: 'ashDestroyer',
		name: 'Destructor de ceniza',
		description: 'Máquina de guerra infernal que arrasa todo a su paso.',
		threat: 'Bombardea tus estructuras a distancia y, en su segunda fase, llama a zapadores explosivos.',
		hp: 3800,
		speed: 0.42,
		damage: 15,
		melee: 40,
		armor: 0.35,
		reward: 400,
		weakness: 'Estructuras lejos del camino y Santuarios que reparen',
		sprite: 'ashDestroyer',
		size: 2.2,
		boss: {
			title: 'Jefe de las Tierras de Ceniza',
			phases: [0.5],
			weakness: 'Defiende desde lejos y repara.',
			abilities: [
				{ kind: 'bombard', cooldown: 4, minPhase: 0, radius: 3.5, damage: 110 },
				{ kind: 'stomp', cooldown: 8, minPhase: 0, radius: 1.6, damage: 60 },
				{ kind: 'summon', cooldown: 8, minPhase: 1, enemy: 'bomber', count: 3 }
			]
		}
	}),
	frontierLord: boss({
		id: 'frontierLord',
		name: 'Señor de la frontera',
		description: 'General de los ejércitos oscuros, maestro de todas las tácticas.',
		threat: 'Tres fases: invoca tropas, después se vuelve invulnerable a ratos y se cura, y al final protege a sus aliados y bombardea.',
		hp: 4000,
		speed: 0.5,
		damage: 15,
		melee: 45,
		armor: 0.3,
		reward: 450,
		weakness: 'Ráfagas de daño entre escudos; Morgana',
		sprite: 'frontierLord',
		size: 2.1,
		boss: {
			title: 'Jefe de la Frontera Oscura',
			phases: [0.66, 0.33],
			weakness: 'Guarda las habilidades de héroe para cuando baje el escudo.',
			aura: { radius: 2, damageReduction: 0.25, speedMul: 1.15 },
			abilities: [
				{ kind: 'summon', cooldown: 8, minPhase: 0, maxPhase: 0, enemy: 'tank', count: 2 },
				{ kind: 'shield', cooldown: 10, minPhase: 1, duration: 3 },
				{ kind: 'heal', cooldown: 12, minPhase: 1, pct: 0.06 },
				{ kind: 'bombard', cooldown: 5, minPhase: 2, radius: 3, damage: 100 },
				{ kind: 'summon', cooldown: 9, minPhase: 2, enemy: 'healer', count: 2 }
			]
		}
	}),
	fallenKing: boss({
		id: 'fallenKing',
		name: 'El Rey Caído',
		description: 'El antiguo soberano del reino, corrompido por la sombra que juró vencer.',
		threat: 'Tres fases: invoca a los muertos y congela tus torres; se teletransporta y se escuda; al final embiste, bombardea y llama a su guardia.',
		hp: 2200,
		speed: 0.36,
		damage: 20,
		melee: 50,
		armor: 0.2,
		reward: 600,
		weakness: 'Todas las mecánicas que has aprendido',
		sprite: 'fallenKing',
		size: 2.3,
		boss: {
			title: 'Jefe final del Trono Caído',
			phases: [0.66, 0.33],
			weakness: 'Si llega a la fortaleza, todo termina. Prepara todas las rutas.',
			abilities: [
				{ kind: 'summon', cooldown: 7, minPhase: 0, maxPhase: 1, enemy: 'minion', count: 6 },
				{ kind: 'freezeTowers', cooldown: 10, minPhase: 0, radius: 2.6, duration: 2.5 },
				{ kind: 'burrow', cooldown: 0, minPhase: 1, duration: 2 },
				{ kind: 'shield', cooldown: 12, minPhase: 1, duration: 2.5 },
				{ kind: 'charge', cooldown: 8, minPhase: 2, duration: 1.2, damage: 60 },
				{ kind: 'bombard', cooldown: 6, minPhase: 2, radius: 3, damage: 110 },
				{ kind: 'summon', cooldown: 12, minPhase: 2, enemy: 'tank', count: 2 }
			]
		}
	})
};
