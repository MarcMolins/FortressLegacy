import { bossTime, defineRegion, forbid, heroKills, maxB, merge, noLeak, noLoss, maxSpent } from './define';

/** REGIÓN 8 — TIERRAS DE CENIZA: asedios, explosivos y destrucción de estructuras. */
const R = { region: 8, size: [20, 12] as [number, number], style: 'ash' as const };
const MIX = { soldier: 2.5, tank: 1.2, siege: 0.6, bomber: 1, bowman: 1, brute: 0.8 };

export const REGION8_LEVELS = defineRegion(R, [
	{
		name: 'Campos Quemados',
		description: 'Llegan los asediadores: derriban todo lo que quede junto al camino.',
		paths: [[0, 2, 15, 2, 15, 6, 3, 6, 3, 10, 18, 10]],
		mix: { soldier: 3, tank: 1, siege: 0.5 },
		featured: 'siege',
		secondary: noLoss,
		intro: 'Nueva región: asedio. Los asediadores derriban estructuras junto al camino y los zapadores explotan. La Torre de fuego quema durante segundos e ignora la armadura.'
	},
	{
		name: 'Polvorín',
		description: 'Zapadores explosivos por las dos rutas.',
		paths: [
			[0, 1, 9, 1, 9, 6, 18, 6],
			[0, 11, 13, 11, 13, 6, 18, 6]
		],
		mix: MIX,
		featured: 'bomber',
		secondary: maxB(14)
	},
	{
		name: 'Ríos de Lava',
		description: 'Un camino retorcido entre coladas.',
		paths: [[10, 0, 10, 4, 3, 4, 3, 9, 15, 9, 15, 4, 19, 4]],
		mix: MIX,
		secondary: heroKills(50)
	},
	{
		name: 'Fortín Calcinado',
		description: 'La columna norte se une a la principal en la recta final.',
		paths: [
			[0, 4, 6, 4, 6, 9, 18, 9],
			[12, 0, 12, 6, 16, 6, 16, 9, 18, 9]
		],
		mix: MIX,
		secondary: merge(5)
	},
	{
		name: 'Cenizas al Viento',
		description: 'Desafío intermedio: largas columnas de asedio en un camino de ida y vuelta.',
		paths: [[0, 10, 4, 10, 4, 2, 9, 2, 9, 10, 14, 10, 14, 2, 19, 2]],
		mix: { soldier: 2, siege: 1, bomber: 1.2, tank: 1.2 },
		pressure: 1.05,
		secondary: noLoss
	},
	{
		name: 'Dos Hogueras',
		description: 'Dos columnas muy largas que solo se encuentran a tu puerta.',
		paths: [
			[0, 1, 18, 1, 18, 5],
			[0, 10, 18, 10, 18, 5]
		],
		mix: MIX,
		secondary: forbid('fire', 'torres de fuego')
	},
	{
		name: 'Fundición Infernal',
		description: 'Una ruta corta desde el este, cargada de zapadores.',
		paths: [
			[0, 3, 10, 3, 10, 9, 18, 9],
			[19, 0, 15, 0, 15, 9, 18, 9]
		],
		mix: { soldier: 2, bomber: 2, siege: 0.8, bowman: 1.2 },
		pressure: 1.08,
		secondary: noLeak
	},
	{
		name: 'La Prueba de la Ceniza',
		description: 'Prueba de habilidad: dos rutas largas convergen en tu fortaleza desde ambos lados.',
		paths: [
			[0, 2, 8, 2, 8, 9, 12, 9],
			[19, 2, 16, 2, 16, 9, 12, 9]
		],
		mix: MIX,
		pressure: 1.1,
		secondary: maxSpent(4200)
	},
	{
		name: 'Tambores de Guerra',
		description: 'El suelo tiembla. La máquina se acerca.',
		paths: [
			[0, 1, 6, 1, 6, 6, 2, 6, 2, 10, 18, 10],
			[19, 1, 13, 1, 13, 6, 17, 6, 17, 10, 18, 10]
		],
		mix: { soldier: 2, siege: 1, bomber: 1.5, tank: 1.2, brute: 1 },
		pressure: 1.1,
		secondary: noLoss
	},
	{
		name: 'El Destructor de Ceniza',
		description: 'Máquina infernal. Bombardea tus estructuras a distancia y llama a zapadores.',
		paths: [[0, 2, 16, 2, 16, 5, 3, 5, 3, 8, 16, 8, 16, 11]],
		mix: { soldier: 2, bomber: 1, tank: 1 },
		boss: 'ashDestroyer',
		intro: 'Jefe: el Destructor bombardea estructuras a 3,5 casillas. Coloca tus defensas lejos del camino y usa Santuarios para reparar.',
		secondary: bossTime(160)
	}
]);
