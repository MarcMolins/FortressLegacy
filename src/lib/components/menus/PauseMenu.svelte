<script lang="ts">
	import Modal from '../common/Modal.svelte';
	import Icon from '../common/Icon.svelte';
	import SettingsPanel from './SettingsPanel.svelte';

	let { onResume, onRestart, onExit }: { onResume: () => void; onRestart: () => void; onExit: () => void } = $props();
	let confirmExit = $state(false);
</script>

<Modal label="Pausa">
	<h2 class="title">Pausa</h2>
	<div class="buttons">
		<button class="btn primary" onclick={onResume}><Icon name="play" size={14} /> Reanudar</button>
		<button class="btn" onclick={onRestart}><Icon name="restart" size={14} /> Reiniciar nivel</button>
		{#if confirmExit}
			<button class="btn ghost" onclick={onExit}>Salir sin guardar el nivel</button>
		{:else}
			<button class="btn ghost" onclick={() => (confirmExit = true)}>Volver a la campaña</button>
		{/if}
	</div>
	<h3>Ajustes</h3>
	<SettingsPanel />
	<p class="keys">Atajos: <kbd>Espacio</kbd> pausa · <kbd>F</kbd> velocidad · <kbd>1-9</kbd> construir · <kbd>↵</kbd> oleada · <kbd>M</kbd> fusionar · <kbd>H</kbd> héroe · <kbd>Q</kbd> habilidad · <kbd>Esc</kbd> cancelar<br />Sin ratón: <kbd>←↑↓→</kbd> mueven el cursor por el mapa y <kbd>E</kbd> actúa en la casilla (construir, seleccionar, fusionar, mover al héroe o apuntar).</p>
</Modal>

<style>
	.title {
		text-align: center;
		font-size: 1.7rem;
		margin-bottom: 0.8rem;
	}
	.buttons {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}
	h3 {
		font-size: 0.95rem;
		color: var(--gold-light);
		margin-bottom: 0.5rem;
	}
	.keys {
		margin: 1rem 0 0;
		font-size: 0.75rem;
		color: var(--ink-faint);
		line-height: 1.7;
	}
	kbd {
		background: var(--panel-2);
		border: 1px solid var(--edge);
		border-radius: 3px;
		padding: 0 0.3rem;
	}
</style>
