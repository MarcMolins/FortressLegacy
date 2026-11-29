import type { LevelDef } from '$lib/game/types';
import { bossTime, defineRegion, heroKills, maxB, maxSpent, merge, noLeak } from './define';

/**
 * REGIÓN 1 — LAS TIERRAS VERDES
 * 1-2 introducción · 3-4 combinación · 5 desafío · 6-7 dificultad · 8 prueba · 9 preparación · 10 jefe
 * Niveles 1-3 diseñados a mano (tutorial); 4-10 con recetas.
 */
const HANDMADE: LevelDef[] = [
	{
		id: 'r1-l1',
		regionId: 'r1',
		number: 1,
		name: 'El Camino del Molino',
		description: 'Una columna de saqueadores baja por el viejo camino. Levanta tus primeras torres y aprende a fusionarlas.',
		difficulty: 1,
		map: [
			'TT......T.....TT',
			'S###............',
			'...#......r....T',
			'...#...#####....',
			'.,.#...#...#..T.',
			'...#####...#....',
			'.T.........#..,.',
			'...~~..#####....',
			'...~~..#........',
			'T......######C.T'
		],
		startGold: 120,
		fortressHp: 20,
		enemyHpScale: 1.2,
		availableBuildings: ['archer'],
		betweenWaves: 12,
		waves: [
			{ clearBonus: 20, groups: [{ enemy: 'soldier', count: 6, interval: 1.6, delay: 0 }] },
			{ clearBonus: 25, groups: [{ enemy: 'soldier', count: 10, interval: 1.2, delay: 0 }] },
			{ clearBonus: 30, groups: [{ enemy: 'soldier', count: 14, interval: 0.95, delay: 0 }] },
			{
				clearBonus: 35,
				groups: [
					{ enemy: 'soldier', count: 10, interval: 0.9, delay: 0 },
					{ enemy: 'soldier', count: 8, interval: 0.5, delay: 12 }
				]
			},
			{
				clearBonus: 0,
				groups: [
					{ enemy: 'soldier', count: 16, interval: 0.7, delay: 0 },
					{ enemy: 'soldier', count: 10, interval: 0.45, delay: 14 }
				]
			}
		],
		secondary: { type: 'noLeak', label: 'Ningún enemigo alcanza la fortaleza' },
		rewards: { essence: 10, medals: 1 },
		tutorial: ['build', 'merge', 'startWave', 'targeting'],
		newEnemies: ['soldier']
	},
	{
		id: 'r1-l2',
		regionId: 'r1',
		number: 2,
		name: 'Colinas Doradas',
		description: 'Corredores ligeros acompañan a la infantería. Hay oro en las colinas: ¿invertirás en una mina?',
		difficulty: 2,
		map: [
			'TT....T.....r.TT',
			'..........,.....',
			'S#######.....T..',
			'.......#........',
			'.T.....#..####..',
			'..,....#..#..#..',
			'.......####..#..',
			'..r..........#..',
			'T.......######..',
			'TT......C.....TT'
		],
		startGold: 150,
		fortressHp: 20,
		enemyHpScale: 1.8,
		availableBuildings: ['archer', 'barracks', 'goldmine'],
		betweenWaves: 12,
		waves: [
			{ clearBonus: 20, groups: [{ enemy: 'soldier', count: 8, interval: 1.3, delay: 0 }] },
			{
				clearBonus: 25,
				groups: [
					{ enemy: 'soldier', count: 6, interval: 1.3, delay: 0 },
					{ enemy: 'runner', count: 5, interval: 1.0, delay: 6 }
				]
			},
			{ clearBonus: 30, groups: [{ enemy: 'runner', count: 12, interval: 0.8, delay: 0 }] },
			{
				clearBonus: 35,
				groups: [
					{ enemy: 'soldier', count: 14, interval: 0.8, delay: 0 },
					{ enemy: 'runner', count: 8, interval: 0.6, delay: 8 }
				]
			},
			{
				clearBonus: 40,
				groups: [
					{ enemy: 'runner', count: 14, interval: 0.5, delay: 0 },
					{ enemy: 'soldier', count: 14, interval: 0.7, delay: 6 }
				]
			},
			{
				clearBonus: 0,
				groups: [
					{ enemy: 'soldier', count: 22, interval: 0.55, delay: 0 },
					{ enemy: 'runner', count: 18, interval: 0.4, delay: 10 }
				]
			}
		],
		secondary: { type: 'maxBuildings', count: 6, label: 'Termina con 6 estructuras o menos' },
		rewards: { essence: 12, medals: 1 },
		tutorial: ['units', 'hero', 'economy'],
		newEnemies: ['runner']
	},
	{
		id: 'r1-l3',
		regionId: 'r1',
		number: 3,
		name: 'Vado del Roble',
		description: 'Acorazados con placas de hierro cruzan el vado. Las flechas pierden fuerza contra su armadura: concentra el fuego.',
		difficulty: 3,
		map: [
			'S##....TT.....rT',
			'..#.......,.....',
			'..#..######.....',
			'..#..#....#..T..',
			'..####....#.....',
			'T.........#.....',
			'..,..######.....',
			'.....#......~~..',
			'.r...#######~~..',
			'T..........#C..T'
		],
		startGold: 180,
		fortressHp: 20,
		enemyHpScale: 1.85,
		availableBuildings: ['archer', 'barracks', 'goldmine'],
		betweenWaves: 12,
		waves: [
			{ clearBonus: 25, groups: [{ enemy: 'soldier', count: 10, interval: 1.1, delay: 0 }] },
			{
				clearBonus: 30,
				groups: [
					{ enemy: 'soldier', count: 8, interval: 1.0, delay: 0 },
					{ enemy: 'tank', count: 1, interval: 1, delay: 9 }
				]
			},
			{
				clearBonus: 35,
				groups: [
					{ enemy: 'runner', count: 10, interval: 0.7, delay: 0 },
					{ enemy: 'tank', count: 2, interval: 4, delay: 6 }
				]
			},
			{
				clearBonus: 40,
				groups: [
					{ enemy: 'tank', count: 3, interval: 3, delay: 0 },
					{ enemy: 'soldier', count: 16, interval: 0.6, delay: 2 }
				]
			},
			{
				clearBonus: 45,
				groups: [
					{ enemy: 'soldier', count: 18, interval: 0.55, delay: 0 },
					{ enemy: 'runner', count: 12, interval: 0.5, delay: 5 },
					{ enemy: 'tank', count: 3, interval: 3, delay: 10 }
				]
			},
			{
				clearBonus: 50,
				groups: [
					{ enemy: 'tank', count: 6, interval: 2.2, delay: 0 },
					{ enemy: 'runner', count: 16, interval: 0.4, delay: 8 }
				]
			},
			{
				clearBonus: 0,
				groups: [
					{ enemy: 'soldier', count: 26, interval: 0.45, delay: 0 },
					{ enemy: 'tank', count: 7, interval: 2, delay: 4 },
					{ enemy: 'runner', count: 20, interval: 0.35, delay: 14 }
				]
			}
		],
		secondary: { type: 'minMergeLevel', level: 4, label: 'Consigue una estructura de nivel 4' },
		rewards: { essence: 14, medals: 1 },
		tutorial: ['targeting'],
		newEnemies: ['tank']
	}
];

const R1 = { region: 1, size: [16, 10] as [number, number], style: 'meadow' as const };
const MIX = { soldier: 3, runner: 1.5, tank: 1 };

export const REGION1_LEVELS: LevelDef[] = [
	...HANDMADE,
	...defineRegion(
		R1,
		[
			{
				name: 'Cruce de los Pastores',
				description: 'Dos curvas cerradas y una larga recta. Corredores y acorazados juntos por primera vez.',
				paths: [[0, 1, 5, 1, 5, 6, 9, 6, 9, 2, 13, 2, 13, 8, 15, 8]],
				mix: MIX,
				secondary: noLeak
			},
			{
				name: 'Colina del Vigía',
				description: 'Desafío intermedio: los acorazados llegan en grupos. Concentra el fuego y fusiona.',
				paths: [[0, 7, 4, 7, 4, 2, 8, 2, 8, 7, 12, 7, 12, 2, 15, 2]],
				mix: { soldier: 2, runner: 1, tank: 1.5 },
				featured: 'tank',
				secondary: merge(4)
			},
			{
				name: 'Molinos del Este',
				description: 'Un camino que se retuerce sobre sí mismo. Las barracas brillan en los pasillos estrechos.',
				paths: [[0, 4, 3, 4, 3, 1, 10, 1, 10, 5, 6, 5, 6, 8, 14, 8, 14, 5]],
				mix: MIX,
				secondary: maxB(8)
			},
			{
				name: 'Senda del Arroyo',
				description: 'La presión crece: oleadas largas de corredores entre los acorazados.',
				paths: [[0, 2, 7, 2, 7, 5, 3, 5, 3, 8, 12, 8, 12, 3, 15, 3]],
				water: [[9, 4, 2, 3]],
				mix: { soldier: 2, runner: 2.5, tank: 1 },
				featured: 'runner',
				pressure: 1.05,
				secondary: heroKills(25)
			},
			{
				name: 'La Prueba del Capitán',
				description: 'Prueba de habilidad: presupuesto ajustado. Cada moneda cuenta.',
				paths: [[0, 8, 4, 8, 4, 1, 8, 1, 8, 6, 11, 6, 11, 1, 14, 1, 14, 8, 15, 8]],
				mix: MIX,
				pressure: 1.05,
				secondary: maxSpent(700)
			},
			{
				name: 'Puertas del Guardián',
				description: 'Los exploradores hablan de una sombra de piedra que se mueve en las praderas. Prepárate.',
				paths: [[0, 5, 2, 5, 2, 1, 6, 1, 6, 8, 10, 8, 10, 3, 13, 3, 13, 6, 15, 6]],
				mix: { soldier: 2, runner: 1.5, tank: 1.5 },
				pressure: 1.08,
				secondary: noLeak
			},
			{
				name: 'El Guardián de las Praderas',
				description: 'El viejo coloso de musgo ha despertado. Embiste cada pocos segundos: frénalo con unidades.',
				paths: [[0, 1, 13, 1, 13, 4, 2, 4, 2, 7, 13, 7, 13, 9, 15, 9]],
				mix: MIX,
				boss: 'meadowGuardian',
				intro: 'Jefe: el Guardián aparece en la última oleada. Embiste a gran velocidad; coloca barracas para frenarlo entre embestidas.',
				secondary: bossTime(90)
			}
		],
		4
	)
];
