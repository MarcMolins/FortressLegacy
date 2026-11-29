/// <reference types="node" />
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { LEVELS } from '$lib/data/levels';
import { CALIBRATION } from '$lib/data/levels/calibration';
import { runBot } from '$lib/game/balance/bot';
import { buildWaves } from '$lib/game/campaign/waves';
import type { LevelDef } from '$lib/game/types';

/**
 * Herramienta de calibración: ajusta la presión de cada nivel para que la mejor estrategia
 * de referencia (sin héroe ni mejoras) gane con al menos un 35% de fortaleza.
 *
 *   CALIBRATE=r1,r2 npx vitest run tests/calibrate.test.ts   → calibra esas regiones (reanudable)
 *   CALIBRATE=collect npx vitest run tests/calibrate.test.ts → escribe data/levels/calibration.ts
 */
const mode = process.env.CALIBRATE;
const DIR = 'tests/.calibration';

function withFactor(l: LevelDef, f: number): LevelDef {
	return { ...l, waves: buildWaves({ ...l.recipe!, pressure: l.recipe!.pressure! * f }) };
}

function best(l: LevelDef) {
	let top = -1;
	for (const s of ['balanced', 'smart'] as const) {
		const r = runBot(l, s);
		if (r.victory) top = Math.max(top, r.fortressHpRatio);
		if (top >= 0.35) break;
	}
	return top;
}

it.runIf(!!mode && mode !== 'collect')('calibrar', () => {
	if (!existsSync(DIR)) mkdirSync(DIR);
	const regions = mode!.split(',');
	for (const l of LEVELS) {
		if (!l.recipe || !regions.includes(l.regionId)) continue;
		const file = `${DIR}/${l.id}.json`;
		if (existsSync(file)) continue;
		let f = CALIBRATION[l.id] ?? 1;
		for (let k = 0; k < 10 && best(withFactor(l, f)) < 0.35; k++) f = +(f * 0.85).toFixed(3);
		writeFileSync(file, JSON.stringify({ id: l.id, f }));
		console.log(l.id, f);
	}
}, 7_200_000);

it.runIf(mode === 'collect')('escribir calibración', () => {
	const out: Record<string, number> = {};
	for (const name of readdirSync(DIR)) {
		const { id, f } = JSON.parse(readFileSync(`${DIR}/${name}`, 'utf8'));
		if (f !== 1) out[id] = f;
	}
	const order = LEVELS.map((l) => l.id).filter((id) => id in out);
	const body = order.map((k) => `\t'${k}': ${out[k]}`).join(',\n');
	writeFileSync(
		'src/lib/data/levels/calibration.ts',
		`/**\n * Multiplicadores de presión por nivel, obtenidos con la herramienta de calibración\n * (tests/calibrate.test.ts). Garantizan que cada nivel puede superarse con una estrategia\n * razonable sin héroe ni mejoras permanentes. Los niveles que no aparecen usan 1.\n */\nexport const CALIBRATION: Record<string, number> = {\n${body}\n};\n`
	);
});
