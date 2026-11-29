import { bossTime, defineRegion, forbid, heroKills, maxB, merge, noLeak, noLoss, maxSpent } from './define';

/** REGIÓN 9 — FRONTERA OSCURA: combinaciones avanzadas, enemigos especiales, oleadas complejas. */
const R = { region: 9, size: [20, 12] as [number, number], style: 'dark' as const };
const MIX = { soldier: 2, tank: 1.2, brute: 1, raider: 1, healer: 0.6, flyer: 1, bowman: 0.8, bomber: 0.6 };

export const REGION9_LEVELS = defineRegion(R, [
	{
		name: 'Frontera Gris',
		description: 'Todas las amenazas juntas por primera vez.',
		paths: [
			[0, 1, 8, 1, 8, 6, 18, 6],
			[0, 11, 14, 11, 14, 6, 18, 6]
		],
		mix: MIX,
		secondary: noLeak,
		intro: 'Nueva región: combinaciones. Sanadores con brutos, voladores con asaltantes… Mezcla familias de estructuras y aprovecha las sinergias.'
	},
	{
		name: 'Atalayas Caídas',
		description: 'Dos rutas, una en zigzag y otra recta desde el sureste.',
		paths: [
			[0, 2, 5, 2, 5, 9, 11, 9, 11, 4, 18, 4],
			[19, 11, 15, 11, 15, 4, 18, 4]
		],
		mix: MIX,
		featured: 'brute',
		secondary: merge(5)
	},
	{
		name: 'Encrucijada',
		description: 'Tres entradas apuntan a tu fortaleza desde tres lados.',
		paths: [
			[0, 2, 6, 2, 6, 6, 10, 6],
			[19, 2, 14, 2, 14, 6, 10, 6],
			[4, 11, 4, 9, 10, 9, 10, 6]
		],
		mix: MIX,
		secondary: noLoss
	},
	{
		name: 'Muralla Rota',
		description: 'Un solo camino larguísimo… con todo lo que tiene el enemigo.',
		paths: [[0, 1, 17, 1, 17, 4, 2, 4, 2, 7, 17, 7, 17, 10, 19, 10]],
		mix: MIX,
		pressure: 1.1,
		secondary: heroKills(60)
	},
	{
		name: 'Paso de los Cuervos',
		description: 'Desafío intermedio: la columna del este se une tarde.',
		paths: [
			[0, 3, 7, 3, 7, 10, 18, 10],
			[19, 1, 12, 1, 12, 6, 16, 6, 16, 10, 18, 10]
		],
		mix: { soldier: 2, tank: 1.5, healer: 1, flyer: 1.5, bomber: 1 },
		pressure: 1.08,
		secondary: noLeak
	},
	{
		name: 'Tridente',
		description: 'Tres columnas: oeste, este y norte.',
		paths: [
			[0, 2, 5, 2, 5, 10, 12, 10],
			[19, 2, 15, 2, 15, 10, 12, 10],
			[10, 0, 10, 6, 12, 6, 12, 10]
		],
		mix: MIX,
		secondary: forbid('ice', 'torres de hielo')
	},
	{
		name: 'Bastión Perdido',
		description: 'Un rodeo largo por el norte y una ruta sur que ataja.',
		paths: [
			[0, 5, 4, 5, 4, 1, 15, 1, 15, 5, 19, 5],
			[0, 11, 17, 11, 17, 5, 19, 5]
		],
		mix: { soldier: 2, brute: 1.5, summoner: 0.8, flyer: 1.2, siege: 0.6, raider: 1 },
		pressure: 1.1,
		secondary: maxB(15)
	},
	{
		name: 'La Prueba de la Frontera',
		description: 'Prueba de habilidad: tres rutas que convergen en el este.',
		paths: [
			[0, 1, 12, 1, 12, 6, 19, 6],
			[0, 11, 15, 11, 15, 6, 19, 6],
			[0, 6, 8, 6, 8, 9, 15, 9, 15, 6, 19, 6]
		],
		mix: MIX,
		pressure: 1.12,
		secondary: maxSpent(5000)
	},
	{
		name: 'La Sombra del General',
		description: 'El estandarte del Señor de la frontera ondea en el horizonte.',
		paths: [
			[0, 2, 16, 2, 16, 6, 4, 6, 4, 10, 18, 10],
			[19, 0, 19, 10, 18, 10]
		],
		mix: { soldier: 2, tank: 1.5, brute: 1.2, healer: 1, flyer: 1.2, bomber: 1, summoner: 0.6 },
		pressure: 1.12,
		secondary: noLeak
	},
	{
		name: 'El Señor de la Frontera',
		description: 'General de los ejércitos oscuros: invoca tropas, se vuelve invulnerable a ratos y protege a los suyos.',
		paths: [
			[0, 2, 15, 2, 15, 5, 3, 5, 3, 9, 17, 9],
			[19, 0, 19, 9, 17, 9]
		],
		mix: { soldier: 2, tank: 1, healer: 0.5 },
		boss: 'frontierLord',
		intro: 'Jefe: en su segunda fase se vuelve invulnerable unos segundos. Guarda las habilidades de tu héroe para cuando baje el escudo.',
		secondary: bossTime(170)
	}
]);
