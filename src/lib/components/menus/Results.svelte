<script lang="ts">
	import type { RewardSummary } from '$lib/game/progression/campaign';
	import type { LevelDef, LevelResult } from '$lib/game/types';
	import Icon from '../common/Icon.svelte';
	import { resolve } from '$app/paths';
	import { UPGRADES } from '$lib/data/upgrades';
	import { canBuyUpgrade } from '$lib/game/progression/upgrades';
	import { saveStore } from '$lib/stores/save.svelte';
	import Modal from '../common/Modal.svelte';
	import { getHeroDef } from '$lib/data/heroes';
	import { sprites, spriteDataUrl } from '$lib/game/rendering/sprites/registry';

	let {
		level,
		result,
		rewards,
		hasNext,
		onRetry,
		onNext,
		onMap
	}: {
		level: LevelDef;
		result: LevelResult;
		rewards: RewardSummary;
		hasNext: boolean;
		onRetry: () => void;
		onNext: () => void;
		onMap: () => void;
	} = $props();
	const affordable = $derived(UPGRADES.filter((u) => canBuyUpgrade(saveStore.data, u.id).ok).length);

	const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
	let shown = $state(0);
	$effect(() => {
		if (!result.victory) return;
		const timers = [0, 1, 2].filter((i) => i < result.stars).map((i) => setTimeout(() => (shown = i + 1), 350 + i * 380));
		return () => timers.forEach(clearTimeout);
	});
</script>

<Modal label={result.victory ? 'Victoria' : 'Derrota'}>
	<div class="banner" class:defeat={!result.victory}>
		<h2>{result.victory ? '¡Victoria!' : 'La fortaleza ha caído'}</h2>
		<p>{level.name}</p>
	</div>

	{#if result.victory}
		<div class="stars">
			{#each [0, 1, 2] as i}
				<span class="star" class:on={i < shown}><Icon name={i < shown ? 'star' : 'starEmpty'} size={44} /></span>
			{/each}
		</div>
	{/if}

	<dl class="stats">
		<div><dt>Tiempo</dt><dd class="num">{fmt(result.stats.time)}</dd></div>
		<div><dt>Fortaleza</dt><dd class="num">{Math.round(result.fortressHpRatio * 100)}%</dd></div>
		<div><dt>Enemigos derrotados</dt><dd class="num">{result.stats.kills}</dd></div>
		<div><dt>Fusiones</dt><dd class="num">{result.stats.merges}</dd></div>
	</dl>

	<ul class="objectives">
		<li class:done={result.victory}><Icon name={result.victory ? 'star' : 'starEmpty'} size={14} /> Completar el nivel</li>
		<li class:done={result.victory && result.fortressHpRatio >= 0.5}><Icon name={result.victory && result.fortressHpRatio >= 0.5 ? 'star' : 'starEmpty'} size={14} /> Fortaleza ≥ 50%</li>
		<li class:done={result.stars === 3}><Icon name={result.stars === 3 ? 'star' : 'starEmpty'} size={14} /> Fortaleza ≥ 80% y {level.secondary.label.toLowerCase()} {result.secondaryMet ? '✓' : '✗'}</li>
	</ul>

	{#if result.heroId && rewards.heroXp > 0}
		{@const hd = getHeroDef(result.heroId)}
		<div class="herorow">
			<img class="pixelated" src={spriteDataUrl(`portrait:${hd.id}`, sprites.heroPortrait(hd.id, hd.color), 3)} alt="" />
			<div>
				<strong>{hd.name}</strong> · <span class="num">{result.stats.heroKills}</span> bajas · <span class="num">+{rewards.heroXp}</span> exp.
				{#if rewards.heroLevel}<div class="lvup">¡Sube a nivel {rewards.heroLevel.to}!</div>{/if}
			</div>
		</div>
	{/if}
	{#each rewards.newHeroes as id}
		<div class="newhero">Nuevo héroe desbloqueado: <strong>{getHeroDef(id).name}</strong></div>
	{/each}

	{#if result.victory}
		<div class="rewards">
			<span class="rw"><Icon name="essence" size={18} /> <strong class="num">+{rewards.essence}</strong> esencia</span>
			{#if rewards.medals > 0}<span class="rw"><Icon name="medal" size={18} /> <strong class="num">+{rewards.medals}</strong> medalla</span>{/if}
			{#if !rewards.essence && !rewards.medals}<span class="rw dim">Sin recompensas nuevas: mejora tus estrellas para obtener más.</span>{/if}
		</div>
		{#if affordable > 0}
			<p class="upgtip"><Icon name="up" size={13} /> Puedes comprar {affordable} {affordable === 1 ? 'mejora permanente' : 'mejoras permanentes'}: <a href={resolve('/upgrades')}>ir a Mejoras</a></p>
		{/if}
	{:else}
		<p class="advice">Consejo: fusiona torres para atravesar armaduras, colócalas donde el camino pasa varias veces y usa «Fuerte» contra los acorazados.</p>
	{/if}

	<div class="footer">
		<button class="btn ghost" onclick={onMap}>Campaña</button>
		<button class="btn" onclick={onRetry}><Icon name="restart" size={14} /> Reintentar</button>
		{#if result.victory && hasNext}
			<button class="btn primary" onclick={onNext}>Siguiente nivel</button>
		{/if}
	</div>
</Modal>

<style>
	.banner {
		text-align: center;
		margin: -0.2rem 0 0.6rem;
	}
	.banner h2 {
		font-size: 2rem;
		color: var(--gold-light);
		text-shadow: 0 3px 0 rgba(0, 0, 0, 0.5);
	}
	.banner.defeat h2 {
		color: #e07a6a;
	}
	.banner p {
		margin: 0.2rem 0 0;
		color: var(--ink-dim);
		font-style: italic;
	}
	.stars {
		display: flex;
		justify-content: center;
		gap: 0.5rem;
		margin-bottom: 0.8rem;
	}
	.star {
		transition: transform 0.2s;
	}
	.star.on {
		animation: pop 0.35s ease-out;
	}
	.star:nth-child(2) {
		transform: translateY(-8px);
	}
	@keyframes pop {
		0% {
			transform: scale(0.2);
		}
		70% {
			transform: scale(1.25);
		}
	}
	.stats {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
		margin: 0 0 0.7rem;
	}
	.stats div {
		background: var(--panel-2);
		border: 1px solid var(--edge);
		border-radius: 3px;
		padding: 0.3rem 0.5rem;
	}
	dt {
		font-size: 0.7rem;
		color: var(--ink-faint);
		text-transform: uppercase;
	}
	dd {
		margin: 0;
		font-weight: 800;
		font-size: 1.1rem;
	}
	.objectives {
		list-style: none;
		padding: 0;
		margin: 0 0 0.7rem;
		font-size: 0.86rem;
		color: var(--ink-faint);
	}
	.objectives li {
		display: flex;
		gap: 0.4rem;
		align-items: center;
		margin-bottom: 0.25rem;
	}
	.objectives li.done {
		color: var(--ink);
	}
	.herorow {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-bottom: 0.6rem;
		font-size: 0.88rem;
	}
	.herorow img {
		width: 40px;
		height: 40px;
	}
	.lvup {
		color: var(--gold-light);
		font-weight: 800;
	}
	.newhero {
		text-align: center;
		padding: 0.4rem;
		margin-bottom: 0.6rem;
		background: #2f2a1e;
		border: 1px solid var(--gold);
		border-radius: 4px;
		color: var(--gold-light);
	}
	.rewards {
		display: flex;
		gap: 1rem;
		justify-content: center;
		padding: 0.5rem;
		background: #2f2a1e;
		border: 1px solid #9c7a34;
		border-radius: 4px;
		margin-bottom: 0.8rem;
	}
	.rw {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}
	.dim {
		color: var(--ink-dim);
		font-size: 0.85rem;
	}
	.advice {
		font-size: 0.86rem;
		color: var(--ink-dim);
		line-height: 1.4;
	}
	.footer {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.upgtip {
		margin: 0.4rem 0 0;
		text-align: center;
		color: var(--gold-light);
		font-size: 0.9rem;
	}
	.upgtip a {
		color: var(--gold-light);
	}
</style>
