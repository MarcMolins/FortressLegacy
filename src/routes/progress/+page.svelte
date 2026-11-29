<script lang="ts">
	import { resolve } from '$app/paths';
	import { progressSummary } from '$lib/game/progression/progress';
	import Icon from '$lib/components/common/Icon.svelte';
	import { saveStore } from '$lib/stores/save.svelte';

	const save = $derived(saveStore.data);
	const p = $derived(progressSummary(save));
	const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
	const fmtTime = (s: number) => {
		const h = Math.floor(s / 3600);
		const m = Math.floor((s % 3600) / 60);
		return h > 0 ? `${h} h ${m} min` : `${m} min`;
	};
	const cards = $derived([
		{ label: 'Niveles', icon: 'flag', ...p.levels },
		{ label: 'Estrellas', icon: 'star', ...p.stars },
		{ label: 'Objetivos secundarios', icon: 'medal', ...p.secondary },
		{ label: 'Héroes', icon: 'sword', ...p.heroes },
		{ label: 'Rangos de mejora', icon: 'up', ...p.upgrades }
	]);
</script>

<main class="page">
	<header>
		<a class="btn icon ghost" href={resolve('/')} aria-label="Menú principal"><Icon name="menu" size={16} /></a>
		<h1>Progreso</h1>
		<span class="res"><Icon name="essence" size={16} /> <b class="num">{save.essence}</b></span>
		<span class="res"><Icon name="medal" size={16} /> <b class="num">{save.medals}</b></span>
	</header>

	<div class="wrap">
		<section class="hero panel">
			<div class="big num">{p.percent.toFixed(1)}%</div>
			<div class="htext">
				<h2>Legado del reino</h2>
				<div class="bar"><div class="fill" style:width="{p.percent}%"></div></div>
				<p>
					{#if p.nextHero}
						Próximo héroe: <b>{p.nextHero.name}</b>, al completar «{p.nextHero.levelName}» (nivel {p.nextHero.levelNumber}).
					{:else}
						Todos los héroes se han unido a tu causa.
					{/if}
					{#if p.totalTime > 0}· Tiempo en mejores marcas: {fmtTime(p.totalTime)}.{/if}
				</p>
			</div>
		</section>

		<div class="cards">
			{#each cards as c}
				<div class="card panel">
					<span class="clabel"><Icon name={c.icon} size={14} /> {c.label}</span>
					<span class="cval num">{c.done}<small>/{c.total}</small></span>
					<div class="bar thin"><div class="fill" style:width="{pct(c.done, c.total)}%"></div></div>
				</div>
			{/each}
		</div>

		<section class="regions panel">
			<h2>Regiones</h2>
			<table>
				<thead>
					<tr><th>Región</th><th>Niveles</th><th>Estrellas</th><th>Objetivos</th><th>Jefe</th></tr>
				</thead>
				<tbody>
					{#each p.regions as r}
						<tr class:locked={!r.unlocked}>
							<td><span class="rn num">{r.number}</span> {r.unlocked ? r.name : 'Región bloqueada'}</td>
							<td class="num">{r.completed}/{r.total}</td>
							<td class="num">{r.stars}/{r.total * 3}</td>
							<td class="num">{r.secondary}/{r.total}</td>
							<td>{#if r.bossDefeated}<span class="ok">Derrotado</span>{:else if r.unlocked}<Icon name="skull" size={13} />{:else}<Icon name="lock" size={12} />{/if}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</section>

		<nav class="links">
			<a class="btn" href={resolve('/campaign')}><Icon name="flag" size={14} /> Campaña</a>
			<a class="btn" href={resolve('/upgrades')}><Icon name="up" size={14} /> Mejoras</a>
			<a class="btn" href={resolve('/heroes')}><Icon name="star" size={14} /> Héroes</a>
		</nav>
	</div>
</main>

<style>
	.page {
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
		gap: 0.9rem;
		padding: 0.6rem 1rem;
		background: var(--panel);
		border-bottom: 2px solid var(--edge);
		z-index: 2;
	}
	h1 {
		flex: 1;
		font-size: 1.5rem;
	}
	.res {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.wrap {
		max-width: 56rem;
		margin: 0 auto;
		padding: 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	.hero {
		display: flex;
		align-items: center;
		gap: 1.2rem;
		padding: 1rem 1.2rem;
	}
	.big {
		font-family: var(--title);
		font-size: 2.8rem;
		color: var(--gold-light);
		font-weight: 700;
	}
	.htext {
		flex: 1;
	}
	.htext h2 {
		font-size: 1.2rem;
	}
	.htext p {
		margin: 0.5rem 0 0;
		color: var(--ink-dim);
		font-size: 0.9rem;
	}
	.bar {
		height: 12px;
		margin-top: 0.4rem;
		background: #1a1712;
		border: 2px solid var(--edge);
	}
	.bar.thin {
		height: 7px;
		border-width: 1px;
	}
	.fill {
		height: 100%;
		background: var(--gold);
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
		gap: 0.6rem;
	}
	.card {
		padding: 0.7rem;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.clabel {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.8rem;
		color: var(--ink-dim);
	}
	.cval {
		font-size: 1.5rem;
		font-weight: 700;
	}
	.cval small {
		font-size: 0.85rem;
		color: var(--ink-faint);
	}
	.regions {
		padding: 0.9rem 1rem;
	}
	.regions h2 {
		font-size: 1.15rem;
		margin-bottom: 0.5rem;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.9rem;
	}
	th {
		text-align: left;
		font-weight: 600;
		color: var(--ink-faint);
		font-size: 0.78rem;
		padding: 0.3rem 0.4rem;
		border-bottom: 2px solid var(--edge);
	}
	td {
		padding: 0.4rem;
		border-bottom: 1px solid var(--panel-3);
	}
	tr.locked td {
		color: var(--ink-faint);
	}
	.rn {
		display: inline-block;
		width: 1.6rem;
		color: var(--gold);
		font-weight: 700;
	}
	.ok {
		color: var(--green);
		font-weight: 700;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		justify-content: center;
	}
	@media (max-width: 560px) {
		.hero {
			flex-direction: column;
			align-items: stretch;
			text-align: center;
		}
		th:nth-child(4),
		td:nth-child(4) {
			display: none;
		}
	}
</style>
