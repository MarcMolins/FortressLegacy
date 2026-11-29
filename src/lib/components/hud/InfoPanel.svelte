<script lang="ts">
	import type { TargetMode } from '$lib/game/types';
	import Icon from '../common/Icon.svelte';
	import type { BuildingInfo } from './hud';

	let {
		info,
		gold,
		mergeMode,
		onMerge,
		onUpgrade,
		onSell,
		onTarget,
		onRepair,
		onClose
	}: {
		info: BuildingInfo;
		gold: number;
		mergeMode: boolean;
		onMerge: () => void;
		onUpgrade: () => void;
		onSell: () => void;
		onTarget: (m: TargetMode) => void;
		onRepair: () => void;
		onClose: () => void;
	} = $props();

	const MODES: { id: TargetMode; label: string; hint: string }[] = [
		{ id: 'first', label: 'Primero', hint: 'El enemigo más cercano a la fortaleza' },
		{ id: 'strongest', label: 'Fuerte', hint: 'El enemigo con más vida' },
		{ id: 'closest', label: 'Cercano', hint: 'El enemigo más próximo a la torre' }
	];

	let confirmSell = $state(false);
	$effect(() => {
		void info.id;
		confirmSell = false;
	});
</script>

<aside class="info panel" aria-label="Información de la estructura">
	<header>
		<img class="pixelated" src={info.icon} alt="" />
		<div class="titles">
			<span class="fam">{info.familyName}</span>
			<h3>{info.name}</h3>
			<div class="pips" aria-label="Nivel {info.level} de {info.maxLevel}">
				{#each Array(info.maxLevel) as _, i}
					<span class="pip" class:on={i < info.level}></span>
				{/each}
				<span class="lvl">Nv. {info.level}</span>
			</div>
		</div>
		<button class="btn icon ghost close" onclick={onClose} aria-label="Cerrar"><Icon name="close" size={12} /></button>
	</header>

	{#if info.hp < info.maxHp}
		<div class="hpline" title="Vida de la estructura">
			<div class="hpbar"><div class="hpfill" style:width="{(info.hp / info.maxHp) * 100}%"></div></div>
			<span class="num">{info.hp}/{info.maxHp}</span>
			<button class="btn small" disabled={gold < info.repairCost} onclick={onRepair} title="Repara la estructura por completo">
				Reparar <span class="num">{info.repairCost}</span><Icon name="coin" size={11} />
			</button>
		</div>
	{/if}

	<dl class="stats">
		{#each info.stats as row (row.label)}
			<div><dt>{row.label}</dt><dd class="num {row.tone ?? ''}">{row.value}</dd></div>
		{/each}
		{#if info.targets}<div><dt>Bajas</dt><dd class="num">{info.kills}</dd></div>{/if}
	</dl>

	{#if info.auraText}<p class="aura">{info.auraText}</p>{/if}
	{#if info.warning}<p class="warning">{info.warning}</p>{/if}
	{#if info.buffs.length}
		<ul class="buffs" aria-label="Sinergias activas">
			{#each info.buffs as bf}<li>{bf}</li>{/each}
		</ul>
	{/if}

	{#if info.next}
		<div class="next">
			<img class="pixelated" src={info.next.icon} alt="" />
			<div>
				<div class="next-title">Nivel {info.level + 1}: <strong>{info.next.name}</strong></div>
				<div class="next-stats num">
					{#each info.next.changes as c, i}{#if i > 0} · {/if}{c.label} {c.from} → <b>{c.to}</b>{/each}
				</div>
				{#if info.next.perk}<div class="perk">{info.next.perk}</div>{/if}
			</div>
		</div>
	{:else}
		<div class="next max">Nivel máximo alcanzado</div>
	{/if}

	{#if info.targets}
		<div class="targeting" role="radiogroup" aria-label="Objetivo">
			<Icon name="target" size={14} />
			{#each MODES as m}
				<button class="seg" class:on={info.targetMode === m.id} role="radio" aria-checked={info.targetMode === m.id} title={m.hint} onclick={() => onTarget(m.id)}>{m.label}</button>
			{/each}
		</div>
	{/if}

	<div class="actions">
		<button
			class="btn gold"
			class:active={mergeMode}
			disabled={!info.next || info.partners === 0}
			onclick={onMerge}
			title={info.partners === 0 ? 'Necesitas otra estructura igual del mismo nivel' : 'Elige con qué estructura fusionar (o arrástrala encima)'}
		>
			<Icon name="merge" size={14} />
			{mergeMode ? 'Elige destino…' : `Fusionar (${info.partners})`}
		</button>
		<button
			class="btn"
			disabled={info.upgradeCost == null || gold < info.upgradeCost}
			onclick={onUpgrade}
			title="Mejora directa sin ocupar otra casilla (más cara que construir y fusionar)"
		>
			<Icon name="up" size={14} />
			{#if info.upgradeCost != null}<span class="num">{info.upgradeCost}</span>{:else}Máx.{/if}
		</button>
		{#if confirmSell}
			<button class="btn primary" onclick={onSell}>¿Vender? +{info.refund}</button>
		{:else}
			<button class="btn ghost" onclick={() => (confirmSell = true)} title="Recuperas el 60% de lo invertido">
				<Icon name="coin" size={14} /> Vender
			</button>
		{/if}
	</div>
	<p class="tip">
		<Icon name="merge" size={12} /> Las estructuras no se pueden recolocar: elige bien la casilla. Arrástrala sobre una gemela para fusionarlas.
	</p>
</aside>

<style>
	.info {
		position: absolute;
		top: 0.75rem;
		right: 0.75rem;
		width: 18.5rem;
		padding: 0.6rem;
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		z-index: 6;
		animation: slide 0.15s ease-out;
	}
	@keyframes slide {
		from {
			transform: translateX(12px);
			opacity: 0;
		}
	}
	header {
		display: flex;
		gap: 0.55rem;
		align-items: center;
	}
	header img {
		width: 40px;
		height: 56px;
		object-fit: contain;
		object-position: bottom;
	}
	.titles {
		flex: 1;
		min-width: 0;
	}
	.fam {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--ink-faint);
	}
	h3 {
		font-size: 1.1rem;
		line-height: 1.15;
	}
	.pips {
		display: flex;
		gap: 3px;
		align-items: center;
		margin-top: 0.2rem;
	}
	.pip {
		width: 9px;
		height: 9px;
		background: #1c1916;
		border: 1px solid var(--edge);
		transform: rotate(45deg);
	}
	.pip.on {
		background: var(--gold);
		border-color: var(--gold-light);
	}
	.lvl {
		font-size: 0.75rem;
		color: var(--ink-dim);
		margin-left: 0.3rem;
	}
	.close {
		align-self: flex-start;
		min-width: 1.8rem;
		min-height: 1.8rem;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.3rem;
		margin: 0;
	}
	.stats div {
		background: var(--panel-2);
		border: 1px solid var(--edge);
		border-radius: 3px;
		padding: 0.2rem 0.35rem;
	}
	dt {
		font-size: 0.66rem;
		color: var(--ink-faint);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	dd {
		margin: 0;
		font-weight: 800;
	}
	dd.gold {
		color: var(--gold-light);
	}
	dd.good {
		color: #b8dc7a;
	}
	.hpline {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.8rem;
	}
	.hpbar {
		flex: 1;
		height: 0.5rem;
		background: #1c1916;
		border: 1px solid #0e0c0a;
		border-radius: 2px;
		overflow: hidden;
	}
	.hpfill {
		height: 100%;
		background: var(--gold);
	}
	.aura,
	.warning {
		margin: 0;
		font-size: 0.78rem;
		line-height: 1.3;
		color: var(--ink-dim);
	}
	.warning {
		color: #f0a080;
	}
	.buffs {
		list-style: none;
		margin: 0;
		padding: 0.3rem 0.45rem;
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		font-size: 0.76rem;
		color: #b8dc7a;
		background: #232a1c;
		border: 1px solid #4d6a34;
		border-radius: 3px;
	}
	.buffs li::before {
		content: '◆ ';
		color: var(--gold);
	}
	.next {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		background: #2f2a1e;
		border: 1px dashed var(--goldD, #9c7a34);
		border-radius: 4px;
		padding: 0.3rem 0.45rem;
		font-size: 0.82rem;
	}
	.next img {
		width: 22px;
		height: 32px;
		object-fit: contain;
		object-position: bottom;
	}
	.next.max {
		justify-content: center;
		color: var(--gold-light);
		font-weight: 700;
	}
	.next-stats {
		color: var(--ink-dim);
	}
	.next-stats b {
		color: #b8dc7a;
	}
	.perk {
		color: var(--gold-light);
		font-size: 0.75rem;
	}
	.targeting {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}
	.seg {
		flex: 1;
		padding: 0.25rem 0.2rem;
		background: var(--panel-2);
		border: 1px solid var(--edge);
		border-radius: 3px;
		font-size: 0.78rem;
		cursor: pointer;
	}
	.seg.on {
		background: #4a3d26;
		border-color: var(--gold);
		color: var(--gold-light);
		font-weight: 700;
	}
	.actions {
		display: grid;
		grid-template-columns: 1.4fr 0.9fr 1fr;
		gap: 0.35rem;
	}
	.actions .btn {
		padding: 0.45em 0.4em;
		font-size: 0.85rem;
	}
	.btn.active {
		outline: 2px solid var(--gold-light);
		animation: glow 0.8s infinite alternate;
	}
	@keyframes glow {
		to {
			filter: brightness(1.3);
		}
	}
	.tip {
		margin: 0;
		font-size: 0.72rem;
		color: var(--ink-faint);
		line-height: 1.3;
	}
	@media (max-width: 720px) {
		.info {
			top: auto;
			bottom: 0.4rem;
			left: 0.4rem;
			right: 0.4rem;
			width: auto;
			gap: 0.4rem;
			padding: 0.45rem;
		}
		.stats {
			grid-template-columns: repeat(4, 1fr);
		}
		.tip {
			display: none;
		}
		header img {
			height: 40px;
			width: 30px;
		}
	}
</style>
