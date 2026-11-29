import { getBuildingDef } from '$lib/data/buildings';
import { BUFF_CAPS, SYNERGIES, type BuffStat, type SynergyRule } from '$lib/data/synergies';
import type { BuffState, Building, BuildingDef } from '../types';

export function emptyBuffs(): BuffState {
	return { damagePct: 0, rangeAdd: 0, ratePct: 0, unitArmor: 0, incomePct: 0, sources: [] };
}

export function ruleMatches(rule: SynergyRule, def: BuildingDef): boolean {
	const t = rule.targets;
	if (t.defIds && !t.defIds.includes(def.id)) return false;
	if (t.families && !t.families.includes(def.family)) return false;
	if (t.damageTypes && !t.damageTypes.includes(def.damageType)) return false;
	if (t.attacks && !t.attacks.includes(def.attack)) return false;
	return true;
}

function auraValue(def: BuildingDef, level: number, stat: BuffStat): number {
	const aura = def.levels[level - 1].aura;
	return aura?.[stat] ?? 0;
}

/**
 * Recalcula las bonificaciones de todas las estructuras. Se llama solo cuando cambia el
 * tablero (construir, fusionar, mover, vender, destrucción), nunca por frame.
 */
export function computeBuffs(buildings: Iterable<Building>) {
	const list = [...buildings];
	for (const b of list) b.buffs = emptyBuffs();
	// best[targetId][ruleId] = { value, sourceId }
	const best = new Map<number, Map<string, { value: number; sourceId: number }>>();
	for (const rule of SYNERGIES) {
		for (const src of list) {
			if (src.defId !== rule.source) continue;
			const sdef = getBuildingDef(src.defId);
			const value = auraValue(sdef, src.level, rule.stat) * rule.factor;
			if (value <= 0) continue;
			const radius = sdef.levels[src.level - 1].range;
			for (const tgt of list) {
				if (tgt.id === src.id) continue;
				if (!ruleMatches(rule, getBuildingDef(tgt.defId))) continue;
				if (Math.hypot(tgt.tileX - src.tileX, tgt.tileY - src.tileY) > radius + 1e-6) continue;
				let m = best.get(tgt.id);
				if (!m) best.set(tgt.id, (m = new Map()));
				const cur = m.get(rule.id);
				if (!cur || value > cur.value) m.set(rule.id, { value, sourceId: src.id });
			}
		}
	}
	const byId = new Map(list.map((b) => [b.id, b]));
	for (const [targetId, rules] of best) {
		const b = byId.get(targetId)!;
		for (const [ruleId, { value, sourceId }] of rules) {
			const rule = SYNERGIES.find((r) => r.id === ruleId)!;
			b.buffs[rule.stat] += value;
			b.buffs.sources.push({ ruleId, sourceId, label: rule.label, stat: rule.stat, value });
		}
		for (const k of Object.keys(BUFF_CAPS) as BuffStat[]) b.buffs[k] = Math.min(BUFF_CAPS[k], b.buffs[k]);
	}
}
