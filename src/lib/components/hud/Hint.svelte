<script lang="ts">
	import Icon from '../common/Icon.svelte';
	let { text, onDismiss }: { text: string; onDismiss: () => void } = $props();
</script>

{#key text}
	<div class="hint panel" role="status">
		<span class="mark">?</span>
		<p>{text}</p>
		<button class="btn icon ghost" onclick={onDismiss} aria-label="Ocultar consejo"><Icon name="close" size={10} /></button>
	</div>
{/key}

<style>
	.hint {
		position: absolute;
		top: 0.75rem;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.45rem 0.5rem 0.45rem 0.6rem;
		width: max-content;
		max-width: min(34rem, calc(100% - 1rem));
		z-index: 4;
		border-color: #9c7a34;
		animation: drop 0.3s ease-out;
	}
	@keyframes drop {
		from {
			transform: translate(-50%, -10px);
			opacity: 0;
		}
	}
	.mark {
		display: grid;
		place-items: center;
		flex: none;
		width: 1.6rem;
		height: 1.6rem;
		background: #7a5e26;
		border: 2px solid var(--gold);
		border-radius: 3px;
		font-family: var(--title);
		font-weight: 700;
	}
	p {
		margin: 0;
		font-size: 0.9rem;
		line-height: 1.35;
	}
	.btn {
		min-width: 1.7rem;
		min-height: 1.7rem;
		padding: 0.2rem;
	}
	@media (max-width: 720px), (max-height: 500px) {
		.hint {
			top: 0.4rem;
		}
		p {
			font-size: 0.8rem;
		}
	}
	/* Horizontal con poca altura: el consejo va a la derecha para no tapar al héroe. */
	@media (max-height: 500px) and (min-width: 600px) {
		.hint {
			left: auto;
			right: 0.5rem;
			transform: none;
			max-width: 46%;
		}
		@keyframes drop {
			from {
				opacity: 0;
			}
		}
	}
</style>
