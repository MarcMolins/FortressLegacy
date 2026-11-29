import { bossTime, defineRegion, forbid, heroKills, maxB, merge, noLeak, maxSpent } from './define';

/** REGIÓN 3 — TIERRAS DE HIERRO: armaduras, enemigos resistentes, penetración. */
const R = { region: 3, size: [18, 10] as [number, number], style: 'iron' as const };
const MIX = { soldier: 2, tank: 1.5, brute: 1, runner: 1 };

export const REGION3_LEVELS = defineRegion(R, [
	{
		name: 'Escoria',
		description: 'Un camino serpenteante entre escoriales. Llegan los primeros brutos.',
		paths: [[0, 1, 14, 1, 14, 4, 2, 4, 2, 7, 15, 7, 15, 9, 16, 9]],
		mix: { soldier: 3, tank: 1, brute: 0.6 },
		featured: 'brute',
		secondary: noLeak,
		intro: 'Nueva región: armaduras. El Cañón ignora la mitad de la armadura y daña en área; la Herrería potencia todo el daño físico cercano.'
	},
	{
		name: 'Fundiciones',
		description: 'Dos columnas acorazadas que se encuentran en la última recta.',
		paths: [
			[0, 1, 7, 1, 7, 4, 14, 4, 14, 8, 16, 8],
			[0, 6, 3, 6, 3, 8, 16, 8]
		],
		mix: MIX,
		secondary: merge(4)
	},
	{
		name: 'Galería de Vagonetas',
		description: 'Recodos estrechos: ideales para lanceros que frenen a los grandes.',
		paths: [[2, 0, 2, 4, 6, 4, 6, 2, 12, 2, 12, 6, 4, 6, 4, 8, 16, 8]],
		mix: MIX,
		featured: 'tank',
		secondary: heroKills(30)
	},
	{
		name: 'Puente de Hierro',
		description: 'La columna norte se une al camino principal en mitad del mapa.',
		paths: [
			[0, 1, 10, 1, 10, 5, 16, 5],
			[0, 8, 13, 8, 13, 5, 16, 5]
		],
		mix: MIX,
		secondary: maxB(10)
	},
	{
		name: 'Hornos Altos',
		description: 'Desafío intermedio: grupos de acorazados y brutos. La perforación lo es todo.',
		paths: [[0, 8, 4, 8, 4, 2, 9, 2, 9, 7, 14, 7, 14, 2, 17, 2]],
		mix: { soldier: 1.5, tank: 2, brute: 1.5 },
		pressure: 1.05,
		secondary: noLeak
	},
	{
		name: 'Pozo de la Mina',
		description: 'Una columna sale del pozo, al sureste, y se une al camino principal.',
		paths: [
			[0, 2, 5, 2, 5, 7, 11, 7, 11, 3, 16, 3],
			[17, 9, 13, 9, 13, 3, 16, 3]
		],
		mix: MIX,
		featured: 'brute',
		secondary: forbid('archer', 'torres de arqueros')
	},
	{
		name: 'Vía Muerta',
		description: 'Un rodeo largo por el norte y una recta final cargada de acero.',
		paths: [[0, 4, 3, 4, 3, 1, 15, 1, 15, 4, 6, 4, 6, 7, 16, 7, 16, 9]],
		mix: { soldier: 2, tank: 2, brute: 1.2, runner: 1 },
		pressure: 1.05,
		secondary: noLeak
	},
	{
		name: 'La Prueba del Yunque',
		description: 'Prueba de habilidad: dos entradas, mucho acero y poco oro.',
		paths: [
			[0, 1, 8, 1, 8, 4, 3, 4, 3, 8, 12, 8, 12, 5, 16, 5],
			[11, 0, 11, 2, 15, 2, 15, 5, 16, 5]
		],
		mix: MIX,
		pressure: 1.08,
		secondary: maxSpent(1500)
	},
	{
		name: 'Ecos de la Forja',
		description: 'Algo golpea el suelo con el ritmo de un martillo gigante.',
		paths: [[0, 7, 4, 7, 4, 1, 9, 1, 9, 8, 13, 8, 13, 2, 17, 2]],
		mix: { soldier: 1.5, tank: 2, brute: 2 },
		pressure: 1.1,
		secondary: merge(5)
	},
	{
		name: 'El Coloso de Hierro',
		description: 'Gólem acorazado de las minas. Su coraza absorbe casi todo el daño físico hasta romperse.',
		paths: [[0, 1, 16, 1, 16, 4, 1, 4, 1, 7, 16, 7, 16, 9]],
		mix: { soldier: 2, tank: 1.5 },
		boss: 'ironColossus',
		intro: 'Jefe: la coraza del Coloso absorbe el 85% del daño físico. Fuego, hielo y la magia de los héroes la rompen mucho antes.',
		secondary: bossTime(120)
	}
]);
