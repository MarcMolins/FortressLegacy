import { audio } from '$lib/game/audio/sfx';
import { applyResult, unlockHeroWithMedals, type RewardSummary } from '$lib/game/progression/campaign';
import { buyUpgrade, resetUpgrades } from '$lib/game/progression/upgrades';
import { clearSave, defaultSave, importSave, loadSave, writeSave, type SaveData } from '$lib/game/persistence/save';
import type { LevelResult } from '$lib/game/types';

/** Estado global del guardado, reactivo con runas de Svelte 5. Se guarda automáticamente. */
class SaveStore {
	data = $state<SaveData>(defaultSave());
	loaded = false;

	load() {
		if (this.loaded || typeof window === 'undefined') return;
		this.data = loadSave();
		this.loaded = true;
		audio.setVolume(this.data.settings.sfxVolume, this.data.settings.muted, this.data.settings.musicVolume);
	}

	persist() {
		writeSave($state.snapshot(this.data) as SaveData);
	}

	recordResult(result: LevelResult): RewardSummary {
		const copy = $state.snapshot(this.data) as SaveData;
		const summary = applyResult(copy, result);
		this.data = copy;
		this.persist();
		return summary;
	}

	/** Desbloquea un héroe antes de su hito pagando medallas. */
	unlockHero(id: string): boolean {
		const copy = $state.snapshot(this.data) as SaveData;
		const ok = unlockHeroWithMedals(copy, id);
		if (ok) {
			this.data = copy;
			this.persist();
		}
		return ok;
	}

	/** Compra el siguiente rango de una mejora permanente. */
	buyUpgrade(id: string): boolean {
		const copy = $state.snapshot(this.data) as SaveData;
		const ok = buyUpgrade(copy, id);
		if (ok) {
			this.data = copy;
			this.persist();
		}
		return ok;
	}

	/** Reinicia el árbol de mejoras devolviendo todo lo invertido. */
	resetUpgrades() {
		const copy = $state.snapshot(this.data) as SaveData;
		const refund = resetUpgrades(copy);
		this.data = copy;
		this.persist();
		return refund;
	}

	selectHero(id: string | null) {
		this.data.selectedHero = id;
		this.persist();
	}

	updateSettings(patch: Partial<SaveData['settings']>) {
		this.data.settings = { ...this.data.settings, ...patch };
		audio.setVolume(this.data.settings.sfxVolume, this.data.settings.muted, this.data.settings.musicVolume);
		this.persist();
	}

	/** Sustituye el progreso por una copia de seguridad importada. */
	importFrom(text: string): boolean {
		const data = importSave(text);
		if (!data) return false;
		this.data = { ...data, settings: this.data.settings };
		this.persist();
		return true;
	}

	reset() {
		clearSave();
		const settings = this.data.settings;
		this.data = { ...defaultSave(), settings };
		this.persist();
	}
}

export const saveStore = new SaveStore();
