<script lang="ts">
	import { resolve } from '$app/paths';
	import { BUILDINGS } from '$lib/data/buildings';
	import { ENEMIES } from '$lib/data/enemies';
	import { HEROES } from '$lib/data/heroes';
	import { enemyReport, structureReport } from '$lib/game/balance/report';
	import { sprites, spriteDataUrl } from '$lib/game/rendering/sprites/registry';
	import { UNIT_SPRITE } from '$lib/game/rendering/sprites/enemies';
	import Icon from '$lib/components/common/Icon.svelte';

	/** Herramientas internas: galería de sprites (para sustituir recursos) y tablas de balance. */
	let tab = $state<'sprites' | 'structures' | 'enemies'>('sprites');
	const rows = structureReport();
	const enemies = enemyReport();
	let filter = $state('');
	const shown = $derived(rows.filter((r) => !filter || r.id === filter));
</script>

<main class="tools">
	<header>
		<a class="btn icon ghost" href={resolve('/')} aria-label="Menú principal"><Icon name="menu" size={16} /></a>
		<h1>Herramientas internas</h1>
		<div class="tabs">
			<button class="btn small" class:gold={tab === 'sprites'} onclick={() => (tab = 'sprites')}>Sprites</button>
			<button class="btn small" class:gold={tab === 'structures'} onclick={() => (tab = 'structures')}>Balance de estructuras</button>
			<button class="btn small" class:gold={tab === 'enemies'} onclick={() => (tab = 'enemies')}>Enemigos</button>
		</div>
	</header>

	{#if tab === 'sprites'}
		<section>
			<p class="hint">Todos los sprites salen de <code>rendering/sprites/registry.ts</code>. Para sustituir uno por arte dibujado a mano, registra un <code>registerSpriteOverride(clave, fábrica)</code> con la clave indicada.</p>
			{#each Object.values(BUILDINGS) as def}
				<div class="row">
					<h3>{def.name}</h3>
					<div class="strip">
						{#each def.levels as lv, i}
							<figure>
								<img class="pixelated" src={spriteDataUrl(`tools:${def.sprite}:${i + 1}`, sprites.building(def.sprite, i + 1), 3)} alt={lv.name} />
								<figcaption>{i + 1}. {lv.name}<br /><code>building:{def.sprite}:{i + 1}</code></figcaption>
							</figure>
						{/each}
					</div>
				</div>
			{/each}
			<div class="row">
				<h3>Héroes (retrato + 4 fotogramas)</h3>
				<div class="strip wrap">
					{#each HEROES as h}
						<figure>
							<div class="frames">
								<img class="pixelated" src={spriteDataUrl(`tools:p:${h.id}`, sprites.heroPortrait(h.id, h.color), 3)} alt="" />
								{#each sprites.hero(h.id).walk as f, k}
									<img class="pixelated" src={spriteDataUrl(`tools:h:${h.id}:${k}`, f, 3)} alt="" />
								{/each}
							</div>
							<figcaption>{h.name} <code>hero:{h.id}</code></figcaption>
						</figure>
					{/each}
				</div>
			</div>
			<div class="row">
				<h3>Enemigos y unidades (4 fotogramas de marcha)</h3>
				<div class="strip wrap">
					{#each [...Object.values(ENEMIES).map((e) => e.sprite), ...Object.values(UNIT_SPRITE)] as id}
						<figure>
							<div class="frames">
								{#each sprites.enemy(id).walk as f, k}
									<img class="pixelated" src={spriteDataUrl(`tools:e:${id}:${k}`, f, 3)} alt="" />
								{/each}
							</div>
							<figcaption><code>{id}</code></figcaption>
						</figure>
					{/each}
				</div>
			</div>
		</section>
	{:else if tab === 'structures'}
		<section>
			<label class="filter">Estructura:
				<select bind:value={filter}>
					<option value="">Todas</option>
					{#each Object.values(BUILDINGS) as d}<option value={d.id}>{d.name}</option>{/each}
				</select>
			</label>
			<table>
				<thead><tr><th>Estructura</th><th>Nv.</th><th>Evolución</th><th>Valor</th><th>DPS</th><th>DPS/oro</th><th>DPS vs armadura 50%</th><th>Alcance</th><th>Vida</th><th>Notas</th></tr></thead>
				<tbody>
					{#each shown as r}
						<tr class:first={r.level === 1}>
							<td>{r.level === 1 ? r.name : ''}</td><td class="num">{r.level}</td><td>{r.levelName}</td><td class="num">{r.value}</td>
							<td class="num">{r.dps || '—'}</td><td class="num">{r.dpsPerGold || '—'}</td><td class="num">{r.dpsVsArmor || '—'}</td>
							<td class="num">{r.range || '—'}</td><td class="num">{r.hp}</td><td class="note">{r.note}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<p class="hint">Simulaciones completas por nivel: <code>npx vitest run tests/balance-report.test.ts</code>.</p>
		</section>
	{:else}
		<section>
			<table>
				<thead><tr><th>Enemigo</th><th>Vida</th><th>Velocidad</th><th>Armadura</th><th>s / 20 casillas</th><th>Oro</th><th>Oro / vida</th><th>Prioridad</th></tr></thead>
				<tbody>
					{#each enemies as e}
						<tr><td>{e.name}</td><td class="num">{e.hp}</td><td class="num">{e.speed}</td><td class="num">{Math.round(e.armor * 100)}%</td><td class="num">{e.timeFor20}</td><td class="num">{e.reward}</td><td class="num">{e.goldPerHp}</td><td>{e.threat}</td></tr>
					{/each}
				</tbody>
			</table>
		</section>
	{/if}
</main>

<style>
	.tools {
		min-height: 100vh;
		background: #211e19;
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
		flex-wrap: wrap;
	}
	h1 {
		flex: 1;
		font-size: 1.4rem;
	}
	.tabs {
		display: flex;
		gap: 0.4rem;
	}
	section {
		padding: 1rem;
		max-width: 80rem;
		margin: 0 auto;
	}
	.row {
		margin-bottom: 1rem;
		background: var(--panel);
		border: 1px solid var(--edge);
		border-radius: 5px;
		padding: 0.6rem;
	}
	h3 {
		font-size: 1rem;
		color: var(--gold-light);
		margin-bottom: 0.4rem;
	}
	.strip {
		display: flex;
		gap: 0.8rem;
		align-items: flex-end;
		overflow-x: auto;
		background: #5f7d3a;
		padding: 0.6rem;
		border-radius: 4px;
	}
	.wrap {
		flex-wrap: wrap;
	}
	figure {
		margin: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
	}
	figcaption {
		font-size: 0.68rem;
		text-align: center;
		color: #f1e6c8;
		text-shadow: 0 1px 0 #000;
	}
	.frames {
		display: flex;
		gap: 4px;
		align-items: flex-end;
	}
	code {
		font-size: 0.65rem;
		opacity: 0.8;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.82rem;
	}
	th,
	td {
		padding: 0.25rem 0.45rem;
		border-bottom: 1px solid #3a332b;
		text-align: left;
	}
	th {
		position: sticky;
		top: 3.4rem;
		background: var(--panel-2);
		color: var(--gold-light);
	}
	tr.first td {
		border-top: 2px solid var(--edge);
	}
	.note {
		color: var(--ink-dim);
		font-size: 0.75rem;
	}
	.hint {
		color: var(--ink-dim);
		font-size: 0.85rem;
	}
	.filter {
		display: inline-flex;
		gap: 0.5rem;
		align-items: center;
		margin-bottom: 0.6rem;
	}
	select {
		background: var(--panel-2);
		color: var(--ink);
		border: 1px solid var(--edge);
		padding: 0.25rem;
	}
</style>
