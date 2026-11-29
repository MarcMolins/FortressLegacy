<script lang="ts">
	/** Rótulo central animado: inicio de oleada, aparición de jefe, cambio de fase. */
	export interface BannerData {
		id: number;
		kind: 'wave' | 'boss' | 'phase' | 'final';
		title: string;
		sub?: string;
	}
	let { banner }: { banner: BannerData | null } = $props();
</script>

{#if banner}
	{#key banner.id}
		<div class="banner {banner.kind}" role="status" aria-live="polite">
			<div class="ribbon">
				<span class="title">{banner.title}</span>
				{#if banner.sub}<span class="sub">{banner.sub}</span>{/if}
			</div>
		</div>
	{/key}
{/if}

<style>
	.banner {
		position: absolute;
		left: 0;
		right: 0;
		top: 26%;
		display: flex;
		justify-content: center;
		pointer-events: none;
		z-index: 6;
		animation: life 2.4s ease-in-out forwards;
	}
	.boss {
		animation-duration: 3.4s;
	}
	.ribbon {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.5rem 3.2rem 0.6rem;
		background: linear-gradient(90deg, transparent, rgba(30, 22, 14, 0.88) 18%, rgba(30, 22, 14, 0.88) 82%, transparent);
		border-top: 2px solid rgba(214, 172, 82, 0.7);
		border-bottom: 2px solid rgba(214, 172, 82, 0.7);
		animation: sweep 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.2);
	}
	.boss .ribbon {
		border-color: rgba(200, 60, 50, 0.9);
		background: linear-gradient(90deg, transparent, rgba(50, 14, 12, 0.92) 18%, rgba(50, 14, 12, 0.92) 82%, transparent);
		padding: 0.7rem 4rem 0.8rem;
	}
	.title {
		font-family: var(--title);
		font-weight: 700;
		font-size: clamp(1.5rem, 4.5vw, 2.4rem);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--gold-light);
		text-shadow:
			0 3px 0 #2a1d0c,
			0 0 18px rgba(244, 194, 90, 0.35);
	}
	.boss .title {
		color: #ff8f72;
		font-size: clamp(1.8rem, 6vw, 3rem);
		text-shadow:
			0 3px 0 #2a0c08,
			0 0 22px rgba(255, 90, 60, 0.5);
	}
	.final .title {
		color: #ffb36b;
	}
	.sub {
		font-size: 0.95rem;
		color: var(--ink-dim);
		letter-spacing: 0.04em;
	}
	@keyframes sweep {
		from {
			transform: scaleX(0.2);
			opacity: 0;
		}
	}
	@keyframes life {
		0% {
			opacity: 0;
			transform: translateY(-10px);
		}
		10%,
		80% {
			opacity: 1;
			transform: none;
		}
		100% {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.ribbon {
			animation: none;
		}
	}
</style>
