<script lang="ts">
	import Icon from '../common/Icon.svelte';
	import type { HudState } from './hud';

	type Preview = { enemy: string; count: number; icon: string; def: { name: string; threat: string } }[];

	let {
		hud,
		preview,
		onStart
	}: { hud: HudState; preview: Preview; onStart: () => void } = $props();

	const waiting = $derived(hud.phase === 'prep' || hud.phase === 'between');
	const nextNumber = $derived(Math.min(hud.totalWaves, hud.wave + 1));
	const hasNext = $derived(waiting ? true : hud.wave < hud.totalWaves);
</script>

<aside class="wave panel" aria-live="polite">
	{#if hasNext}
		<div class="head">
			<Icon name="flag" size={14} />
			{#if waiting}
				<span>Oleada {nextNumber} de {hud.totalWaves}</span>
			{:else}
				<span>Después: oleada {nextNumber}</span>
			{/if}
		</div>
		<ul class="enemies">
			{#each preview as p (p.enemy)}
				<li title="{p.def.name}: {p.def.threat}">
					<img class="pixelated" src={p.icon} alt={p.def.name} />
					<span class="num">×{p.count}</span>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="head"><Icon name="skull" size={14} /> <span>Última oleada</span></div>
	{/if}
	{#if waiting}
		<button class="btn primary start" onclick={onStart}>
			{#if hud.phase === 'prep'}
				Iniciar oleada <kbd>↵</kbd>
			{:else}
				Llamar ya <span class="bonus num">+{hud.earlyBonus}<Icon name="coin" size={12} /></span>
				<span class="timer num">{hud.betweenTimer}s</span>
			{/if}
		</button>
	{/if}
</aside>

<style>
	.wave {
		padding: 0.5rem 0.6rem;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		min-width: 11.5rem;
		z-index: 4;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-family: var(--title);
		font-weight: 700;
		color: var(--ink-dim);
		font-size: 0.95rem;
	}
	.enemies {
		display: flex;
		gap: 0.5rem;
		list-style: none;
		padding: 0;
		margin: 0;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.1rem;
		font-weight: 800;
		cursor: help;
	}
	li img {
		width: 20px;
		height: 30px;
		object-fit: contain;
	}
	.start {
		width: 100%;
	}
	.bonus {
		display: inline-flex;
		align-items: center;
		gap: 0.15rem;
		color: var(--gold-light);
	}
	.timer {
		opacity: 0.7;
		font-size: 0.85em;
	}
	kbd {
		font-size: 0.7rem;
		opacity: 0.65;
	}
	@media (max-width: 720px), (max-height: 500px) {
		.wave {
			min-width: 0;
			padding: 0.35rem;
		}
		.head {
			font-size: 0.8rem;
		}
		kbd {
			display: none;
		}
	}
</style>
