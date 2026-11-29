import type { RegionDef } from '$lib/game/types';

/**
 * Las 10 regiones de la campaña. Los niveles de cada región viven en data/levels/regionN.ts.
 * Las regiones sin niveles configurados aún se muestran como "en desarrollo".
 */
export const REGIONS: RegionDef[] = [
	{ id: 'r1', unlocks: ['archer', 'barracks', 'goldmine'], number: 1, name: 'Las Tierras Verdes', subtitle: 'Construcción, fusión y primeras oleadas', palette: { grass: '#7d9b4b', grassDark: '#5f7d3a', path: '#b99c6b', accent: '#c9a24a' }, levels: [] },
	{ id: 'r2', unlocks: ['crossbow', 'watchtower', 'mill'], number: 2, name: 'Bosque Maldito', subtitle: 'Enemigos rápidos y varias entradas', palette: { grass: '#4f6b3c', grassDark: '#3a5230', path: '#8f7a58', accent: '#8c2f2a' }, levels: [] },
	{ id: 'r3', unlocks: ['cannon', 'forge', 'spearmen'], number: 3, name: 'Tierras de Hierro', subtitle: 'Armaduras y penetración', palette: { grass: '#7a7d5a', grassDark: '#5d604a', path: '#9a8a70', accent: '#8a8a80' }, levels: [] },
	{ id: 'r4', unlocks: ['ice', 'slow', 'traps'], number: 4, name: 'Montañas Heladas', subtitle: 'Control de masas', palette: { grass: '#c9d6d8', grassDark: '#9fb4ba', path: '#a6a39a', accent: '#9cc8d8' }, levels: [] },
	{ id: 'r5', unlocks: ['cavalry', 'warehouse'], number: 5, name: 'Desierto Rojo', subtitle: 'Oleadas extensas y economía', palette: { grass: '#c9955a', grassDark: '#a8743f', path: '#e0bf8a', accent: '#e07a2e' }, levels: [] },
	{ id: 'r6', unlocks: ['sanctuary'], number: 6, name: 'Tierras Corruptas', subtitle: 'Sanadores e invocadores', palette: { grass: '#5d5a4a', grassDark: '#47443a', path: '#7a6a6a', accent: '#7a3a6a' }, levels: [] },
	{ id: 'r7', unlocks: [], number: 7, name: 'Reino Hundido', subtitle: 'Enemigos voladores', palette: { grass: '#5a7a6a', grassDark: '#3f5a50', path: '#8a8f80', accent: '#5a8aa0' }, levels: [] },
	{ id: 'r8', unlocks: ['fire'], number: 8, name: 'Tierras de Ceniza', subtitle: 'Asedios y explosiones', palette: { grass: '#5a504a', grassDark: '#433b36', path: '#7a6a5a', accent: '#e07a2e' }, levels: [] },
	{ id: 'r9', unlocks: [], number: 9, name: 'Frontera Oscura', subtitle: 'Combinaciones avanzadas', palette: { grass: '#3f4a40', grassDark: '#2e362f', path: '#6a6458', accent: '#8c2f2a' }, levels: [] },
	{ id: 'r10', unlocks: [], number: 10, name: 'El Trono Caído', subtitle: 'La prueba definitiva', palette: { grass: '#6a6050', grassDark: '#4f473b', path: '#9a8a6a', accent: '#c9a24a' }, levels: [] }
];
