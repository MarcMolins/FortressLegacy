<script lang="ts">
	import { saveStore } from '$lib/stores/save.svelte';
	import { audio } from '$lib/game/audio/sfx';
	import Icon from '../common/Icon.svelte';
	import { exportSave, type SaveData } from '$lib/game/persistence/save';

	let { allowReset = false }: { allowReset?: boolean } = $props();
	let confirmReset = $state(false);
	let backupMsg = $state('');

	function exportProgress() {
		const blob = new Blob([exportSave($state.snapshot(saveStore.data) as SaveData)], { type: 'application/json' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `fortress-legacy-progreso-${new Date().toISOString().slice(0, 10)}.json`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
		backupMsg = 'Copia descargada.';
	}

	async function importProgress(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		if (!file) return;
		backupMsg = saveStore.importFrom(await file.text()) ? 'Progreso importado.' : 'El archivo no es una copia válida de Fortress Legacy.';
		e.currentTarget.value = '';
	}
	const s = $derived(saveStore.data.settings);
</script>

<div class="settings">
	<label class="row">
		<span>Efectos de sonido</span>
		<input
			type="range"
			min="0"
			max="1"
			step="0.05"
			value={s.sfxVolume}
			oninput={(e) => saveStore.updateSettings({ sfxVolume: +e.currentTarget.value })}
			onchange={() => audio.play('click')}
		/>
		<span class="num pct">{Math.round(s.sfxVolume * 100)}%</span>
	</label>
	<label class="row">
		<span>Música</span>
		<input type="range" min="0" max="1" step="0.05" value={s.musicVolume} oninput={(e) => saveStore.updateSettings({ musicVolume: +e.currentTarget.value })} />
		<span class="num pct">{Math.round(s.musicVolume * 100)}%</span>
	</label>
	<div class="toggles">
		<label class="tg"><input type="checkbox" checked={s.showDamage} onchange={(e) => saveStore.updateSettings({ showDamage: e.currentTarget.checked })} /> Números de daño</label>
		<label class="tg"><input type="checkbox" checked={s.screenShake} onchange={(e) => saveStore.updateSettings({ screenShake: e.currentTarget.checked })} /> Temblor de pantalla</label>
		<label class="tg"><input type="checkbox" checked={s.reducedEffects} onchange={(e) => saveStore.updateSettings({ reducedEffects: e.currentTarget.checked })} /> Efectos reducidos (sin clima, menos partículas)</label>
	</div>
	<button class="btn small row-btn" onclick={() => saveStore.updateSettings({ muted: !s.muted })} aria-pressed={s.muted}>
		<Icon name={s.muted ? 'mute' : 'sound'} size={14} />
		{s.muted ? 'Sonido silenciado' : 'Sonido activado'}
	</button>
	{#if allowReset}
		<div class="backup">
			<span>Copia de seguridad del progreso</span>
			<div class="btns">
				<button class="btn small" onclick={exportProgress}>Exportar</button>
				<label class="btn small">Importar<input type="file" accept="application/json,.json" onchange={importProgress} hidden /></label>
			</div>
			{#if backupMsg}<p class="bmsg" role="status">{backupMsg}</p>{/if}
		</div>
		<div class="danger">
			{#if confirmReset}
				<p>Se borrará todo el progreso (niveles, estrellas, esencia). ¿Seguro?</p>
				<div class="btns">
					<button class="btn primary small" onclick={() => { saveStore.reset(); confirmReset = false; }}>Sí, borrar</button>
					<button class="btn ghost small" onclick={() => (confirmReset = false)}>Cancelar</button>
				</div>
			{:else}
				<button class="btn ghost small" onclick={() => (confirmReset = true)}>Reiniciar progreso…</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.settings {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.row {
		display: grid;
		grid-template-columns: 1fr 1.2fr 3rem;
		gap: 0.6rem;
		align-items: center;
	}
	.pct {
		text-align: right;
		color: var(--ink-dim);
	}
	input[type='range'] {
		accent-color: var(--gold);
	}
	.toggles {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.92rem;
	}
	.tg {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		cursor: pointer;
	}
	.tg input {
		accent-color: var(--gold);
		width: 1rem;
		height: 1rem;
	}
	.row-btn {
		align-self: flex-start;
	}
	.backup {
		border-top: 1px solid var(--edge);
		padding-top: 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		font-size: 0.92rem;
	}
	.bmsg {
		margin: 0;
		color: var(--gold-light);
		font-size: 0.85rem;
	}
	.danger {
		border-top: 1px solid var(--edge);
		padding-top: 0.75rem;
	}
	.danger p {
		margin: 0 0 0.5rem;
		color: #e8a090;
		font-size: 0.9rem;
	}
	.btns {
		display: flex;
		gap: 0.5rem;
	}
</style>
