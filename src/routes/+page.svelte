<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { LEVELS } from '$lib/data/levels';
	import { isLevelUnlocked, totalStars } from '$lib/game/progression/campaign';
	import { sprites, spriteDataUrl } from '$lib/game/rendering/sprites/registry';
	import MenuBackground from '$lib/components/game/MenuBackground.svelte';
	import Icon from '$lib/components/common/Icon.svelte';
	import Modal from '$lib/components/common/Modal.svelte';
	import SettingsPanel from '$lib/components/menus/SettingsPanel.svelte';
	import { saveStore } from '$lib/stores/save.svelte';
	import { UPGRADES } from '$lib/data/upgrades';
	import { canBuyUpgrade } from '$lib/game/progression/upgrades';

	let showSettings = $state(false);
	let confirmNew = $state(false);

	const save = $derived(saveStore.data);
	const hasProgress = $derived(Object.keys(save.levels).length > 0 || save.lastLevelId != null);
	/** Primer nivel desbloqueado sin completar; si todo está completado, el último jugado. */
	const continueId = $derived(LEVELS.find((l) => isLevelUnlocked(save, l.id) && !save.levels[l.id]?.completed)?.id ?? save.lastLevelId ?? LEVELS[0].id);
	/** Mejoras que se pueden comprar ahora (aviso en el botón). */
	const affordable = $derived(UPGRADES.filter((u) => canBuyUpgrade(save, u.id).ok).length);
	const crest = spriteDataUrl('castle', sprites.castle(), 4);

	function play(id: string) {
		goto(resolve('/game/[levelId]', { levelId: id }));
	}

	function newGame() {
		if (hasProgress && !confirmNew) {
			confirmNew = true;
			return;
		}
		saveStore.reset();
		play(LEVELS[0].id);
	}
</script>

<main class="menu">
	<MenuBackground />
	<div class="content">
		<div class="logo">
			<img class="pixelated crest" src={crest} alt="" />
			<h1>Fortress <span>Legacy</span></h1>
			<p class="tag">Construye · Fusiona · Defiende el reino</p>
		</div>

		<nav class="buttons">
			{#if hasProgress}
				<button class="btn primary big" onclick={() => play(continueId)}><Icon name="play" size={16} /> Continuar</button>
			{/if}
			{#if confirmNew}
				<div class="confirm panel">
					<p>Empezar de cero borrará tu progreso actual.</p>
					<div>
						<button class="btn primary small" onclick={newGame}>Empezar de cero</button>
						<button class="btn ghost small" onclick={() => (confirmNew = false)}>Cancelar</button>
					</div>
				</div>
			{:else}
				<button class="btn big" class:primary={!hasProgress} onclick={newGame}><Icon name="flag" size={16} /> Nueva partida</button>
			{/if}
			<a class="btn big" href={resolve('/campaign')}><Icon name="sword" size={16} /> Campaña</a>
			<a class="btn big" href={resolve('/heroes')}><Icon name="star" size={16} /> Héroes</a>
			<a class="btn big" href={resolve('/upgrades')}><Icon name="up" size={16} /> Mejoras{#if affordable > 0}<span class="badge num">{affordable}</span>{/if}</a>
			<a class="btn big" href={resolve('/progress')}><Icon name="medal" size={16} /> Progreso</a>
			<a class="btn big" href={resolve('/game/[levelId]', { levelId: 'sandbox' })}><Icon name="shield" size={16} /> Campo de pruebas</a>
			<button class="btn big" onclick={() => (showSettings = true)}><Icon name="sound" size={16} /> Ajustes</button>
		</nav>

		<div class="wallet panel">
			<span title="Estrellas"><Icon name="star" size={16} /> <b class="num">{totalStars(save)}</b></span>
			<span title="Esencia (mejoras permanentes)"><Icon name="essence" size={16} /> <b class="num">{save.essence}</b></span>
			<span title="Medallas (héroes y mejoras de élite)"><Icon name="medal" size={16} /> <b class="num">{save.medals}</b></span>
		</div>
	</div>
	<footer>Fortress Legacy · v1.0 · <a href={resolve('/tools')}>Herramientas internas</a></footer>

	{#if showSettings}
		<Modal label="Ajustes">
			<h2 class="mtitle">Ajustes</h2>
			<SettingsPanel allowReset />
			<div class="close"><button class="btn" onclick={() => (showSettings = false)}>Cerrar</button></div>
		</Modal>
	{/if}
</main>

<style>
	.badge {
		margin-left: 0.3rem;
		min-width: 1.3rem;
		padding: 0 0.3rem;
		border-radius: 999px;
		background: var(--gold);
		color: #2a1d0c;
		font-size: 0.75rem;
		line-height: 1.3rem;
	}
	.menu {
		position: fixed;
		inset: 0;
		overflow-x: hidden;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		background: #2b3324;
	}
	.content {
		/* margin:auto centra sin recortar cuando la pantalla es más baja que el contenido */
		margin: auto;
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.6rem;
		padding: 1rem;
	}
	.logo {
		text-align: center;
	}
	.crest {
		height: 150px;
		width: auto;
		filter: drop-shadow(0 6px 0 rgba(0, 0, 0, 0.45));
		margin-bottom: -0.6rem;
	}
	h1 {
		font-size: clamp(2.6rem, 8vw, 4.6rem);
		line-height: 0.95;
		color: var(--ink);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		text-shadow:
			0 4px 0 #3a2a1a,
			0 8px 18px rgba(0, 0, 0, 0.6);
	}
	h1 span {
		color: var(--gold-light);
	}
	.tag {
		margin: 0.6rem 0 0;
		color: var(--ink-dim);
		letter-spacing: 0.18em;
		text-transform: uppercase;
		font-size: 0.8rem;
	}
	.buttons {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
		width: min(25rem, 90vw);
	}
	.buttons > :nth-child(-n + 2) {
		grid-column: 1 / -1;
	}
	.big {
		font-size: 1.08rem;
		padding: 0.75em 1em;
	}
	.confirm {
		padding: 0.6rem;
		text-align: center;
	}
	.confirm p {
		margin: 0 0 0.5rem;
		font-size: 0.85rem;
	}
	.confirm div {
		display: flex;
		gap: 0.4rem;
		justify-content: center;
	}
	.wallet {
		display: flex;
		gap: 1.2rem;
		padding: 0.45rem 0.9rem;
	}
	.wallet span {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}
	footer a {
		color: var(--ink-dim);
	}
	footer {
		position: relative;
		text-align: center;
		padding: 0.6rem;
		font-size: 0.75rem;
		color: var(--ink-faint);
	}
	.mtitle {
		margin-bottom: 1rem;
	}
	.close {
		display: flex;
		justify-content: flex-end;
		margin-top: 1rem;
	}
	@media (max-height: 640px) {
		.crest {
			height: 90px;
		}
		.content {
			gap: 0.8rem;
		}
	}
	/* Móvil en horizontal: logo a la izquierda, botones a la derecha. */
	@media (max-height: 500px) and (min-width: 600px) {
		.content {
			flex-direction: row;
			flex-wrap: wrap;
			justify-content: center;
			gap: 0.6rem 2rem;
		}
		.crest {
			height: 64px;
		}
		h1 {
			font-size: 2.2rem;
		}
		.buttons {
			gap: 0.4rem;
		}
		.big {
			font-size: 0.95rem;
			padding: 0.5em 0.8em;
		}
		.wallet {
			flex-basis: 100%;
			justify-content: center;
		}
	}
</style>
