<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';

	// Página de error amable: nunca se muestra un "500" sin salida.
	const notFound = $derived(page.status === 404);
</script>

<main class="err">
	<div class="panel box">
		<h1>{notFound ? 'Camino perdido' : 'Algo se ha torcido'}</h1>
		<p>
			{#if notFound}
				Esta pantalla no existe. Vuelve al menú para seguir defendiendo el reino.
			{:else}
				Ha ocurrido un error inesperado. Tu progreso está guardado y no se ha perdido nada.
			{/if}
		</p>
		{#if !notFound && page.error?.message}<p class="detail">{page.error.message}</p>{/if}
		<div class="btns">
			<a class="btn primary" href={resolve('/')}>Volver al menú</a>
			<button class="btn" onclick={() => location.reload()}>Recargar</button>
		</div>
	</div>
</main>

<style>
	.err {
		min-height: 100vh;
		display: grid;
		place-items: center;
		padding: 1rem;
		background: #211e19;
	}
	.box {
		max-width: 28rem;
		padding: 1.4rem 1.6rem;
		text-align: center;
	}
	h1 {
		font-size: 1.6rem;
		color: var(--gold-light);
		margin-bottom: 0.6rem;
	}
	p {
		color: var(--ink-dim);
	}
	.detail {
		font-family: ui-monospace, monospace;
		font-size: 0.8rem;
		color: var(--ink-faint);
		word-break: break-word;
	}
	.btns {
		display: flex;
		gap: 0.6rem;
		justify-content: center;
		margin-top: 1rem;
	}
</style>
