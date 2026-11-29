import { PHASE3_PAINTERS } from './buildings2';
import { banner, crenels, flag, lookout, makeCanvas, outline, p, PAL, pointedRoof, r, stoneBlock, woodBlock, type Ctx, type Sprite } from './pixel';

/** Lienzo común para estructuras: 24×44, base en y=41, centro x=12. */
const W = 24;
const H = 44;
const BASE = 41;
const CX = 12;

type Painter = (ctx: Ctx) => void;

function sprite(paint: Painter): Sprite {
	const { c, ctx } = makeCanvas(W, H);
	paint(ctx);
	return { canvas: outline(c), ax: CX, ay: BASE };
}

/** Zócalo de tierra/piedras bajo cualquier estructura. */
function footing(ctx: Ctx, hw: number) {
	r(ctx, CX - hw, BASE - 1, hw * 2, 2, PAL.stoneD);
	for (let x = CX - hw; x < CX + hw; x += 2) p(ctx, x, BASE - 1, PAL.stone);
}

// ───────────────────────── Torre de arqueros ─────────────────────────

const ARCHER: Painter[] = [
	// 1 · Puesto de guardia: plataforma de madera sobre postes, tejadillo de paja.
	(ctx) => {
		footing(ctx, 6);
		for (const x of [CX - 5, CX + 4]) r(ctx, x, BASE - 10, 1, 10, PAL.woodD);
		for (const x of [CX - 2, CX + 1]) r(ctx, x, BASE - 10, 1, 10, PAL.wood);
		r(ctx, CX - 5, BASE - 5, 10, 1, PAL.woodD); // travesaño
		r(ctx, CX - 6, BASE - 11, 12, 2, PAL.woodL);
		r(ctx, CX - 6, BASE - 10, 12, 1, PAL.woodD);
		r(ctx, CX - 6, BASE - 14, 1, 3, PAL.woodD);
		r(ctx, CX + 5, BASE - 14, 1, 3, PAL.woodD);
		lookout(ctx, CX - 1, BASE - 14);
		pointedRoof(ctx, CX, BASE - 15, 7, 5, PAL.straw, PAL.strawD);
	},
	// 2 · Torre de vigilancia: cuerpo de madera, plataforma y escalera.
	(ctx) => {
		footing(ctx, 6);
		woodBlock(ctx, CX - 4, BASE - 16, 8, 16);
		for (let y = BASE - 14; y < BASE; y += 3) r(ctx, CX - 2, y, 4, 1, PAL.woodL);
		r(ctx, CX - 6, BASE - 18, 12, 2, PAL.woodL);
		r(ctx, CX - 6, BASE - 17, 12, 1, PAL.woodD);
		r(ctx, CX - 6, BASE - 21, 1, 3, PAL.woodD);
		r(ctx, CX + 5, BASE - 21, 1, 3, PAL.woodD);
		lookout(ctx, CX - 2, BASE - 21);
		lookout(ctx, CX + 2, BASE - 21);
		pointedRoof(ctx, CX, BASE - 22, 7, 6, PAL.straw, PAL.strawD);
	},
	// 3 · Torre de arqueros: base de piedra, cuerpo de madera y tejado rojo.
	(ctx) => {
		footing(ctx, 7);
		stoneBlock(ctx, CX - 5, BASE - 12, 10, 12);
		r(ctx, CX - 1, BASE - 4, 2, 4, PAL.woodD); // puerta
		woodBlock(ctx, CX - 6, BASE - 19, 12, 7);
		r(ctx, CX - 3, BASE - 17, 1, 3, PAL.black);
		r(ctx, CX + 2, BASE - 17, 1, 3, PAL.black);
		r(ctx, CX - 7, BASE - 20, 14, 1, PAL.woodD);
		pointedRoof(ctx, CX, BASE - 21, 8, 8, PAL.roofR, PAL.roofRD);
		p(ctx, CX, BASE - 30, PAL.woodD);
	},
	// 4 · Torre de ballesteros: piedra, almenas y balista en lo alto.
	(ctx) => {
		footing(ctx, 7);
		stoneBlock(ctx, CX - 5, BASE - 20, 10, 20);
		r(ctx, CX - 1, BASE - 4, 2, 4, PAL.woodD);
		r(ctx, CX - 1, BASE - 13, 1, 3, PAL.black);
		r(ctx, CX - 6, BASE - 21, 12, 2, PAL.stoneL);
		crenels(ctx, CX - 6, BASE - 21, 12);
		// balista
		r(ctx, CX - 5, BASE - 26, 10, 1, PAL.woodD);
		r(ctx, CX - 1, BASE - 25, 2, 2, PAL.wood);
		p(ctx, CX + 5, BASE - 26, PAL.steel);
		p(ctx, CX - 6, BASE - 27, PAL.woodL);
		p(ctx, CX - 6, BASE - 25, PAL.woodL);
		banner(ctx, CX + 1, BASE - 18, 6, PAL.cloth, PAL.clothD, PAL.gold);
	},
	// 5 · Fortaleza arquera: base ancha, torre central, dos estandartes.
	(ctx) => {
		footing(ctx, 9);
		stoneBlock(ctx, CX - 9, BASE - 11, 18, 11);
		crenels(ctx, CX - 9, BASE - 11, 18);
		r(ctx, CX - 2, BASE - 5, 4, 5, PAL.woodD);
		r(ctx, CX - 2, BASE - 6, 4, 1, PAL.stoneDD);
		stoneBlock(ctx, CX - 4, BASE - 24, 8, 13);
		r(ctx, CX - 1, BASE - 20, 1, 3, PAL.black);
		r(ctx, CX - 5, BASE - 25, 10, 1, PAL.stoneD);
		pointedRoof(ctx, CX, BASE - 26, 6, 8, PAL.roofR, PAL.roofRD);
		banner(ctx, CX - 8, BASE - 9, 6, PAL.cloth, PAL.clothD, PAL.gold);
		banner(ctx, CX + 5, BASE - 9, 6, PAL.cloth, PAL.clothD, PAL.gold);
		flag(ctx, CX, BASE - 41, PAL.cloth, PAL.clothD);
	},
	// 6 · Torre de élite: piedra clara, ribetes dorados, tejado azul.
	(ctx) => {
		footing(ctx, 9);
		// contrafuertes
		stoneBlock(ctx, CX - 9, BASE - 8, 4, 8, PAL.stoneL, PAL.stone, PAL.stoneD);
		stoneBlock(ctx, CX + 5, BASE - 8, 4, 8, PAL.stoneL, PAL.stone, PAL.stoneD);
		stoneBlock(ctx, CX - 6, BASE - 26, 12, 26, '#e0d9c4', PAL.stoneL, PAL.stone);
		r(ctx, CX - 6, BASE - 9, 12, 1, PAL.gold);
		r(ctx, CX - 6, BASE - 19, 12, 1, PAL.gold);
		r(ctx, CX - 1, BASE - 5, 2, 5, PAL.woodD);
		r(ctx, CX - 3, BASE - 16, 1, 4, PAL.black);
		r(ctx, CX + 2, BASE - 16, 1, 4, PAL.black);
		r(ctx, CX - 7, BASE - 27, 14, 2, PAL.gold);
		r(ctx, CX - 7, BASE - 26, 14, 1, PAL.goldD);
		pointedRoof(ctx, CX, BASE - 28, 7, 10, PAL.roofB, PAL.roofBD);
		p(ctx, CX, BASE - 39, PAL.gold);
		p(ctx, CX - 1, BASE - 38, PAL.gold);
		banner(ctx, CX - 2, BASE - 24, 5, PAL.blue, PAL.roofBD, PAL.gold);
	}
];

// ───────────────────────── Torre de cañón ─────────────────────────

function cannonBarrel(ctx: Ctx, x: number, y: number, len: number) {
	r(ctx, x, y, len, 3, PAL.stoneDD);
	r(ctx, x, y, len, 1, PAL.steelD);
	r(ctx, x + len, y - 1, 1, 5, PAL.stoneDD);
	r(ctx, x - 2, y + 1, 3, 3, PAL.woodD);
}

const CANNON: Painter[] = [
	(ctx) => {
		footing(ctx, 7);
		r(ctx, CX - 7, BASE - 5, 14, 5, PAL.woodD);
		for (let x = CX - 7; x < CX + 7; x += 3) r(ctx, x, BASE - 6, 2, 2, PAL.straw); // sacos
		cannonBarrel(ctx, CX - 3, BASE - 9, 7);
	},
	(ctx) => {
		footing(ctx, 8);
		stoneBlock(ctx, CX - 7, BASE - 8, 14, 8);
		crenels(ctx, CX - 7, BASE - 8, 14);
		cannonBarrel(ctx, CX - 3, BASE - 13, 8);
	},
	(ctx) => {
		footing(ctx, 8);
		stoneBlock(ctx, CX - 7, BASE - 14, 14, 14);
		r(ctx, CX - 1, BASE - 5, 2, 5, PAL.woodD);
		crenels(ctx, CX - 7, BASE - 14, 14);
		cannonBarrel(ctx, CX - 3, BASE - 19, 9);
	},
	(ctx) => {
		footing(ctx, 9);
		stoneBlock(ctx, CX - 9, BASE - 9, 18, 9);
		stoneBlock(ctx, CX - 6, BASE - 18, 12, 9);
		crenels(ctx, CX - 6, BASE - 18, 12);
		r(ctx, CX - 1, BASE - 5, 2, 5, PAL.woodD);
		cannonBarrel(ctx, CX - 3, BASE - 23, 9);
		banner(ctx, CX - 8, BASE - 8, 5, PAL.cloth, PAL.clothD);
	},
	(ctx) => {
		footing(ctx, 10);
		stoneBlock(ctx, CX - 10, BASE - 10, 20, 10);
		crenels(ctx, CX - 10, BASE - 10, 20);
		stoneBlock(ctx, CX - 6, BASE - 21, 12, 11);
		crenels(ctx, CX - 6, BASE - 21, 12);
		cannonBarrel(ctx, CX - 4, BASE - 26, 11);
		banner(ctx, CX - 9, BASE - 9, 6, PAL.cloth, PAL.clothD, PAL.gold);
		banner(ctx, CX + 6, BASE - 9, 6, PAL.cloth, PAL.clothD, PAL.gold);
	},
	(ctx) => {
		footing(ctx, 11);
		stoneBlock(ctx, CX - 11, BASE - 12, 22, 12, '#e0d9c4', PAL.stoneL, PAL.stone);
		r(ctx, CX - 11, BASE - 6, 22, 1, PAL.gold);
		stoneBlock(ctx, CX - 7, BASE - 24, 14, 12, '#e0d9c4', PAL.stoneL, PAL.stone);
		crenels(ctx, CX - 7, BASE - 24, 14, PAL.gold, PAL.goldD);
		cannonBarrel(ctx, CX - 5, BASE - 30, 13);
		flag(ctx, CX - 9, BASE - 19, PAL.blue, PAL.roofBD);
	}
];

// ───────────────────────── Mina de oro ─────────────────────────

function mound(ctx: Ctx, hw: number, h: number) {
	for (let i = 0; i < h; i++) {
		const w = Math.round(hw * Math.sqrt(1 - Math.pow(1 - (i + 1) / h, 2)));
		r(ctx, CX - w, BASE - h + i, w * 2, 1, i < 2 ? PAL.stoneL : PAL.stone);
		p(ctx, CX + w - 1, BASE - h + i, PAL.stoneD);
	}
}

function entrance(ctx: Ctx, w: number, h: number) {
	r(ctx, CX - w / 2, BASE - h, w, h, PAL.black);
	r(ctx, CX - w / 2 - 1, BASE - h - 1, w + 2, 1, PAL.woodL);
	r(ctx, CX - w / 2 - 1, BASE - h, 1, h, PAL.wood);
	r(ctx, CX + w / 2, BASE - h, 1, h, PAL.woodD);
}

function goldPile(ctx: Ctx, x: number, y: number) {
	r(ctx, x, y, 3, 1, PAL.goldD);
	p(ctx, x + 1, y - 1, PAL.gold);
}

const MINE: Painter[] = [
	(ctx) => {
		mound(ctx, 7, 8);
		entrance(ctx, 4, 5);
		goldPile(ctx, CX + 4, BASE - 1);
	},
	(ctx) => {
		mound(ctx, 8, 10);
		entrance(ctx, 4, 6);
		goldPile(ctx, CX + 5, BASE - 1);
		goldPile(ctx, CX - 8, BASE - 1);
		r(ctx, CX + 3, BASE - 3, 4, 2, PAL.woodD); // vagoneta
		p(ctx, CX + 4, BASE - 4, PAL.gold);
	},
	(ctx) => {
		mound(ctx, 9, 12);
		entrance(ctx, 5, 7);
		r(ctx, CX - 9, BASE - 15, 1, 15, PAL.woodD); // grúa
		r(ctx, CX - 9, BASE - 15, 6, 1, PAL.wood);
		r(ctx, CX - 4, BASE - 14, 1, 4, PAL.strawD);
		goldPile(ctx, CX + 5, BASE - 1);
		goldPile(ctx, CX + 7, BASE - 2);
	},
	(ctx) => {
		mound(ctx, 10, 13);
		entrance(ctx, 5, 8);
		woodBlock(ctx, CX + 4, BASE - 9, 6, 9);
		pointedRoof(ctx, CX + 7, BASE - 10, 4, 3, PAL.roofR, PAL.roofRD);
		goldPile(ctx, CX - 9, BASE - 1);
		goldPile(ctx, CX - 6, BASE - 1);
	},
	(ctx) => {
		mound(ctx, 11, 15);
		entrance(ctx, 6, 8);
		woodBlock(ctx, CX + 5, BASE - 11, 6, 11);
		pointedRoof(ctx, CX + 8, BASE - 12, 4, 4, PAL.roofR, PAL.roofRD);
		r(ctx, CX - 11, BASE - 18, 1, 18, PAL.woodD);
		r(ctx, CX - 11, BASE - 18, 7, 1, PAL.wood);
		goldPile(ctx, CX - 8, BASE - 1);
		goldPile(ctx, CX - 5, BASE - 1);
		r(ctx, CX - 3, BASE - 9, 6, 1, PAL.gold);
	},
	(ctx) => {
		mound(ctx, 11, 16);
		r(ctx, CX - 11, BASE - 9, 22, 1, PAL.gold);
		entrance(ctx, 6, 9);
		r(ctx, CX - 4, BASE - 10, 8, 1, PAL.gold);
		stoneBlock(ctx, CX + 5, BASE - 13, 6, 13, '#e0d9c4', PAL.stoneL, PAL.stone);
		pointedRoof(ctx, CX + 8, BASE - 14, 4, 5, PAL.roofB, PAL.roofBD);
		goldPile(ctx, CX - 9, BASE - 1);
		goldPile(ctx, CX - 6, BASE - 1);
		goldPile(ctx, CX - 8, BASE - 2);
		flag(ctx, CX - 2, BASE - 23, PAL.gold, PAL.goldD);
	}
];

export const BUILDING_PAINTERS: Record<string, Painter[]> = {
	archer: ARCHER,
	cannon: CANNON,
	goldmine: MINE,
	...PHASE3_PAINTERS
};

export function createBuildingSprite(sprite: string, level: number): Sprite {
	const painters = BUILDING_PAINTERS[sprite];
	if (!painters) throw new Error(`Sin sprite para ${sprite}`);
	return createSprite(painters[Math.min(painters.length, level) - 1]);
}

function createSprite(paint: Painter): Sprite {
	return sprite(paint);
}
