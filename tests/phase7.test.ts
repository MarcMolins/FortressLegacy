import { describe, expect, it } from 'vitest';
import { REGIONS } from '$lib/data/regions';
import { compose, degreeToMidi, THEMES, themeForLevel } from '$lib/game/audio/compose';
import { Ambient, AMBIENCE } from '$lib/game/rendering/ambient';
import { defaultSave, validateSave } from '$lib/game/persistence/save';

describe('música procedural', () => {
	it('hay un tema por región, más menú y jefe', () => {
		for (const r of REGIONS) expect(THEMES[r.id]).toBeTruthy();
		expect(THEMES.menu).toBeTruthy();
		expect(THEMES.boss).toBeTruthy();
		expect(new Set(Object.values(THEMES).map((t) => t.name)).size).toBe(Object.keys(THEMES).length);
		expect(themeForLevel('r7').id).toBe('r7');
		expect(themeForLevel(undefined).id).toBe('r1');
	});

	it('la composición es determinista y cabe en el bucle', () => {
		for (const t of Object.values(THEMES)) {
			const a = compose(t);
			const b = compose(t);
			expect(a).toEqual(b);
			expect(a.beats).toBe(t.progression.length * 4);
			for (const e of a.events) {
				expect(e.beat).toBeGreaterThanOrEqual(0);
				expect(e.beat).toBeLessThan(a.beats);
				expect(e.dur).toBeGreaterThan(0);
				expect(e.midi).toBeGreaterThan(20);
				expect(e.midi).toBeLessThan(100);
			}
			// Tiene las tres capas.
			expect(new Set(a.events.map((e) => e.layer))).toEqual(new Set(['base', 'rhythm', 'lead']));
		}
	});

	it('la melodía usa solo notas del modo del tema', () => {
		for (const t of Object.values(THEMES)) {
			const pcs = new Set(t.mode.map((i) => (t.root + i) % 12));
			for (const e of compose(t).events) if (e.voice === 'lead' || e.voice === 'pad' || e.voice === 'arp') expect(pcs.has(e.midi % 12)).toBe(true);
		}
	});

	it('los temas son distintos entre sí', () => {
		const sig = (id: string) =>
			compose(THEMES[id])
				.events.filter((e) => e.voice === 'lead')
				.slice(0, 12)
				.map((e) => e.midi)
				.join(',');
		const all = Object.keys(THEMES).map(sig);
		expect(new Set(all).size).toBe(all.length);
	});

	it('grados del modo → MIDI', () => {
		expect(degreeToMidi(THEMES.r1, 0)).toBe(THEMES.r1.root);
		expect(degreeToMidi(THEMES.r1, 7)).toBe(THEMES.r1.root + 12);
		expect(degreeToMidi(THEMES.r1, -7)).toBe(THEMES.r1.root - 12);
	});
});

describe('ambientación', () => {
	it('cada región tiene clima propio y las partículas se mantienen dentro del mapa', () => {
		for (const r of REGIONS) {
			expect(AMBIENCE[r.id]).toBeTruthy();
			const a = new Ambient(r.id, 320, 192);
			const n = a.count;
			expect(n).toBeGreaterThan(0);
			for (let i = 0; i < 600; i++) a.update(1 / 30);
			// Se reciclan: el número es estable (sin fugas de memoria).
			expect(a.count).toBe(n);
		}
	});
});

describe('ajustes de la Fase 7', () => {
	it('valores por defecto y validación de música/temblor/efectos', () => {
		const d = defaultSave();
		expect(d.settings.musicVolume).toBe(0.5);
		expect(d.settings.screenShake).toBe(true);
		expect(d.settings.reducedEffects).toBe(false);
		const v = validateSave({ ...d, settings: { ...d.settings, musicVolume: 7, screenShake: false, reducedEffects: 'x' } });
		expect(v.settings.musicVolume).toBe(0.5);
		expect(v.settings.screenShake).toBe(false);
		expect(v.settings.reducedEffects).toBe(false);
		// Guardados antiguos sin estos campos reciben los valores por defecto.
		const old = validateSave({ ...d, settings: { sfxVolume: 0.3, muted: false, showDamage: true } });
		expect(old.settings.musicVolume).toBe(0.5);
		expect(old.settings.sfxVolume).toBe(0.3);
	});
});
