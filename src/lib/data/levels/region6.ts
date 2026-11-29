import { bossTime, defineRegion, forbid, heroKills, maxB, merge, noLeak, noLoss, maxSpent } from './define';

/** REGIÓN 6 — TIERRAS CORRUPTAS: sanadores, invocadores y prioridad de objetivos. */
const R = { region: 6, size: [18, 11] as [number, number], style: 'corrupt' as const };
const MIX = { soldier: 2.5, tank: 1.2, healer: 0.8, summoner: 0.6, raider: 1, bowman: 0.8 };

export const REGION6_LEVELS = defineRegion(R, [
	{
		name: 'Tierra Podrida',
		description: 'Sanadores entre los acorazados: si no caen primero, nada cae.',
		paths: [[0, 2, 13, 2, 13, 6, 3, 6, 3, 9, 16, 9]],
		mix: { soldier: 3, tank: 1.5, healer: 0.5 },
		featured: 'healer',
		secondary: noLeak,
		intro: 'Nueva región: prioridad de objetivos. Usa el modo «Cercano» o los ballesteros para abatir a sanadores e invocadores primero. El Santuario cura a tus unidades.'
	},
	{
		name: 'Pantano Gris',
		description: 'Llegan los invocadores: cada segundo que viven, más esqueletos.',
		paths: [
			[0, 1, 8, 1, 8, 6, 16, 6],
			[0, 9, 12, 9, 12, 6, 16, 6]
		],
		mix: MIX,
		featured: 'summoner',
		secondary: heroKills(45)
	},
	{
		name: 'Bosque Muerto',
		description: 'Un camino en zigzag entre árboles secos.',
		paths: [[2, 0, 2, 8, 7, 8, 7, 2, 12, 2, 12, 8, 16, 8]],
		mix: MIX,
		secondary: merge(5)
	},
	{
		name: 'La Herida',
		description: 'Dos rutas: una rodea la grieta por el norte, la otra la cruza.',
		paths: [
			[0, 4, 5, 4, 5, 1, 15, 1, 15, 8],
			[0, 9, 15, 9, 15, 8]
		],
		mix: MIX,
		secondary: maxB(13)
	},
	{
		name: 'Altar de Huesos',
		description: 'Desafío intermedio: sanadores protegiendo a columnas de brutos.',
		paths: [[0, 8, 4, 8, 4, 2, 9, 2, 9, 8, 14, 8, 14, 2, 17, 2]],
		mix: { soldier: 2, brute: 1.5, healer: 1.2, summoner: 0.6 },
		pressure: 1.05,
		secondary: noLeak
	},
	{
		name: 'Catacumbas',
		description: 'Los muertos salen por el este y cortan camino hacia tu puerta.',
		paths: [
			[0, 1, 6, 1, 6, 5, 2, 5, 2, 9, 16, 9],
			[12, 0, 12, 5, 16, 5, 16, 9]
		],
		mix: MIX,
		featured: 'summoner',
		secondary: noLoss
	},
	{
		name: 'Ciénaga Maldita',
		description: 'Una columna corta por el norte; la larga trae a los sanadores.',
		paths: [
			[0, 3, 9, 3, 9, 8, 16, 8],
			[13, 0, 13, 8, 16, 8]
		],
		mix: { soldier: 2.5, tank: 1.5, healer: 1.2, summoner: 0.8, bowman: 1 },
		pressure: 1.08,
		secondary: forbid('barracks', 'barracas de infantería')
	},
	{
		name: 'La Prueba de la Plaga',
		description: 'Prueba de habilidad: dos rutas, sanadores e invocadores a la vez.',
		paths: [
			[0, 1, 4, 1, 4, 5, 8, 5, 8, 1, 12, 1, 12, 5, 16, 5],
			[0, 9, 14, 9, 14, 5, 16, 5]
		],
		mix: MIX,
		pressure: 1.1,
		secondary: maxSpent(3000)
	},
	{
		name: 'El Pulso de la Corrupción',
		description: 'La tierra late. Algo se forma en el centro de la plaga.',
		paths: [[0, 5, 3, 5, 3, 1, 14, 1, 14, 4, 6, 4, 6, 8, 16, 8]],
		mix: { soldier: 2, tank: 1.5, healer: 1, summoner: 1, brute: 1 },
		pressure: 1.12,
		secondary: noLeak
	},
	{
		name: 'El Avatar de la Corrupción',
		description: 'La plaga hecha carne. Protege y acelera a los enemigos que lo rodean.',
		paths: [[0, 1, 15, 1, 15, 4, 2, 4, 2, 7, 15, 7, 15, 10, 17, 10]],
		mix: { soldier: 2.5, tank: 1, healer: 0.6 },
		boss: 'corruptAvatar',
		intro: 'Jefe: los enemigos a 2,2 casillas del Avatar reciben un 35% menos de daño y corren más. Acaba con su escolta antes de que se le acerque.',
		secondary: bossTime(140)
	}
]);
