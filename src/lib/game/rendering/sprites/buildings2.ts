import { banner, crenels, flag, lookout, p, PAL, pointedRoof, r, stoneBlock, woodBlock, type Ctx } from './pixel';

/**
 * Sprites de las estructuras de la Fase 3. Cada familia comparte una progresión de materiales
 * (madera → piedra → piedra clara con oro) y cada estructura tiene un remate propio que la hace
 * reconocible de un vistazo. Lienzo 24×44, base y=41, centro x=12.
 */
const BASE = 41;
const CX = 12;

type Painter = (ctx: Ctx) => void;

const tier = (lv: number) => (lv <= 2 ? 0 : lv <= 4 ? 1 : 2);

function footing(ctx: Ctx, hw: number) {
	r(ctx, CX - hw, BASE - 1, hw * 2, 2, PAL.stoneD);
	for (let x = CX - hw; x < CX + hw; x += 2) p(ctx, x, BASE - 1, PAL.stone);
}

const ICE_STONE: [string, string, string] = ['#e2f2f6', '#a9cfdc', '#6d9db2'];
const ELITE_STONE: [string, string, string] = ['#e0d9c4', PAL.stoneL, PAL.stone];

/** Cuerpo de torre según el nivel. Devuelve la Y superior. */
function body(ctx: Ctx, lv: number, w: number, h: number, stone?: [string, string, string]) {
	const t = tier(lv);
	const x = CX - Math.floor(w / 2);
	const y = BASE - h;
	if (t === 0 && !stone) woodBlock(ctx, x, y, w, h);
	else if (t === 2) {
		stoneBlock(ctx, x, y, w, h, ...(stone ?? ELITE_STONE));
		r(ctx, x, y + Math.floor(h / 2), w, 1, PAL.gold);
	} else stoneBlock(ctx, x, y, w, h, ...(stone ?? [PAL.stoneL, PAL.stone, PAL.stoneD]));
	return y;
}

function door(ctx: Ctx, w = 2, h = 4) {
	r(ctx, CX - Math.floor(w / 2), BASE - h, w, h, PAL.woodD);
}

function slit(ctx: Ctx, x: number, y: number) {
	r(ctx, x, y, 1, 3, PAL.black);
}

function hall(ctx: Ctx, lv: number, w: number, h: number, roof: [string, string], roofH = 6) {
	const y = body(ctx, lv, w, h);
	door(ctx, 3, Math.min(5, h - 2));
	pointedRoof(ctx, CX, y - 1, Math.floor(w / 2) + 1, roofH, roof[0], roof[1]);
	return y - 1 - roofH;
}

// ─── Torre de ballesteros: cuerpo esbelto con balista horizontal ───
const crossbow: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 6 + tier(lv));
	const h = 10 + lv * 3;
	const w = lv >= 5 ? 12 : 10;
	const y = body(ctx, lv, w, h);
	door(ctx);
	slit(ctx, CX - 3, y + 4);
	slit(ctx, CX + 2, y + 4);
	if (lv >= 3) {
		r(ctx, CX - w / 2 - 1, y - 1, w + 2, 2, lv >= 5 ? PAL.gold : PAL.stoneL);
		crenels(ctx, CX - w / 2 - 1, y - 1, w + 2);
	} else r(ctx, CX - w / 2 - 1, y - 1, w + 2, 1, PAL.woodL);
	// balista
	const by = y - 5;
	const span = 6 + Math.min(lv, 4);
	r(ctx, CX - span, by, span * 2, 1, PAL.woodD);
	r(ctx, CX - span, by - 1, 1, 3, PAL.woodL);
	r(ctx, CX + span - 1, by - 1, 1, 3, PAL.woodL);
	r(ctx, CX - 1, by - 2, 2, 5, PAL.wood);
	p(ctx, CX, by - 3, PAL.steel);
	if (lv >= 4) banner(ctx, CX - 1, y + 6, 6, PAL.blue, PAL.roofBD, PAL.gold);
	if (lv === 6) flag(ctx, CX + 7, y - 12, PAL.gold, PAL.goldD);
});

// ─── Torre de fuego: brasero con llamas ───
function flames(ctx: Ctx, y: number, size: number) {
	for (let i = 0; i < size; i++) {
		const hw = Math.max(1, Math.round((size - i) * 0.6));
		r(ctx, CX - hw, y - i, hw * 2, 1, i < size / 3 ? PAL.fire : i < (size * 2) / 3 ? PAL.fireL : '#fff0b0');
	}
	p(ctx, CX - 3, y - size + 2, PAL.fire);
	p(ctx, CX + 3, y - size + 1, PAL.fire);
}
const fire: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 7);
	const h = 6 + lv * 3;
	const w = 10 + Math.min(lv, 4);
	const y = body(ctx, lv, w, h, lv <= 2 ? undefined : lv >= 5 ? ['#b07a5a', '#7e4a36', '#552c22'] : ['#8a7a6a', '#6a5a4c', '#4a3e34']);
	door(ctx);
	if (lv >= 2) r(ctx, CX - 3, y + 3, 6, 2, '#e07a2e');
	// cuenco
	r(ctx, CX - 5, y - 3, 10, 3, PAL.stoneDD);
	r(ctx, CX - 6, y - 4, 12, 1, PAL.steelD);
	flames(ctx, y - 5, 4 + Math.ceil(lv / 1.5));
	if (lv >= 5) {
		banner(ctx, CX - w / 2, y + 2, 6, PAL.cloth, PAL.clothD, PAL.fireL);
		banner(ctx, CX + w / 2 - 3, y + 2, 6, PAL.cloth, PAL.clothD, PAL.fireL);
	}
});

// ─── Torre de hielo: piedra helada y cristal ───
function crystal(ctx: Ctx, cy: number, s: number) {
	for (let i = 0; i < s; i++) {
		const hw = i < s / 2 ? i + 1 : s - i;
		r(ctx, CX - hw, cy - s + i, hw, 1, '#e8fbff');
		r(ctx, CX, cy - s + i, hw, 1, PAL.ice);
	}
	p(ctx, CX - 1, cy - s + 2, '#ffffff');
}
const ice: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 6);
	const h = 8 + lv * 3;
	const w = 8 + Math.min(lv, 3) + (lv >= 5 ? 2 : 0);
	const y = body(ctx, lv, w, h, ICE_STONE);
	door(ctx);
	if (lv >= 2) slit(ctx, CX, y + 3);
	r(ctx, CX - w / 2 - 1, y - 1, w + 2, 1, '#e2f2f6');
	crystal(ctx, y - 2, 6 + lv);
	if (lv >= 4) {
		p(ctx, CX - w / 2 - 2, y + 2, PAL.ice);
		p(ctx, CX + w / 2 + 1, y + 4, PAL.ice);
	}
	if (lv === 6) {
		r(ctx, CX - 6, y - 6, 2, 3, '#e8fbff');
		r(ctx, CX + 4, y - 7, 2, 4, '#e8fbff');
	}
});

// ─── Torre de ralentización: campanario ───
const slow: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 6);
	const h = 6 + lv * 2;
	const w = 10;
	const y = body(ctx, lv, w, h);
	door(ctx);
	// arcada con campana
	const ah = 7 + Math.min(lv, 3);
	const ay = y - ah;
	r(ctx, CX - 5, ay, 2, ah, tier(lv) === 0 ? PAL.woodD : PAL.stoneD);
	r(ctx, CX + 3, ay, 2, ah, tier(lv) === 0 ? PAL.woodD : PAL.stoneD);
	r(ctx, CX - 5, ay, 10, 1, tier(lv) === 0 ? PAL.wood : PAL.stone);
	const bs = 2 + Math.min(lv, 3);
	r(ctx, CX - Math.ceil(bs / 2), ay + 2, bs, bs, PAL.gold);
	r(ctx, CX - Math.ceil(bs / 2) - 1, ay + 2 + bs, bs + 2, 1, PAL.goldD);
	p(ctx, CX, ay + 3 + bs, PAL.goldD);
	pointedRoof(ctx, CX, ay - 1, 6 + (lv >= 5 ? 1 : 0), 5 + Math.floor(lv / 2), lv >= 5 ? PAL.roofB : PAL.roofR, lv >= 5 ? PAL.roofBD : PAL.roofRD);
	if (lv >= 4) banner(ctx, CX - 1, y + 2, 5, PAL.blue, PAL.roofBD);
});

// ─── Torre de trampas: taller con sierra y púas ───
const traps: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 9);
	const top = hall(ctx, lv, 12 + Math.min(lv, 3) * 2, 7 + lv, tier(lv) === 2 ? [PAL.roofB, PAL.roofBD] : [PAL.straw, PAL.strawD], 5);
	void top;
	// sierra
	const sx = CX + 6 + Math.min(lv, 3);
	const sy = BASE - 9 - lv;
	const rad = 2 + Math.floor(lv / 2);
	for (let yy = -rad; yy <= rad; yy++) for (let xx = -rad; xx <= rad; xx++) if (xx * xx + yy * yy <= rad * rad) p(ctx, sx + xx, sy + yy, (xx + yy) % 2 ? PAL.steel : PAL.steelD);
	p(ctx, sx, sy, PAL.black);
	// púas delante
	for (let x = CX - 8; x < CX - 2; x += 2) {
		p(ctx, x, BASE - 2, PAL.steel);
		p(ctx, x, BASE - 3, PAL.steelD);
	}
	if (lv >= 4) r(ctx, CX - 9, BASE - 6, 3, 3, PAL.steelD);
});

// ─── Barracas: campamento → cuartel → ciudadela ───
function tent(ctx: Ctx, x: number, w: number, h: number) {
	for (let i = 0; i < h; i++) {
		const hw = Math.max(1, Math.round(((i + 1) / h) * w));
		r(ctx, x - hw, BASE - h + i, hw, 1, PAL.beige);
		r(ctx, x, BASE - h + i, hw, 1, '#c8b88e');
	}
	r(ctx, x, BASE - 3, 1, 3, PAL.woodD);
}
const barracks: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 9);
	if (lv === 1) {
		tent(ctx, CX - 4, 5, 8);
		tent(ctx, CX + 5, 4, 7);
		r(ctx, CX, BASE - 12, 1, 12, PAL.woodD);
		r(ctx, CX + 1, BASE - 12, 4, 3, PAL.blue);
		return;
	}
	const w = 14 + Math.min(lv, 4);
	const top = hall(ctx, lv, w, 7 + lv, lv >= 5 ? [PAL.roofB, PAL.roofBD] : [PAL.roofR, PAL.roofRD], 6);
	r(ctx, CX - w / 2 + 2, BASE - 6, 2, 2, PAL.black);
	r(ctx, CX + w / 2 - 4, BASE - 6, 2, 2, PAL.black);
	banner(ctx, CX - 1, top + 9, 5, PAL.blue, PAL.roofBD, PAL.gold);
	if (lv >= 4) {
		stoneBlock(ctx, CX + w / 2 - 3, BASE - 16 - lv, 5, 16 + lv, ...(lv >= 5 ? ELITE_STONE : ([PAL.stoneL, PAL.stone, PAL.stoneD] as [string, string, string])));
		crenels(ctx, CX + w / 2 - 3, BASE - 16 - lv, 5);
	}
	if (lv === 6) flag(ctx, CX + w / 2 - 1, BASE - 30, PAL.blue, PAL.roofBD);
});

// ─── Lanceros: empalizada → muro de picas ───
function spearRack(ctx: Ctx, x: number, n: number, h: number) {
	for (let i = 0; i < n; i++) {
		r(ctx, x + i * 2, BASE - h, 1, h, PAL.woodD);
		p(ctx, x + i * 2, BASE - h - 1, PAL.steel);
		p(ctx, x + i * 2, BASE - h - 2, PAL.steel);
	}
}
const spearmen: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 10);
	if (lv <= 2) {
		for (let x = CX - 9; x <= CX + 9; x += 2) {
			const hh = 8 + lv + ((x * 7) % 3);
			r(ctx, x, BASE - hh, 2, hh, x % 4 ? PAL.wood : PAL.woodD);
			p(ctx, x, BASE - hh - 1, PAL.woodL);
		}
		r(ctx, CX - 9, BASE - 5, 19, 1, PAL.woodD);
		spearRack(ctx, CX - 3, 4, 14 + lv);
		return;
	}
	const w = 14 + Math.min(lv, 4);
	const top = hall(ctx, lv, w, 6 + lv, lv >= 5 ? [PAL.roofB, PAL.roofBD] : [PAL.roofR, PAL.roofRD], 5);
	void top;
	spearRack(ctx, CX - w / 2 - 1, 3, 13 + lv);
	spearRack(ctx, CX + w / 2 - 4, 3, 13 + lv);
	banner(ctx, CX - 1, BASE - 12 - lv, 5, PAL.blue, PAL.roofBD, PAL.steel);
});

// ─── Caballería: cuadra con caballo ───
function horseHead(ctx: Ctx, x: number, y: number) {
	r(ctx, x, y, 3, 2, '#6b4a30');
	r(ctx, x + 2, y + 1, 2, 2, '#6b4a30');
	p(ctx, x + 3, y + 2, PAL.black);
	p(ctx, x, y - 1, '#3e2a1a');
	p(ctx, x + 1, y, PAL.black);
}
const cavalry: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 11);
	const w = 18 + Math.min(lv, 3);
	const y = body(ctx, lv, w, 8 + lv);
	pointedRoof(ctx, CX, y - 1, Math.floor(w / 2) + 1, 5 + Math.floor(lv / 2), lv >= 5 ? PAL.roofB : PAL.straw, lv >= 5 ? PAL.roofBD : PAL.strawD);
	// boxes
	for (let k = 0; k < 2; k++) {
		const bx = CX - w / 2 + 2 + k * 7;
		r(ctx, bx, BASE - 6, 5, 6, PAL.black);
		r(ctx, bx, BASE - 3, 5, 1, PAL.wood);
		horseHead(ctx, bx + 1, BASE - 6);
	}
	r(ctx, CX + w / 2 - 5, BASE - 3, 4, 3, PAL.straw);
	if (lv >= 3) {
		r(ctx, CX + 3, y + 1, 3, 3, PAL.gold); // herradura
		p(ctx, CX + 4, y + 2, PAL.black);
	}
	if (lv >= 4) flag(ctx, CX - w / 2 + 1, y - 10, PAL.blue, PAL.roofBD);
	if (lv === 6) flag(ctx, CX + w / 2 - 2, y - 10, PAL.gold, PAL.goldD);
});

// ─── Torre de vigilancia: alta y esbelta con faro ───
const watchtower: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 5);
	const h = 16 + lv * 2;
	const w = 6 + (lv >= 3 ? 2 : 0);
	const y = body(ctx, lv, w, h);
	door(ctx);
	r(ctx, CX - w / 2 - 2, y - 1, w + 4, 2, tier(lv) === 0 ? PAL.woodL : PAL.stoneL);
	// linterna
	r(ctx, CX - 3, y - 6, 6, 5, PAL.black);
	r(ctx, CX - 2, y - 5, 4, 3, lv >= 4 ? '#fff0b0' : PAL.fireL);
	p(ctx, CX, y - 4, PAL.fire);
	pointedRoof(ctx, CX, y - 7, 5, 4 + Math.floor(lv / 2), tier(lv) === 0 ? PAL.straw : PAL.roofB, tier(lv) === 0 ? PAL.strawD : PAL.roofBD);
	if (lv <= 2) lookout(ctx, CX + 4, y - 4);
	if (lv >= 5) banner(ctx, CX - 1, y + 4, 6, PAL.blue, PAL.roofBD, PAL.gold);
});

// ─── Santuario: capilla blanca con símbolo dorado ───
const sanctuary: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 9);
	const w = 10 + Math.min(lv, 4) * 2;
	const y = body(ctx, Math.max(lv, 3), w, 8 + lv, ['#f2ece0', '#d8d0bc', '#a8a08e']);
	r(ctx, CX - 1, BASE - 5, 3, 5, PAL.woodD);
	r(ctx, CX - 1, BASE - 6, 3, 1, PAL.goldD);
	// rosetón
	r(ctx, CX - 1, y + 2, 3, 3, PAL.blue);
	p(ctx, CX, y + 3, PAL.gold);
	pointedRoof(ctx, CX, y - 1, Math.floor(w / 2) + 1, 6, PAL.roofB, PAL.roofBD);
	// campanil
	if (lv >= 3) {
		r(ctx, CX - 2, y - 13, 4, 7, '#e8e2d4');
		pointedRoof(ctx, CX, y - 14, 3, 4, PAL.roofB, PAL.roofBD);
	}
	// sol dorado
	const sy = lv >= 3 ? y - 21 : y - 9;
	r(ctx, CX - 1, sy, 3, 3, PAL.gold);
	p(ctx, CX, sy - 1, PAL.gold);
	p(ctx, CX, sy + 3, PAL.gold);
	p(ctx, CX - 2, sy + 1, PAL.gold);
	p(ctx, CX + 2, sy + 1, PAL.gold);
	if (lv >= 5) {
		banner(ctx, CX - w / 2 + 1, y + 3, 6, PAL.beige, '#c8b88e', PAL.gold);
		banner(ctx, CX + w / 2 - 4, y + 3, 6, PAL.beige, '#c8b88e', PAL.gold);
	}
});

// ─── Herrería: chimenea, ventana incandescente y yunque ───
const forge: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 10);
	const w = 14 + Math.min(lv, 4);
	const y = body(ctx, lv, w, 8 + lv);
	pointedRoof(ctx, CX - 1, y - 1, Math.floor(w / 2), 5, lv >= 5 ? PAL.roofB : PAL.roofR, lv >= 5 ? PAL.roofBD : PAL.roofRD);
	// chimenea
	const ch = 10 + lv;
	stoneBlock(ctx, CX + w / 2 - 4, y - ch + 4, 4, ch, PAL.stone, PAL.stoneD, PAL.stoneDD);
	p(ctx, CX + w / 2 - 3, y - ch + 2, '#8a8278');
	p(ctx, CX + w / 2 - 2, y - ch, '#a8a296');
	// ventana de fragua
	r(ctx, CX - w / 2 + 2, BASE - 7, 4, 3, PAL.fire);
	p(ctx, CX - w / 2 + 3, BASE - 6, PAL.fireL);
	door(ctx, 3, 5);
	// yunque
	r(ctx, CX + 2, BASE - 3, 5, 1, PAL.steelD);
	r(ctx, CX + 3, BASE - 2, 3, 2, PAL.stoneDD);
	r(ctx, CX + 1, BASE - 4, 6, 1, PAL.steel);
	if (lv >= 4) banner(ctx, CX - 4, y + 1, 5, PAL.cloth, PAL.clothD, PAL.steel);
	if (lv === 6) r(ctx, CX - w / 2, y - 2, w, 1, PAL.gold);
});

// ─── Molino: aspas en X ───
function sails(ctx: Ctx, cx: number, cy: number, len: number) {
	for (let i = 1; i <= len; i++) {
		p(ctx, cx - i, cy - i, PAL.woodD);
		p(ctx, cx + i, cy - i, PAL.woodD);
		p(ctx, cx - i, cy + i, PAL.woodD);
		p(ctx, cx + i, cy + i, PAL.woodD);
		if (i > 1) {
			p(ctx, cx - i + 1, cy - i, PAL.beige);
			p(ctx, cx + i, cy - i + 1, PAL.beige);
			p(ctx, cx - i, cy + i - 1, PAL.beige);
			p(ctx, cx + i - 1, cy + i, PAL.beige);
		}
	}
	r(ctx, cx - 1, cy - 1, 2, 2, PAL.woodD);
}
const mill: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 7);
	const h = 10 + lv * 2;
	for (let i = 0; i < h; i++) {
		const w = Math.round(9 - (i / h) * 3);
		const yy = BASE - 1 - i;
		const t = tier(lv);
		r(ctx, CX - w / 2, yy, w, 1, t === 0 ? PAL.wood : t === 1 ? PAL.stone : PAL.stoneL);
		p(ctx, CX - w / 2, yy, t === 0 ? PAL.woodL : PAL.stoneL);
		p(ctx, CX + w / 2 - 1, yy, t === 0 ? PAL.woodD : PAL.stoneD);
	}
	door(ctx, 2, 4);
	const top = BASE - h;
	pointedRoof(ctx, CX, top, 4, 4, lv >= 5 ? PAL.roofB : PAL.roofR, lv >= 5 ? PAL.roofBD : PAL.roofRD);
	sails(ctx, CX, top + 3, 6 + Math.min(lv, 4));
	r(ctx, CX - 9, BASE - 2, 3, 2, PAL.straw);
	if (lv >= 3) r(ctx, CX + 6, BASE - 3, 3, 3, '#d8c890');
});

// ─── Almacén: granero con cajas y sacos ───
const warehouse: Painter[] = [1, 2, 3, 4, 5, 6].map((lv) => (ctx: Ctx) => {
	footing(ctx, 10);
	const w = 14 + Math.min(lv, 4);
	const y = body(ctx, lv, w, 8 + lv);
	pointedRoof(ctx, CX, y - 1, Math.floor(w / 2) + 1, 6, lv >= 5 ? PAL.roofB : PAL.straw, lv >= 5 ? PAL.roofBD : PAL.strawD);
	r(ctx, CX - 2, BASE - 6, 5, 6, PAL.woodD);
	r(ctx, CX - 2, BASE - 6, 5, 1, PAL.wood);
	p(ctx, CX, BASE - 3, PAL.wood);
	// cajas
	for (let k = 0; k < Math.min(3, lv); k++) {
		const bx = CX + w / 2 - 3 + (k % 2) * 3;
		const by = BASE - 3 - Math.floor(k / 2) * 3;
		r(ctx, bx, by, 3, 3, PAL.woodL);
		p(ctx, bx + 1, by + 1, PAL.woodD);
	}
	// sacos
	r(ctx, CX - w / 2 - 1, BASE - 3, 3, 3, PAL.beige);
	r(ctx, CX - w / 2 + 1, BASE - 2, 3, 2, '#c8b88e');
	if (lv >= 4) {
		r(ctx, CX - w / 2 + 2, y + 2, 3, 2, PAL.gold);
		p(ctx, CX - w / 2 + 3, y + 1, PAL.fireL);
	}
	if (lv === 6) flag(ctx, CX, y - 13, PAL.gold, PAL.goldD);
});

export const PHASE3_PAINTERS: Record<string, Painter[]> = {
	crossbow,
	fire,
	ice,
	slow,
	traps,
	barracks,
	spearmen,
	cavalry,
	watchtower,
	sanctuary,
	forge,
	mill,
	warehouse
};
