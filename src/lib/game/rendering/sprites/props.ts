import { banner, crenels, flag, makeCanvas, outline, p, PAL, pointedRoof, r, stoneBlock, type Ctx, type Sprite } from './pixel';

function make(w: number, h: number, ax: number, ay: number, paint: (ctx: Ctx) => void, withOutline = true): Sprite {
	const { c, ctx } = makeCanvas(w, h);
	paint(ctx);
	return { canvas: withOutline ? outline(c) : c, ax, ay };
}

export function pineTree(variant: number): Sprite {
	const h = 22 + (variant % 3) * 2;
	return make(16, h + 2, 8, h, (ctx) => {
		r(ctx, 7, h - 4, 2, 4, PAL.trunk);
		const tiers = 3;
		for (let t = 0; t < tiers; t++) {
			const top = 1 + t * Math.floor((h - 6) / tiers);
			const th = Math.floor((h - 4) / tiers) + 3;
			for (let i = 0; i < th; i++) {
				const hw = Math.min(7, 1 + Math.floor(((i + 1) / th) * (3 + t * 1.6)));
				r(ctx, 8 - hw, top + i, hw, 1, PAL.pine);
				r(ctx, 8, top + i, hw, 1, PAL.pineD);
			}
		}
		p(ctx, 6, 6, PAL.leaf);
		p(ctx, 5, 12, PAL.leaf);
	});
}

export function oakTree(variant: number): Sprite {
	return make(18, 22, 9, 20, (ctx) => {
		r(ctx, 8, 13, 3, 7, PAL.trunk);
		p(ctx, 7, 19, PAL.trunk);
		const blobs = [
			[9, 8, 7],
			[5, 10, 4],
			[13, 10, 4],
			[9, 4, 4]
		];
		for (const [cx, cy, rad] of blobs) {
			for (let y = -rad; y <= rad; y++)
				for (let x = -rad; x <= rad; x++) {
					if (x * x + y * y > rad * rad) continue;
					const shade = x + y > rad * 0.6 ? PAL.leafD : x + y < -rad * 0.6 ? PAL.leafL : PAL.leaf;
					p(ctx, cx + x, cy + y, shade);
				}
		}
		if (variant % 2) {
			p(ctx, 6, 7, PAL.cloth);
			p(ctx, 12, 5, PAL.cloth);
		}
	});
}

export function rock(variant: number): Sprite {
	return make(16, 12, 8, 11, (ctx) => {
		const w = 10 + (variant % 2) * 2;
		const x0 = 8 - w / 2;
		r(ctx, x0 + 1, 4, w - 2, 7, PAL.stone);
		r(ctx, x0, 6, w, 5, PAL.stone);
		r(ctx, x0 + 2, 3, w - 5, 2, PAL.stoneL);
		r(ctx, x0 + w - 3, 5, 2, 6, PAL.stoneD);
		p(ctx, x0 + 3, 7, PAL.stoneD);
		if (variant % 2) p(ctx, x0 + 2, 9, PAL.leaf);
	});
}

/** Fortaleza del jugador: 40×44, base en y=40. */
export function castle(): Sprite {
	return make(40, 46, 20, 41, (ctx) => {
		// muralla
		stoneBlock(ctx, 4, 24, 32, 17);
		crenels(ctx, 4, 24, 32);
		// torres laterales
		for (const x of [1, 29]) {
			stoneBlock(ctx, x, 14, 10, 27);
			crenels(ctx, x, 14, 10);
			r(ctx, x + 4, 22, 1, 3, PAL.black);
		}
		// torre del homenaje
		stoneBlock(ctx, 13, 10, 14, 20);
		r(ctx, 12, 9, 16, 1, PAL.stoneD);
		pointedRoof(ctx, 20, 9, 9, 7, PAL.roofR, PAL.roofRD);
		r(ctx, 17, 16, 1, 3, PAL.black);
		r(ctx, 22, 16, 1, 3, PAL.black);
		// puerta
		r(ctx, 16, 32, 8, 9, PAL.woodD);
		r(ctx, 17, 31, 6, 1, PAL.woodD);
		for (let x = 17; x < 24; x += 2) r(ctx, x, 32, 1, 9, PAL.wood);
		r(ctx, 15, 30, 10, 1, PAL.stoneDD);
		banner(ctx, 6, 26, 7, PAL.cloth, PAL.clothD, PAL.gold);
		banner(ctx, 31, 26, 7, PAL.cloth, PAL.clothD, PAL.gold);
		flag(ctx, 20, 0, PAL.cloth, PAL.clothD);
	});
}

/** Entrada enemiga: cueva en la roca con brillo rojo. */
export function spawnCave(): Sprite {
	return make(24, 22, 12, 19, (ctx) => {
		for (let i = 0; i < 14; i++) {
			const w = Math.round(11 * Math.sqrt(1 - Math.pow(1 - (i + 1) / 14, 2)));
			r(ctx, 12 - w, 5 + i, w * 2, 1, i < 2 ? PAL.stone : PAL.stoneD);
			p(ctx, 12 - w, 5 + i, PAL.stone);
		}
		for (let i = 0; i < 9; i++) {
			const w = Math.round(5 * Math.sqrt(1 - Math.pow(1 - (i + 1) / 9, 2)));
			r(ctx, 12 - w, 10 + i, w * 2, 1, i > 5 ? '#4a1c1c' : PAL.black);
		}
		p(ctx, 10, 15, '#c0503a');
		p(ctx, 13, 15, '#c0503a');
		r(ctx, 6, 18, 12, 1, PAL.stoneDD);
	});
}

export function stump(): Sprite {
	return make(10, 8, 5, 7, (ctx) => {
		r(ctx, 2, 3, 6, 4, PAL.trunk);
		r(ctx, 2, 3, 6, 1, PAL.woodL);
	});
}

/** Pino nevado (Montañas Heladas). */
export function snowPine(variant: number): Sprite {
	const base = pineTree(variant);
	const { c, ctx } = makeCanvas(base.canvas.width, base.canvas.height);
	ctx.drawImage(base.canvas, 0, 0);
	const data = ctx.getImageData(0, 0, c.width, c.height);
	for (let y = 1; y < c.height; y++)
		for (let x = 0; x < c.width; x++) {
			const i = (y * c.width + x) * 4;
			const above = ((y - 1) * c.width + x) * 4;
			// Nieve sobre los píxeles que tienen aire encima.
			if (data.data[i + 3] > 0 && data.data[above + 3] === 0 && y < c.height - 5) {
				data.data[i] = 236;
				data.data[i + 1] = 244;
				data.data[i + 2] = 246;
			}
		}
	ctx.putImageData(data, 0, 0);
	return { canvas: c, ax: base.ax, ay: base.ay };
}

/** Cactus (Desierto Rojo). */
export function cactus(variant: number): Sprite {
	return make(12, 18, 6, 16, (ctx) => {
		const g = '#5f8a4a';
		const d = '#3f6a3a';
		r(ctx, 5, 3, 3, 13, g);
		r(ctx, 7, 3, 1, 13, d);
		r(ctx, 2, 7, 2, 4, g);
		r(ctx, 2, 10, 3, 1, g);
		if (variant % 2) {
			r(ctx, 9, 5, 2, 5, g);
			r(ctx, 8, 9, 2, 1, g);
		}
		p(ctx, 6, 2, '#e05038');
	});
}

/** Árbol seco (Tierras Corruptas, Ceniza, Frontera). */
export function deadTree(variant: number, color = '#4a3e36'): Sprite {
	return make(16, 22, 8, 20, (ctx) => {
		r(ctx, 7, 8, 2, 12, color);
		r(ctx, 4, 6, 1, 4, color);
		r(ctx, 4, 9, 3, 1, color);
		r(ctx, 11, 4, 1, 5, color);
		r(ctx, 9, 8, 3, 1, color);
		r(ctx, 6, 3, 1, 5, color);
		p(ctx, 3, 5, color);
		p(ctx, 12, 3, color);
		if (variant % 2) r(ctx, 9, 12, 3, 1, color);
	});
}
