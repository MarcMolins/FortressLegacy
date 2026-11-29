import { createBuildingSprite } from './buildings';
import { createEnemySprites, type EnemySpriteSet } from './enemies';
import { cactus, castle, deadTree, oakTree, pineTree, rock, snowPine, spawnCave } from './props';
import { createHeroPortrait, createHeroSprites } from './heroes';
import type { Sprite } from './pixel';

/**
 * Registro central de sprites.
 * Todos los recursos gráficos pasan por aquí: para sustituir los sprites procedurales por
 * spritesheets dibujados a mano basta con registrar un `override` con la misma clave.
 */
const cache = new Map<string, Sprite>();
const enemyCache = new Map<string, EnemySpriteSet>();
const overrides = new Map<string, () => Sprite>();

export function registerSpriteOverride(key: string, factory: () => Sprite) {
	overrides.set(key, factory);
	cache.delete(key);
}

function get(key: string, factory: () => Sprite): Sprite {
	let s = cache.get(key);
	if (!s) {
		s = (overrides.get(key) ?? factory)();
		cache.set(key, s);
	}
	return s;
}

export const sprites = {
	building: (sprite: string, level: number) => get(`building:${sprite}:${level}`, () => createBuildingSprite(sprite, level)),
	enemy: (id: string): EnemySpriteSet => {
		let s = enemyCache.get(id);
		if (!s) {
			s = createEnemySprites(id);
			enemyCache.set(id, s);
		}
		return s;
	},
	pine: (v: number) => get(`pine:${v % 3}`, () => pineTree(v)),
	oak: (v: number) => get(`oak:${v % 2}`, () => oakTree(v)),
	rock: (v: number) => get(`rock:${v % 2}`, () => rock(v)),
	snowPine: (v: number) => get(`snowpine:${v % 3}`, () => snowPine(v)),
	cactus: (v: number) => get(`cactus:${v % 2}`, () => cactus(v)),
	deadTree: (v: number, color?: string) => get(`dead:${v % 2}:${color ?? ''}`, () => deadTree(v, color)),
	hero: (id: string): EnemySpriteSet => {
		let s = enemyCache.get(`hero:${id}`);
		if (!s) {
			s = createHeroSprites(id);
			enemyCache.set(`hero:${id}`, s);
		}
		return s;
	},
	heroPortrait: (id: string, color: string) => get(`portrait:${id}`, () => createHeroPortrait(id, color)),
	castle: () => get('castle', castle),
	spawn: () => get('spawn', spawnCave)
};

const urlCache = new Map<string, string>();

/** Icono escalado como data URL para la interfaz HTML (paneles, tarjetas). */
export function spriteDataUrl(key: string, s: Sprite, scale = 3): string {
	const k = `${key}@${scale}`;
	let url = urlCache.get(k);
	if (!url) {
		// Recorta el área transparente para que el icono ocupe todo su hueco.
		const src = s.canvas;
		const data = src.getContext('2d')!.getImageData(0, 0, src.width, src.height).data;
		let x0 = src.width, y0 = src.height, x1 = -1, y1 = -1;
		for (let y = 0; y < src.height; y++)
			for (let x = 0; x < src.width; x++)
				if (data[(y * src.width + x) * 4 + 3] > 0) {
					if (x < x0) x0 = x;
					if (x > x1) x1 = x;
					if (y < y0) y0 = y;
					if (y > y1) y1 = y;
				}
		if (x1 < 0) [x0, y0, x1, y1] = [0, 0, src.width - 1, src.height - 1];
		const w = x1 - x0 + 1;
		const h = y1 - y0 + 1;
		const c = document.createElement('canvas');
		c.width = w * scale;
		c.height = h * scale;
		const ctx = c.getContext('2d')!;
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(src, x0, y0, w, h, 0, 0, c.width, c.height);
		url = c.toDataURL();
		urlCache.set(k, url);
	}
	return url;
}
