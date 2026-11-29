/**
 * Ambientación por región (Fase 7): clima y partículas decorativas en el búfer de baja
 * resolución (1 unidad = 1 píxel de arte), más una gradación de color para la capa final.
 * Es puramente visual: no afecta a la simulación ni usa su aleatoriedad.
 */

type Kind = 'pollen' | 'butterfly' | 'firefly' | 'leaf' | 'dust' | 'spark' | 'snow' | 'sand' | 'spore' | 'rain' | 'ember' | 'ash' | 'fog' | 'mote' | 'gold';

interface Mote {
	kind: Kind;
	x: number;
	y: number;
	vx: number;
	vy: number;
	phase: number;
	life: number;
	size: number;
}

interface RegionAmbience {
	/** Tipo de partícula → cantidad por cada 100×100 px de mapa. */
	mix: Partial<Record<Kind, number>>;
	/** Gradación de color de la escena (rgba) aplicada en la composición. */
	grade: string | null;
	/** Nubes: color de su sombra (o null sin nubes). */
	clouds: string | null;
	wind: number;
}

export const AMBIENCE: Record<string, RegionAmbience> = {
	r1: { mix: { pollen: 6, butterfly: 0.8 }, grade: null, clouds: 'rgba(20,30,20,0.07)', wind: 2 },
	r2: { mix: { firefly: 4, leaf: 1.5 }, grade: 'rgba(20,40,30,0.10)', clouds: 'rgba(10,20,10,0.10)', wind: 3 },
	r3: { mix: { dust: 5, spark: 0.6 }, grade: 'rgba(60,55,45,0.06)', clouds: 'rgba(30,30,30,0.08)', wind: 4 },
	r4: { mix: { snow: 18 }, grade: 'rgba(160,200,255,0.08)', clouds: 'rgba(60,80,100,0.08)', wind: 6 },
	r5: { mix: { sand: 9 }, grade: 'rgba(255,150,60,0.07)', clouds: null, wind: 14 },
	r6: { mix: { spore: 7 }, grade: 'rgba(90,40,90,0.10)', clouds: 'rgba(30,10,30,0.10)', wind: 1 },
	r7: { mix: { rain: 22 }, grade: 'rgba(40,90,110,0.10)', clouds: 'rgba(10,20,30,0.12)', wind: 5 },
	r8: { mix: { ember: 12, ash: 6 }, grade: 'rgba(160,40,20,0.10)', clouds: 'rgba(20,10,5,0.12)', wind: 3 },
	r9: { mix: { fog: 0.5, mote: 4 }, grade: 'rgba(20,20,60,0.14)', clouds: 'rgba(5,5,15,0.12)', wind: 2 },
	r10: { mix: { gold: 6, leaf: 0.8 }, grade: 'rgba(200,140,60,0.07)', clouds: 'rgba(30,20,10,0.08)', wind: 2 }
};

export function ambienceFor(regionId: string): RegionAmbience {
	return AMBIENCE[regionId] ?? AMBIENCE.r1;
}

export class Ambient {
	private motes: Mote[] = [];
	private readonly cfg: RegionAmbience;
	private time = 0;

	constructor(
		regionId: string,
		private readonly w: number,
		private readonly h: number
	) {
		this.cfg = ambienceFor(regionId);
		const area = (w * h) / 10000;
		for (const [kind, per] of Object.entries(this.cfg.mix) as [Kind, number][]) {
			const n = Math.max(1, Math.round(per * area));
			for (let i = 0; i < n; i++) this.motes.push(this.spawn(kind, true));
		}
	}

	get grade() {
		return this.cfg.grade;
	}
	get clouds() {
		return this.cfg.clouds;
	}

	private spawn(kind: Kind, anywhere: boolean): Mote {
		const r = Math.random;
		const m: Mote = { kind, x: r() * this.w, y: r() * this.h, vx: 0, vy: 0, phase: r() * 6.28, life: 4 + r() * 6, size: 1 };
		const wind = this.cfg.wind;
		switch (kind) {
			case 'snow':
				m.vx = wind * (0.5 + r());
				m.vy = 8 + r() * 8;
				m.size = r() < 0.3 ? 2 : 1;
				if (!anywhere) m.y = -2;
				break;
			case 'rain':
				m.vx = wind * 3;
				m.vy = 90 + r() * 40;
				if (!anywhere) m.y = -6;
				break;
			case 'sand':
				m.vx = wind * (1.5 + r() * 2);
				m.vy = r() * 2 - 1;
				if (!anywhere) m.x = -4;
				break;
			case 'ember':
				m.vx = (r() - 0.5) * 6;
				m.vy = -(6 + r() * 10);
				if (!anywhere) m.y = this.h + 2;
				break;
			case 'spore':
			case 'mote':
				m.vx = (r() - 0.5) * 3;
				m.vy = -(1 + r() * 3);
				break;
			case 'ash':
				m.vx = wind * (0.5 + r());
				m.vy = 3 + r() * 4;
				if (!anywhere) m.y = -2;
				break;
			case 'leaf':
				m.vx = wind * (1 + r());
				m.vy = 5 + r() * 4;
				m.size = 2;
				if (!anywhere) m.y = -3;
				break;
			case 'fog':
				m.vx = wind * (0.5 + r() * 0.5);
				m.size = 26 + r() * 24;
				m.life = 1e9;
				break;
			case 'butterfly':
				m.vx = (r() - 0.5) * 8;
				m.vy = (r() - 0.5) * 6;
				m.life = 1e9;
				break;
			default:
				m.vx = wind * (0.2 + r() * 0.4) + (r() - 0.5) * 2;
				m.vy = (r() - 0.5) * 2;
		}
		return m;
	}

	update(dt: number) {
		this.time += dt;
		for (let i = 0; i < this.motes.length; i++) {
			const m = this.motes[i];
			m.phase += dt;
			if (m.kind === 'butterfly') {
				// Vuelo errático con cambios de rumbo suaves.
				m.vx += Math.sin(m.phase * 1.7) * dt * 10;
				m.vy += Math.cos(m.phase * 1.3) * dt * 8;
				m.vx = Math.max(-10, Math.min(10, m.vx));
				m.vy = Math.max(-7, Math.min(7, m.vy));
			}
			const sway = m.kind === 'leaf' || m.kind === 'snow' ? Math.sin(m.phase * 2) * 4 : 0;
			m.x += (m.vx + sway) * dt;
			m.y += m.vy * dt;
			m.life -= dt;
			const out = m.x < -40 || m.x > this.w + 40 || m.y < -10 || m.y > this.h + 10;
			if (m.kind === 'fog' || m.kind === 'butterfly') {
				if (m.x > this.w + 40) m.x = -40;
				if (m.x < -40) m.x = this.w + 40;
				if (m.y < 0) m.y = this.h;
				if (m.y > this.h) m.y = 0;
			} else if (out || m.life <= 0) this.motes[i] = this.spawn(m.kind, m.life <= 0 && !out);
		}
	}

	draw(b: CanvasRenderingContext2D) {
		for (const m of this.motes) {
			const x = Math.round(m.x);
			const y = Math.round(m.y);
			const fade = Math.min(1, m.life / 1.5);
			switch (m.kind) {
				case 'pollen':
					b.fillStyle = `rgba(250,240,170,${0.55 * fade})`;
					b.fillRect(x, y, 1, 1);
					break;
				case 'butterfly': {
					const open = Math.sin(m.phase * 18) > 0;
					b.fillStyle = m.phase % 2 > 1 ? '#f4e6a0' : '#f0f0f0';
					if (open) {
						b.fillRect(x - 1, y, 1, 1);
						b.fillRect(x + 1, y, 1, 1);
					} else b.fillRect(x, y, 1, 1);
					b.fillStyle = '#3a2a1a';
					b.fillRect(x, y + 1, 1, 1);
					break;
				}
				case 'firefly': {
					const a = Math.max(0, Math.sin(m.phase * 2.2 + m.x)) * fade;
					b.fillStyle = `rgba(200,255,120,${0.25 * a})`;
					b.fillRect(x - 1, y - 1, 3, 3);
					b.fillStyle = `rgba(240,255,170,${0.9 * a})`;
					b.fillRect(x, y, 1, 1);
					break;
				}
				case 'leaf':
					b.fillStyle = m.phase % 3 > 1.5 ? '#8a5a2a' : '#b07a30';
					b.fillRect(x, y, Math.sin(m.phase * 4) > 0 ? 2 : 1, 1);
					break;
				case 'dust':
					b.fillStyle = `rgba(210,200,180,${0.35 * fade})`;
					b.fillRect(x, y, 1, 1);
					break;
				case 'spark':
					b.fillStyle = `rgba(255,170,60,${Math.max(0, Math.sin(m.phase * 6)) * fade})`;
					b.fillRect(x, y, 1, 1);
					break;
				case 'snow':
					// Sombra azulada para que se vea también sobre la nieve.
					b.fillStyle = `rgba(90,110,140,${0.35 * fade})`;
					b.fillRect(x + 1, y + 1, m.size, m.size);
					b.fillStyle = `rgba(255,255,255,${0.95 * fade})`;
					b.fillRect(x, y, m.size, m.size);
					break;
				case 'sand':
					b.fillStyle = `rgba(240,200,140,${0.4 * fade})`;
					b.fillRect(x, y, 3, 1);
					break;
				case 'spore':
					b.fillStyle = `rgba(190,120,220,${0.6 * fade * (0.6 + 0.4 * Math.sin(m.phase * 3))})`;
					b.fillRect(x, y, 1, 1);
					break;
				case 'rain':
					b.fillStyle = 'rgba(180,210,230,0.45)';
					b.fillRect(x, y, 1, 3);
					break;
				case 'ember': {
					const hot = Math.sin(m.phase * 8) > 0;
					b.fillStyle = hot ? `rgba(255,200,90,${fade})` : `rgba(230,90,40,${fade})`;
					b.fillRect(x, y, 1, 1);
					break;
				}
				case 'ash':
					b.fillStyle = `rgba(150,145,140,${0.6 * fade})`;
					b.fillRect(x, y, 1, 1);
					break;
				case 'fog': {
					b.fillStyle = 'rgba(160,170,200,0.06)';
					b.beginPath();
					b.ellipse(x, y, m.size, m.size * 0.35, 0, 0, Math.PI * 2);
					b.fill();
					break;
				}
				case 'mote':
					b.fillStyle = `rgba(140,150,255,${0.5 * fade * Math.max(0.2, Math.sin(m.phase * 2))})`;
					b.fillRect(x, y, 1, 1);
					break;
				case 'gold':
					b.fillStyle = `rgba(255,220,120,${0.7 * fade * Math.max(0, Math.sin(m.phase * 3))})`;
					b.fillRect(x, y, 1, 1);
					break;
			}
		}
	}

	/** Número de partículas activas (tests y diagnóstico). */
	get count() {
		return this.motes.length;
	}
}
