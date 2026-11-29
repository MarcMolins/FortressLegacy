<script lang="ts">
	import { getHeroDef } from '$lib/data/heroes';
	import { sprites, spriteDataUrl } from '$lib/game/rendering/sprites/registry';
	import Icon from '../common/Icon.svelte';
	import type { HudState } from './hud';

	let {
		hud,
		selected,
		aiming,
		onSelect,
		onAbility
	}: { hud: HudState; selected: boolean; aiming: boolean; onSelect: () => void; onAbility: () => void } = $props();

	const def = $derived(hud.heroId ? getHeroDef(hud.heroId) : null);
	const portrait = $derived(def ? spriteDataUrl(`portrait:${def.id}`, sprites.heroPortrait(def.id, def.color), 3) : '');
	const cdRatio = $derived(def && hud.heroCd > 0 ? hud.heroCd / def.active.cooldown : 0);
</script>

{#if def}
	<aside class="hero panel" class:selected class:dead={!hud.heroAlive} aria-label="Héroe">
		<button class="portrait" onclick={onSelect} title="Seleccionar a {def.name} (H). Después toca el mapa para moverlo.">
			<img class="pixelated" src={portrait} alt={def.name} />
			<span class="lvl num">{hud.heroLevel}</span>
		</button>
		<div class="body">
			<div class="name">{def.name}</div>
			<div class="bar"><div class="fill" style:width="{(hud.heroHp / hud.heroMaxHp) * 100}%"></div></div>
			{#if !hud.heroAlive}<div class="respawn">Vuelve en <span class="num">{hud.heroRespawn}</span> s</div>{/if}
		</div>
		<button
			class="ability"
			class:ready={cdRatio === 0 && hud.heroAlive}
			class:aiming
			disabled={cdRatio > 0 || !hud.heroAlive}
			onclick={onAbility}
			title="{def.active.name} (Q): {def.active.description}"
		>
			<Icon name={def.active.targeted === 'self' ? 'shield' : 'target'} size={18} />
			<span class="aname">{def.active.name}</span>
			{#if cdRatio > 0}
				<span class="cd" style:height="{cdRatio * 100}%"></span>
				<span class="cdnum num">{Math.ceil(hud.heroCd)}</span>
			{/if}
			<kbd>Q</kbd>
		</button>
	</aside>
{/if}

<style>
	.hero {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.35rem 0.45rem;
		z-index: 4;
	}
	.hero.selected {
		border-color: var(--gold-light);
		box-shadow:
			0 0 0 2px rgba(244, 194, 90, 0.35),
			0 8px 24px rgba(0, 0, 0, 0.35);
	}
	.portrait {
		position: relative;
		padding: 0;
		border: none;
		background: none;
		cursor: pointer;
		line-height: 0;
	}
	.portrait img {
		width: 48px;
		height: 48px;
	}
	.dead .portrait img {
		filter: grayscale(1) brightness(0.6);
	}
	.lvl {
		position: absolute;
		bottom: -2px;
		right: -4px;
		background: #7a5e26;
		border: 1px solid var(--gold);
		border-radius: 3px;
		font-size: 0.7rem;
		font-weight: 800;
		line-height: 1;
		padding: 2px 4px;
	}
	.body {
		min-width: 5.5rem;
	}
	.name {
		font-family: var(--title);
		font-weight: 700;
		font-size: 0.95rem;
	}
	.bar {
		height: 0.45rem;
		background: #1c1916;
		border: 1px solid #0e0c0a;
		border-radius: 2px;
		overflow: hidden;
		margin-top: 0.2rem;
	}
	.fill {
		height: 100%;
		background: var(--gold-light);
		transition: width 0.2s;
	}
	.respawn {
		font-size: 0.72rem;
		color: #f0a080;
		margin-top: 0.15rem;
	}
	.ability {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.15rem;
		width: 4.6rem;
		height: 3.4rem;
		background: var(--panel-3);
		border: 2px solid var(--edge-light);
		border-radius: 5px;
		cursor: pointer;
		overflow: hidden;
		box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.35);
	}
	.ability.ready {
		border-color: var(--gold-light);
		animation: ready 1.4s infinite;
	}
	.ability.aiming {
		background: #7a3a20;
		border-color: #ffb070;
	}
	.ability:disabled {
		cursor: not-allowed;
	}
	@keyframes ready {
		50% {
			box-shadow:
				inset 0 -3px 0 rgba(0, 0, 0, 0.35),
				0 0 10px rgba(244, 194, 90, 0.6);
		}
	}
	.aname {
		font-size: 0.62rem;
		line-height: 1.05;
		text-align: center;
		font-weight: 700;
	}
	.cd {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(10, 8, 6, 0.65);
	}
	.cdnum {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		font-size: 1.2rem;
		font-weight: 800;
	}
	kbd {
		position: absolute;
		top: 1px;
		right: 3px;
		font-size: 0.55rem;
		opacity: 0.6;
	}
	@media (max-width: 720px), (max-height: 500px) {
		.hero {
			padding: 0.25rem;
			gap: 0.3rem;
		}
		.portrait img {
			width: 36px;
			height: 36px;
		}
		.body {
			min-width: 3.5rem;
		}
		.name {
			font-size: 0.8rem;
		}
		.ability {
			width: 3.6rem;
			height: 2.8rem;
		}
		kbd {
			display: none;
		}
	}
</style>
