import { BUILDINGS, FAMILY_LABEL } from '$lib/data/buildings';
import { ENEMIES } from '$lib/data/enemies';
import { computeDamage } from '../combat/damage';
import { buildingValue } from '../economy/economy';

/**
 * Herramientas internas de análisis de balance (sin simulación):
 * DPS, coste, rentabilidad y vida efectiva de enemigos.
 */
export interface StructureRow {
	id: string;
	name: string;
	family: string;
	level: number;
	levelName: string;
	value: number;
	dps: number;
	dpsPerGold: number;
	/** DPS contra un Acorazado (armadura 50%). */
	dpsVsArmor: number;
	range: number;
	hp: number;
	note: string;
}

export function structureReport(): StructureRow[] {
	const rows: StructureRow[] = [];
	const tank = ENEMIES.tank;
	for (const def of Object.values(BUILDINGS)) {
		def.levels.forEach((st, i) => {
			const value = buildingValue(def, i + 1);
			let dps = 0;
			let dpsVsArmor = 0;
			let note = '';
			if (st.cooldown > 0 && st.damage > 0 && def.attack !== 'units') {
				const per = (st.pierceCount ?? 1) > 1 ? `×${st.pierceCount} en línea` : st.splashRadius ? `área ${st.splashRadius}` : '';
				dps = st.damage / st.cooldown + (st.burn?.dps ?? 0) * (def.attack === 'splash' ? 1 : 0);
				dpsVsArmor = computeDamage(tank, st.damage, def.damageType, st.armorPierce ?? 0) / st.cooldown + (st.burn?.dps ?? 0);
				if (def.attack === 'trap') {
					dps = (st.damage * (st.traps ?? 1)) / st.cooldown;
					dpsVsArmor = (computeDamage(tank, st.damage, 'physical', st.armorPierce ?? 0) * (st.traps ?? 1)) / st.cooldown;
					note = `${st.traps} trampas (máx. teórico)`;
				} else note = per;
			}
			if (st.units) {
				dps = (st.units.damage / st.units.cooldown) * st.units.count;
				dpsVsArmor = (computeDamage(tank, st.units.damage * (st.units.vsLarge ?? 1), 'physical') / st.units.cooldown) * st.units.count;
				note = `${st.units.count}× ${st.units.hp} vida`;
			}
			if (st.slow) note = `${note} ralentiza ${Math.round(st.slow.pct * 100)}%`.trim();
			if (st.aura) note = Object.entries(st.aura).map(([k, v]) => `${k} ${v}`).join(', ');
			if (st.incomePerWave) note = `${note} +${st.incomePerWave} oro/oleada (amortiza en ${(value / st.incomePerWave).toFixed(1)} oleadas)`.trim();
			if (st.interest) note = `interés ${Math.round(st.interest.rate * 100)}% hasta ${st.interest.cap}`;
			rows.push({
				id: def.id,
				name: def.name,
				family: FAMILY_LABEL[def.family],
				level: i + 1,
				levelName: st.name,
				value,
				dps: Math.round(dps),
				dpsPerGold: +(dps / value).toFixed(3),
				dpsVsArmor: Math.round(dpsVsArmor),
				range: st.range,
				hp: st.hp,
				note
			});
		});
	}
	return rows;
}

export interface EnemyRow {
	id: string;
	name: string;
	hp: number;
	speed: number;
	armor: number;
	/** Segundos que tarda en recorrer 20 casillas. */
	timeFor20: number;
	reward: number;
	goldPerHp: number;
	threat: string;
}

export function enemyReport(): EnemyRow[] {
	return Object.values(ENEMIES).map((e) => ({
		id: e.id,
		name: e.name,
		hp: e.hp,
		speed: e.speed,
		armor: e.armor,
		timeFor20: +(20 / e.speed).toFixed(1),
		reward: e.reward,
		goldPerHp: +(e.reward / e.hp).toFixed(3),
		threat: e.priority
	}));
}
