import { bossTime, defineRegion, forbid, heroKills, maxB, merge, noLeak, noLoss, maxSpent } from './define';

/** REGIÓN 7 — REINO HUNDIDO: enemigos voladores, rutas complejas, defensa multidireccional. */
const R = { region: 7, size: [20, 11] as [number, number], style: 'sunken' as const };
const MIX = { soldier: 2.5, runner: 1.5, flyer: 1.2, raider: 1, bowman: 1, tank: 1 };

export const REGION7_LEVELS = defineRegion(R, [
	{
		name: 'Muelles Anegados',
		description: 'Gárgolas sobre las ruinas: vuelan en línea recta hacia la fortaleza.',
		paths: [[0, 2, 9, 2, 9, 7, 18, 7]],
		water: [
			[2, 4, 4, 5],
			[13, 0, 4, 4]
		],
		mix: { soldier: 3, runner: 1, flyer: 0.8 },
		featured: 'flyer',
		secondary: noLeak,
		intro: 'Nueva región: voladores. Ignoran el camino y las unidades. Solo los alcanzan arqueros, ballesteros, hielo y fuego; colócalos entre las entradas y la fortaleza.'
	},
	{
		name: 'Canales',
		description: 'Dos rutas entre canales. Las gárgolas cruzan por encima del agua.',
		paths: [
			[0, 1, 7, 1, 7, 5, 18, 5],
			[0, 9, 12, 9, 12, 5, 18, 5]
		],
		water: [
			[2, 3, 3, 4],
			[14, 7, 4, 3]
		],
		mix: MIX,
		featured: 'flyer',
		secondary: maxB(13)
	},
	{
		name: 'Torre Sumergida',
		description: 'Un camino que baja desde la torre en ruinas y se retuerce hasta la orilla.',
		paths: [[10, 0, 10, 3, 3, 3, 3, 8, 16, 8, 16, 4, 19, 4]],
		water: [
			[12, 0, 5, 2],
			[6, 5, 6, 1]
		],
		mix: MIX,
		secondary: heroKills(45)
	},
	{
		name: 'Puerto Viejo',
		description: 'La flota enemiga desembarca por el sur y se une a la columna principal.',
		paths: [
			[0, 5, 6, 5, 6, 1, 14, 1, 14, 5, 19, 5],
			[8, 10, 8, 8, 17, 8, 17, 5, 19, 5]
		],
		water: [
			[1, 7, 4, 3],
			[9, 3, 3, 1]
		],
		mix: MIX,
		secondary: merge(5)
	},
	{
		name: 'Marea Alta',
		description: 'Desafío intermedio: una oleada de gárgolas desde el este.',
		paths: [
			[0, 2, 5, 2, 5, 8, 12, 8, 12, 3, 19, 3],
			[16, 10, 16, 3, 19, 3]
		],
		water: [
			[7, 0, 3, 2],
			[1, 5, 3, 3]
		],
		mix: { soldier: 2, flyer: 2, raider: 1.5, tank: 1 },
		pressure: 1.05,
		secondary: noLeak
	},
	{
		name: 'Plaza del Faro',
		description: 'Defensa multidireccional: tres entradas convergen en tu fortaleza, en el centro.',
		paths: [
			[0, 1, 6, 1, 6, 6, 10, 6],
			[19, 1, 14, 1, 14, 6, 10, 6],
			[0, 10, 10, 10, 10, 6]
		],
		water: [
			[2, 7, 4, 2],
			[15, 8, 3, 2]
		],
		mix: MIX,
		secondary: noLoss
	},
	{
		name: 'Arrecife',
		description: 'Una ruta larga por el oeste y otra corta desde la costa este.',
		paths: [
			[0, 3, 8, 3, 8, 9, 15, 9],
			[19, 0, 19, 5, 15, 5, 15, 9]
		],
		water: [
			[11, 1, 5, 2],
			[2, 6, 4, 3]
		],
		mix: { soldier: 2, flyer: 1.8, bowman: 1.2, raider: 1, tank: 1 },
		pressure: 1.08,
		secondary: forbid('crossbow', 'torres de ballesteros')
	},
	{
		name: 'La Prueba de la Marea',
		description: 'Prueba de habilidad: dos rutas y cielos llenos de gárgolas.',
		paths: [
			[0, 1, 9, 1, 9, 4, 3, 4, 3, 9, 18, 9],
			[19, 2, 14, 2, 14, 9, 18, 9]
		],
		water: [
			[5, 6, 6, 2],
			[16, 4, 3, 3]
		],
		mix: MIX,
		pressure: 1.1,
		secondary: maxSpent(3600)
	},
	{
		name: 'Las Aguas Hierven',
		description: 'Dos frentes y un cielo lleno de gárgolas. Algo enorme se mueve bajo el agua.',
		paths: [
			[0, 2, 7, 2, 7, 8, 10, 8],
			[19, 2, 13, 2, 13, 8, 10, 8]
		],
		water: [
			[2, 5, 3, 3],
			[15, 5, 3, 3]
		],
		mix: { soldier: 2, flyer: 2, raider: 1.5, tank: 1.2, bowman: 1 },
		pressure: 1.1,
		secondary: noLeak
	},
	{
		name: 'El Dragón Abisal',
		description: 'Surge de las profundidades. Alterna el vuelo con ataques que queman tus estructuras.',
		paths: [[0, 2, 17, 2, 17, 5, 2, 5, 2, 9, 18, 9]],
		water: [[5, 7, 8, 1]],
		mix: { soldier: 2, flyer: 1.5 },
		boss: 'abyssDragon',
		intro: 'Jefe: el Dragón vuela a ratos (solo le alcanzan los antiaéreos) y en tierra quema tus estructuras cercanas. Theron es ideal aquí.',
		secondary: bossTime(150)
	}
]);
