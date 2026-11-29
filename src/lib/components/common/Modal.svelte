<script lang="ts">
	import type { Snippet } from 'svelte';
	let { children, wide = false, label }: { children: Snippet; wide?: boolean; label: string } = $props();
</script>

<div class="backdrop">
	<div class="modal panel" class:wide role="dialog" aria-modal="true" aria-label={label}>
		{@render children()}
	</div>
</div>

<style>
	.backdrop {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: rgba(18, 14, 10, 0.62);
		z-index: 20;
		padding: 1rem;
		animation: fade 0.18s ease-out;
	}
	.modal {
		width: min(28rem, 100%);
		max-height: 100%;
		overflow-y: auto;
		padding: 1.1rem 1.2rem;
		animation: rise 0.22s ease-out;
		background:
			linear-gradient(rgba(255, 240, 200, 0.03), rgba(0, 0, 0, 0)),
			var(--panel);
	}
	.wide {
		width: min(40rem, 100%);
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@keyframes rise {
		from {
			transform: translateY(10px);
			opacity: 0;
		}
	}
</style>
