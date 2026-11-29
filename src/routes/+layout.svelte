<script lang="ts">
	import '../app.css';
	import { saveStore } from '$lib/stores/save.svelte';
	import { audio } from '$lib/game/audio/sfx';
	import { page } from '$app/state';

	let { children } = $props();
	saveStore.load();
	// Fuera de las partidas suena el tema del menú (la partida elige el suyo).
	$effect(() => {
		if (!page.route.id?.startsWith('/game')) audio.music.play('menu', 'calm');
	});
</script>

<svelte:window onpointerdown={() => audio.unlock()} onkeydown={() => audio.unlock()} />

{#key page.route.id}
	<div class="route">{@render children()}</div>
{/key}

<style>
	/* Transición suave entre pantallas (solo opacidad: no altera elementos fijos). */
	.route {
		animation: route-in 0.28s ease-out;
	}
	@keyframes route-in {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.route {
			animation: none;
		}
	}
</style>
