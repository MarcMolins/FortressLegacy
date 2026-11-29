<script lang="ts">
	import { resolve } from '$app/paths';
	import { getHeroDef, HERO_MAX_LEVEL, HERO_XP, HEROES, heroPowerMul, heroStatMul } from '$lib/data/heroes';
	import { heroLevel, heroXp, isHeroUnlocked } from '$lib/game/progression/campaign';
	import { sprites, spriteDataUrl } from '$lib/game/rendering/sprites/registry';
	import Icon from '$lib/components/common/Icon.svelte';
	import { saveStore } from '$lib/stores/save.svelte';

	const save = $derived(saveStore.data);
	let current = $state(saveStore.data.selectedHero ?? 'aldric');
	const def = $derived(getHeroDef(current));
	const unlocked = $derived(isHeroUnlocked(save, current));
	const lv = $derived(heroLevel(save, current));
	const xp = $derived(heroXp(save, current));
	const nextXp = $derived(lv < HERO_MAX_LEVEL ? HERO_XP[lv] : null);
	const prevXp = $derived(HERO_XP[lv - 1]);
	const mul = $derived(heroStatMul(lv));
	let message = $state('');

	const portrait = (id: string, color: string) => spriteDataUrl(`portrait:${id}`, sprites.heroPortrait(id, color), 4);
	const figure = (id: string) => spriteDataUrl(`herofig:${id}`, sprites.hero(id).walk[0], 6);

	function unlock() {
		message = saveStore.unlockHero(current) ? `¡${def.name} se une a tu causa!` : 'No tienes medallas suficientes.';
	}
</script>

<main class="heroes">
	<header>
		<a class="btn icon ghost" href={resolve('/')} aria-label="Menú principal"><Icon name="menu" size={16} /></a>
		<h1>Héroes</h1>
		<span class="medals"><Icon name="medal" size={16} /> <b class="num">{save.medals}</b> medallas</span>
	</header>

	<div class="layout">
		<ul class="roster" aria-label="Héroes">
			{#each HEROES as h}
				{@const ok = isHeroUnlocked(save, h.id)}
				<li>
					<button class="card" class:on={current === h.id} class:locked={!ok} onclick={() => ((current = h.id), (message = ''))}>
						<img class="pixelated" src={portrait(h.id, h.color)} alt="" />
						<span class="cname">{h.name}</span>
						<span class="crole">{h.role}</span>
						{#if ok}
							<span class="clv num">Nv. {heroLevel(save, h.id)}</span>
						{:else}
							<span class="clv"><Icon name="lock" size={11} /></span>
						{/if}
						{#if save.selectedHero === h.id}<span class="sel">Elegido</span>{/if}
					</button>
				</li>
			{/each}
		</ul>

		<section class="detail panel">
			<div class="top">
				<div class="fig" style:--c={def.color}>
					<img class="pixelated" src={figure(def.id)} alt={def.name} class:dim={!unlocked} />
				</div>
				<div class="info">
					<span class="role">{def.role}</span>
					<h2>{def.name}</h2>
					<p class="title">{def.title}</p>
					<p class="desc">{def.description}</p>
					{#if unlocked}
						<div class="xp">
							<div class="xphead"><span>Nivel <b class="num">{lv}</b>/{HERO_MAX_LEVEL}</span><span class="num">{xp}{nextXp ? ` / ${nextXp}` : ''} exp.</span></div>
							<div class="xpbar"><div class="xpfill" style:width="{nextXp ? ((xp - prevXp) / (nextXp - prevXp)) * 100 : 100}%"></div></div>
							<p class="hint">Gana experiencia jugando con él: 2 por baja y 40-70 por victoria (15 si caes). Cada nivel: +7% vida y daño, +5% potencia de habilidad.</p>
						</div>
						<button class="btn gold" disabled={save.selectedHero === def.id} onclick={() => saveStore.selectHero(def.id)}>
							{save.selectedHero === def.id ? 'Héroe elegido' : 'Elegir por defecto'}
						</button>
					{:else}
						<div class="lockbox">
							<p><Icon name="lock" size={14} /> {def.unlockText}</p>
							{#if def.medalCost > 0}
								<button class="btn gold" disabled={save.medals < def.medalCost} onclick={unlock}>
									<Icon name="medal" size={14} /> Desbloquear ya por {def.medalCost} medallas
								</button>
								<p class="hint">Las medallas se ganan con los objetivos secundarios. Coste fijo: sin azar.</p>
							{/if}
						</div>
					{/if}
					{#if message}<p class="msg">{message}</p>{/if}
				</div>
			</div>

			<dl class="stats">
				<div><dt>Vida</dt><dd class="num">{Math.round(def.stats.hp * mul)}</dd></div>
				<div><dt>Daño</dt><dd class="num">{Math.round(def.stats.damage * mul)}</dd></div>
				<div><dt>Alcance</dt><dd class="num">{def.stats.melee ? 'Cuerpo a cuerpo' : def.stats.range}</dd></div>
				<div><dt>Ataques/s</dt><dd class="num">{(1 / def.stats.cooldown).toFixed(2)}</dd></div>
				<div><dt>Velocidad</dt><dd class="num">{def.stats.speed}</dd></div>
				<div><dt>Armadura</dt><dd class="num">{Math.round(def.stats.armor * 100)}%</dd></div>
				{#if def.stats.block}<div><dt>Bloquea</dt><dd class="num">{def.stats.block}</dd></div>{/if}
			</dl>

			<div class="abilities">
				<div class="ab">
					<h3><Icon name="target" size={14} /> {def.active.name} <span class="cd num">{def.active.cooldown}s</span></h3>
					<p>{def.active.description}</p>
					<p class="hint">Potencia actual ×{heroPowerMul(lv).toFixed(2)}</p>
				</div>
				<div class="ab">
					<h3><Icon name="shield" size={14} /> {def.passive.name} <span class="cd">pasiva</span></h3>
					<p>{def.passive.description}</p>
				</div>
			</div>

			<blockquote>{def.story}</blockquote>
		</section>
	</div>
</main>

<style>
	.heroes {
		min-height: 100vh;
		background:
			radial-gradient(ellipse at top, rgba(214, 172, 82, 0.08), transparent 60%),
			#211e19;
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
	.medals {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.layout {
		display: grid;
		grid-template-columns: 17rem 1fr;
		gap: 1rem;
		max-width: 64rem;
		margin: 0 auto;
		padding: 1rem;
	}
	.roster {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.45rem;
		align-content: start;
	}
	.card {
		position: relative;
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1rem;
		padding: 0.45rem 0.3rem;
		background: var(--panel-2);
		border: 2px solid var(--edge);
		border-radius: 6px;
		cursor: pointer;
		box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.3);
	}
	.card.on {
		border-color: var(--gold-light);
		background: #4a3d26;
	}
	.card img {
		width: 56px;
		height: 56px;
	}
	.card.locked img {
		filter: grayscale(1) brightness(0.5);
	}
	.cname {
		font-family: var(--title);
		font-weight: 700;
	}
	.crole {
		font-size: 0.68rem;
		color: var(--ink-dim);
	}
	.clv {
		font-size: 0.72rem;
		color: var(--gold-light);
	}
	.sel {
		position: absolute;
		top: 4px;
		right: 4px;
		font-size: 0.58rem;
		background: #7a5e26;
		border: 1px solid var(--gold);
		border-radius: 3px;
		padding: 1px 3px;
	}
	.detail {
		padding: 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	.top {
		display: flex;
		gap: 1rem;
	}
	.fig {
		flex: none;
		width: 10rem;
		height: 12rem;
		display: grid;
		place-items: end center;
		padding-bottom: 0.6rem;
		border-radius: 6px;
		background:
			radial-gradient(ellipse at 50% 85%, rgba(0, 0, 0, 0.35) 0 18%, transparent 19%),
			radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--c) 45%, transparent), transparent 70%),
			#5f7d3a;
		border: 2px solid var(--edge);
	}
	.fig img {
		height: 10rem;
		width: auto;
	}
	.fig img.dim {
		filter: grayscale(1) brightness(0.4);
	}
	.info {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		align-items: flex-start;
	}
	.role {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--ink-faint);
	}
	h2 {
		font-size: 2rem;
		line-height: 1;
	}
	.title {
		margin: 0;
		color: var(--gold-light);
		font-style: italic;
	}
	.desc {
		margin: 0;
		color: var(--ink-dim);
	}
	.xp {
		width: 100%;
	}
	.xphead {
		display: flex;
		justify-content: space-between;
		font-size: 0.85rem;
	}
	.xpbar {
		height: 0.55rem;
		background: #1c1916;
		border: 1px solid #0e0c0a;
		border-radius: 2px;
		overflow: hidden;
		margin-top: 0.2rem;
	}
	.xpfill {
		height: 100%;
		background: #b37ad0;
	}
	.hint {
		margin: 0.2rem 0 0;
		font-size: 0.75rem;
		color: var(--ink-faint);
	}
	.lockbox p {
		margin: 0 0 0.4rem;
		display: flex;
		gap: 0.4rem;
		align-items: center;
	}
	.msg {
		color: var(--gold-light);
		margin: 0;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
		gap: 0.35rem;
		margin: 0;
	}
	.stats div {
		background: var(--panel-2);
		border: 1px solid var(--edge);
		border-radius: 3px;
		padding: 0.25rem 0.45rem;
	}
	dt {
		font-size: 0.66rem;
		color: var(--ink-faint);
		text-transform: uppercase;
	}
	dd {
		margin: 0;
		font-weight: 800;
	}
	.abilities {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}
	.ab {
		background: var(--panel-2);
		border: 1px solid var(--edge);
		border-radius: 4px;
		padding: 0.5rem 0.6rem;
	}
	.ab h3 {
		font-size: 0.95rem;
		display: flex;
		align-items: center;
		gap: 0.35rem;
		color: var(--gold-light);
	}
	.cd {
		margin-left: auto;
		font-size: 0.75rem;
		color: var(--ink-faint);
		font-family: var(--ui);
	}
	.ab p {
		margin: 0.3rem 0 0;
		font-size: 0.85rem;
		color: var(--ink-dim);
		line-height: 1.4;
	}
	blockquote {
		margin: 0;
		padding: 0.6rem 0.9rem;
		border-left: 3px solid var(--gold);
		background: #2a251f;
		font-family: var(--title);
		font-style: italic;
		color: var(--ink-dim);
		line-height: 1.5;
	}
	@media (max-width: 760px) {
		.layout {
			grid-template-columns: 1fr;
		}
		.roster {
			grid-template-columns: repeat(5, 1fr);
		}
		.card img {
			width: 40px;
			height: 40px;
		}
		.crole,
		.sel {
			display: none;
		}
		.top {
			flex-direction: column;
		}
		.fig {
			width: 100%;
		}
		.abilities {
			grid-template-columns: 1fr;
		}
	}
</style>
