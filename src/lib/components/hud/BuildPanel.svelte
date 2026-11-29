<script lang="ts">
	import { FAMILY_LABEL, FAMILY_ORDER, getBuildingDef } from '$lib/data/buildings';
	import type { BuildingFamily } from '$lib/game/types';
	import Icon from '../common/Icon.svelte';
	import { buildingIcon } from './hud';

	let {
		available,
		gold,
		placing,
		onSelect
	}: { available: string[]; gold: number; placing: string | null; onSelect: (id: string | null) => void } = $props();

	/** Orden global (atajos 1-9): por familia y luego por orden de aparición. */
	const ordered = $derived(FAMILY_ORDER.flatMap((f) => available.map((id) => getBuildingDef(id)).filter((d) => d.family === f)));
	const families = $derived(FAMILY_ORDER.filter((f) => ordered.some((d) => d.family === f)));
	let family = $state<BuildingFamily | null>(null);
	const current = $derived(family && families.includes(family) ? family : families[0]);
	const cards = $derived(families.length > 1 ? ordered.filter((d) => d.family === current) : ordered);

	// Al elegir con el teclado una estructura de otra familia, cambia de pestaña.
	$effect(() => {
		if (placing) family = getBuildingDef(placing).family;
	});

	const FAMILY_ICON: Record<BuildingFamily, string> = { offensive: 'sword', control: 'target', units: 'shield', support: 'up', economy: 'coin' };
</script>

<nav class="build" aria-label="Panel de construcción">
	{#if families.length > 1}
		<div class="tabs" role="tablist">
			{#each families as f}
				<button role="tab" class="tab" class:on={f === current} aria-selected={f === current} onclick={() => (family = f)} title={FAMILY_LABEL[f]}>
					<Icon name={FAMILY_ICON[f]} size={14} /><span class="tlabel">{FAMILY_LABEL[f]}</span>
				</button>
			{/each}
		</div>
	{/if}
	<div class="cards">
		{#each cards as def (def.id)}
			{@const affordable = gold >= def.baseCost}
			{@const key = ordered.indexOf(def) + 1}
			<button
				class="card"
				class:selected={placing === def.id}
				class:poor={!affordable}
				onclick={() => onSelect(placing === def.id ? null : def.id)}
				title="{def.name} — {def.description}"
				aria-pressed={placing === def.id}
			>
				{#if key <= 9}<span class="key">{key}</span>{/if}
				<img class="pixelated" src={buildingIcon(def.sprite, 1, 2)} alt="" />
				<span class="text">
					<span class="name">{def.name}</span>
					<span class="fam">{def.tags.join(' · ')}</span>
				</span>
				<span class="cost num"><Icon name="coin" size={13} />{def.baseCost}</span>
			</button>
		{/each}
		{#if placing}
			<button class="btn small ghost cancel" onclick={() => onSelect(null)}>Cancelar <kbd>Esc</kbd></button>
		{/if}
	</div>
</nav>

<style>
	.build {
		display: flex;
		flex-direction: column;
		background: var(--panel);
		border-top: 2px solid var(--edge);
		z-index: 5;
		padding-bottom: env(safe-area-inset-bottom);
	}
	.tabs {
		display: flex;
		gap: 0.25rem;
		padding: 0.35rem 0.6rem 0;
		overflow-x: auto;
	}
	.tab {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.25rem 0.65rem;
		background: var(--panel-2);
		border: 1px solid var(--edge);
		border-bottom: none;
		border-radius: 4px 4px 0 0;
		font-size: 0.8rem;
		color: var(--ink-dim);
		cursor: pointer;
		white-space: nowrap;
	}
	.tab.on {
		background: #4a3d26;
		color: var(--gold-light);
		border-color: var(--gold);
		font-weight: 700;
	}
	.cards {
		display: flex;
		gap: 0.5rem;
		padding: 0.5rem 0.6rem;
		overflow-x: auto;
		align-items: stretch;
	}
	.card {
		position: relative;
		display: grid;
		grid-template-columns: auto 1fr;
		grid-template-rows: 1fr auto;
		column-gap: 0.5rem;
		align-items: center;
		min-width: 11.5rem;
		padding: 0.35rem 0.6rem 0.35rem 0.4rem;
		background: var(--panel-2);
		border: 2px solid var(--edge);
		border-radius: 5px;
		cursor: pointer;
		text-align: left;
		box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.3);
		transition:
			transform 0.08s,
			border-color 0.1s;
	}
	.card:hover {
		border-color: var(--edge-light);
		transform: translateY(-2px);
	}
	.card.selected {
		border-color: var(--gold-light);
		background: #4a3d26;
		box-shadow:
			inset 0 -3px 0 rgba(0, 0, 0, 0.3),
			0 0 0 2px rgba(244, 194, 90, 0.25);
	}
	.card.poor .cost {
		color: #e07a6a;
	}
	img {
		grid-row: 1 / span 2;
		width: 34px;
		height: 50px;
		object-fit: contain;
		object-position: bottom;
		margin: -0.9rem 0 0;
	}
	.text {
		display: flex;
		flex-direction: column;
		line-height: 1.15;
		min-width: 0;
	}
	.name {
		font-weight: 800;
		font-size: 0.9rem;
		white-space: nowrap;
	}
	.fam {
		font-size: 0.68rem;
		color: var(--ink-dim);
		white-space: nowrap;
	}
	.cost {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		color: var(--gold-light);
		font-weight: 800;
	}
	.key {
		position: absolute;
		top: 0.2rem;
		right: 0.35rem;
		font-size: 0.7rem;
		color: var(--ink-dim);
	}
	.cancel {
		align-self: center;
		white-space: nowrap;
	}
	kbd {
		font-size: 0.7rem;
		opacity: 0.7;
	}
	@media (max-width: 720px), (max-height: 500px) {
		.card {
			min-width: 8.6rem;
			max-width: 9.5rem;
		}
		.name {
			font-size: 0.8rem;
			overflow: hidden;
			text-overflow: ellipsis;
		}
		.fam {
			display: none;
		}
		.key,
		.tlabel {
			display: none;
		}
		.tab {
			padding: 0.3rem 0.7rem;
		}
	}
</style>
