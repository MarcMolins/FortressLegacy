<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getLevel, nextLevelId } from '$lib/data/levels';
	import { isLevelUnlocked } from '$lib/game/progression/campaign';
	import GameView from '$lib/components/game/GameView.svelte';
	import { saveStore } from '$lib/stores/save.svelte';

	const level = $derived(getLevel(page.params.levelId ?? ''));
	const unlocked = $derived(level ? isLevelUnlocked(saveStore.data, level.id) : false);
	const next = $derived(level ? nextLevelId(level.id) : undefined);
	/** Cambiar la clave vuelve a montar la partida desde cero (reinicio). */
	let run = $state(0);
</script>

{#if level && unlocked}
	{#key `${level.id}:${run}`}
		<GameView
			{level}
			hasNext={!!next}
			onRestart={() => run++}
			onExit={() => goto(resolve('/campaign'))}
			onNext={() => next && goto(resolve('/game/[levelId]', { levelId: next }))}
		/>
	{/key}
{:else}
	<main class="missing">
		<h1>{level ? 'Nivel bloqueado' : 'Nivel no encontrado'}</h1>
		<p>{level ? 'Completa el nivel anterior para desbloquearlo.' : 'Este nivel no existe o aún no está configurado.'}</p>
		<a class="btn" href={resolve('/campaign')}>Ir a la campaña</a>
	</main>
{/if}

<style>
	.missing {
		min-height: 100vh;
		display: grid;
		place-content: center;
		text-align: center;
		gap: 0.8rem;
	}
</style>
