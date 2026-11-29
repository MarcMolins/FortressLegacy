<script lang="ts">
	import { resolve } from '$app/paths';
	import { BRANCHES, describeUpgrade, formatUpgradeValue, getUpgrade, TOTAL_UPGRADE_ESSENCE, UPGRADES, type UpgradeNode } from '$lib/data/upgrades';
	import { canBuyUpgrade, spentOnUpgrades, upgradeRank } from '$lib/game/progression/upgrades';
	import { audio } from '$lib/game/audio/sfx';
	import Icon from '$lib/components/common/Icon.svelte';
	import { saveStore } from '$lib/stores/save.svelte';

	const save = $derived(saveStore.data);
	const spent = $derived(spentOnUpgrades(save));
	let confirmReset = $state(false);
	let message = $state('');

	const BRANCH_ICON = { fortress: 'shield', offense: 'sword', control: 'target', economy: 'coin', heroes: 'star' } as const;

	function buy(node: UpgradeNode) {
		if (saveStore.buyUpgrade(node.id)) {
			audio.play('merge');
			message = `${node.name} → rango ${upgradeRank(saveStore.data, node.id)}.`;
		}
	}

	function reset() {
		const r = saveStore.resetUpgrades();
		confirmReset = false;
		message = `Árbol reiniciado: recuperas ${r.essence} de esencia${r.medals ? ` y ${r.medals} medallas` : ''}.`;
	}

	function reqText(node: UpgradeNode) {
		if (!node.requires) return '';
		return `${getUpgrade(node.requires.id)!.name} ${node.requires.rank}`;
	}
</script>

<main class="page">
	<header>
		<a class="btn icon ghost" href={resolve('/')} aria-label="Menú principal"><Icon name="menu" size={16} /></a>
		<h1>Mejoras permanentes</h1>
		<span class="res" title="Esencia: se gana al completar niveles y conseguir estrellas"><Icon name="essence" size={16} /> <b class="num">{save.essence}</b></span>
		<span class="res" title="Medallas: se ganan con los objetivos secundarios"><Icon name="medal" size={16} /> <b class="num">{save.medals}</b></span>
	</header>

	<div class="intro">
		<p>
			Las mejoras se aplican en toda la campaña (no en el campo de pruebas). Costes fijos, sin azar. La campaña se puede completar sin ellas; ayudan a conseguir estrellas y objetivos.
			Completar los 100 niveles da esencia de sobra para el árbol entero ({TOTAL_UPGRADE_ESSENCE}).
		</p>
		<div class="resetbox">
			<span class="spent">Invertido: <b class="num">{spent.essence}</b> esencia{spent.medals ? ` · ${spent.medals} medallas` : ''}</span>
			{#if confirmReset}
				<button class="btn small primary" onclick={reset}>Sí, reiniciar</button>
				<button class="btn small ghost" onclick={() => (confirmReset = false)}>Cancelar</button>
			{:else}
				<button class="btn small" disabled={spent.essence === 0} onclick={() => (confirmReset = true)} title="Devuelve el 100% de lo invertido">
					<Icon name="restart" size={13} /> Reiniciar árbol (reembolso total)
				</button>
			{/if}
		</div>
		{#if message}<p class="msg" role="status">{message}</p>{/if}
	</div>

	<div class="branches">
		{#each BRANCHES as br}
			<section class="branch panel" style:--c={br.color}>
				<h2><Icon name={BRANCH_ICON[br.id]} size={16} /> {br.name}</h2>
				<p class="bdesc">{br.description}</p>
				<ol class="nodes">
					{#each UPGRADES.filter((u) => u.branch === br.id) as node}
						{@const rank = upgradeRank(save, node.id)}
						{@const check = canBuyUpgrade(save, node.id)}
						{@const locked = !!node.requires && upgradeRank(save, node.requires.id) < node.requires.rank}
						{@const maxed = rank >= node.maxRank}
						<li class="node" class:locked class:maxed class:elite={!!node.medals}>
							<div class="nhead">
								<span class="nname">{node.name}</span>
								{#if node.medals}<span class="tag">Élite</span>{/if}
							</div>
							<div class="pips" role="img" aria-label="Rango {rank} de {node.maxRank}">
								{#each Array(node.maxRank) as _, i}<span class="pip" class:on={i < rank}></span>{/each}
							</div>
							<p class="ndesc">
								{#if rank > 0}{describeUpgrade(node, rank)}{:else}{describeUpgrade(node, 1)}{/if}
							</p>
							{#if !maxed && rank > 0}
								<p class="next">Siguiente: {formatUpgradeValue(node, rank + 1)}</p>
							{/if}
							{#if maxed}
								<span class="done">Completada</span>
							{:else if locked}
								<span class="req"><Icon name="lock" size={11} /> Requiere {reqText(node)}</span>
							{:else}
								<button class="btn small buy" class:gold={check.ok} disabled={!check.ok} onclick={() => buy(node)} title={check.ok ? '' : check.reason}>
									<Icon name="essence" size={12} /> {node.cost[rank]}
									{#if node.medals}<Icon name="medal" size={12} /> {node.medals}{/if}
								</button>
							{/if}
						</li>
					{/each}
				</ol>
			</section>
		{/each}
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
	.intro {
		max-width: 72rem;
		margin: 0 auto;
		padding: 0.9rem 1rem 0;
		color: var(--ink-dim);
		font-size: 0.92rem;
	}
	.intro p {
		margin: 0 0 0.6rem;
	}
	.resetbox {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}
	.spent {
		margin-right: auto;
	}
	.msg {
		color: var(--gold-light);
		margin-top: 0.5rem !important;
	}
	.branches {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: 0.8rem;
		max-width: 72rem;
		margin: 0 auto;
		padding: 0.8rem 1rem 2rem;
	}
	.branch {
		padding: 0.8rem;
		border-top: 4px solid var(--c);
	}
	.branch h2 {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 1.15rem;
		color: var(--c);
	}
	.bdesc {
		margin: 0.2rem 0 0.7rem;
		font-size: 0.82rem;
		color: var(--ink-faint);
	}
	.nodes {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		position: relative;
	}
	.node {
		position: relative;
		background: var(--panel-2);
		border: 2px solid var(--edge);
		border-radius: 4px;
		padding: 0.55rem 0.6rem;
	}
	/* conector entre nodos de la rama */
	.node + .node::before {
		content: '';
		position: absolute;
		left: 50%;
		top: calc(-0.9rem - 2px);
		height: 0.9rem;
		border-left: 3px solid var(--edge);
	}
	.node.maxed {
		border-color: var(--c);
	}
	.node.locked {
		border-style: dashed;
		background: #2c2620;
	}
	.node.locked .nname,
	.node.locked .ndesc {
		color: var(--ink-dim);
	}
	.node.elite {
		background: linear-gradient(180deg, rgba(214, 172, 82, 0.12), transparent), var(--panel-2);
	}
	.nhead {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.4rem;
	}
	.nname {
		font-weight: 700;
	}
	.tag {
		font-size: 0.7rem;
		padding: 0.05rem 0.35rem;
		border: 1px solid var(--gold);
		color: var(--gold-light);
		border-radius: 3px;
	}
	.pips {
		display: flex;
		gap: 3px;
		margin: 0.35rem 0;
	}
	.pip {
		width: 14px;
		height: 6px;
		background: #1a1712;
		border: 1px solid var(--edge);
	}
	.pip.on {
		background: var(--c);
		border-color: var(--c);
	}
	.ndesc {
		margin: 0;
		font-size: 0.85rem;
		color: var(--ink-dim);
	}
	.next {
		margin: 0.2rem 0 0;
		font-size: 0.78rem;
		color: var(--ink-faint);
	}
	.done,
	.req {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		margin-top: 0.45rem;
		font-size: 0.8rem;
		color: var(--ink-faint);
	}
	.done {
		color: var(--c);
		font-weight: 700;
	}
	.buy {
		margin-top: 0.45rem;
		width: 100%;
	}
</style>
