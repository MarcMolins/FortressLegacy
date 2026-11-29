import type { WaveDef } from '../types';

export interface ScheduledSpawn {
	time: number;
	enemy: string;
	spawn: number;
}

/** Convierte la definición de una oleada en una cola de apariciones ordenada por tiempo. */
export function buildSchedule(wave: WaveDef): ScheduledSpawn[] {
	const out: ScheduledSpawn[] = [];
	for (const g of wave.groups) {
		for (let i = 0; i < g.count; i++) out.push({ time: g.delay + i * g.interval, enemy: g.enemy, spawn: g.spawn ?? 0 });
	}
	return out.sort((a, b) => a.time - b.time);
}

/** Resumen de una oleada para la vista previa: enemigo → cantidad. */
export function summarizeWave(wave: WaveDef): { enemy: string; count: number }[] {
	const m = new Map<string, number>();
	for (const g of wave.groups) m.set(g.enemy, (m.get(g.enemy) ?? 0) + g.count);
	return [...m].map(([enemy, count]) => ({ enemy, count }));
}

export function waveEnemyCount(wave: WaveDef): number {
	return wave.groups.reduce((s, g) => s + g.count, 0);
}
