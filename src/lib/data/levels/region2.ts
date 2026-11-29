import { defineRegion, forbid, heroKills, maxB, merge, noLeak, bossTime, maxSpent } from './define';

/** REGIÓN 2 — BOSQUE MALDITO: enemigos rápidos, varias entradas y flanqueos. */
const R = { region: 2, size: [16, 10] as [number, number], style: 'forest' as const };
const MIX = { soldier: 2, runner: 2.5, tank: 0.8, raider: 1 };

export const REGION2_LEVELS = defineRegion(R, [
	{
		name: 'Linde del Bosque',
		description: 'Dos senderos entran en el bosque y se unen junto a tu fortaleza.',
		paths: [
			[0, 1, 7, 1, 7, 5, 12, 5, 12, 8, 15, 8],
			[0, 8, 15, 8]
		],
		mix: { soldier: 3, runner: 2 },
		secondary: noLeak,
		intro: 'Nueva región: varias entradas. Las Torres de vigilancia dan alcance y los ballesteros atraviesan filas enteras de enemigos.'
	},
	{
		name: 'Raíces Negras',
		description: 'Los asaltantes no se dejan bloquear: necesitarás torres a lo largo de su ruta.',
		paths: [
			[0, 2, 9, 2, 9, 6, 15, 6],
			[0, 8, 12, 8, 12, 6, 15, 6]
		],
		mix: MIX,
		featured: 'raider',
		secondary: maxB(9)
	},
	{
		name: 'Claro de los Ahorcados',
		description: 'Un camino rodea el claro; el otro baja directo desde el norte.',
		paths: [
			[5, 0, 5, 4, 11, 4, 11, 8, 15, 8],
			[0, 6, 8, 6, 8, 8, 15, 8]
		],
		mix: MIX,
		secondary: merge(4)
	},
	{
		name: 'Paso del Lobo',
		description: 'Flanqueo: una columna da la vuelta por el norte mientras la otra empuja por el sur.',
		paths: [
			[0, 1, 3, 1, 3, 4, 8, 4, 8, 1, 13, 1, 13, 7, 15, 7],
			[0, 8, 10, 8, 10, 7, 15, 7]
		],
		mix: MIX,
		featured: 'runner',
		secondary: heroKills(30)
	},
	{
		name: 'Corazón del Bosque',
		description: 'Desafío intermedio: la ruta norte llega por sorpresa a pocas casillas de la fortaleza.',
		paths: [
			[0, 2, 6, 2, 6, 7, 10, 7, 10, 4, 15, 4],
			[8, 0, 8, 5, 10, 5, 10, 4, 15, 4]
		],
		mix: MIX,
		featured: 'raider',
		pressure: 1.05,
		secondary: noLeak
	},
	{
		name: 'Sendas Gemelas',
		description: 'Dos rutas largas y paralelas: reparte bien tus defensas.',
		paths: [
			[2, 0, 2, 5, 6, 5, 6, 2, 11, 2, 11, 8, 15, 8],
			[0, 8, 15, 8]
		],
		mix: MIX,
		secondary: forbid('goldmine', 'minas de oro')
	},
	{
		name: 'La Hondonada',
		description: 'Los asaltantes bajan por el norte y se cuelan en la carretera principal.',
		paths: [
			[0, 3, 4, 3, 4, 8, 9, 8, 9, 5, 15, 5],
			[7, 0, 7, 6, 9, 6, 9, 5, 15, 5]
		],
		mix: { soldier: 1.5, runner: 2, raider: 2, tank: 1 },
		pressure: 1.05,
		secondary: maxB(10)
	},
	{
		name: 'La Prueba del Bosque',
		description: 'Prueba de habilidad: una ruta larguísima y otra que llega directa. Presupuesto ajustado.',
		paths: [
			[0, 1, 10, 1, 10, 4, 4, 4, 4, 7, 14, 7, 14, 9],
			[0, 9, 14, 9]
		],
		mix: MIX,
		pressure: 1.08,
		secondary: maxSpent(1100)
	},
	{
		name: 'Aullidos',
		description: 'Algo enorme se mueve entre los árboles. La manada se agita.',
		paths: [
			[0, 5, 3, 5, 3, 1, 8, 1, 8, 5, 12, 5, 12, 1, 15, 1],
			[0, 8, 14, 8, 14, 1, 15, 1]
		],
		mix: { soldier: 1.5, runner: 3, raider: 1.5, tank: 1 },
		pressure: 1.1,
		secondary: noLeak
	},
	{
		name: 'La Bestia del Bosque',
		description: 'El lobo de sombra guía a la manada. Invoca corredores sin descanso.',
		paths: [[0, 2, 12, 2, 12, 5, 3, 5, 3, 8, 15, 8]],
		mix: { soldier: 2, runner: 3 },
		boss: 'forestBeast',
		intro: 'Jefe: la Bestia invoca corredores cada pocos segundos. El daño en área cerca de su posición limpia la manada.',
		secondary: bossTime(100)
	}
]);
