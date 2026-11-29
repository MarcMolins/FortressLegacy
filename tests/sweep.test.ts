/// <reference types="node" />
import { it } from 'vitest';
import { LEVELS } from '$lib/data/levels';
import { runBot } from '$lib/game/balance/bot';
it.skipIf(!process.env.LV)('sweep (LV=r1-l4,… para ejecutar)', () => {
	const only = process.env.LV ? process.env.LV.split(',') : null;
	const t0 = Date.now();
	const out: string[] = [];
	for (const l of LEVELS) {
		if (only && !only.some((o: string) => l.id.startsWith(o))) continue;
		const res = (['spread', 'balanced', 'smart'] as const).map((s) => runBot(l, s));
		out.push(`${l.id.padEnd(7)} ${res.map((r) => (r.victory ? String(Math.round(r.fortressHpRatio * 100)).padStart(3) : '  X')).join(' ')}  ${l.boss ?? ''}`);
	}
	console.log(out.join('\n') + `\n${((Date.now() - t0) / 1000).toFixed(0)}s`);
}, 1_200_000);
