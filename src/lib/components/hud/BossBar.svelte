<script lang="ts">
	import { getEnemyDef } from '$lib/data/enemies';
	import type { HudState } from './hud';

	let { boss }: { boss: NonNullable<HudState['boss']> } = $props();
	const def = $derived(getEnemyDef(boss.id));
</script>

<div class="bossbar panel" role="status" aria-label="Jefe">
	<div class="top">
		<span class="name">{def.name}</span>
		<span class="title">{def.boss?.title}</span>
		<span class="phases" aria-label="Fase {boss.phase} de {boss.phases}">
			{#each Array(boss.phases) as _, i}<span class="pip" class:on={i < boss.phase}></span>{/each}
		</span>
	</div>
	<div class="bar">
		<div class="fill" style:width="{(boss.hp / boss.maxHp) * 100}%"></div>
		{#each def.boss?.phases ?? [] as t}<span class="mark" style:left="{t * 100}%"></span>{/each}
	</div>
	{#if boss.shell > 0}
		<div class="shell"><div class="sfill" style:width="{(boss.shell / boss.shellMax) * 100}%"></div><span>Coraza</span></div>
	{/if}
	{#if boss.state}<div class="state">{boss.state}</div>{/if}
</div>

<style>
	.bossbar {
		position: absolute;
		top: 0.6rem;
		left: 50%;
		transform: translateX(-50%);
		width: min(30rem, calc(100% - 1rem));
		padding: 0.4rem 0.6rem 0.5rem;
		z-index: 5;
		border-color: #8c2f2a;
		animation: drop 0.4s ease-out;
	}
	@keyframes drop {
		from {
			transform: translate(-50%, -12px);
			opacity: 0;
		}
	}
	.top {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin-bottom: 0.25rem;
	}
	.name {
		font-family: var(--title);
		font-weight: 700;
		color: #ff9a7a;
		font-size: 1.05rem;
	}
	.title {
		flex: 1;
		font-size: 0.72rem;
		color: var(--ink-faint);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.phases {
		display: flex;
		gap: 3px;
	}
	.pip {
		width: 9px;
		height: 9px;
		transform: rotate(45deg);
		background: #1c1916;
		border: 1px solid #8c2f2a;
	}
	.pip.on {
		background: #e05038;
	}
	.bar {
		position: relative;
		height: 0.75rem;
		background: #1c1916;
		border: 1px solid #0e0c0a;
		border-radius: 2px;
		overflow: hidden;
	}
	.fill {
		height: 100%;
		background: linear-gradient(#e05038, #a23e30);
		transition: width 0.2s;
	}
	.mark {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 2px;
		background: rgba(255, 240, 200, 0.6);
	}
	.shell {
		position: relative;
		margin-top: 0.2rem;
		height: 0.45rem;
		background: #1c1916;
		border-radius: 2px;
		overflow: hidden;
	}
	.sfill {
		height: 100%;
		background: var(--steel, #b8c0c2);
	}
	.shell span {
		position: absolute;
		right: 4px;
		top: -3px;
		font-size: 0.6rem;
		color: #1c1916;
		font-weight: 800;
	}
	.state {
		margin-top: 0.2rem;
		font-size: 0.75rem;
		color: #f4e2a0;
		text-align: center;
		font-weight: 700;
	}
</style>
