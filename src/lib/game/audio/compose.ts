/**
 * Compositor procedural de música (Fase 7). Lógica pura y determinista: a partir de la
 * definición de un tema (modo, tempo, progresión y semilla) genera un bucle de notas.
 * No usa ninguna obra existente: todas las melodías salen de estas reglas y de una semilla fija.
 */

export type Voice = 'pad' | 'bass' | 'arp' | 'lead' | 'kick' | 'snare' | 'hat' | 'tom';
export type Layer = 'base' | 'rhythm' | 'lead';

export interface MusicTheme {
	id: string;
	name: string;
	bpm: number;
	/** Nota MIDI de la tónica (octava media). */
	root: number;
	/** Intervalos del modo en semitonos (7 notas). */
	mode: number[];
	/** Grado (0-6) del acorde de cada compás. */
	progression: number[];
	seed: number;
	/** Timbres. */
	lead: OscillatorType;
	pad: OscillatorType;
	/** Patrón de percusión. */
	drums: 'march' | 'tribal' | 'heavy' | 'soft' | 'gallop';
	/** Probabilidad de silencio en la melodía (0-1). */
	sparse: number;
	/** Brillo del filtro del pad (Hz). */
	brightness: number;
}

export interface NoteEvent {
	/** Inicio en pulsos (negras) desde el comienzo del bucle. */
	beat: number;
	/** Duración en pulsos. */
	dur: number;
	midi: number;
	voice: Voice;
	layer: Layer;
	vel: number;
}

export interface Loop {
	beats: number;
	events: NoteEvent[];
}

export const MODES = {
	ionian: [0, 2, 4, 5, 7, 9, 11],
	dorian: [0, 2, 3, 5, 7, 9, 10],
	phrygian: [0, 1, 3, 5, 7, 8, 10],
	lydian: [0, 2, 4, 6, 7, 9, 11],
	mixolydian: [0, 2, 4, 5, 7, 9, 10],
	aeolian: [0, 2, 3, 5, 7, 8, 10],
	harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
	phrygianDominant: [0, 1, 4, 5, 7, 8, 10]
};

/** Temas originales: menú, una por región y jefe. */
export const THEMES: Record<string, MusicTheme> = {
	menu: { id: 'menu', name: 'Estandarte del Reino', bpm: 92, root: 60, mode: MODES.mixolydian, progression: [0, 6, 3, 0, 5, 3, 4, 4], seed: 11, lead: 'square', pad: 'triangle', drums: 'march', sparse: 0.15, brightness: 1600 },
	r1: { id: 'r1', name: 'Prados al alba', bpm: 96, root: 55, mode: MODES.ionian, progression: [0, 4, 5, 3, 0, 4, 3, 4], seed: 101, lead: 'triangle', pad: 'triangle', drums: 'soft', sparse: 0.2, brightness: 1800 },
	r2: { id: 'r2', name: 'Sendas del bosque maldito', bpm: 84, root: 57, mode: MODES.aeolian, progression: [0, 5, 2, 6, 0, 5, 3, 4], seed: 202, lead: 'triangle', pad: 'sawtooth', drums: 'soft', sparse: 0.3, brightness: 900 },
	r3: { id: 'r3', name: 'Yunques de hierro', bpm: 104, root: 52, mode: MODES.phrygian, progression: [0, 1, 0, 6, 0, 1, 5, 6], seed: 303, lead: 'square', pad: 'sawtooth', drums: 'heavy', sparse: 0.2, brightness: 1100 },
	r4: { id: 'r4', name: 'Viento de las cumbres', bpm: 76, root: 59, mode: MODES.dorian, progression: [0, 3, 0, 6, 0, 3, 4, 4], seed: 404, lead: 'sine', pad: 'triangle', drums: 'soft', sparse: 0.4, brightness: 2400 },
	r5: { id: 'r5', name: 'Espejismos rojos', bpm: 108, root: 50, mode: MODES.phrygianDominant, progression: [0, 1, 0, 6, 5, 1, 0, 0], seed: 505, lead: 'square', pad: 'triangle', drums: 'tribal', sparse: 0.2, brightness: 1400 },
	r6: { id: 'r6', name: 'Tierra enferma', bpm: 72, root: 48, mode: MODES.harmonicMinor, progression: [0, 5, 1, 4, 0, 5, 3, 4], seed: 606, lead: 'sine', pad: 'sawtooth', drums: 'soft', sparse: 0.45, brightness: 700 },
	r7: { id: 'r7', name: 'Campanas bajo el agua', bpm: 80, root: 53, mode: MODES.lydian, progression: [0, 1, 0, 4, 5, 1, 3, 4], seed: 707, lead: 'sine', pad: 'triangle', drums: 'soft', sparse: 0.35, brightness: 2000 },
	r8: { id: 'r8', name: 'Fragua de ceniza', bpm: 116, root: 49, mode: MODES.aeolian, progression: [0, 0, 5, 6, 0, 0, 3, 4], seed: 808, lead: 'sawtooth', pad: 'sawtooth', drums: 'heavy', sparse: 0.15, brightness: 1000 },
	r9: { id: 'r9', name: 'La última frontera', bpm: 92, root: 55, mode: MODES.harmonicMinor, progression: [0, 5, 3, 4, 0, 5, 1, 4], seed: 909, lead: 'square', pad: 'sawtooth', drums: 'gallop', sparse: 0.2, brightness: 1200 },
	r10: { id: 'r10', name: 'El trono vacío', bpm: 88, root: 50, mode: MODES.aeolian, progression: [0, 5, 2, 6, 3, 0, 4, 4], seed: 1010, lead: 'square', pad: 'sawtooth', drums: 'march', sparse: 0.15, brightness: 1300 },
	boss: { id: 'boss', name: 'Duelo de reyes', bpm: 132, root: 52, mode: MODES.harmonicMinor, progression: [0, 0, 5, 4, 0, 0, 1, 4], seed: 1313, lead: 'sawtooth', pad: 'sawtooth', drums: 'heavy', sparse: 0.1, brightness: 1500 }
};

export function themeForLevel(regionId: string | undefined): MusicTheme {
	return (regionId && THEMES[regionId]) || THEMES.r1;
}

/** PRNG determinista (mulberry32). */
function rng(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Nota MIDI del grado `deg` (puede ser negativo o > 6) del modo. */
export function degreeToMidi(theme: MusicTheme, deg: number): number {
	const oct = Math.floor(deg / 7);
	const i = ((deg % 7) + 7) % 7;
	return theme.root + oct * 12 + theme.mode[i];
}

const DRUMS: Record<MusicTheme['drums'], { kick: number[]; snare: number[]; hat: number[]; tom: number[] }> = {
	// Posiciones en corcheas dentro de un compás de 4/4 (0-7).
	march: { kick: [0, 4], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], tom: [7] },
	tribal: { kick: [0, 3, 6], snare: [4], hat: [], tom: [2, 5, 7] },
	heavy: { kick: [0, 1, 4, 5], snare: [2, 6], hat: [0, 2, 4, 6], tom: [7] },
	soft: { kick: [0], snare: [4], hat: [2, 6], tom: [] },
	gallop: { kick: [0, 3, 4, 7], snare: [2, 6], hat: [1, 5], tom: [] }
};

/**
 * Genera el bucle completo del tema: un compás por acorde de la progresión.
 * - base: pad (acorde) + bajo + arpegio suave.
 * - rhythm: percusión.
 * - lead: melodía (frase A en la primera mitad, variación de A en la segunda).
 */
export function compose(theme: MusicTheme): Loop {
	const r = rng(theme.seed);
	const events: NoteEvent[] = [];
	const bars = theme.progression.length;
	// Frase melódica base (8 corcheas × 4 compases), repetida con variación.
	const half = Math.max(1, Math.floor(bars / 2));
	let deg = 7 + 2; // empieza en la 3.ª de la octava superior
	const phrase: (number | null)[][] = [];
	for (let b = 0; b < half; b++) {
		const chord = theme.progression[b];
		const bar: (number | null)[] = [];
		for (let s = 0; s < 8; s++) {
			const strong = s % 2 === 0;
			if (!strong && r() < theme.sparse) {
				bar.push(null);
				continue;
			}
			if (strong) {
				// En tiempo fuerte, nota del acorde más cercana.
				const targets = [0, 2, 4].map((k) => chord + k).flatMap((t) => [t + 7, t + 14]);
				deg = targets.reduce((best, t) => (Math.abs(t - deg) < Math.abs(best - deg) ? t : best), targets[0]);
			} else {
				deg += r() < 0.5 ? 1 : -1;
				if (r() < 0.15) deg += r() < 0.5 ? 2 : -2;
			}
			deg = Math.max(5, Math.min(17, deg));
			bar.push(deg);
		}
		phrase.push(bar);
	}

	for (let b = 0; b < bars; b++) {
		const chord = theme.progression[b];
		const t0 = b * 4;
		// Pad: tríada del acorde, todo el compás.
		for (const k of [0, 2, 4]) events.push({ beat: t0, dur: 4, midi: degreeToMidi(theme, chord + k), voice: 'pad', layer: 'base', vel: 0.5 });
		// Bajo: fundamental en 1 y 3, quinta en el 4 y medio.
		const bass = degreeToMidi(theme, chord) - 24;
		events.push({ beat: t0, dur: 1.5, midi: bass, voice: 'bass', layer: 'base', vel: 0.9 });
		events.push({ beat: t0 + 2, dur: 1, midi: bass, voice: 'bass', layer: 'base', vel: 0.75 });
		events.push({ beat: t0 + 3.5, dur: 0.5, midi: degreeToMidi(theme, chord + 4) - 24, voice: 'bass', layer: 'base', vel: 0.6 });
		// Arpegio de laúd en semicorcheas alternas.
		const arp = [0, 2, 4, 7, 4, 2];
		for (let s = 0; s < 8; s++) events.push({ beat: t0 + s * 0.5, dur: 0.45, midi: degreeToMidi(theme, chord + arp[s % arp.length]), voice: 'arp', layer: 'base', vel: s % 2 === 0 ? 0.5 : 0.35 });
		// Percusión.
		const d = DRUMS[theme.drums];
		for (const s of d.kick) events.push({ beat: t0 + s * 0.5, dur: 0.25, midi: 36, voice: 'kick', layer: 'rhythm', vel: s === 0 ? 1 : 0.8 });
		for (const s of d.snare) events.push({ beat: t0 + s * 0.5, dur: 0.2, midi: 38, voice: 'snare', layer: 'rhythm', vel: 0.8 });
		for (const s of d.hat) events.push({ beat: t0 + s * 0.5, dur: 0.1, midi: 42, voice: 'hat', layer: 'rhythm', vel: s % 2 === 0 ? 0.6 : 0.4 });
		if (b % 2 === 1) for (const s of d.tom) events.push({ beat: t0 + s * 0.5, dur: 0.25, midi: 45, voice: 'tom', layer: 'rhythm', vel: 0.7 });
		// Melodía: frase A; en la segunda mitad se repite transportada al acorde (variación).
		const src = phrase[b % half];
		const shift = b >= half ? theme.progression[b] - theme.progression[b % half] : 0;
		for (let s = 0; s < 8; s++) {
			const n = src[s];
			if (n == null) continue;
			let len = 0.5;
			while (s + len * 2 < 8 && src[s + len * 2] == null) len += 0.5;
			// Final de frase: nota larga sobre la tónica del acorde.
			const last = b === bars - 1 && s >= 6;
			events.push({ beat: t0 + s * 0.5, dur: last ? 1 : len * 0.9, midi: degreeToMidi(theme, last ? chord + 7 : n + shift), voice: 'lead', layer: 'lead', vel: s % 2 === 0 ? 0.8 : 0.6 });
			if (last) break;
		}
	}
	events.sort((a, b) => a.beat - b.beat);
	return { beats: bars * 4, events };
}

export const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
