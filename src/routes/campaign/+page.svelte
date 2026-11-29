<script lang="ts">
	import { resolve } from '$app/paths';
	import { getLevel, LEVELS } from '$lib/data/levels';
	import { REGIONS } from '$lib/data/regions';
	import { BUILDINGS } from '$lib/data/buildings';
	import { onMount } from 'svelte';
	import { isLevelUnlocked, totalStars } from '$lib/game/progression/campaign';
	import Icon from '$lib/components/common/Icon.svelte';
	import Stars from '$lib/components/common/Stars.svelte';
	import { saveStore } from '$lib/stores/save.svelte';

	const save = $derived(saveStore.data);
	const stars = $derived(totalStars(save));
	const firstOpen = REGIONS.findIndex((r) => r.levels.length === 0);
	// Desplaza la vista hasta el siguiente nivel pendiente.
	onMount(() => {
		const el = document.querySelector('.node.next');
		el?.scrollIntoView({ block: 'center' });
	});
</script>

<main class="campaign">
	<header>
		<a class="btn icon ghost" href={resolve('/')} aria-label="Menú principal"><Icon name="menu" size={16} /></a>
		<h1>Campaña</h1>
		<div class="totals">
			<span><Icon name="star" size={16} /> <b class="num">{stars}</b><small>/{LEVELS.length * 3}</small></span>
			<span><Icon name="essence" size={16} /> <b class="num">{save.essence}</b></span>
			<span><Icon name="medal" size={16} /> <b class="num">{save.medals}</b></span>
			<a class="btn small" href={resolve('/upgrades')} aria-label="Mejoras"><Icon name="up" size={13} /><span class="upg-label"> Mejoras</span></a>
		</div>
	</header>

	<div class="regions">
		{#each REGIONS as region, ri (region.id)}
			{@const ready = region.levels.length > 0}
			<section class="region" class:locked={!ready} style:--accent={region.palette.accent} style:--grass={region.palette.grass} style:--grass-d={region.palette.grassDark}>
				<div class="rhead">
					<span class="rnum">{region.number}</span>
					<div>
						<h2>{region.name}</h2>
						<p>{region.subtitle}{#if region.unlocks.length} · Nuevas estructuras: {region.unlocks.map((u) => BUILDINGS[u].name).join(', ')}{/if}</p>
					</div>
					{#if ready && region.levels.every((id) => !isLevelUnlocked(save, id))}
						<span class="soon"><Icon name="lock" size={12} /> Bloqueada</span>
					{:else if ready}
						<span class="rstars num"><Icon name="star" size={14} /> {region.levels.reduce((s, id) => s + (save.levels[id]?.stars ?? 0), 0)}/30</span>
					{:else}
						<span class="soon">{ri === firstOpen ? 'En desarrollo' : 'Bloqueada'}</span>
					{/if}
				</div>
				<ol class="path">
					{#each Array(10) as _, i}
						{@const id = region.levels[i]}
						{@const lvl = id ? getLevel(id) : undefined}
						{@const unlocked = lvl ? isLevelUnlocked(save, lvl.id) : false}
						{@const prog = lvl ? save.levels[lvl.id] : undefined}
						<li class:boss={i === 9}>
							{#if lvl && unlocked}
								<a class="node" class:done={prog?.completed} class:next={!prog?.completed} href={resolve('/game/[levelId]', { levelId: lvl.id })} title="{lvl.name} — {lvl.secondary.label}">
									{#if lvl.boss}<Icon name="skull" size={14} />{:else}<span class="n">{lvl.number}</span>{/if}
									<Stars count={prog?.stars ?? 0} size={10} />
									<span class="name">{lvl.name}</span>
								</a>
							{:else if lvl}
								<div class="node closed" title="Completa el nivel anterior">
									<Icon name="lock" size={16} />
									<span class="name">{lvl.name}</span>
								</div>
							{:else}
								<div class="node empty" aria-label="Nivel {ri * 10 + i + 1} pendiente de configurar">
									{#if i === 9}<Icon name="skull" size={14} />{:else}<span class="n">{ri * 10 + i + 1}</span>{/if}
								</div>
							{/if}
						</li>
					{/each}
				</ol>
			</section>
		{/each}
	</div>
</main>

<style>
	.campaign {
		min-height: 100vh;
		background:
			radial-gradient(ellipse at top, rgba(214, 172, 82, 0.08), transparent 60%),
			#211e19;
		padding-bottom: 2rem;
	}
	header {
		position: sticky;
		top: 0;
		display: flex;
		align-items: center;
		gap: 0.8rem;
		padding: 0.6rem 1rem;
		background: var(--panel);
		border-bottom: 2px solid var(--edge);
		z-index: 2;
	}
	h1 {
		flex: 1;
		font-size: 1.5rem;
	}
	.totals {
		display: flex;
		gap: 1rem;
	}
	.totals span {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.totals small {
		color: var(--ink-faint);
	}
	.regions {
		max-width: 62rem;
		margin: 0 auto;
		padding: 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	.region {
		border: 2px solid var(--edge);
		border-radius: 6px;
		padding: 0.8rem;
		background:
			linear-gradient(90deg, color-mix(in srgb, var(--grass) 30%, transparent), transparent 70%),
			var(--panel);
		box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
	}
	.region.locked {
		opacity: 0.55;
		filter: saturate(0.4);
	}
	.rhead {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		margin-bottom: 0.7rem;
	}
	.rhead > div {
		flex: 1;
	}
	.rnum {
		display: grid;
		place-items: center;
		width: 2.2rem;
		height: 2.2rem;
		border: 2px solid var(--accent);
		background: var(--grass-d);
		border-radius: 4px;
		font-family: var(--title);
		font-weight: 700;
	}
	h2 {
		font-size: 1.15rem;
	}
	.rhead p {
		margin: 0.1rem 0 0;
		font-size: 0.8rem;
		color: var(--ink-dim);
	}
	.rstars {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.soon {
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--ink-faint);
	}
	.path {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(10, 1fr);
		gap: 0.4rem;
	}
	.node {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.2rem;
		min-height: 4.6rem;
		padding: 0.35rem 0.2rem;
		background: var(--panel-2);
		border: 2px solid var(--edge);
		border-radius: 5px;
		text-decoration: none;
		color: inherit;
		text-align: center;
		box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.3);
	}
	a.node {
		border-color: var(--edge-light);
		transition: transform 0.08s;
	}
	a.node:hover {
		transform: translateY(-2px);
		border-color: var(--gold-light);
	}
	a.node.done {
		border-color: var(--gold);
	}
	a.node.next {
		border-color: var(--gold-light);
		box-shadow:
			inset 0 -3px 0 rgba(0, 0, 0, 0.3),
			0 0 0 2px rgba(244, 194, 90, 0.35);
		animation: glow 1.6s infinite;
	}
	@keyframes glow {
		50% {
			box-shadow:
				inset 0 -3px 0 rgba(0, 0, 0, 0.3),
				0 0 10px rgba(244, 194, 90, 0.5);
		}
	}
	.n {
		font-family: var(--title);
		font-weight: 700;
		font-size: 1.1rem;
	}
	.name {
		font-size: 0.66rem;
		line-height: 1.15;
		color: var(--ink-dim);
	}
	.node.closed {
		opacity: 0.7;
	}
	.node.empty {
		border-style: dashed;
		background: transparent;
		box-shadow: none;
		color: var(--ink-faint);
		min-height: 3rem;
	}
	.boss .node {
		border-color: #8c2f2a;
	}
	@media (max-width: 480px) {
		.totals .upg-label {
			display: none;
		}
		header {
			gap: 0.5rem;
			padding: 0.5rem 0.6rem;
		}
		h1 {
			font-size: 1.2rem;
		}
	}
	@media (max-width: 720px) {
		.path {
			grid-template-columns: repeat(5, 1fr);
		}
		.totals {
			gap: 0.6rem;
			font-size: 0.85rem;
		}
	}
</style>
