import { it } from 'vitest';
import { EXTRA_LEVELS, LEVELS } from '$lib/data/levels';
import { runBot } from '$lib/game/balance/bot';

// Informe de balance (imprime tabla): `REPORT=r1,r2 npx vitest run tests/balance-report.test.ts`
// (regiones separadas por comas, `REPORT=all` para los 100 niveles + campo de pruebas).
const report = process.env.REPORT;
it.runIf(!!report)('informe de balance', () => {
	const levels = [...LEVELS, ...EXTRA_LEVELS].filter((l) => report === 'all' || report!.split(',').includes(l.regionId));
	const rows = levels.flatMap((l) =>
		(['idle', 'spread', 'mergeAll', 'balanced', 'smart'] as const).map((s) => {
			const r = runBot(l, s);
			return { nivel: l.id, estrategia: s, victoria: r.victory, estrellas: r.stars, vida: Math.round(r.fortressHpRatio * 100) + '%', bajas: r.stats.kills, fugas: r.stats.leaks, oroGanado: r.stats.goldEarned, nivelMax: r.stats.highestLevel, perdidas: r.stats.structuresLost };
		})
	);
	console.table(rows);
}, 3_600_000);
