/** Utilidades de dibujo pixel art sobre lienzos pequeños fuera de pantalla. */

export type Ctx = CanvasRenderingContext2D;

export interface Sprite {
	canvas: HTMLCanvasElement;
	/** Punto de anclaje (pies / base) en píxeles del sprite. */
	ax: number;
	ay: number;
}

export const PAL = {
	outline: '#2a2420',
	black: '#1c1916',
	woodL: '#a77a48',
	wood: '#7d5232',
	woodD: '#573722',
	straw: '#c9a75a',
	strawD: '#94753a',
	stoneL: '#c8c1ad',
	stone: '#9d978a',
	stoneD: '#6d695f',
	stoneDD: '#4b4842',
	roofR: '#a23e30',
	roofRD: '#712a21',
	roofB: '#43607f',
	roofBD: '#2e4359',
	gold: '#d6ac52',
	goldD: '#9c7a34',
	beige: '#e6d6ad',
	cloth: '#b8463a',
	clothD: '#80302a',
	blue: '#4a6f99',
	skin: '#e2b78c',
	steel: '#b8c0c2',
	steelD: '#6f777b',
	leafL: '#79a04c',
	leaf: '#55803b',
	leafD: '#3b5e2e',
	pine: '#3f6340',
	pineD: '#2b4630',
	trunk: '#5e3d26',
	water: '#4f86a0',
	waterL: '#7fb3c6',
	ice: '#9cc8d8',
	fire: '#e57c2c',
	fireL: '#f4c25a',
	enemyRed: '#7e2a2c',
	enemyRedD: '#561c1f',
	enemyDark: '#3a3036',
	hood: '#4d5a3a',
	hoodD: '#343e28'
} as const;

export function makeCanvas(w: number, h: number): { c: HTMLCanvasElement; ctx: Ctx } {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const ctx = c.getContext('2d')!;
	ctx.imageSmoothingEnabled = false;
	return { c, ctx };
}

export function r(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
	ctx.fillStyle = color;
	ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function p(ctx: Ctx, x: number, y: number, color: string) {
	r(ctx, x, y, 1, 1, color);
}

/** Bloque de piedra con hiladas, luz desde la izquierda. */
export function stoneBlock(ctx: Ctx, x: number, y: number, w: number, h: number, light: string = PAL.stoneL, mid: string = PAL.stone, dark: string = PAL.stoneD) {
	r(ctx, x, y, w, h, mid);
	r(ctx, x, y, 1, h, light);
	r(ctx, x + w - 2, y, 2, h, dark);
	for (let row = 0; row * 3 < h; row++) {
		const yy = y + row * 3 + 2;
		if (yy >= y + h) break;
		r(ctx, x + 1, yy, w - 3, 1, dark);
		const off = row % 2 === 0 ? 2 : 4;
		for (let xx = x + off; xx < x + w - 2; xx += 4) p(ctx, xx, yy - 2, dark);
	}
	r(ctx, x, y, w, 1, light);
}

/** Bloque de madera con tablones verticales. */
export function woodBlock(ctx: Ctx, x: number, y: number, w: number, h: number) {
	r(ctx, x, y, w, h, PAL.wood);
	for (let xx = x + 2; xx < x + w - 1; xx += 3) r(ctx, xx, y, 1, h, PAL.woodD);
	r(ctx, x, y, 1, h, PAL.woodL);
	r(ctx, x + w - 1, y, 1, h, PAL.woodD);
}

/** Tejado a dos aguas visto en ligera perspectiva (triángulo). */
export function pointedRoof(ctx: Ctx, cx: number, baseY: number, halfW: number, h: number, light: string, dark: string) {
	for (let i = 0; i < h; i++) {
		const t = (i + 1) / h;
		const hw = Math.max(1, Math.round(halfW * t));
		const y = baseY - h + i;
		r(ctx, cx - hw, y, hw, 1, light);
		r(ctx, cx, y, hw, 1, dark);
	}
	r(ctx, cx - halfW - 1, baseY, halfW * 2 + 2, 1, dark);
}

/** Almenas sobre una muralla. */
export function crenels(ctx: Ctx, x: number, y: number, w: number, light: string = PAL.stoneL, dark: string = PAL.stoneD) {
	for (let xx = x; xx < x + w; xx += 3) {
		r(ctx, xx, y - 2, 2, 2, light);
		p(ctx, xx + 1, y - 1, dark);
	}
}

export function banner(ctx: Ctx, x: number, y: number, h: number, color: string, dark: string, emblem?: string) {
	r(ctx, x, y, 3, h, color);
	r(ctx, x + 2, y, 1, h, dark);
	p(ctx, x + 1, y + h, color);
	if (emblem) p(ctx, x + 1, y + Math.floor(h / 2), emblem);
}

export function flag(ctx: Ctx, x: number, y: number, color: string, dark: string) {
	r(ctx, x, y, 1, 7, PAL.woodD);
	r(ctx, x + 1, y, 4, 3, color);
	r(ctx, x + 1, y + 2, 4, 1, dark);
	p(ctx, x + 5, y + 1, color);
}

/** Tiny archer figure (head + body) used on tower tops. */
export function lookout(ctx: Ctx, x: number, y: number, tunic: string = PAL.blue) {
	p(ctx, x, y, PAL.skin);
	r(ctx, x, y + 1, 1, 2, tunic);
	p(ctx, x + 1, y + 1, PAL.woodD);
}

/** Silueta en blanco del sprite (destello de impacto). */
export function whiteVersion(src: HTMLCanvasElement): HTMLCanvasElement {
	const { c, ctx } = makeCanvas(src.width, src.height);
	ctx.drawImage(src, 0, 0);
	ctx.globalCompositeOperation = 'source-in';
	ctx.fillStyle = '#fff7e8';
	ctx.fillRect(0, 0, c.width, c.height);
	return c;
}

/** Perfil oscuro de 1 px alrededor de los píxeles opacos (mejora la legibilidad). */
export function outline(src: HTMLCanvasElement, color: string = PAL.outline): HTMLCanvasElement {
	const { c, ctx } = makeCanvas(src.width, src.height);
	const sctx = src.getContext('2d')!;
	const data = sctx.getImageData(0, 0, src.width, src.height).data;
	const w = src.width;
	const h = src.height;
	ctx.fillStyle = color;
	const opaque = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			if (opaque(x, y)) continue;
			if (opaque(x - 1, y) || opaque(x + 1, y) || opaque(x, y - 1) || opaque(x, y + 1)) ctx.fillRect(x, y, 1, 1);
		}
	ctx.drawImage(src, 0, 0);
	return c;
}
