import type { EnemySpriteSet } from './enemies';
import { makeCanvas, outline, p, PAL, r, whiteVersion, type Ctx, type Sprite } from './pixel';

/**
 * Sprites de héroes: algo más grandes que las unidades y con siluetas únicas
 * (penacho, barba, sombrero, halo, corona) para reconocerlos de un vistazo.
 * Lienzo 26×30, pies en y=28, centro x=13.
 */
const W = 26;
const H = 30;
const FEET = 28;
const CX = 13;

type Head = 'plume' | 'hood' | 'beard' | 'hair' | 'hat' | 'witch' | 'halo' | 'crown';
type Weapon = 'swordShield' | 'bow' | 'hammer' | 'staff' | 'greatsword' | 'longbow';

interface HeroLook {
	body: string;
	bodyD: string;
	legs: string;
	trim: string;
	cape?: string;
	robe?: boolean;
	head: Head;
	hair: string;
	skin: string;
	weapon: Weapon;
	orb?: string;
	shield?: string;
	wide?: boolean;
	short?: boolean;
}

const LOOKS: Record<string, HeroLook> = {
	aldric: { body: PAL.steel, bodyD: PAL.steelD, legs: PAL.stoneDD, trim: PAL.gold, cape: '#2e4a6a', head: 'plume', hair: PAL.blue, skin: PAL.skin, weapon: 'swordShield', shield: '#4a6f99' },
	lyra: { body: '#55803b', bodyD: '#3b5e2e', legs: '#4a3220', trim: PAL.beige, cape: '#3b5e2e', head: 'hood', hair: '#e6c870', skin: PAL.skin, weapon: 'bow' },
	borin: { body: '#7d5232', bodyD: '#573722', legs: '#3e2a1a', trim: PAL.steel, head: 'beard', hair: '#d0702a', skin: '#d8a070', weapon: 'hammer', wide: true, short: true },
	freya: { body: '#9cc8d8', bodyD: '#6d9db2', legs: '#6d9db2', trim: '#e8fbff', robe: true, head: 'hair', hair: '#f2f6f8', skin: '#f0d0b8', weapon: 'staff', orb: '#e8fbff' },
	kael: { body: '#8c2f2a', bodyD: '#5e1e1a', legs: '#3e2a1a', trim: '#c8a070', head: 'hair', hair: '#2a2420', skin: '#c99a72', weapon: 'greatsword', wide: true },
	morgana: { body: '#4a2f5a', bodyD: '#2f1d3a', legs: '#2f1d3a', trim: PAL.gold, robe: true, head: 'witch', hair: '#1c1916', skin: '#e8c8b0', weapon: 'staff', orb: '#c06ae0' },
	theron: { body: '#6a5a3a', bodyD: '#4a3e28', legs: '#3e2a1a', trim: '#8a9a5a', cape: '#4d5a3a', head: 'hat', hair: '#5a3a22', skin: '#d8a880', weapon: 'longbow' },
	ignis: { body: '#a23e30', bodyD: '#712a21', legs: '#712a21', trim: PAL.fire, robe: true, head: 'hair', hair: '#e57c2c', skin: '#f0c8a0', weapon: 'staff', orb: '#f4c25a' },
	selene: { body: '#f2ece0', bodyD: '#c8c0ac', legs: '#c8c0ac', trim: PAL.gold, robe: true, head: 'halo', hair: '#e6d6ad', skin: '#f0d0b8', weapon: 'staff', orb: '#fff6c0' },
	arkhon: { body: '#d6ac52', bodyD: '#9c7a34', legs: '#6d5422', trim: '#f4e2a0', cape: '#f2ece0', head: 'crown', hair: '#f4c25a', skin: PAL.skin, weapon: 'swordShield', shield: '#d6ac52' }
};

const STRIDE = [
	{ l: 1, r: -1, bob: 0 },
	{ l: 0, r: 0, bob: -1 },
	{ l: -1, r: 1, bob: 0 },
	{ l: 0, r: 0, bob: -1 }
];

function paintHero(ctx: Ctx, L: HeroLook, frame: number) {
	const s = STRIDE[frame % 4];
	const bw = L.wide ? 7 : 5;
	const bh = L.short ? 5 : 7;
	const legH = L.short ? 3 : 4;
	const legTop = FEET - legH;
	const top = legTop - bh + s.bob + (L.robe ? 1 : 0);
	const bx = CX - Math.floor(bw / 2);
	// capa
	if (L.cape) {
		r(ctx, bx - 1, top + 1, bw + 1, bh + 2, L.cape);
		p(ctx, bx - 2, top + bh + 2, L.cape);
	}
	// piernas o túnica larga
	if (L.robe) {
		r(ctx, bx - 1, FEET - 4, bw + 2, 4, L.body);
		r(ctx, bx + bw, FEET - 4, 1, 4, L.bodyD);
		r(ctx, bx - 1, FEET - 1, bw + 2, 1, L.trim);
		p(ctx, bx + (frame % 2) * 2, FEET - 1, L.bodyD);
	} else {
		r(ctx, bx + 1 + s.l, legTop + s.bob, 2, legH - s.bob, L.legs);
		r(ctx, bx + bw - 3 + s.r, legTop + s.bob, 2, legH - s.bob, L.legs);
		r(ctx, bx + 1 + s.l, FEET - 1, 2, 1, PAL.black);
		r(ctx, bx + bw - 3 + s.r, FEET - 1, 2, 1, PAL.black);
	}
	// torso
	r(ctx, bx, top, bw, bh, L.body);
	r(ctx, bx + bw - 1, top, 1, bh, L.bodyD);
	r(ctx, bx, top + bh - 2, bw, 1, L.trim);
	r(ctx, bx + Math.floor(bw / 2), top + 1, 1, bh - 3, L.trim);
	// cabeza
	const hx = CX - 2;
	const hy = top - 4;
	r(ctx, hx, hy, 4, 4, L.skin);
	p(ctx, hx + 3, hy + 1, PAL.black);
	switch (L.head) {
		case 'plume':
			r(ctx, hx - 1, hy - 1, 6, 4, PAL.steel);
			r(ctx, hx + 4, hy - 1, 1, 4, PAL.steelD);
			r(ctx, hx + 1, hy + 1, 3, 1, PAL.black);
			r(ctx, hx, hy - 3, 2, 2, L.trim);
			p(ctx, hx - 1, hy - 4, L.trim);
			break;
		case 'hood':
			r(ctx, hx - 1, hy - 1, 6, 3, L.bodyD);
			r(ctx, hx - 1, hy, 1, 4, L.bodyD);
			p(ctx, hx - 2, hy + 3, L.hair);
			p(ctx, hx - 2, hy + 4, L.hair);
			break;
		case 'beard':
			r(ctx, hx - 1, hy - 1, 6, 2, PAL.steelD);
			p(ctx, hx - 2, hy - 2, PAL.beige);
			p(ctx, hx + 5, hy - 2, PAL.beige);
			r(ctx, hx, hy + 2, 5, 3, L.hair);
			p(ctx, hx + 2, hy + 5, L.hair);
			break;
		case 'hair':
			r(ctx, hx - 1, hy - 1, 6, 2, L.hair);
			r(ctx, hx - 1, hy, 1, 4, L.hair);
			if (L.hair === '#e57c2c') {
				p(ctx, hx, hy - 2, L.hair);
				p(ctx, hx + 2, hy - 2, PAL.fireL);
				p(ctx, hx + 4, hy - 2, L.hair);
			}
			break;
		case 'hat':
			r(ctx, hx - 2, hy - 1, 8, 1, L.hair);
			r(ctx, hx, hy - 3, 4, 2, L.hair);
			p(ctx, hx + 4, hy - 4, '#d8d0b8');
			p(ctx, hx + 5, hy - 5, '#d8d0b8');
			break;
		case 'witch':
			r(ctx, hx - 2, hy - 1, 8, 1, L.bodyD);
			r(ctx, hx, hy - 3, 4, 2, L.bodyD);
			r(ctx, hx + 1, hy - 5, 2, 2, L.bodyD);
			p(ctx, hx + 3, hy - 6, L.bodyD);
			r(ctx, hx - 1, hy - 1, 6, 1, L.trim);
			break;
		case 'halo':
			r(ctx, hx - 1, hy - 1, 6, 2, L.hair);
			r(ctx, hx - 1, hy, 1, 5, L.hair);
			r(ctx, hx - 1, hy - 4, 6, 1, PAL.gold);
			p(ctx, hx - 2, hy - 3, PAL.gold);
			p(ctx, hx + 5, hy - 3, PAL.gold);
			break;
		case 'crown':
			r(ctx, hx - 1, hy - 1, 6, 4, L.body);
			r(ctx, hx + 1, hy + 1, 3, 1, PAL.black);
			for (let k = 0; k < 3; k++) p(ctx, hx - 1 + k * 2 + 1, hy - 2, L.trim);
			p(ctx, hx + 2, hy - 3, '#e05038');
			break;
	}
	// armas
	const ay = top + 2;
	const ex = bx + bw;
	switch (L.weapon) {
		case 'swordShield':
			r(ctx, ex, ay - 5, 1, 7, PAL.steel);
			r(ctx, ex - 1, ay + 1, 3, 1, PAL.goldD);
			r(ctx, bx - 3, top, 4, 6, L.shield!);
			r(ctx, bx - 3, top + 2, 4, 1, L.trim);
			r(ctx, bx - 2, top + 1, 1, 4, L.trim);
			r(ctx, bx - 3, top + 5, 4, 1, PAL.stoneDD);
			break;
		case 'bow':
		case 'longbow': {
			const len = L.weapon === 'longbow' ? 12 : 9;
			r(ctx, ex + 2, ay - Math.floor(len / 2), 1, len, PAL.woodL);
			p(ctx, ex + 1, ay - Math.floor(len / 2) - 1, PAL.woodL);
			p(ctx, ex + 1, ay + Math.ceil(len / 2), PAL.woodL);
			r(ctx, ex + 1, ay - Math.floor(len / 2), 1, len, '#e6d6ad');
			p(ctx, ex, ay, L.skin);
			r(ctx, bx - 1, top, 1, 4, PAL.woodD); // carcaj
			p(ctx, bx - 1, top - 1, PAL.beige);
			break;
		}
		case 'hammer':
			r(ctx, ex, ay - 4, 1, 8, PAL.woodD);
			r(ctx, ex - 2, ay - 6, 5, 3, PAL.steel);
			r(ctx, ex - 2, ay - 4, 5, 1, PAL.steelD);
			break;
		case 'staff':
			r(ctx, ex, ay - 6, 1, 14, PAL.woodD);
			r(ctx, ex - 1, ay - 9, 3, 3, L.orb!);
			p(ctx, ex, ay - 10, '#ffffff');
			p(ctx, ex - 1, ay + 1, L.skin);
			break;
		case 'greatsword':
			r(ctx, ex, ay - 9, 2, 11, PAL.steel);
			r(ctx, ex + 1, ay - 9, 1, 11, PAL.steelD);
			r(ctx, ex - 1, ay + 2, 4, 1, PAL.goldD);
			r(ctx, ex, ay + 3, 2, 2, PAL.woodD);
			break;
	}
}

export function createHeroSprites(id: string): EnemySpriteSet {
	const look = LOOKS[id] ?? LOOKS.aldric;
	const walk: Sprite[] = [];
	const flash: Sprite[] = [];
	for (let f = 0; f < 4; f++) {
		const { c, ctx } = makeCanvas(W, H);
		paintHero(ctx, look, f);
		const o = outline(c);
		walk.push({ canvas: o, ax: CX, ay: FEET });
		flash.push({ canvas: whiteVersion(o), ax: CX, ay: FEET });
	}
	return { walk, flash };
}

/** Retrato: busto del héroe sobre un fondo circular con su color. */
export function createHeroPortrait(id: string, color: string): Sprite {
	const look = LOOKS[id] ?? LOOKS.aldric;
	const { c, ctx } = makeCanvas(24, 24);
	for (let y = 0; y < 24; y++)
		for (let x = 0; x < 24; x++) {
			const d = Math.hypot(x - 11.5, y - 11.5);
			if (d <= 11.5) p(ctx, x, y, d > 10.5 ? PAL.black : y < 12 ? color : shade(color));
		}
	const { c: fig, ctx: fctx } = makeCanvas(W, H);
	paintHero(fctx, look, 1);
	ctx.save();
	ctx.beginPath();
	ctx.arc(12, 12, 10.5, 0, Math.PI * 2);
	ctx.clip();
	ctx.drawImage(outline(fig), -1, -5);
	ctx.restore();
	return { canvas: c, ax: 12, ay: 12 };
}

function shade(hex: string): string {
	const n = parseInt(hex.slice(1), 16);
	const f = (v: number) => Math.max(0, Math.round(v * 0.75));
	return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
