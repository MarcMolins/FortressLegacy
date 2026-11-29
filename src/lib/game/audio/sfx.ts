import type { GameEvent } from '../types';
import { MusicPlayer } from './music';

/**
 * Sistema de audio modular. Los efectos se sintetizan con WebAudio (sin ficheros con derechos).
 * Para usar muestras grabadas, sustituye la entrada correspondiente de `SOUNDS` por un reproductor de buffers.
 */
export type SoundId = 'build' | 'merge' | 'arrow' | 'cannon' | 'hit' | 'death' | 'leak' | 'gold' | 'wave' | 'victory' | 'defeat' | 'click' | 'error' | 'sell' | 'bolt' | 'fire' | 'ice' | 'bell' | 'freeze' | 'trap' | 'heal' | 'summon' | 'crash' | 'destroyed' | 'unitDeath' | 'bomb' | 'repair' | 'ability' | 'heroDown';

type Synth = (ac: AudioContext, out: AudioNode, t: number) => void;

function tone(ac: AudioContext, out: AudioNode, t: number, freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
	const o = ac.createOscillator();
	const g = ac.createGain();
	o.type = type;
	o.frequency.setValueAtTime(freq, t);
	if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
	g.gain.setValueAtTime(0.0001, t);
	g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
	g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
	o.connect(g).connect(out);
	o.start(t);
	o.stop(t + dur + 0.02);
}

let noiseBuf: AudioBuffer | null = null;
function noise(ac: AudioContext, out: AudioNode, t: number, dur: number, vol: number, freq: number, q = 1) {
	if (!noiseBuf) {
		noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
		const d = noiseBuf.getChannelData(0);
		for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
	}
	const src = ac.createBufferSource();
	src.buffer = noiseBuf;
	const f = ac.createBiquadFilter();
	f.type = 'bandpass';
	f.frequency.value = freq;
	f.Q.value = q;
	const g = ac.createGain();
	g.gain.setValueAtTime(vol, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
	src.connect(f).connect(g).connect(out);
	src.start(t);
	src.stop(t + dur);
}

const SOUNDS: Record<SoundId, Synth> = {
	click: (ac, o, t) => tone(ac, o, t, 660, 0.05, 'square', 0.05),
	error: (ac, o, t) => tone(ac, o, t, 180, 0.15, 'square', 0.06, 120),
	build: (ac, o, t) => {
		noise(ac, o, t, 0.12, 0.3, 300, 2);
		tone(ac, o, t, 140, 0.12, 'triangle', 0.2, 90);
		noise(ac, o, t + 0.08, 0.1, 0.2, 500, 2);
	},
	sell: (ac, o, t) => {
		tone(ac, o, t, 900, 0.08, 'triangle', 0.08);
		tone(ac, o, t + 0.06, 1200, 0.1, 'triangle', 0.08);
	},
	merge: (ac, o, t) => {
		[392, 523, 659, 784].forEach((f, i) => tone(ac, o, t + i * 0.06, f, 0.25, 'triangle', 0.12));
		noise(ac, o, t, 0.3, 0.08, 3000, 0.7);
	},
	arrow: (ac, o, t) => noise(ac, o, t, 0.07, 0.05, 2400, 3),
	cannon: (ac, o, t) => {
		tone(ac, o, t, 90, 0.25, 'sine', 0.3, 40);
		noise(ac, o, t, 0.25, 0.25, 400, 0.8);
	},
	hit: (ac, o, t) => noise(ac, o, t, 0.05, 0.06, 1200, 2),
	death: (ac, o, t) => {
		noise(ac, o, t, 0.12, 0.08, 700, 1.5);
		tone(ac, o, t, 220, 0.12, 'triangle', 0.05, 110);
	},
	gold: (ac, o, t) => {
		tone(ac, o, t, 1318, 0.08, 'square', 0.03);
		tone(ac, o, t + 0.05, 1760, 0.12, 'square', 0.03);
	},
	leak: (ac, o, t) => {
		tone(ac, o, t, 110, 0.35, 'sawtooth', 0.12, 55);
		noise(ac, o, t, 0.2, 0.15, 250, 1);
	},
	wave: (ac, o, t) => {
		tone(ac, o, t, 196, 0.5, 'sawtooth', 0.06);
		tone(ac, o, t + 0.25, 196, 0.7, 'sawtooth', 0.07);
		tone(ac, o, t + 0.25, 294, 0.7, 'sawtooth', 0.04);
	},
	bolt: (ac, o, t) => {
		noise(ac, o, t, 0.09, 0.09, 1400, 2);
		tone(ac, o, t, 180, 0.08, 'triangle', 0.06, 120);
	},
	fire: (ac, o, t) => noise(ac, o, t, 0.25, 0.08, 600, 0.6),
	ice: (ac, o, t) => tone(ac, o, t, 1800, 0.08, 'sine', 0.04, 2600),
	bell: (ac, o, t) => {
		tone(ac, o, t, 440, 0.9, 'sine', 0.06);
		tone(ac, o, t, 1108, 0.6, 'sine', 0.025);
	},
	freeze: (ac, o, t) => {
		tone(ac, o, t, 2200, 0.15, 'triangle', 0.05, 1200);
		noise(ac, o, t, 0.2, 0.05, 5000, 1);
	},
	trap: (ac, o, t) => {
		noise(ac, o, t, 0.06, 0.15, 2500, 4);
		tone(ac, o, t, 300, 0.05, 'square', 0.04);
	},
	heal: (ac, o, t) => [660, 880].forEach((f, i) => tone(ac, o, t + i * 0.07, f, 0.2, 'sine', 0.04)),
	summon: (ac, o, t) => tone(ac, o, t, 220, 0.4, 'sawtooth', 0.04, 110),
	crash: (ac, o, t) => noise(ac, o, t, 0.12, 0.12, 350, 1.2),
	destroyed: (ac, o, t) => {
		noise(ac, o, t, 0.6, 0.3, 200, 0.6);
		tone(ac, o, t, 70, 0.5, 'sine', 0.25, 35);
	},
	unitDeath: (ac, o, t) => tone(ac, o, t, 330, 0.18, 'triangle', 0.05, 160),
	bomb: (ac, o, t) => {
		tone(ac, o, t, 60, 0.45, 'sine', 0.4, 30);
		noise(ac, o, t, 0.45, 0.35, 300, 0.6);
	},
	repair: (ac, o, t) => [523, 784].forEach((f, i) => tone(ac, o, t + i * 0.08, f, 0.12, 'square', 0.03)),
	ability: (ac, o, t) => {
		[392, 587, 784].forEach((f, i) => tone(ac, o, t + i * 0.05, f, 0.35, 'triangle', 0.08));
		noise(ac, o, t, 0.4, 0.08, 2000, 0.5);
	},
	heroDown: (ac, o, t) => [330, 247, 196].forEach((f, i) => tone(ac, o, t + i * 0.12, f, 0.3, 'triangle', 0.08)),
	victory: (ac, o, t) => [523, 659, 784, 1046].forEach((f, i) => tone(ac, o, t + i * 0.14, f, 0.5, 'triangle', 0.13)),
	defeat: (ac, o, t) => [392, 349, 311, 262].forEach((f, i) => tone(ac, o, t + i * 0.2, f, 0.5, 'triangle', 0.12))
};

/** Límite de reproducciones por segundo para sonidos frecuentes (disparos, impactos). */
const THROTTLE: Partial<Record<SoundId, number>> = { arrow: 0.05, bolt: 0.06, fire: 0.1, ice: 0.06, hit: 0.04, death: 0.05, gold: 0.08, bell: 0.3, trap: 0.06, heal: 0.2, crash: 0.1, unitDeath: 0.1 };

class AudioSystem {
	private ac: AudioContext | null = null;
	private master: GainNode | null = null;
	private last = new Map<SoundId, number>();
	volume = 0.7;
	muted = false;
	/** Música procedural (canal independiente con su propio volumen). */
	readonly music = new MusicPlayer();

	/** Debe llamarse tras un gesto del usuario (política de autoplay). */
	unlock() {
		if (typeof window === 'undefined') return;
		if (!this.ac) {
			const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
			if (!Ctor) return;
			this.ac = new Ctor();
			this.master = this.ac.createGain();
			this.master.connect(this.ac.destination);
			this.applyVolume();
			this.music.attach(this.ac, this.ac.destination);
		}
		if (this.ac.state === 'suspended') void this.ac.resume();
	}

	setVolume(v: number, muted: boolean, musicVolume = this.music.volume) {
		this.volume = v;
		this.muted = muted;
		this.applyVolume();
		this.music.setVolume(musicVolume, muted);
	}

	private applyVolume() {
		if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
	}

	play(id: SoundId) {
		if (!this.ac || !this.master || this.muted || this.volume <= 0) return;
		const now = this.ac.currentTime;
		const min = THROTTLE[id];
		if (min && now - (this.last.get(id) ?? -1) < min) return;
		this.last.set(id, now);
		SOUNDS[id](this.ac, this.master, now);
	}

	/** Traduce eventos de la simulación a sonidos. */
	handle(events: GameEvent[]) {
		for (const e of events) {
			switch (e.type) {
				case 'build':
					this.play('build');
					break;
				case 'merge':
				case 'upgrade':
					this.play('merge');
					break;
				case 'sell':
					this.play('sell');
					break;
				case 'shot':
					this.play(e.kind === 'cannonball' ? 'cannon' : e.kind === 'bolt' ? 'bolt' : e.kind === 'fireball' ? 'fire' : e.kind === 'iceshard' ? 'ice' : 'arrow');
					break;
				case 'pulse':
					this.play('bell');
					break;
				case 'freeze':
					this.play('freeze');
					break;
				case 'trap':
					this.play('trap');
					break;
				case 'heal':
					this.play('heal');
					break;
				case 'summon':
					this.play('summon');
					break;
				case 'structureHit':
					this.play('crash');
					break;
				case 'destroyed':
					this.play('destroyed');
					break;
				case 'unitDeath':
					this.play('unitDeath');
					break;
				case 'explosion':
					if (e.kind === 'bomb') this.play('bomb');
					break;
				case 'repair':
					this.play('repair');
					break;
				case 'ability':
					this.play(e.ability === 'meteor' || e.ability === 'charge' ? 'bomb' : e.ability === 'glacialStorm' ? 'freeze' : 'ability');
					if (e.ability !== 'meteor' && e.ability !== 'charge' && e.ability !== 'glacialStorm') break;
					this.play('ability');
					break;
				case 'bossSpawn':
				case 'bossPhase':
					this.play('wave');
					break;
				case 'shellBreak':
					this.play('destroyed');
					break;
				case 'bossAbility':
					this.play(e.kind === 'freezeTowers' ? 'freeze' : e.kind === 'stomp' || e.kind === 'charge' ? 'bomb' : 'summon');
					break;
				case 'heroDeath':
					this.play('heroDown');
					break;
				case 'heroRespawn':
					this.play('heal');
					break;
				case 'hit':
					this.play('hit');
					break;
				case 'death':
					this.play('death');
					break;
				case 'leak':
					this.play('leak');
					break;
				case 'gold':
					this.play('gold');
					break;
				case 'waveStart':
					this.play('wave');
					break;
				case 'victory':
					this.play('victory');
					break;
				case 'defeat':
					this.play('defeat');
					break;
				case 'error':
					this.play('error');
					break;
			}
		}
	}
}

export const audio = new AudioSystem();
