import { bossTime, defineRegion, forbid, heroKills, maxB, merge, noLeak, noLoss, maxSpent } from './define';

/** REGIÓN 10 — EL TRONO CAÍDO: la prueba definitiva. Todas las mecánicas a la vez. */
const R = { region: 10, size: [20, 12] as [number, number], style: 'throne' as const };
const MIX = { soldier: 2, tank: 1.2, brute: 1, raider: 1, healer: 0.7, summoner: 0.5, flyer: 1.1, bowman: 0.8, siege: 0.4, bomber: 0.7 };

export const REGION10_LEVELS = defineRegion(R, [
	{
		name: 'Puertas del Trono',
		description: 'Tres caminos convergen ante las puertas del antiguo castillo.',
		paths: [
			[0, 1, 6, 1, 6, 7, 10, 7, 10, 10],
			[19, 1, 14, 1, 14, 7, 10, 7, 10, 10],
			[10, 0, 10, 10]
		],
		mix: MIX,
		secondary: noLeak,
		intro: 'Última región: todo lo aprendido. Si te atascas, repite niveles anteriores para subir de nivel a tus héroes o prueba otra combinación de estructuras.'
	},
	{
		name: 'Jardines Marchitos',
		description: 'Tres rutas: una larga en ese, otra por el este y una tercera por el sur.',
		paths: [
			[0, 2, 8, 2, 8, 9, 18, 9],
			[19, 0, 13, 0, 13, 5, 16, 5, 16, 9, 18, 9],
			[0, 11, 18, 11, 18, 9]
		],
		mix: MIX,
		secondary: merge(6)
	},
	{
		name: 'Gran Escalinata',
		description: 'Una única subida larguísima.',
		paths: [[0, 1, 18, 1, 18, 4, 1, 4, 1, 7, 18, 7, 18, 10, 2, 10]],
		mix: MIX,
		pressure: 1.12,
		secondary: heroKills(70)
	},
	{
		name: 'Salón de los Reyes',
		description: 'Tres columnas convergen en el este.',
		paths: [
			[0, 1, 15, 1, 15, 6, 19, 6],
			[0, 11, 15, 11, 15, 6, 19, 6],
			[0, 6, 11, 6, 11, 9, 15, 9, 15, 6, 19, 6]
		],
		mix: MIX,
		secondary: noLoss
	},
	{
		name: 'Patio de Armas',
		description: 'Desafío intermedio: una serpiente de piedra y acero.',
		paths: [[0, 3, 5, 3, 5, 10, 10, 10, 10, 3, 15, 3, 15, 10, 19, 10]],
		mix: { soldier: 2, tank: 1.5, brute: 1.5, healer: 1, siege: 0.8, flyer: 1.2 },
		pressure: 1.12,
		secondary: noLeak
	},
	{
		name: 'Tres Torres',
		description: 'Dos columnas largas, por el norte y por el sur, bajo la mirada de tres torres en ruinas.',
		paths: [
			[0, 1, 10, 1, 10, 5, 19, 5],
			[0, 10, 14, 10, 14, 5, 19, 5]
		],
		mix: MIX,
		secondary: forbid('watchtower', 'torres de vigilancia')
	},
	{
		name: 'Capilla Profanada',
		description: 'Tu fortaleza en el centro; tres rutas la rodean.',
		paths: [
			[0, 2, 5, 2, 5, 6, 10, 6],
			[19, 2, 15, 2, 15, 6, 10, 6],
			[3, 11, 3, 9, 10, 9, 10, 6]
		],
		mix: { soldier: 2, summoner: 1, healer: 1, brute: 1.2, flyer: 1.5, bomber: 1 },
		pressure: 1.12,
		secondary: maxB(16)
	},
	{
		name: 'Las Murallas',
		description: 'Un zigzag interminable entre las murallas del castillo.',
		paths: [[0, 1, 3, 1, 3, 10, 7, 10, 7, 1, 11, 1, 11, 10, 15, 10, 15, 1, 19, 1]],
		mix: MIX,
		pressure: 1.15,
		secondary: maxSpent(6500)
	},
	{
		name: 'Antesala',
		description: 'El último pasillo antes del trono. Tres frentes, ningún descanso.',
		paths: [
			[0, 1, 16, 1, 16, 10, 19, 10],
			[0, 5, 12, 5, 12, 10, 19, 10],
			[0, 8, 8, 8, 8, 10, 19, 10]
		],
		mix: MIX,
		pressure: 1.15,
		secondary: noLeak
	},
	{
		name: 'El Rey Caído',
		description: 'El antiguo soberano, corrompido por la sombra. Si llega a la fortaleza, todo termina.',
		paths: [
			[0, 1, 18, 1, 18, 4, 1, 4, 1, 7, 10, 7, 10, 10],
			[19, 6, 13, 6, 13, 10, 10, 10],
			[0, 10, 10, 10]
		],
		mix: { soldier: 2, tank: 1.2, brute: 1, flyer: 1, healer: 0.6 },
		boss: 'fallenKing',
		intro: 'Jefe final: tres fases. Primero invoca muertos y congela torres; después se teletransporta entre rutas y se escuda; al final embiste y bombardea. Su golpe a la fortaleza es letal.',
		secondary: bossTime(200)
	}
]);
