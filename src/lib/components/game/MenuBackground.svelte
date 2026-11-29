<script lang="ts">
	import { onMount } from 'svelte';
	import { getLevel } from '$lib/data/levels';
	import { GameLoop } from '$lib/game/engine/loop';
	import { GameSimulation, NO_MODIFIERS } from '$lib/game/engine/simulation';
	import { Renderer } from '$lib/game/rendering/renderer';

	/**
	 * Fondo animado del menú: una partida real del nivel 1 jugándose sola
	 * (modo demostración), atenuada por detrás del título.
	 */
	let canvas: HTMLCanvasElement;
	let host: HTMLDivElement;

	onMount(() => {
		const level = getLevel('r1-l1')!;
		const portrait = window.innerHeight > window.innerWidth * 1.15;
		let sim = setup();
		let renderer = new Renderer(canvas, sim);
		const view = { hover: null, selectedId: null, placing: null, drag: null, mergeMode: false, heroSelected: false, aim: null };

		function setup() {
			const s = new GameSimulation(level, { ...NO_MODIFIERS, startGold: 400, fortressHp: 1000 }, { transpose: portrait });
			for (const [x, y] of [
				[2, 2],
				[4, 4],
				[6, 3],
				[9, 4],
				[10, 6],
				[8, 8],
				[12, 8]
			])
				s.build('archer', portrait ? y : x, portrait ? x : y);
			const [a, b] = [...s.buildings.values()];
			s.merge(a.id, b.id);
			s.startNextWave();
			s.drainEvents();
			return s;
		}

		const resize = () => {
			const r = host.getBoundingClientRect();
			renderer.resize(r.width, r.height, Math.min(2, window.devicePixelRatio || 1));
		};
		const loop = new GameLoop(
			(dt) => {
				sim.update(dt);
				if (sim.phase === 'between') sim.startNextWave();
				if (sim.isOver) {
					sim = setup();
					renderer = new Renderer(canvas, sim);
					resize();
				}
			},
			(dt) => {
				renderer.handleEvents(sim.drainEvents().filter((e) => e.type !== 'gold'));
				renderer.render(view, dt);
			}
		);
		resize();
		const ro = new ResizeObserver(resize);
		ro.observe(host);
		loop.start();
		return () => {
			loop.stop();
			ro.disconnect();
		};
	});
</script>

<div class="bg" bind:this={host} aria-hidden="true">
	<canvas bind:this={canvas}></canvas>
</div>

<style>
	.bg {
		position: fixed;
		inset: -4%;
		filter: saturate(0.85) brightness(0.62) blur(0.5px);
		pointer-events: none;
	}
	canvas {
		width: 100%;
		height: 100%;
		display: block;
	}
</style>
