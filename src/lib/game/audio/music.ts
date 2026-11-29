import { compose, midiToFreq, THEMES, type Layer, type Loop, type MusicTheme, type NoteEvent } from './compose';

/**
 * Reproductor de música (Fase 7): secuenciador WebAudio con planificación anticipada.
 * - Cada tema es un bucle generado por `compose`.
 * - Tres capas con ganancia propia: base (pad, bajo, arpegio), ritmo y melodía.
 *   La intensidad las abre o cierra suavemente: calma en preparación, todo en combate.
 * - Al cambiar de tema hace un fundido cruzado sin cortes.
 */
export type Intensity = 'calm' | 'battle';

const LOOKAHEAD = 0.25;
const TICK_MS = 50;

interface Track {
	theme: MusicTheme;
	loop: Loop;
	out: GainNode;
	layers: Record<Layer, GainNode>;
	/** Momento (AudioContext) en que empezó el bucle actual. */
	start: number;
	/** Índice del siguiente evento a programar. */
	next: number;
	stopAt: number | null;
}

const loops = new Map<string, Loop>();
function loopOf(theme: MusicTheme) {
	let l = loops.get(theme.id);
	if (!l) loops.set(theme.id, (l = compose(theme)));
	return l;
}

export class MusicPlayer {
	private ac: AudioContext | null = null;
	private master: GainNode | null = null;
	private tracks: Track[] = [];
	private timer: ReturnType<typeof setInterval> | null = null;
	private wanted: string | null = null;
	private intensity: Intensity = 'calm';
	private reverb: ConvolverNode | null = null;
	volume = 0.5;
	muted = false;

	attach(ac: AudioContext, destination: AudioNode) {
		if (this.ac) return;
		this.ac = ac;
		this.master = ac.createGain();
		this.master.connect(destination);
		// Reverberación sencilla (ruido con decaimiento): da sensación de sala de piedra.
		this.reverb = ac.createConvolver();
		const len = Math.floor(ac.sampleRate * 1.6);
		const ir = ac.createBuffer(2, len, ac.sampleRate);
		for (let c = 0; c < 2; c++) {
			const d = ir.getChannelData(c);
			let seed = 1234 + c;
			for (let i = 0; i < len; i++) {
				seed = (seed * 16807) % 2147483647;
				d[i] = ((seed / 2147483647) * 2 - 1) * Math.pow(1 - i / len, 3);
			}
		}
		this.reverb.buffer = ir;
		const wet = ac.createGain();
		wet.gain.value = 0.22;
		this.reverb.connect(wet).connect(this.master);
		this.applyVolume();
		if (this.wanted) this.play(this.wanted, this.intensity);
	}

	setVolume(v: number, muted: boolean) {
		this.volume = v;
		this.muted = muted;
		this.applyVolume();
	}

	private applyVolume() {
		if (!this.master || !this.ac) return;
		this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.55, this.ac.currentTime, 0.1);
	}

	get current(): string | null {
		return this.wanted;
	}

	/** Cambia de tema (fundido cruzado) o, si es el mismo, solo la intensidad. */
	play(themeId: string, intensity: Intensity = 'calm') {
		this.wanted = themeId;
		this.intensity = intensity;
		const ac = this.ac;
		if (!ac || !this.master) return;
		const active = this.tracks.find((t) => t.stopAt == null);
		if (active && active.theme.id === themeId) {
			this.setLayers(active, intensity);
			return;
		}
		const now = ac.currentTime;
		if (active) {
			active.out.gain.setTargetAtTime(0, now, 0.6);
			active.stopAt = now + 3;
		}
		const theme = THEMES[themeId] ?? THEMES.menu;
		const out = ac.createGain();
		out.gain.setValueAtTime(0, now);
		out.gain.setTargetAtTime(1, now, 0.5);
		out.connect(this.master);
		if (this.reverb) out.connect(this.reverb);
		const layers = { base: ac.createGain(), rhythm: ac.createGain(), lead: ac.createGain() };
		for (const g of Object.values(layers)) g.connect(out);
		const track: Track = { theme, loop: loopOf(theme), out, layers, start: now + 0.1, next: 0, stopAt: null };
		this.setLayers(track, intensity, true);
		this.tracks.push(track);
		if (!this.timer) this.timer = setInterval(() => this.tick(), TICK_MS);
	}

	setIntensity(intensity: Intensity) {
		this.intensity = intensity;
		const active = this.tracks.find((t) => t.stopAt == null);
		if (active) this.setLayers(active, intensity);
	}

	stop() {
		this.wanted = null;
		if (!this.ac) return;
		for (const t of this.tracks) {
			if (t.stopAt == null) {
				t.out.gain.setTargetAtTime(0, this.ac.currentTime, 0.4);
				t.stopAt = this.ac.currentTime + 2;
			}
		}
	}

	private setLayers(t: Track, intensity: Intensity, immediate = false) {
		if (!this.ac) return;
		const battle = intensity === 'battle';
		const target: Record<Layer, number> = { base: battle ? 0.8 : 0.9, rhythm: battle ? 1 : t.theme.id === 'menu' ? 0.35 : 0.15, lead: battle ? 1 : 0.45 };
		for (const k of Object.keys(target) as Layer[]) {
			if (immediate) t.layers[k].gain.setValueAtTime(target[k], this.ac.currentTime);
			else t.layers[k].gain.setTargetAtTime(target[k], this.ac.currentTime, 0.8);
		}
	}

	private tick() {
		const ac = this.ac;
		if (!ac) return;
		const now = ac.currentTime;
		for (const t of this.tracks) {
			const spb = 60 / t.theme.bpm;
			const horizon = now + LOOKAHEAD;
			// Evita acumular retraso si la pestaña estuvo en segundo plano.
			if (t.start + t.loop.beats * spb < now - 1) {
				t.start = now + 0.05;
				t.next = 0;
			}
			for (;;) {
				if (t.next >= t.loop.events.length) {
					t.start += t.loop.beats * spb;
					t.next = 0;
				}
				const ev = t.loop.events[t.next];
				const when = t.start + ev.beat * spb;
				if (when > horizon) break;
				if (when >= now - 0.05 && (t.stopAt == null || when < t.stopAt)) this.voice(t, ev, Math.max(when, now), spb);
				t.next++;
			}
		}
		this.tracks = this.tracks.filter((t) => {
			if (t.stopAt != null && now > t.stopAt) {
				t.out.disconnect();
				return false;
			}
			return true;
		});
		if (this.tracks.length === 0 && this.timer) {
			clearInterval(this.timer);
			this.timer = null;
		}
	}

	private noiseBuf: AudioBuffer | null = null;
	private noise(): AudioBuffer {
		const ac = this.ac!;
		if (!this.noiseBuf) {
			this.noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
			const d = this.noiseBuf.getChannelData(0);
			let s = 99;
			for (let i = 0; i < d.length; i++) {
				s = (s * 16807) % 2147483647;
				d[i] = (s / 2147483647) * 2 - 1;
			}
		}
		return this.noiseBuf;
	}

	/** Instrumentos sintetizados. */
	private voice(t: Track, ev: NoteEvent, when: number, spb: number) {
		const ac = this.ac!;
		const out = t.layers[ev.layer];
		const dur = ev.dur * spb;
		const f = midiToFreq(ev.midi);
		const env = (g: GainNode, peak: number, a: number, rel: number) => {
			g.gain.setValueAtTime(0.0001, when);
			g.gain.exponentialRampToValueAtTime(peak, when + a);
			g.gain.setTargetAtTime(0.0001, when + Math.max(a, dur - rel), rel / 3);
		};
		const osc = (type: OscillatorType, freq: number, detune = 0) => {
			const o = ac.createOscillator();
			o.type = type;
			o.frequency.setValueAtTime(freq, when);
			o.detune.value = detune;
			return o;
		};
		const end = when + dur + 0.6;
		switch (ev.voice) {
			case 'pad': {
				const g = ac.createGain();
				const lp = ac.createBiquadFilter();
				lp.type = 'lowpass';
				lp.frequency.value = t.theme.brightness;
				env(g, 0.035 * ev.vel, 0.4, 0.5);
				for (const d of [-7, 7]) {
					const o = osc(t.theme.pad, f, d);
					o.connect(lp);
					o.start(when);
					o.stop(end);
				}
				lp.connect(g).connect(out);
				break;
			}
			case 'bass': {
				const g = ac.createGain();
				env(g, 0.16 * ev.vel, 0.01, 0.12);
				const o = osc('triangle', f);
				o.connect(g).connect(out);
				o.start(when);
				o.stop(end);
				break;
			}
			case 'arp': {
				// Cuerda pulsada: ataque inmediato y caída rápida.
				const g = ac.createGain();
				g.gain.setValueAtTime(0.0001, when);
				g.gain.exponentialRampToValueAtTime(0.05 * ev.vel, when + 0.005);
				g.gain.exponentialRampToValueAtTime(0.0001, when + Math.min(0.6, dur * 1.6));
				const lp = ac.createBiquadFilter();
				lp.type = 'lowpass';
				lp.frequency.setValueAtTime(3200, when);
				lp.frequency.exponentialRampToValueAtTime(600, when + 0.3);
				const o = osc('sawtooth', f);
				o.connect(lp).connect(g).connect(out);
				o.start(when);
				o.stop(when + 0.7);
				break;
			}
			case 'lead': {
				const g = ac.createGain();
				env(g, (t.theme.lead === 'sine' ? 0.09 : 0.045) * ev.vel, 0.02, 0.1);
				const o = osc(t.theme.lead, f);
				// Vibrato suave a partir de la mitad de la nota (flauta/gaita).
				const lfo = ac.createOscillator();
				const depth = ac.createGain();
				lfo.frequency.value = 5.5;
				depth.gain.setValueAtTime(0, when);
				depth.gain.linearRampToValueAtTime(f * 0.008, when + Math.max(0.05, dur * 0.6));
				lfo.connect(depth).connect(o.frequency);
				const lp = ac.createBiquadFilter();
				lp.type = 'lowpass';
				lp.frequency.value = 2600;
				o.connect(lp).connect(g).connect(out);
				o.start(when);
				lfo.start(when);
				o.stop(end);
				lfo.stop(end);
				break;
			}
			case 'kick': {
				const g = ac.createGain();
				g.gain.setValueAtTime(0.32 * ev.vel, when);
				g.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
				const o = osc('sine', 110);
				o.frequency.exponentialRampToValueAtTime(42, when + 0.2);
				o.connect(g).connect(out);
				o.start(when);
				o.stop(when + 0.3);
				break;
			}
			case 'snare':
			case 'hat':
			case 'tom': {
				const src = ac.createBufferSource();
				src.buffer = this.noise();
				const bp = ac.createBiquadFilter();
				bp.type = ev.voice === 'hat' ? 'highpass' : 'bandpass';
				bp.frequency.value = ev.voice === 'hat' ? 7000 : ev.voice === 'snare' ? 1800 : 380;
				const g = ac.createGain();
				const len = ev.voice === 'hat' ? 0.05 : ev.voice === 'snare' ? 0.16 : 0.22;
				const vol = ev.voice === 'hat' ? 0.05 : ev.voice === 'snare' ? 0.13 : 0.18;
				g.gain.setValueAtTime(vol * ev.vel, when);
				g.gain.exponentialRampToValueAtTime(0.0001, when + len);
				src.connect(bp).connect(g).connect(out);
				src.start(when);
				src.stop(when + len + 0.02);
				if (ev.voice === 'tom') {
					const o = osc('sine', 150);
					o.frequency.exponentialRampToValueAtTime(80, when + 0.2);
					const g2 = ac.createGain();
					g2.gain.setValueAtTime(0.14 * ev.vel, when);
					g2.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
					o.connect(g2).connect(out);
					o.start(when);
					o.stop(when + 0.25);
				}
				break;
			}
		}
	}
}
