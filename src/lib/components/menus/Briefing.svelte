<script lang="ts">
	import { modifiersFromSave } from '$lib/game/progression/upgrades';
	import { getBuildingDef } from '$lib/data/buildings';
	import { getEnemyDef } from '$lib/data/enemies';
	import { summarizeWave } from '$lib/game/waves/spawner';
	import type { LevelDef } from '$lib/game/types';
	import Modal from '../common/Modal.svelte';
	import Icon from '../common/Icon.svelte';
	import Stars from '../common/Stars.svelte';
	import { buildingIcon, enemyIcon } from '../hud/hud';
	import { getHeroDef, HEROES } from '$lib/data/heroes';
	import { heroLevel, isHeroUnlocked } from '$lib/game/progression/campaign';
	import { sprites, spriteDataUrl } from '$lib/game/rendering/sprites/registry';
	import { saveStore } from '$lib/stores/save.svelte';

	let {
		level,
		bestStars,
		hero,
		onHero,
		onStart,
		onBack
	}: { level: LevelDef; bestStars: number; hero: string | null; onHero: (id: string | null) => void; onStart: () => void; onBack: () => void } = $props();
	const mods = $derived(modifiersFromSave(saveStore.data));
	const bonusGold = $derived(level.sandbox ? 0 : mods.startGold);
	const ranks = $derived(Object.values(saveStore.data.upgrades).reduce((a, b) => a + b, 0));

	const heroDef = $derived(hero ? getHeroDef(hero) : null);
	const unlocked = (id: string) => level.sandbox || isHeroUnlocked(saveStore.data, id);
	const portrait = (id: string, color: string) => spriteDataUrl(`portrait:${id}`, sprites.heroPortrait(id, color), 3);

	const enemyIds = $derived([...new Set(level.waves.flatMap((w) => summarizeWave(w).map((s) => s.enemy)))]);
	const total = $derived(level.waves.reduce((s, w) => s + summarizeWave(w).reduce((a, b) => a + b.count, 0), 0));
</script>

<Modal wide label="Informe del nivel">
	<div class="head">
		<span class="num-badge">{level.number}</span>
		<div>
			<h2>{level.name}</h2>
			<div class="meta">
				Dificultad
				{#each Array(5) as _, i}<span class="dot" class:on={i < Math.ceil(level.difficulty / 2)}></span>{/each}
				· {level.waves.length} oleadas · {total} enemigos
			</div>
		</div>
		<Stars count={bestStars} size={18} />
	</div>
	<p class="desc">{level.description}</p>

	<section>
		<h3>Héroe</h3>
		<div class="heroes" role="radiogroup" aria-label="Elegir héroe">
			{#each HEROES as h}
				{@const ok = unlocked(h.id)}
				<button
					class="hpick"
					class:on={hero === h.id}
					disabled={!ok}
					role="radio"
					aria-checked={hero === h.id}
					onclick={() => onHero(h.id)}
					title={ok ? `${h.name} — ${h.role}` : `${h.name}: ${h.unlockText}`}
				>
					<img class="pixelated" src={portrait(h.id, h.color)} alt="" />
					{#if ok}<span class="hlv num">{level.sandbox ? Math.max(5, heroLevel(saveStore.data, h.id)) : heroLevel(saveStore.data, h.id)}</span>{:else}<span class="hlock"><Icon name="lock" size={12} /></span>{/if}
				</button>
			{/each}
			<button class="hpick none" class:on={hero === null} role="radio" aria-checked={hero === null} onclick={() => onHero(null)} title="Jugar sin héroe">—</button>
		</div>
		{#if heroDef}
			<p class="hdesc"><strong>{heroDef.name}</strong>, {heroDef.title.toLowerCase()} · <em>{heroDef.role}</em>. <b>{heroDef.active.name}:</b> {heroDef.active.description}</p>
		{:else}
			<p class="hdesc">Sin héroe. Ningún nivel lo exige.</p>
		{/if}
	</section>

	<section>
		<h3>Amenazas</h3>
		<ul class="threats">
			{#each enemyIds as id}
				{@const e = getEnemyDef(id)}
				<li class:new={level.newEnemies?.includes(id)}>
					<img class="pixelated" src={enemyIcon(id)} alt="" />
					<div>
						<strong>{e.name}</strong>
						{#if level.newEnemies?.includes(id)}<span class="tag">Nuevo</span>{/if}
						<p>{e.threat}</p>
						<p class="weak">Débil contra: {e.weakness}</p>
					</div>
				</li>
			{/each}
		</ul>
	</section>

	<div class="cols">
		<section>
			<h3>Estructuras disponibles</h3>
			<ul class="avail">
				{#each level.availableBuildings as id}
					{@const d = getBuildingDef(id)}
					<li><img class="pixelated" src={buildingIcon(d.sprite, 1, 2)} alt="" />{d.name}</li>
				{/each}
			</ul>
			<p class="gold">
				<Icon name="coin" size={14} /> Oro inicial: <strong class="num">{level.startGold + bonusGold}</strong>
				{#if bonusGold > 0}<span class="upg">(+{bonusGold} por mejoras)</span>{/if}
			</p>
			{#if ranks > 0 && !level.sandbox}
				<p class="upg"><Icon name="up" size={12} /> {ranks} rangos de mejoras permanentes activos.</p>
			{/if}
		</section>
		<section>
			<h3>Objetivos</h3>
			<ul class="objectives">
				<li><Icon name="star" size={12} /> <span>Completar el nivel</span></li>
				<li><Icon name="star" size={12} /><Icon name="star" size={12} /> <span>Conservar ≥50% de la fortaleza</span></li>
				<li><Icon name="star" size={12} /><Icon name="star" size={12} /><Icon name="star" size={12} /> <span>≥80% de la fortaleza y <em>{level.secondary.label.toLowerCase()}</em></span></li>
			</ul>
		</section>
	</div>

	<div class="footer">
		<button class="btn ghost" onclick={onBack}>Volver</button>
		<button class="btn primary" onclick={onStart}><Icon name="sword" size={14} /> Preparar defensas</button>
	</div>
</Modal>

<style>
	.head {
		display: flex;
		align-items: center;
		gap: 0.8rem;
	}
	.head > div {
		flex: 1;
	}
	.num-badge {
		display: grid;
		place-items: center;
		width: 2.6rem;
		height: 2.6rem;
		background: #7a5e26;
		border: 2px solid var(--gold);
		border-radius: 4px;
		font-family: var(--title);
		font-weight: 700;
		font-size: 1.3rem;
	}
	h2 {
		font-size: 1.5rem;
	}
	.meta {
		font-size: 0.82rem;
		color: var(--ink-dim);
		display: flex;
		align-items: center;
		gap: 0.25rem;
		flex-wrap: wrap;
	}
	.dot {
		width: 8px;
		height: 8px;
		background: #1c1916;
		border: 1px solid var(--edge);
		display: inline-block;
		transform: rotate(45deg);
	}
	.dot.on {
		background: var(--red);
		border-color: #e07a6a;
	}
	.desc {
		color: var(--ink-dim);
		line-height: 1.45;
		margin: 0.7rem 0 0.9rem;
		font-style: italic;
	}
	h3 {
		font-size: 0.95rem;
		color: var(--gold-light);
		margin-bottom: 0.4rem;
	}
	section {
		margin-bottom: 0.8rem;
	}
	ul {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.threats {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 0.45rem;
	}
	.threats li {
		display: flex;
		gap: 0.5rem;
		background: var(--panel-2);
		border: 1px solid var(--edge);
		border-radius: 4px;
		padding: 0.4rem 0.5rem;
	}
	.threats li.new {
		border-color: #c8684f;
	}
	.threats img {
		width: 30px;
		height: 42px;
		object-fit: contain;
		align-self: center;
	}
	.threats p {
		margin: 0.15rem 0 0;
		font-size: 0.8rem;
		color: var(--ink-dim);
		line-height: 1.3;
	}
	.threats .weak {
		color: #b8dc7a;
	}
	.tag {
		font-size: 0.65rem;
		background: var(--red);
		padding: 0.05rem 0.3rem;
		border-radius: 2px;
		margin-left: 0.3rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}
	.avail li {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.88rem;
	}
	.avail img {
		width: 18px;
		height: 26px;
		object-fit: contain;
		object-position: bottom;
	}
	.gold {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.88rem;
		margin: 0.5rem 0 0;
	}
	.objectives li {
		display: flex;
		align-items: flex-start;
		gap: 0.4rem;
		font-size: 0.85rem;
		margin-bottom: 0.3rem;
		color: var(--ink-dim);
	}
	.heroes {
		display: flex;
		gap: 0.35rem;
		flex-wrap: wrap;
	}
	.hpick {
		position: relative;
		width: 46px;
		height: 46px;
		padding: 0;
		border: 2px solid var(--edge);
		border-radius: 50%;
		background: var(--panel-2);
		cursor: pointer;
		line-height: 0;
	}
	.hpick img {
		width: 100%;
		height: 100%;
	}
	.hpick.on {
		border-color: var(--gold-light);
		box-shadow: 0 0 0 2px rgba(244, 194, 90, 0.35);
	}
	.hpick:disabled {
		cursor: not-allowed;
	}
	.hpick:disabled img {
		filter: grayscale(1) brightness(0.45);
	}
	.hpick.none {
		font-size: 1.2rem;
		line-height: 1;
		color: var(--ink-dim);
	}
	.hlv,
	.hlock {
		position: absolute;
		right: -4px;
		bottom: -3px;
		background: #7a5e26;
		border: 1px solid var(--gold);
		border-radius: 3px;
		font-size: 0.65rem;
		font-weight: 800;
		line-height: 1;
		padding: 2px 3px;
	}
	.hlock {
		background: var(--panel-3);
		border-color: var(--edge);
	}
	.hdesc {
		margin: 0.45rem 0 0;
		font-size: 0.82rem;
		color: var(--ink-dim);
		line-height: 1.4;
	}
	.footer {
		display: flex;
		justify-content: flex-end;
		gap: 0.6rem;
		margin-top: 0.4rem;
	}
	@media (max-width: 560px) {
		.cols {
			grid-template-columns: 1fr;
		}
	}
	.upg {
		color: var(--gold-light);
		font-size: 0.85em;
	}
</style>
