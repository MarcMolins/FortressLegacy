import { bossTime, defineRegion, forbid, heroKills, maxB, merge, noLeak, maxSpent } from './define';

/** REGIÓN 4 — MONTAÑAS HELADAS: enemigos resistentes en grupo; control de masas y sinergias. */
const R = { region: 4, size: [18, 11] as [number, number], style: 'snow' as const };
const MIX = { soldier: 2.5, tank: 1.2, brute: 1.2, runner: 1 };

export const REGION4_LEVELS = defineRegion(R, [
	{
		name: 'Paso de las Cabras',
		description: 'Columnas compactas suben por el paso. Hora de frenarlas.',
		paths: [[0, 2, 12, 2, 12, 6, 4, 6, 4, 9, 16, 9]],
		mix: { soldier: 3, tank: 1, brute: 0.8 },
		secondary: noLeak,
		intro: 'Nueva región: control. Hielo congela, la Campana ralentiza y debilita, y las Trampas inmovilizan. Hielo + Cañón: +25% de daño en área.'
	},
	{
		name: 'Ventisquero',
		description: 'Dos columnas se juntan a mitad de camino. Un buen sitio para las trampas.',
		paths: [
			[0, 1, 6, 1, 6, 5, 16, 5],
			[0, 9, 10, 9, 10, 5, 16, 5]
		],
		mix: MIX,
		featured: 'brute',
		secondary: merge(4)
	},
	{
		name: 'Glaciar Partido',
		description: 'Un descenso en zigzag desde las cumbres.',
		paths: [[9, 0, 9, 3, 3, 3, 3, 7, 14, 7, 14, 10]],
		mix: MIX,
		secondary: heroKills(35)
	},
	{
		name: 'Cuevas de Hielo',
		description: 'Una columna sale de las cuevas del norte y se une al camino principal.',
		paths: [
			[0, 3, 5, 3, 5, 8, 16, 8],
			[8, 0, 8, 5, 13, 5, 13, 8, 16, 8]
		],
		mix: { soldier: 3, tank: 1, brute: 1, runner: 1.5 },
		secondary: maxB(11)
	},
	{
		name: 'Cresta del Viento',
		description: 'Desafío intermedio: largas columnas en un camino de ida y vuelta.',
		paths: [[0, 9, 3, 9, 3, 1, 8, 1, 8, 9, 13, 9, 13, 1, 17, 1]],
		mix: { soldier: 3, tank: 1.5, brute: 1.5 },
		pressure: 1.05,
		secondary: noLeak
	},
	{
		name: 'Dos Vertientes',
		description: 'Las dos laderas bajan por separado y solo se encuentran en tu puerta.',
		paths: [
			[0, 1, 15, 1, 15, 5],
			[0, 9, 15, 9, 15, 5]
		],
		mix: MIX,
		secondary: forbid('cannon', 'torres de cañón')
	},
	{
		name: 'Avalancha',
		description: 'Una ruta corta por el norte y una larga por el valle.',
		paths: [
			[0, 5, 4, 5, 4, 1, 10, 1, 10, 9, 16, 9],
			[13, 0, 13, 9, 16, 9]
		],
		mix: { soldier: 2.5, tank: 1.5, brute: 1.5, runner: 1 },
		featured: 'tank',
		pressure: 1.05,
		secondary: noLeak
	},
	{
		name: 'La Prueba del Invierno',
		description: 'Prueba de habilidad: el frío no perdona. Presupuesto limitado.',
		paths: [
			[0, 2, 7, 2, 7, 6, 2, 6, 2, 9, 16, 9],
			[13, 0, 13, 4, 16, 4, 16, 9]
		],
		mix: MIX,
		pressure: 1.08,
		secondary: maxSpent(1900)
	},
	{
		name: 'Escarcha Viva',
		description: 'Las cumbres crujen. El Titán despierta.',
		paths: [[0, 1, 3, 1, 3, 9, 7, 9, 7, 1, 11, 1, 11, 9, 15, 9, 15, 1, 17, 1]],
		mix: { soldier: 2, tank: 2, brute: 2 },
		pressure: 1.1,
		secondary: merge(5)
	},
	{
		name: 'El Titán Helado',
		description: 'Gigante de hielo eterno. Su aura ralentiza tus torres y congela estructuras enteras.',
		paths: [[0, 2, 15, 2, 15, 5, 2, 5, 2, 8, 16, 8, 16, 10]],
		mix: { soldier: 2, brute: 1.5 },
		boss: 'frostTitan',
		intro: 'Jefe: el aura del Titán (2,8 casillas) ralentiza tus torres y congela las cercanas. Ataca desde lejos y usa fuego.',
		secondary: bossTime(120)
	}
]);
