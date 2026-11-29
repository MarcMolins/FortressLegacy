<script lang="ts">
	import Icon from '../common/Icon.svelte';
	import type { HudState } from './hud';

	let {
		hud,
		levelLabel,
		paused,
		speed,
		onPause,
		onSpeed
	}: {
		hud: HudState;
		levelLabel: string;
		paused: boolean;
		speed: number;
		onPause: () => void;
		onSpeed: () => void;
	} = $props();

	let hpRatio = $derived(hud.hp / hud.maxHp);
	let goldFlash = $state(false);
	let lastGold = 0;
	$effect(() => {
		if (hud.gold > lastGold && lastGold !== 0) {
			goldFlash = true;
			setTimeout(() => (goldFlash = false), 220);
		}
		lastGold = hud.gold;
	});
</script>

<header class="topbar">
	<button class="btn icon ghost" onclick={onPause} aria-label="Menú de pausa" title="Menú (Esc)">
		<Icon name="menu" size={16} />
	</button>
	<div class="level">{levelLabel}</div>

	<div class="stat hp" class:danger={hpRatio <= 0.3} title="Vida de la fortaleza">
		<Icon name="heart" size={18} />
		<div class="bar"><div class="fill" style:width="{hpRatio * 100}%"></div></div>
		<span class="num">{hud.hp}/{hud.maxHp}</span>
	</div>

	<div class="stat gold" class:flash={goldFlash} title="Oro">
		<Icon name="coin" size={18} />
		<span class="num">{hud.gold}</span>
	</div>

	<div class="stat wave" title="Oleada">
		<Icon name="flag" size={18} />
		<span class="num">{hud.wave}/{hud.totalWaves}</span>
		{#if hud.phase === 'wave'}
			<span class="sub"><Icon name="skull" size={12} /> <span class="num">{hud.remaining}</span></span>
		{/if}
	</div>

	<div class="controls">
		<button class="btn icon" onclick={onPause} aria-label={paused ? 'Reanudar' : 'Pausar'} title="Pausa (Espacio)">
			<Icon name={paused ? 'play' : 'pause'} size={16} />
		</button>
		<button class="btn icon" class:active={speed === 2} onclick={onSpeed} aria-label="Velocidad x2" title="Velocidad (F)">
			<Icon name="fast" size={16} /><span class="speed num">x{speed}</span>
		</button>
	</div>
</header>

<style>
	.topbar {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.4rem 0.6rem;
		background: var(--panel);
		border-bottom: 2px solid var(--edge);
		box-shadow: 0 2px 0 rgba(0, 0, 0, 0.4);
		z-index: 5;
		min-height: 3.1rem;
	}
	.level {
		font-family: var(--title);
		font-weight: 700;
		color: var(--ink-dim);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		flex: 1 1 auto;
		min-width: 0;
	}
	.stat {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.25rem 0.6rem;
		background: var(--panel-2);
		border: 2px solid var(--edge);
		border-radius: 4px;
		font-weight: 800;
		font-size: 1.05rem;
		white-space: nowrap;
	}
	.bar {
		width: 4.5rem;
		height: 0.55rem;
		background: #1c1916;
		border: 1px solid #0e0c0a;
		border-radius: 2px;
		overflow: hidden;
	}
	.fill {
		height: 100%;
		background: #9ac24a;
		box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.25);
		transition: width 0.25s;
	}
	.danger .fill {
		background: var(--red);
	}
	.danger {
		animation: pulse 0.9s infinite;
	}
	.gold {
		color: var(--gold-light);
		transition: transform 0.1s;
	}
	.gold.flash {
		transform: scale(1.08);
	}
	.sub {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		font-size: 0.85rem;
		color: var(--ink-dim);
		margin-left: 0.2rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
	}
	.speed {
		font-size: 0.75rem;
		margin-left: 0.15rem;
	}
	.active {
		background: #7a5e26;
		border-color: var(--gold);
	}
	@keyframes pulse {
		50% {
			border-color: var(--red);
		}
	}
	@media (max-width: 720px), (max-height: 500px) {
		.topbar {
			gap: 0.35rem;
			padding: 0.3rem 0.4rem;
		}
		.level {
			display: none;
		}
		.bar {
			width: 2.6rem;
		}
		.stat {
			padding: 0.2rem 0.4rem;
			font-size: 0.9rem;
		}
		.sub {
			display: none;
		}
	}
	@media (max-width: 440px) {
		.bar {
			display: none;
		}
		.controls {
			gap: 0.25rem;
		}
		.speed {
			display: none;
		}
	}
</style>
