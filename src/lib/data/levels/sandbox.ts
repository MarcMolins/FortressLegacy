import type { LevelDef } from '$lib/game/types';
import { BUILDINGS } from '../buildings';

/**
 * Campo de pruebas: todas las estructuras, mucho oro y oleadas que presentan
 * a cada enemigo de uno en uno. No da recompensas ni cuenta para la campaña.
 */
export const SANDBOX: LevelDef = {
	id: 'sandbox',
	regionId: 'r1',
	number: 0,
	name: 'Campo de pruebas',
	description: 'Todas las estructuras desbloqueadas y oro abundante. Cada oleada presenta un tipo de enemigo distinto, por dos entradas. Ideal para probar fusiones y sinergias.',
	difficulty: 5,
	map: [
		'TT....T......r....TT',
		'S#####..........,...',
		'.....#.....T........',
		'.....#######.....r..',
		'.T.........#........',
		'....,......####.....',
		'..............#.....',
		'S##########...#..T..',
		'..........#...#.....',
		'.r........#####.....',
		'...~~.........#.....',
		'TT.~~.........####CT'
	],
	startGold: 1500,
	fortressHp: 30,
	enemyHpScale: 1.6,
	availableBuildings: Object.keys(BUILDINGS),
	betweenWaves: 15,
	waves: [
		{ clearBonus: 60, groups: [{ enemy: 'soldier', count: 12, interval: 0.8, delay: 0 }, { enemy: 'runner', count: 10, interval: 0.6, delay: 3, spawn: 1 }] },
		{ clearBonus: 70, groups: [{ enemy: 'tank', count: 5, interval: 2, delay: 0 }, { enemy: 'brute', count: 3, interval: 3, delay: 4, spawn: 1 }] },
		{ clearBonus: 70, groups: [{ enemy: 'raider', count: 12, interval: 0.7, delay: 0, spawn: 1 }, { enemy: 'soldier', count: 10, interval: 0.8, delay: 2 }] },
		{ clearBonus: 80, groups: [{ enemy: 'bowman', count: 10, interval: 1.2, delay: 0 }, { enemy: 'soldier', count: 10, interval: 0.8, delay: 0, spawn: 1 }] },
		{ clearBonus: 80, groups: [{ enemy: 'flyer', count: 14, interval: 0.9, delay: 0 }, { enemy: 'flyer', count: 8, interval: 1, delay: 4, spawn: 1 }] },
		{ clearBonus: 90, groups: [{ enemy: 'tank', count: 8, interval: 1.4, delay: 0 }, { enemy: 'healer', count: 4, interval: 2.8, delay: 1 }] },
		{ clearBonus: 90, groups: [{ enemy: 'summoner', count: 3, interval: 4, delay: 0, spawn: 1 }, { enemy: 'soldier', count: 14, interval: 0.6, delay: 2 }] },
		{ clearBonus: 100, groups: [{ enemy: 'siege', count: 3, interval: 5, delay: 0 }, { enemy: 'siege', count: 2, interval: 6, delay: 3, spawn: 1 }] },
		{ clearBonus: 100, groups: [{ enemy: 'bomber', count: 8, interval: 1.6, delay: 0 }, { enemy: 'bomber', count: 6, interval: 1.6, delay: 1, spawn: 1 }] },
		{
			clearBonus: 0,
			groups: [
				{ enemy: 'tank', count: 6, interval: 2, delay: 0 },
				{ enemy: 'healer', count: 3, interval: 4, delay: 2 },
				{ enemy: 'raider', count: 10, interval: 0.8, delay: 4, spawn: 1 },
				{ enemy: 'flyer', count: 10, interval: 1, delay: 6 },
				{ enemy: 'siege', count: 2, interval: 6, delay: 8, spawn: 1 },
				{ enemy: 'summoner', count: 2, interval: 6, delay: 10 },
				{ enemy: 'bomber', count: 6, interval: 1.5, delay: 12, spawn: 1 }
			]
		}
	],
	secondary: { type: 'noStructureLost', label: 'No pierdas ninguna estructura' },
	rewards: { essence: 0, medals: 0 },
	newEnemies: ['brute', 'raider', 'bowman', 'flyer', 'healer', 'summoner', 'siege', 'bomber'],
	sandbox: true
};
