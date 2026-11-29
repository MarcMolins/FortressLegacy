<script lang="ts">
	import Icon from './Icon.svelte';
	let { count, size = 16, total = 3 }: { count: number; size?: number; total?: number } = $props();
</script>

<span class="stars" role="img" aria-label="{count} de {total} estrellas">
	{#each Array(total) as _, i}
		<Icon name={i < count ? 'star' : 'starEmpty'} {size} />
	{/each}
</span>

<style>
	.stars {
		display: inline-flex;
		gap: 2px;
	}
</style>
