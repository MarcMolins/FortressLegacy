import { bossTime, defineRegion, forbid, heroKills, maxB, merge, noLeak, maxSpent } from './define';

/** REGIÓN 5 — DESIERTO ROJO: oleadas extensas, grandes cantidades, decisiones de inversión. */
const R = { region: 5, size: [18, 11] as [number, number], style: 'desert' as const };
const MIX = { soldier: 3, runner: 2, raider: 1.5, bowman: 1, tank: 0.8 };

export const REGION5_LEVELS = defineRegion(R, [
	{
		name: 'Dunas Rojas',
		description: 'Un camino largo y oleadas que no terminan. Piensa en tu economía.',
		paths: [[0, 1, 14, 1, 14, 4, 3, 4, 3, 7, 14, 7, 14, 10, 16, 10]],
		mix: { soldier: 4, runner: 2, bowman: 0.6 },
		featured: 'bowman',
		pressure: 1.1,
		secondary: noLeak,
		intro: 'Nueva región: economía. El Almacén da interés sobre el oro ahorrado; la Caballería carga contra columnas largas.'
	},
	{
		name: 'Oasis Seco',
		description: 'Los arqueros enemigos disparan a tus estructuras desde el camino.',
		paths: [
			[0, 2, 8, 2, 8, 8, 16, 8],
			[0, 10, 12, 10, 12, 8, 16, 8]
		],
		mix: MIX,
		featured: 'bowman',
		secondary: maxB(12)
	},
	{
		name: 'Caravanas',
		description: 'Dos caravanas enemigas: una por el norte, otra por el sur.',
		paths: [
			[0, 1, 10, 1, 10, 5, 16, 5, 16, 9],
			[0, 9, 16, 9]
		],
		mix: MIX,
		pressure: 1.1,
		secondary: heroKills(40)
	},
	{
		name: 'Ciudadela de Arena',
		description: 'Tu fortaleza queda en el centro de un gran bucle.',
		paths: [[9, 0, 9, 2, 2, 2, 2, 8, 15, 8, 15, 2, 12, 2, 12, 5]],
		mix: MIX,
		secondary: noLeak
	},
	{
		name: 'Tormenta de Arena',
		description: 'Desafío intermedio: una oleada interminable de soldados y asaltantes.',
		paths: [
			[0, 2, 6, 2, 6, 9, 17, 9],
			[12, 0, 12, 9, 17, 9]
		],
		mix: { soldier: 4, raider: 2, runner: 2, bowman: 1 },
		pressure: 1.15,
		secondary: maxSpent(2300)
	},
	{
		name: 'Ruta del Comercio',
		description: 'Un solo camino muy largo. Las minas tienen tiempo de amortizarse… o no.',
		paths: [[0, 1, 4, 1, 4, 9, 9, 9, 9, 1, 13, 1, 13, 6, 17, 6]],
		mix: MIX,
		pressure: 1.12,
		secondary: merge(5)
	},
	{
		name: 'Wadi del Escorpión',
		description: 'La columna del este baja por el cauce seco y se une al final.',
		paths: [
			[0, 3, 7, 3, 7, 9, 16, 9],
			[17, 0, 17, 5, 13, 5, 13, 9, 16, 9]
		],
		mix: { soldier: 3, raider: 2, bowman: 1.5, tank: 1 },
		pressure: 1.1,
		secondary: forbid('goldmine', 'minas de oro')
	},
	{
		name: 'La Prueba del Sol',
		description: 'Prueba de habilidad: dos rutas largas y oleadas extensas.',
		paths: [
			[0, 5, 5, 5, 5, 1, 12, 1, 12, 5, 17, 5],
			[0, 10, 14, 10, 14, 5, 17, 5]
		],
		mix: MIX,
		pressure: 1.15,
		secondary: noLeak
	},
	{
		name: 'Arenas Movedizas',
		description: 'Las dunas se mueven solas. El Señor de las arenas vigila.',
		paths: [
			[0, 1, 15, 1, 15, 4, 3, 4, 3, 7, 16, 7],
			[0, 10, 16, 10, 16, 7]
		],
		mix: { soldier: 3, raider: 2.5, bowman: 1.5, brute: 1 },
		pressure: 1.15,
		secondary: maxB(13)
	},
	{
		name: 'El Señor de las Arenas',
		description: 'Caudillo del desierto. Se entierra y reaparece por otra ruta.',
		paths: [
			[0, 2, 10, 2, 10, 5, 16, 5],
			[0, 9, 14, 9, 14, 5, 16, 5]
		],
		mix: { soldier: 3, raider: 2 },
		boss: 'sandLord',
		intro: 'Jefe: al perder un tercio de su vida, el Señor de las arenas se entierra y sale por la otra ruta. Defiende las dos.',
		secondary: bossTime(130)
	}
]);
