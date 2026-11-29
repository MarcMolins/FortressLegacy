import { makeCanvas, outline, p, PAL, r, whiteVersion, type Ctx, type Sprite } from './pixel';

/**
 * Sprites de enemigos y unidades aliadas. Lienzo 22×24, pies en y=22, centro x=11. Miran a la derecha.
 * Paleta: enemigos en rojos/oscuros, unidades del jugador en azul para distinguirlos de un vistazo.
 */
const W = 22;
const H = 24;
const FEET = 22;
const CX = 11;
export const ENEMY_WALK_FRAMES = 4;

type Weapon = 'spear' | 'dagger' | 'shield' | 'club' | 'daggers' | 'bow' | 'staff-heal' | 'staff-skull' | 'barrel' | 'sword' | 'none';

interface Look {
	tunic: string;
	tunicD: string;
	head: 'helmet' | 'hood' | 'greathelm' | 'bald' | 'skull' | 'cowl';
	bw: number;
	bh: number;
	legH: number;
	weapon: Weapon;
	lean: number;
	trim?: string;
	robe?: boolean;
	skin?: string;
	legs?: string;
	cape?: string;
}

const LOOKS: Record<string, Look> = {
	soldier: { tunic: PAL.enemyRed, tunicD: PAL.enemyRedD, head: 'helmet', bw: 4, bh: 5, legH: 3, weapon: 'spear', lean: 0 },
	runner: { tunic: PAL.hood, tunicD: PAL.hoodD, head: 'hood', bw: 3, bh: 4, legH: 4, weapon: 'dagger', lean: 1 },
	tank: { tunic: PAL.steelD, tunicD: PAL.stoneDD, head: 'greathelm', bw: 7, bh: 7, legH: 3, weapon: 'shield', lean: 0, trim: PAL.enemyRed, legs: PAL.stoneDD },
	brute: { tunic: '#6a4a32', tunicD: '#4a3222', head: 'bald', bw: 8, bh: 7, legH: 4, weapon: 'club', lean: 0, skin: '#c99a72', trim: PAL.enemyRedD },
	raider: { tunic: '#5a2228', tunicD: '#3c161a', head: 'cowl', bw: 4, bh: 5, legH: 4, weapon: 'daggers', lean: 1, cape: '#2e1416' },
	bowman: { tunic: '#5a5a2e', tunicD: '#3e3e20', head: 'hood', bw: 4, bh: 5, legH: 3, weapon: 'bow', lean: 0 },
	healer: { tunic: '#cfc6b0', tunicD: '#9e967f', head: 'cowl', bw: 5, bh: 9, legH: 0, weapon: 'staff-heal', lean: 0, robe: true, trim: '#6a9a4a' },
	summoner: { tunic: '#4a2f5a', tunicD: '#2f1d3a', head: 'cowl', bw: 5, bh: 9, legH: 0, weapon: 'staff-skull', lean: 0, robe: true, trim: '#8a5aa0' },
	bomber: { tunic: '#7a5a3a', tunicD: '#523c26', head: 'helmet', bw: 4, bh: 4, legH: 3, weapon: 'barrel', lean: 1 },
	minion: { tunic: '#d8d2c0', tunicD: '#a8a290', head: 'skull', bw: 3, bh: 4, legH: 3, weapon: 'sword', lean: 0, skin: '#e8e2d0', legs: '#c8c2b0' },
	// Jefes (se pintan a tamaño normal y se escalan ×2)
	meadowGuardian: { tunic: '#7d8a6a', tunicD: '#5a6650', head: 'bald', bw: 8, bh: 8, legH: 3, weapon: 'club', lean: 0, skin: '#9d978a', trim: '#55803b', legs: '#5a6650' },
	ironColossus: { tunic: '#4b4842', tunicD: '#2e2c28', head: 'greathelm', bw: 8, bh: 8, legH: 3, weapon: 'shield', lean: 0, trim: PAL.fire, legs: '#2e2c28' },
	frostTitan: { tunic: '#9cc8d8', tunicD: '#6d9db2', head: 'bald', bw: 8, bh: 8, legH: 4, weapon: 'club', lean: 0, skin: '#cfefff', trim: '#e8fbff', legs: '#6d9db2' },
	sandLord: { tunic: '#c9955a', tunicD: '#a8743f', head: 'cowl', bw: 5, bh: 6, legH: 4, weapon: 'daggers', lean: 1, cape: PAL.cloth, trim: PAL.gold },
	corruptAvatar: { tunic: '#4f6a3a', tunicD: '#34482a', head: 'cowl', bw: 6, bh: 10, legH: 0, weapon: 'staff-skull', lean: 0, robe: true, trim: '#b37ad0' },
	frontierLord: { tunic: '#2e2a30', tunicD: '#1c1a1e', head: 'greathelm', bw: 6, bh: 7, legH: 3, weapon: 'spear', lean: 0, trim: PAL.enemyRed, cape: PAL.enemyRedD, legs: '#1c1a1e' },
	fallenKing: { tunic: '#5a4a2a', tunicD: '#3e321c', head: 'greathelm', bw: 6, bh: 8, legH: 3, weapon: 'sword', lean: 0, trim: PAL.gold, cape: '#4a2f5a', legs: '#3e321c' },
	// Unidades del jugador
	infantry: { tunic: '#4a6f99', tunicD: '#2e4a6a', head: 'helmet', bw: 4, bh: 5, legH: 3, weapon: 'sword', lean: 0, trim: PAL.gold },
	spearman: { tunic: '#3f5f88', tunicD: '#2a405e', head: 'greathelm', bw: 5, bh: 6, legH: 3, weapon: 'spear', lean: 0, trim: PAL.steel, legs: PAL.stoneDD }
};

const STRIDE = [
	{ l: 1, r: -1, bob: 0 },
	{ l: 0, r: 0, bob: -1 },
	{ l: -1, r: 1, bob: 0 },
	{ l: 0, r: 0, bob: -1 }
];

function paintHumanoid(ctx: Ctx, look: Look, frame: number) {
	const s = STRIDE[frame % STRIDE.length];
	const skin = look.skin ?? PAL.skin;
	const legTop = FEET - look.legH;
	const bodyTop = legTop - look.bh + s.bob + (look.robe ? 1 : 0);
	const bx = CX - Math.floor(look.bw / 2) + look.lean;
	if (look.cape) r(ctx, bx - 1, bodyTop + 1, 2, look.bh + 1, look.cape);
	if (!look.robe) {
		const legColor = look.legs ?? PAL.enemyDark;
		r(ctx, bx + s.l, legTop + s.bob, 1, look.legH - s.bob, legColor);
		r(ctx, bx + look.bw - 1 + s.r, legTop + s.bob, 1, look.legH - s.bob, legColor);
		p(ctx, bx + s.l, FEET - 1, PAL.black);
		p(ctx, bx + look.bw - 1 + s.r, FEET - 1, PAL.black);
	}
	// torso / túnica
	r(ctx, bx, bodyTop, look.bw, look.bh, look.tunic);
	r(ctx, bx + look.bw - 1, bodyTop, 1, look.bh, look.tunicD);
	if (look.robe) {
		r(ctx, bx - 1, FEET - 3, look.bw + 2, 3, look.tunic);
		r(ctx, bx + look.bw, FEET - 3, 1, 3, look.tunicD);
		p(ctx, bx + (frame % 2), FEET - 1, look.tunicD);
		if (look.trim) r(ctx, bx - 1, FEET - 1, look.bw + 2, 1, look.trim);
	} else {
		r(ctx, bx, bodyTop + look.bh - 2, look.bw, 1, PAL.black);
		if (look.trim) r(ctx, bx, bodyTop + 1, look.bw, 1, look.trim);
	}
	// cabeza
	const hy = bodyTop - 3;
	const hx = bx + Math.floor(look.bw / 2) - 1 + look.lean;
	switch (look.head) {
		case 'helmet':
			r(ctx, hx, hy, 3, 3, skin);
			r(ctx, hx, hy - 1, 3, 2, PAL.steelD);
			p(ctx, hx + 1, hy - 2, PAL.steel);
			p(ctx, hx + 2, hy + 1, PAL.black);
			break;
		case 'hood':
			r(ctx, hx, hy, 3, 3, look.tunicD);
			p(ctx, hx + 2, hy + 1, skin);
			p(ctx, hx - 1, hy + 1, look.tunicD);
			break;
		case 'cowl':
			r(ctx, hx - 1, hy - 1, 4, 4, look.tunicD);
			r(ctx, hx + 1, hy, 2, 2, PAL.black);
			p(ctx, hx + 2, hy, look.trim ?? PAL.fireL);
			break;
		case 'greathelm':
			r(ctx, hx - 1, hy - 2, 4, 5, PAL.steel);
			r(ctx, hx + 2, hy - 2, 1, 5, PAL.steelD);
			r(ctx, hx, hy, 3, 1, PAL.black);
			p(ctx, hx, hy - 3, look.trim ?? PAL.enemyRed);
			p(ctx, hx + 1, hy - 3, look.trim ?? PAL.enemyRed);
			break;
		case 'bald':
			r(ctx, hx - 1, hy - 1, 4, 4, skin);
			p(ctx, hx + 2, hy, PAL.black);
			r(ctx, hx, hy + 2, 3, 1, '#8a5a3a');
			break;
		case 'skull':
			r(ctx, hx, hy - 1, 3, 3, skin);
			p(ctx, hx + 1, hy, PAL.black);
			p(ctx, hx + 2, hy, PAL.black);
			p(ctx, hx + 1, hy + 2, PAL.black);
			break;
	}
	// arma
	const ay = bodyTop + 1;
	const ex = bx + look.bw;
	switch (look.weapon) {
		case 'spear':
			r(ctx, ex, ay - 6 + s.bob, 1, 11, PAL.woodD);
			p(ctx, ex, ay - 7 + s.bob, PAL.steel);
			p(ctx, ex, ay - 8 + s.bob, PAL.steel);
			p(ctx, ex - 1, ay + 1, skin);
			break;
		case 'dagger':
			p(ctx, ex, ay + 1, skin);
			r(ctx, ex + 1, ay, 1, 2, PAL.steel);
			break;
		case 'daggers':
			p(ctx, ex, ay + 1, skin);
			r(ctx, ex + 1, ay - 1, 1, 3, PAL.steel);
			p(ctx, bx - 1, ay + 1, skin);
			r(ctx, bx - 2, ay, 1, 3, PAL.steel);
			break;
		case 'shield':
			r(ctx, ex - 1, bodyTop - 1, 3, look.bh + 2, PAL.wood);
			r(ctx, ex + 1, bodyTop - 1, 1, look.bh + 2, PAL.woodD);
			p(ctx, ex, bodyTop + 2, PAL.steel);
			r(ctx, bx - 1, ay, 1, 3, PAL.steelD);
			break;
		case 'club':
			r(ctx, ex, ay - 4, 2, 7, PAL.woodD);
			r(ctx, ex - 1, ay - 6, 4, 3, PAL.wood);
			p(ctx, ex + 2, ay - 6, PAL.steel);
			break;
		case 'bow':
			r(ctx, ex + 1, ay - 3, 1, 8, PAL.woodL);
			p(ctx, ex, ay - 4, PAL.woodL);
			p(ctx, ex, ay + 5, PAL.woodL);
			r(ctx, ex, ay - 3, 1, 8, '#e6d6ad');
			p(ctx, ex - 1, ay + 1, skin);
			break;
		case 'staff-heal':
		case 'staff-skull':
			r(ctx, ex, ay - 5, 1, 12, PAL.woodD);
			if (look.weapon === 'staff-heal') {
				r(ctx, ex - 1, ay - 7, 3, 2, '#8ad06a');
				p(ctx, ex, ay - 8, '#d8ffb8');
			} else {
				r(ctx, ex - 1, ay - 8, 3, 3, '#e8e2d0');
				p(ctx, ex, ay - 7, PAL.black);
				p(ctx, ex - 1, ay - 7, '#b37ad0');
			}
			p(ctx, ex - 1, ay + 1, skin);
			break;
		case 'barrel':
			r(ctx, bx - 4, bodyTop - 1, 4, 5, PAL.wood);
			r(ctx, bx - 4, bodyTop + 1, 4, 1, PAL.stoneDD);
			p(ctx, bx - 2, bodyTop - 2, PAL.black);
			p(ctx, bx - 2, bodyTop - 3, PAL.fireL);
			break;
		case 'sword':
			p(ctx, ex, ay + 1, skin);
			r(ctx, ex + 1, ay - 3, 1, 4, PAL.steel);
			p(ctx, ex, ay + 1, PAL.goldD);
			if (look.head !== 'skull') {
				r(ctx, bx - 2, ay - 1, 2, 4, look.tunicD);
				p(ctx, bx - 2, ay, PAL.gold);
			}
			break;
	}
}

/** Ariete de asedio sobre ruedas. */
function paintSiege(ctx: Ctx, frame: number, c: { body: string; dark: string; roof: string; band: string } = { body: PAL.wood, dark: PAL.woodD, roof: PAL.steelD, band: PAL.enemyRedD }) {
	const y0 = FEET - 3;
	r(ctx, 2, y0 - 8, 17, 8, c.body);
	for (let x = 4; x < 18; x += 3) r(ctx, x, y0 - 8, 1, 8, c.dark);
	// tejadillo
	for (let i = 0; i < 4; i++) r(ctx, 2 + i, y0 - 12 + i, 17 - i * 2, 1, i % 2 ? PAL.stoneD : c.roof);
	r(ctx, 1, y0 - 9, 19, 1, PAL.stoneDD);
	// ariete
	r(ctx, 14, y0 - 5, 7, 2, PAL.woodD);
	r(ctx, 20, y0 - 6, 2, 4, PAL.steelD);
	// ruedas
	for (const wx of [5, 15]) {
		r(ctx, wx - 2, y0 - 1, 4, 4, PAL.stoneDD);
		p(ctx, wx - 1 + (frame % 2), y0, PAL.steel);
	}
	r(ctx, 2, y0 - 4, 17, 1, c.band);
}

/** Gárgola alada con aleteo. */
function paintFlyer(ctx: Ctx, frame: number, c: { body: string; dark: string; head: string; wing: string; eye: string } = { body: '#5a5468', dark: '#3e3a4a', head: '#6a6478', wing: '#7a748a', eye: '#e05038' }) {
	const up = frame % 2 === 0;
	const cy = 12;
	r(ctx, CX - 2, cy - 2, 5, 5, c.body);
	r(ctx, CX + 2, cy - 2, 1, 5, c.dark);
	r(ctx, CX + 1, cy - 4, 3, 3, c.head);
	p(ctx, CX + 3, cy - 3, c.eye);
	p(ctx, CX + 1, cy - 5, c.dark);
	r(ctx, CX - 4, cy + 1, 2, 1, c.dark); // cola
	p(ctx, CX - 5, cy + 2, c.dark);
	// alas
	if (up)
		for (let i = 0; i < 5; i++) {
			r(ctx, CX - 6 + i, cy - 6 + i, 1, 3, c.wing);
			r(ctx, CX + 3 + i, cy - 2 - i, 1, 3, c.wing);
		}
	else
		for (let i = 0; i < 5; i++) {
			r(ctx, CX - 6 + i, cy + 2 - i, 1, 3, c.wing);
			r(ctx, CX + 3 + i, cy - 2 + i, 1, 3, c.wing);
		}
}

/** Lobo gigante (Bestia del bosque). */
function paintWolf(ctx: Ctx, frame: number) {
	const s = STRIDE[frame % 4];
	const y0 = FEET - 4;
	const fur = '#3e3a40';
	const furD = '#28252a';
	r(ctx, 5 + s.l, y0 + 1, 1, 3, furD);
	r(ctx, 8 + s.r, y0 + 1, 1, 3, furD);
	r(ctx, 13 + s.l, y0 + 1, 1, 3, furD);
	r(ctx, 16 + s.r, y0 + 1, 1, 3, furD);
	r(ctx, 4, y0 - 5 + s.bob, 14, 6, fur);
	r(ctx, 4, y0 + s.bob, 14, 1, furD);
	for (let x = 6; x < 16; x += 2) p(ctx, x, y0 - 6 + s.bob, furD); // lomo erizado
	r(ctx, 15, y0 - 8 + s.bob, 5, 5, fur);
	r(ctx, 19, y0 - 6 + s.bob, 3, 2, fur);
	p(ctx, 18, y0 - 7 + s.bob, '#e05038');
	p(ctx, 15, y0 - 9 + s.bob, furD);
	p(ctx, 17, y0 - 9 + s.bob, furD);
	r(ctx, 20, y0 - 5 + s.bob, 2, 1, PAL.beige); // colmillos
	r(ctx, 1, y0 - 5 + s.bob, 3, 2, fur); // cola
	p(ctx, 0, y0 - 6 + s.bob, fur);
}

/** Jinete aliado. */
function paintCavalry(ctx: Ctx, frame: number) {
	const s = STRIDE[frame % 4];
	const y0 = FEET - 4;
	// patas
	const leg = '#4a3220';
	r(ctx, 5 + s.l, y0 + 1, 1, 3, leg);
	r(ctx, 8 + s.r, y0 + 1, 1, 3, leg);
	r(ctx, 13 + s.l, y0 + 1, 1, 3, leg);
	r(ctx, 16 + s.r, y0 + 1, 1, 3, leg);
	// cuerpo
	r(ctx, 4, y0 - 4 + s.bob, 14, 5, '#7a5236');
	r(ctx, 4, y0 + s.bob, 14, 1, '#5a3c26');
	// cuello y cabeza
	r(ctx, 16, y0 - 8 + s.bob, 3, 5, '#7a5236');
	r(ctx, 18, y0 - 8 + s.bob, 3, 2, '#7a5236');
	p(ctx, 20, y0 - 7 + s.bob, PAL.black);
	r(ctx, 15, y0 - 9 + s.bob, 2, 4, '#3e2a1a'); // crin
	r(ctx, 3, y0 - 4 + s.bob, 1, 4, '#3e2a1a'); // cola
	// gualdrapa
	r(ctx, 7, y0 - 4 + s.bob, 6, 4, '#4a6f99');
	r(ctx, 7, y0 + s.bob, 6, 1, PAL.gold);
	// jinete
	r(ctx, 9, y0 - 10 + s.bob, 3, 6, '#4a6f99');
	r(ctx, 9, y0 - 13 + s.bob, 3, 3, PAL.steel);
	p(ctx, 11, y0 - 12 + s.bob, PAL.black);
	p(ctx, 10, y0 - 14 + s.bob, PAL.gold);
	// lanza
	r(ctx, 12, y0 - 9 + s.bob, 9, 1, PAL.woodD);
	p(ctx, 21, y0 - 9 + s.bob, PAL.steel);
}

export interface EnemySpriteSet {
	walk: Sprite[];
	flash: Sprite[];
}

function makeSet(paint: (ctx: Ctx, frame: number) => void, frames = ENEMY_WALK_FRAMES): EnemySpriteSet {
	const walk: Sprite[] = [];
	const flash: Sprite[] = [];
	for (let f = 0; f < frames; f++) {
		const { c, ctx } = makeCanvas(W, H);
		paint(ctx, f);
		const outlined = outline(c);
		walk.push({ canvas: outlined, ax: CX, ay: FEET });
		flash.push({ canvas: whiteVersion(outlined), ax: CX, ay: FEET });
	}
	return { walk, flash };
}

/** Duplica el tamaño de un conjunto de sprites (jefes), conservando el pixel art. */
function scaleSet(set: EnemySpriteSet, k: number): EnemySpriteSet {
	const up = (s: Sprite): Sprite => {
		const { c, ctx } = makeCanvas(s.canvas.width * k, s.canvas.height * k);
		ctx.drawImage(s.canvas, 0, 0, c.width, c.height);
		return { canvas: c, ax: s.ax * k, ay: s.ay * k };
	};
	return { walk: set.walk.map(up), flash: set.flash.map(up) };
}

const BOSS_SPECIAL: Record<string, () => EnemySpriteSet> = {
	forestBeast: () => makeSet(paintWolf),
	abyssDragon: () => makeSet((ctx, f) => paintFlyer(ctx, f, { body: '#2e5a5a', dark: '#1c3a3a', head: '#3e6e6a', wing: '#8c2f2a', eye: '#f4c25a' })),
	ashDestroyer: () => makeSet((ctx, f) => paintSiege(ctx, f, { body: '#3a3036', dark: '#1c1916', roof: PAL.fire, band: PAL.fireL }))
};

export function createEnemySprites(id: string): EnemySpriteSet {
	if (BOSS_SPECIAL[id]) return scaleSet(BOSS_SPECIAL[id](), 2);
	if (['meadowGuardian', 'ironColossus', 'frostTitan', 'sandLord', 'corruptAvatar', 'frontierLord', 'fallenKing'].includes(id))
		return scaleSet(
			makeSet((ctx, f) => paintHumanoid(ctx, LOOKS[id], f)),
			2
		);
	if (id === 'siege') return makeSet(paintSiege);
	if (id === 'flyer') return makeSet(paintFlyer);
	if (id === 'cavalry') return makeSet(paintCavalry);
	const look = LOOKS[id] ?? LOOKS.soldier;
	return makeSet((ctx, f) => paintHumanoid(ctx, look, f));
}

/** Sprite de unidad aliada según la barraca. */
export const UNIT_SPRITE: Record<string, string> = {
	barracks: 'infantry',
	spearmen: 'spearman',
	cavalry: 'cavalry'
};
