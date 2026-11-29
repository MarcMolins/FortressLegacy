import type { Enemy } from '../types';

/**
 * Estados alterados de los enemigos. Regla general anti-acumulación:
 * un nuevo efecto del mismo tipo solo reemplaza al actual si es más fuerte,
 * y en caso contrario solo renueva la duración si es más larga.
 */
export function applySlow(e: Enemy, pct: number, duration: number) {
	if (pct > e.slowPct || e.slowTime <= 0) {
		e.slowPct = pct;
		e.slowTime = duration;
	} else if (pct === e.slowPct) e.slowTime = Math.max(e.slowTime, duration);
}

export function applyFreeze(e: Enemy, duration: number) {
	e.freezeTime = Math.max(e.freezeTime, duration);
}

export function applyRoot(e: Enemy, duration: number) {
	e.rootTime = Math.max(e.rootTime, duration);
}

export function applyBurn(e: Enemy, dps: number, duration: number) {
	if (dps >= e.burnDps || e.burnTime <= 0) {
		e.burnDps = dps;
		e.burnTime = Math.max(e.burnTime, duration);
	}
}

export function applyWeaken(e: Enemy, pct: number, duration = 3) {
	if (pct >= e.weakenPct || e.weakenTime <= 0) {
		e.weakenPct = pct;
		e.weakenTime = Math.max(e.weakenTime, duration);
	}
}

export function applyVuln(e: Enemy, pct: number, duration: number) {
	if (pct >= e.vulnPct || e.vulnTime <= 0) {
		e.vulnPct = pct;
		e.vulnTime = Math.max(e.vulnTime, duration);
	}
}

/** Avanza los temporizadores y devuelve el daño de quemadura de este paso. */
export function tickStatus(e: Enemy, dt: number): number {
	if (e.slowTime > 0 && (e.slowTime -= dt) <= 0) e.slowPct = 0;
	if (e.freezeTime > 0) e.freezeTime -= dt;
	if (e.rootTime > 0) e.rootTime -= dt;
	if (e.weakenTime > 0 && (e.weakenTime -= dt) <= 0) e.weakenPct = 0;
	if (e.vulnTime > 0 && (e.vulnTime -= dt) <= 0) e.vulnPct = 0;
	let burn = 0;
	if (e.burnTime > 0) {
		burn = e.burnDps * Math.min(dt, e.burnTime);
		if ((e.burnTime -= dt) <= 0) e.burnDps = 0;
	}
	return burn;
}

export function isSlowed(e: Enemy): boolean {
	return e.slowTime > 0 || e.freezeTime > 0;
}

/** Multiplicador de velocidad por estados (0 = detenido). */
export function statusSpeed(e: Enemy): number {
	if (e.freezeTime > 0 || e.rootTime > 0) return 0;
	return e.slowTime > 0 ? 1 - e.slowPct : 1;
}
