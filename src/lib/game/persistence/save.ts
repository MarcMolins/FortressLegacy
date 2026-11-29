/**
 * Capa de persistencia independiente del almacenamiento.
 * `StorageAdapter` permite sustituir LocalStorage por un backend sin tocar el resto del juego.
 */
export const SAVE_VERSION = 2;
const KEY = 'fortress-legacy:save';

export interface LevelProgress {
	completed: boolean;
	stars: number;
	bestTime: number | null;
	secondaryDone: boolean;
}

export interface Settings {
	sfxVolume: number;
	musicVolume: number;
	muted: boolean;
	showDamage: boolean;
	/** Temblor de pantalla en explosiones y jefes. */
	screenShake: boolean;
	/** Menos partículas y sin clima (equipos modestos o preferencia personal). */
	reducedEffects: boolean;
}

export interface SaveData {
	version: number;
	createdAt: number;
	updatedAt: number;
	lastLevelId: string | null;
	levels: Record<string, LevelProgress>;
	essence: number;
	medals: number;
	unlockedHeroes: string[];
	/** Experiencia acumulada por héroe. */
	heroes: Record<string, { xp: number }>;
	/** Héroe elegido por defecto en el informe de nivel. */
	selectedHero: string | null;
	upgrades: Record<string, number>;
	settings: Settings;
}

export interface StorageAdapter {
	read(key: string): string | null;
	write(key: string, value: string): void;
	remove(key: string): void;
}

export const localStorageAdapter: StorageAdapter = {
	read: (k) => {
		try {
			return localStorage.getItem(k);
		} catch {
			return null;
		}
	},
	write: (k, v) => {
		try {
			localStorage.setItem(k, v);
		} catch {
			/* almacenamiento lleno o bloqueado: la partida sigue en memoria */
		}
	},
	remove: (k) => {
		try {
			localStorage.removeItem(k);
		} catch {
			/* ignorar */
		}
	}
};

export function defaultSave(): SaveData {
	const now = Date.now();
	return {
		version: SAVE_VERSION,
		createdAt: now,
		updatedAt: now,
		lastLevelId: null,
		levels: {},
		essence: 0,
		medals: 0,
		unlockedHeroes: ['aldric'],
		heroes: {},
		selectedHero: 'aldric',
		upgrades: {},
		settings: { sfxVolume: 0.7, musicVolume: 0.5, muted: false, showDamage: true, screenShake: true, reducedEffects: false }
	};
}

const isNum = (v: unknown, min = -Infinity, max = Infinity): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Valida y normaliza datos desconocidos. Los campos inválidos se sustituyen por valores por defecto. */
export function validateSave(raw: unknown): SaveData {
	const d = defaultSave();
	if (!raw || typeof raw !== 'object') return d;
	const o = raw as Record<string, unknown>;
	if (isNum(o.createdAt)) d.createdAt = o.createdAt;
	if (typeof o.lastLevelId === 'string') d.lastLevelId = o.lastLevelId;
	if (isNum(o.essence, 0)) d.essence = Math.floor(o.essence);
	if (isNum(o.medals, 0)) d.medals = Math.floor(o.medals);
	if (Array.isArray(o.unlockedHeroes)) d.unlockedHeroes = [...new Set(['aldric', ...o.unlockedHeroes.filter((h): h is string => typeof h === 'string')])];
	if (o.heroes && typeof o.heroes === 'object')
		for (const [k, v] of Object.entries(o.heroes as Record<string, unknown>)) {
			const xp = (v as Record<string, unknown> | null)?.xp;
			if (isNum(xp, 0)) d.heroes[k] = { xp: Math.floor(xp) };
		}
	if (o.selectedHero === null || typeof o.selectedHero === 'string') d.selectedHero = o.selectedHero as string | null;
	if (o.upgrades && typeof o.upgrades === 'object')
		for (const [k, v] of Object.entries(o.upgrades as Record<string, unknown>)) if (isNum(v, 0, 100)) d.upgrades[k] = Math.floor(v);
	if (o.levels && typeof o.levels === 'object')
		for (const [id, v] of Object.entries(o.levels as Record<string, unknown>)) {
			if (!v || typeof v !== 'object') continue;
			const l = v as Record<string, unknown>;
			d.levels[id] = {
				completed: l.completed === true,
				stars: isNum(l.stars, 0, 3) ? Math.floor(l.stars) : 0,
				bestTime: isNum(l.bestTime, 0) ? l.bestTime : null,
				secondaryDone: l.secondaryDone === true
			};
		}
	if (o.settings && typeof o.settings === 'object') {
		const s = o.settings as Record<string, unknown>;
		if (isNum(s.sfxVolume, 0, 1)) d.settings.sfxVolume = s.sfxVolume;
		if (typeof s.muted === 'boolean') d.settings.muted = s.muted;
		if (typeof s.showDamage === 'boolean') d.settings.showDamage = s.showDamage;
		if (isNum(s.musicVolume, 0, 1)) d.settings.musicVolume = s.musicVolume;
		if (typeof s.screenShake === 'boolean') d.settings.screenShake = s.screenShake;
		if (typeof s.reducedEffects === 'boolean') d.settings.reducedEffects = s.reducedEffects;
	}
	return d;
}

/** Migraciones entre versiones de formato. Cada función lleva de la versión n a n+1. */
const MIGRATIONS: Record<number, (o: Record<string, unknown>) => Record<string, unknown>> = {
	// v1 → v2: llegan los héroes. Aldric queda desbloqueado y seleccionado.
	1: (o) => ({ ...o, unlockedHeroes: ['aldric', ...((o.unlockedHeroes as string[]) ?? [])], heroes: {}, selectedHero: 'aldric', version: 2 })
};

export function migrate(o: Record<string, unknown>): Record<string, unknown> {
	let v = isNum(o.version) ? o.version : 1;
	while (v < SAVE_VERSION && MIGRATIONS[v]) o = MIGRATIONS[v++](o);
	return { ...o, version: SAVE_VERSION };
}

export function loadSave(storage: StorageAdapter = localStorageAdapter): SaveData {
	const raw = storage.read(KEY);
	if (!raw) return defaultSave();
	try {
		const parsed = JSON.parse(raw) as Record<string, unknown>;
		return validateSave(migrate(parsed));
	} catch {
		// Recuperación ante datos corruptos: se conserva una copia para diagnóstico.
		storage.write(`${KEY}:corrupt:${Date.now()}`, raw);
		return defaultSave();
	}
}

/** Copia de seguridad legible (JSON) del progreso. */
export function exportSave(data: SaveData): string {
	return JSON.stringify({ ...data, exportedFrom: 'fortress-legacy' }, null, 1);
}

/** Importa una copia de seguridad. Devuelve null si el texto no es un guardado válido. */
export function importSave(text: string): SaveData | null {
	try {
		const o = JSON.parse(text) as Record<string, unknown>;
		if (!o || typeof o !== 'object' || typeof o.levels !== 'object') return null;
		return validateSave(migrate(o));
	} catch {
		return null;
	}
}

export function writeSave(data: SaveData, storage: StorageAdapter = localStorageAdapter) {
	data.updatedAt = Date.now();
	storage.write(KEY, JSON.stringify(data));
}

export function clearSave(storage: StorageAdapter = localStorageAdapter) {
	storage.remove(KEY);
}
