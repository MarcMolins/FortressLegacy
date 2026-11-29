import { getBuildingDef } from '$lib/data/buildings';
import { BUFF_CAPS, SLOWED_SPLASH_BONUS } from '$lib/data/synergies';
import { unitStats } from '$lib/game/units/units';
import { getEnemyDef } from '$lib/data/enemies';
import type { GameSimulation } from '$lib/game/engine/simulation';
import { sprites, spriteDataUrl } from '$lib/game/rendering/sprites/registry';
import type { BuildingDef, BuildingLevelStats, GamePhase, TargetMode } from '$lib/game/types';
import { summarizeWave } from '$lib/game/waves/spawner';

/** Instantánea ligera del estado de la partida para la interfaz HTML. */
export interface HudState {
	gold: number;
	hp: number;
	maxHp: number;
	phase: GamePhase;
	wave: number;
	totalWaves: number;
	remaining: number;
	betweenTimer: number;
	earlyBonus: number;
	buildings: number;
	merges: number;
	/** Cambia cuando cambia algo de las estructuras (para recalcular el panel de info). */
	rev: number;
	heroId: string | null;
	heroLevel: number;
	heroAlive: boolean;
	heroHp: number;
	heroMaxHp: number;
	heroCd: number;
	heroRespawn: number;
	boss: { id: string; hp: number; maxHp: number; phase: number; phases: number; shell: number; shellMax: number; state: string } | null;
}

export function emptyHud(): HudState {
	return { gold: 0, hp: 0, maxHp: 1, phase: 'prep', wave: 1, totalWaves: 1, remaining: 0, betweenTimer: 0, earlyBonus: 0, buildings: 0, merges: 0, rev: 0, heroId: null, heroLevel: 1, heroAlive: false, heroHp: 0, heroMaxHp: 1, heroCd: 0, heroRespawn: 0, boss: null };
}

export function readHud(sim: GameSimulation, hud: HudState) {
	hud.gold = sim.gold;
	hud.hp = Math.max(0, Math.ceil(sim.fortressHp));
	hud.maxHp = sim.fortressMaxHp;
	hud.phase = sim.phase;
	hud.wave = Math.min(sim.totalWaves, sim.wavesCleared + (sim.phase === 'wave' ? 1 : 0));
	hud.totalWaves = sim.totalWaves;
	hud.remaining = sim.enemiesRemaining;
	hud.betweenTimer = Math.ceil(sim.betweenTimer);
	hud.earlyBonus = sim.earlyCallBonus;
	hud.buildings = sim.buildings.size;
	hud.merges = sim.stats.merges;
	const boss = sim.enemies.find((e) => e.alive && getEnemyDef(e.defId).boss);
	if (boss) {
		const cfg = getEnemyDef(boss.defId).boss!;
		const state = boss.invulnTime > 0 ? 'Invulnerable' : boss.burrowTime > 0 ? 'Enterrado' : boss.flying ? 'En vuelo' : boss.chargeTime > 0 ? 'Embistiendo' : boss.freezeTime > 0 ? 'Congelado' : '';
		const b = { id: boss.defId, hp: Math.ceil(boss.hp), maxHp: boss.maxHp, phase: boss.phase + 1, phases: cfg.phases.length + 1, shell: Math.ceil(boss.shell), shellMax: cfg.shell?.points ?? 0, state };
		if (!hud.boss || hud.boss.hp !== b.hp || hud.boss.state !== b.state || hud.boss.phase !== b.phase || hud.boss.shell !== b.shell) hud.boss = b;
	} else if (hud.boss) hud.boss = null;
	const h = sim.hero;
	hud.heroId = h?.defId ?? null;
	if (h) {
		hud.heroLevel = h.level;
		hud.heroAlive = h.alive;
		hud.heroHp = Math.ceil(h.hp);
		hud.heroMaxHp = h.maxHp;
		hud.heroCd = Math.round(h.abilityCooldown * 10) / 10;
		hud.heroRespawn = Math.ceil(h.respawnLeft);
	}
}

export interface StatRow {
	label: string;
	value: string;
	tone?: 'gold' | 'good' | 'bad';
}

export interface BuildingInfo {
	id: number;
	defId: string;
	name: string;
	familyName: string;
	family: string;
	level: number;
	maxLevel: number;
	icon: string;
	hp: number;
	maxHp: number;
	repairCost: number;
	stats: StatRow[];
	kills: number;
	targetMode: TargetMode;
	/** Tiene modo de objetivo configurable. */
	targets: boolean;
	partners: number;
	upgradeCost: number | null;
	refund: number;
	buffs: string[];
	auraText: string | null;
	warning: string | null;
	next: { name: string; perk?: string; icon: string; changes: { label: string; from: string; to: string }[] } | null;
}

const fmt = (n: number, d = 0) => (Number.isInteger(n) || d === 0 ? String(Math.round(n)) : n.toFixed(d));
const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Filas de estadísticas según el tipo de estructura. */
function statRows(def: BuildingDef, st: BuildingLevelStats): StatRow[] {
	const rows: StatRow[] = [];
	const dps = st.cooldown > 0 ? st.damage / st.cooldown : 0;
	switch (def.attack) {
		case 'single':
		case 'splash':
		case 'pierce':
			rows.push({ label: 'Daño', value: fmt(st.damage) });
			rows.push({ label: 'DPS', value: fmt(dps) });
			rows.push({ label: 'Alcance', value: st.range.toFixed(2) });
			rows.push({ label: 'Cadencia', value: `${(1 / st.cooldown).toFixed(2)}/s` });
			if (st.splashRadius) rows.push({ label: 'Área', value: st.splashRadius.toFixed(1) });
			if (st.pierceCount) rows.push({ label: 'Atraviesa', value: String(st.pierceCount) });
			if (st.armorPierce) rows.push({ label: 'Perforación', value: pct(st.armorPierce) });
			if (st.burn) rows.push({ label: 'Quema', value: `${fmt(st.burn.dps)}/s · ${st.burn.duration.toFixed(1)}s`, tone: 'gold' });
			if (st.slow) rows.push({ label: 'Ralentiza', value: `${pct(st.slow.pct)} · ${st.slow.duration}s` });
			if (st.freezeEvery) rows.push({ label: 'Congela', value: `cada ${st.freezeEvery} · ${st.freezeDuration}s` });
			break;
		case 'pulse':
			rows.push({ label: 'Ralentiza', value: pct(st.slow?.pct ?? 0) });
			rows.push({ label: 'Alcance', value: st.range.toFixed(2) });
			rows.push({ label: 'Pulso', value: `${st.cooldown}s` });
			if (st.weaken) rows.push({ label: 'Debilita', value: `−${pct(st.weaken)} arm.` });
			break;
		case 'trap':
			rows.push({ label: 'Trampas', value: String(st.traps ?? 0) });
			rows.push({ label: 'Daño', value: fmt(st.damage) });
			rows.push({ label: 'Rearme', value: `${st.cooldown.toFixed(1)}s` });
			rows.push({ label: 'Inmoviliza', value: `${st.root}s` });
			rows.push({ label: 'Debilita', value: `−${pct(st.weaken ?? 0)} arm.` });
			rows.push({ label: 'Alcance', value: st.range.toFixed(2) });
			break;
		case 'units': {
			const u = st.units!;
			rows.push({ label: 'Unidades', value: String(u.count) });
			rows.push({ label: 'Vida', value: fmt(u.hp) });
			rows.push({ label: 'Daño', value: fmt(u.damage) });
			rows.push({ label: 'Armadura', value: pct(u.armor) });
			rows.push({ label: 'Reaparición', value: `${u.respawn}s` });
			if (u.vsLarge) rows.push({ label: 'Vs grandes', value: `×${u.vsLarge}`, tone: 'gold' });
			if (u.charge) rows.push({ label: 'Carga', value: `×${u.charge}`, tone: 'gold' });
			break;
		}
		case 'support': {
			const a = st.aura ?? {};
			if (a.damagePct) rows.push({ label: '+Daño', value: pct(a.damagePct), tone: 'good' });
			if (a.rangeAdd) rows.push({ label: '+Alcance', value: `+${a.rangeAdd}`, tone: 'good' });
			if (a.heal) rows.push({ label: 'Cura', value: `${a.heal}/s`, tone: 'good' });
			if (a.repair) rows.push({ label: 'Repara', value: `${a.repair}/s`, tone: 'good' });
			if (a.unitArmor) rows.push({ label: '+Armadura', value: pct(a.unitArmor), tone: 'good' });
			if (a.incomePct) rows.push({ label: '+Minas', value: pct(a.incomePct), tone: 'good' });
			if (st.incomePerWave) rows.push({ label: 'Oro/oleada', value: `+${st.incomePerWave}`, tone: 'gold' });
			rows.push({ label: 'Radio', value: st.range.toFixed(2) });
			break;
		}
		case 'none':
			if (st.incomePerWave) rows.push({ label: 'Oro/oleada', value: `+${st.incomePerWave}`, tone: 'gold' });
			if (st.interest) {
				rows.push({ label: 'Interés', value: pct(st.interest.rate), tone: 'gold' });
				rows.push({ label: 'Capacidad', value: String(st.interest.cap), tone: 'gold' });
			}
			break;
	}
	return rows;
}

const AURA_TEXT: Record<string, string> = {
	forge: 'Mejora el daño físico de torres y unidades en su radio.',
	watchtower: 'Aumenta el alcance de las torres en su radio (+50% a ballesteros).',
	sanctuary: 'Cura unidades, repara estructuras y da armadura a las unidades en su radio.',
	mill: 'Aumenta los ingresos de las minas en su radio.'
};

export function readBuildingInfo(sim: GameSimulation, id: number | null): BuildingInfo | null {
	if (id == null) return null;
	const b = sim.buildings.get(id);
	if (!b) return null;
	const def = getBuildingDef(b.defId);
	const st = sim.statsOf(b);
	const rows = statRows(def, st);
	if (def.attack === 'units') {
		const us = unitStats(sim, b);
		const alive = sim.unitsOf(b).filter((u) => u.alive).length;
		rows[0] = { label: 'Unidades', value: `${alive}/${us.count}` };
		rows[2] = { label: 'Daño', value: fmt(us.damage) };
		rows[3] = { label: 'Armadura', value: pct(us.armor) };
	}
	const nextBase = def.levels[b.level];
	let next: BuildingInfo['next'] = null;
	if (nextBase) {
		const cur = statRows(def, def.levels[b.level - 1]);
		const nxt = statRows(def, nextBase);
		const changes = nxt
			.map((r) => ({ label: r.label, from: cur.find((c) => c.label === r.label)?.value ?? '—', to: r.value }))
			.filter((c) => c.from !== c.to)
			.slice(0, 3);
		next = { name: nextBase.name, perk: nextBase.perk, icon: buildingIcon(def.sprite, b.level + 1), changes };
	}
	const buffs = b.buffs.sources.map((src) => {
		const v = src.stat === 'rangeAdd' ? `+${src.value.toFixed(2)} alcance` : src.stat === 'damagePct' ? `+${pct(src.value)} daño` : src.stat === 'unitArmor' ? `+${pct(src.value)} armadura` : `+${pct(src.value)} oro`;
		return `${src.label}: ${v}`;
	});
	for (const [k, cap] of Object.entries(BUFF_CAPS)) if (b.buffs[k as keyof typeof BUFF_CAPS] >= cap - 1e-9) buffs.push(`Tope alcanzado (${k === 'rangeAdd' ? '+' + cap : pct(cap)})`);
	const uniqueBuffs = [...new Set(buffs)];
	if ((def.id === 'cannon' || def.id === 'fire') && [...sim.buildings.values()].some((o) => o.defId === 'ice' || o.defId === 'slow'))
		uniqueBuffs.push(`Hielo/Campana: +${SLOWED_SPLASH_BONUS * 100}% área a ralentizados`);
	let warning: string | null = null;
	if (def.attack === 'units' && !b.rally) warning = 'No hay camino dentro de su alcance: las unidades no pueden bloquear.';
	if (def.attack === 'trap' && !sim.traps.some((t) => t.ownerId === b.id)) warning = 'No hay camino en alcance para colocar trampas.';
	return {
		id: b.id,
		defId: b.defId,
		name: st.name,
		familyName: def.name,
		family: def.family,
		level: b.level,
		maxLevel: def.levels.length,
		icon: buildingIcon(def.sprite, b.level),
		hp: Math.ceil(b.hp),
		maxHp: b.maxHp,
		repairCost: sim.repairCostOf(b),
		stats: rows,
		kills: b.kills,
		targetMode: b.targetMode,
		targets: def.attack === 'single' || def.attack === 'splash' || def.attack === 'pierce',
		partners: sim.mergePartners(b).length,
		upgradeCost: sim.upgradeCostOf(b),
		refund: sim.sellValueOf(b),
		buffs: uniqueBuffs,
		auraText: AURA_TEXT[def.id] ?? null,
		warning,
		next
	};
}

export function buildingIcon(sprite: string, level: number, scale = 3): string {
	return spriteDataUrl(`b:${sprite}:${level}`, sprites.building(sprite, level), scale);
}

export function enemyIcon(id: string, scale = 3): string {
	const def = getEnemyDef(id);
	return spriteDataUrl(`e:${def.sprite}`, sprites.enemy(def.sprite).walk[0], scale);
}

export function wavePreview(sim: GameSimulation, index: number) {
	const w = sim.level.waves[index];
	if (!w) return [];
	return summarizeWave(w).map((s) => ({ ...s, def: getEnemyDef(s.enemy), icon: enemyIcon(s.enemy) }));
}
