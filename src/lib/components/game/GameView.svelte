<script lang="ts">
	import { onMount } from 'svelte';
	import { FAMILY_ORDER, getBuildingDef } from '$lib/data/buildings';
	import { audio } from '$lib/game/audio/sfx';
	import { GameLoop } from '$lib/game/engine/loop';
	import { GameSimulation } from '$lib/game/engine/simulation';
	import type { RewardSummary } from '$lib/game/progression/campaign';
	import { getEnemyDef, isBoss } from '$lib/data/enemies';
	import Banner, { type BannerData } from '../hud/Banner.svelte';
	import { modifiersFromSave } from '$lib/game/progression/upgrades';
	import { Renderer, type ViewState } from '$lib/game/rendering/renderer';
	import type { GameEvent, LevelDef, LevelResult, TargetMode } from '$lib/game/types';
	import { saveStore } from '$lib/stores/save.svelte';
	import Briefing from '../menus/Briefing.svelte';
	import PauseMenu from '../menus/PauseMenu.svelte';
	import Results from '../menus/Results.svelte';
	import BuildPanel from '../hud/BuildPanel.svelte';
	import Hint from '../hud/Hint.svelte';
	import InfoPanel from '../hud/InfoPanel.svelte';
	import TopBar from '../hud/TopBar.svelte';
	import WavePanel from '../hud/WavePanel.svelte';
import HeroCard from '../hud/HeroCard.svelte';
import BossBar from '../hud/BossBar.svelte';
import { getHeroDef } from '$lib/data/heroes';
import { heroLevel, isHeroUnlocked } from '$lib/game/progression/campaign';
	import { emptyHud, readBuildingInfo, readHud, wavePreview } from '../hud/hud';

	let {
		level,
		hasNext,
		onRestart,
		onExit,
		onNext
	}: { level: LevelDef; hasNext: boolean; onRestart: () => void; onExit: () => void; onNext: () => void } = $props();

	// ── Motor (no reactivo) ──
	// En pantallas verticales el mapa se traspone para aprovechar la altura.
	const portrait = typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.15;
	// Las mejoras permanentes se aplican en todos los niveles salvo el campo de pruebas (que es neutral).
	// svelte-ignore state_referenced_locally
	const sim = new GameSimulation(level, level.sandbox ? undefined : modifiersFromSave(saveStore.data), { transpose: portrait });
	let renderer: Renderer | null = null;
	let loop: GameLoop | null = null;
	let canvas: HTMLCanvasElement;
	let stage: HTMLDivElement;

	// ── Estado de interfaz (reactivo) ──
	let screen = $state<'briefing' | 'playing' | 'results'>('briefing');
	let paused = $state(false);
	let speed = $state(1);
	let placing = $state<string | null>(null);
	let selectedId = $state<number | null>(null);
	let mergeMode = $state(false);
	let hud = $state(emptyHud());
	let toast = $state<{ text: string; id: number } | null>(null);
	let result = $state<LevelResult | null>(null);
	let rewards = $state<RewardSummary | null>(null);
	let dismissedHints = $state<string[]>([]);
	let selectedSeen = $state(false);
	let heroSelected = $state(false);
	let aiming = $state(false);
	/** Héroe elegido en el informe (por defecto, el último usado si está desbloqueado). */
	let chosenHero = $state<string | null>(defaultHero());

	function defaultHero(): string | null {
		const pref = saveStore.data.selectedHero;
		if (pref && (level.sandbox || isHeroUnlocked(saveStore.data, pref))) return pref;
		return isHeroUnlocked(saveStore.data, 'aldric') ? 'aldric' : null;
	}

	const view: ViewState = { hover: null, selectedId: null, placing: null, drag: null, mergeMode: false, heroSelected: false, aim: null };
	let pointer: { id: number; sx: number; sy: number; tx: number; ty: number; buildingId: number | null; dragging: boolean } | null = null;

	const info = $derived.by(() => {
		void hud.rev;
		void hud.gold;
		void hud.phase;
		return readBuildingInfo(sim, selectedId);
	});
	const preview = $derived.by(() => {
		void hud.rev;
		const idx = hud.phase === 'wave' ? sim.wavesCleared + 1 : sim.wavesCleared;
		return wavePreview(sim, idx);
	});
	const bestStars = $derived(saveStore.data.levels[level.id]?.stars ?? 0);

	// ── Tutorial progresivo ──
	const hint = $derived.by((): { id: string; text: string } | null => {
		const steps = level.tutorial ?? [];
		if (screen !== 'playing') return null;
		const show = (id: string, text: string) => (dismissedHints.includes(id) ? null : { id, text });
		const archer = getBuildingDef('archer');
		if (level.intro && hud.phase === 'prep') {
			const intro = show('intro', level.intro);
			if (intro) return intro;
		}
		if (steps.includes('build') && hud.buildings === 0 && hud.merges === 0)
			return show('build', placing ? 'Toca una casilla de hierba junto al camino para construir. Los arqueros cubren el círculo de alcance.' : 'Elige la Torre de arqueros en el panel inferior y colócala junto al camino.');
		if (steps.includes('merge') && hud.merges === 0 && hud.phase === 'prep' && (hud.gold >= archer.baseCost || hud.buildings >= 2))
			return show('merge', hud.buildings >= 2 ? 'Arrastra una torre sobre otra igual del mismo nivel: se fusionarán en una de nivel superior.' : 'Construye una segunda Torre de arqueros: dos torres iguales pueden fusionarse.');
		if (steps.includes('hero') && hud.heroId && hud.phase === 'wave' && !heroSelected && hud.heroCd === 0)
			return show('hero', 'Toca a tu héroe (o pulsa H) y luego un punto del mapa para moverlo. Su habilidad especial está en la tarjeta de arriba a la izquierda (Q).');
		if (steps.includes('units') && hud.phase === 'prep')
			return show('units', 'Nuevo: las Barracas entrenan soldados que bloquean el camino. Colócalas cerca del camino; los caídos reaparecen.');
		if (steps.includes('economy') && hud.phase === 'prep')
			return show('economy', 'Las minas no defienden, pero producen oro al acabar cada oleada. Se amortizan en unas 4 oleadas: ¿te arriesgas?');
		if (steps.includes('startWave') && hud.phase === 'prep')
			return show('startWave', 'Cuando estés listo, pulsa «Iniciar oleada». Entre oleadas puedes seguir construyendo y fusionando.');
		if (steps.includes('targeting') && hud.phase === 'wave' && !selectedSeen)
			return show('targeting', 'Toca una torre para ver sus estadísticas, fusionarla o cambiar a qué enemigo apunta.');
		return null;
	});

	function dismissHint() {
		if (hint) dismissedHints = [...dismissedHints, hint.id];
	}

	// ── Ciclo ──
	function step(dt: number) {
		sim.update(dt);
	}

	function frame(realDt: number) {
		if (!renderer) return;
		const events = sim.drainEvents();
		if (events.length) onEvents(events);
		view.placing = placing;
		view.selectedId = selectedId;
		view.mergeMode = mergeMode;
		view.heroSelected = heroSelected;
		if (!aiming) view.aim = null;
		readHud(sim, hud);
		if (selectedId != null) {
			infoTimer -= realDt;
			if (infoTimer <= 0) {
				infoTimer = 0.25;
				hud.rev++;
			}
		}
		renderer.effects.options = saveStore.data.settings;
		renderer.render(view, realDt);
		updateMusic();
	}

	/** Música adaptativa: tema de la región (calma/combate), tema de jefe y silencio al terminar. */
	let musicKey = '';
	function updateMusic() {
		const over = sim.phase === 'victory' || sim.phase === 'defeat';
		const boss = sim.enemies.some((e) => e.alive && isBoss(e.defId));
		const theme = boss ? 'boss' : level.sandbox ? 'r1' : level.regionId;
		const intensity = sim.phase === 'wave' || boss ? 'battle' : 'calm';
		const key = over ? 'over' : `${theme}:${intensity}`;
		if (key === musicKey) return;
		musicKey = key;
		if (over) audio.music.stop();
		else audio.music.play(theme, intensity);
	}

	let banner = $state<BannerData | null>(null);
	let bannerSeq = 0;
	let bannerTimer: ReturnType<typeof setTimeout> | null = null;
	function showBanner(kind: BannerData['kind'], title: string, sub?: string) {
		banner = { id: ++bannerSeq, kind, title, sub };
		if (bannerTimer) clearTimeout(bannerTimer);
		bannerTimer = setTimeout(() => (banner = null), kind === 'boss' ? 3500 : 2500);
	}

	let infoTimer = 0;
	let overTimer: ReturnType<typeof setTimeout> | null = null;

	function onEvents(events: GameEvent[]) {
		renderer?.handleEvents(events);
		audio.handle(events);
		let structural = false;
		for (const e of events) {
			if (e.type === 'error') showToast(e.message);
			if (e.type === 'waveStart') {
				const last = e.wave === sim.totalWaves;
				showBanner(last ? 'final' : 'wave', last ? 'Última oleada' : `Oleada ${e.wave}`, last ? `${e.wave} de ${sim.totalWaves}` : `de ${sim.totalWaves}`);
			}
			if (e.type === 'bossSpawn') {
				const d = getEnemyDef(e.defId);
				showBanner('boss', d.name, d.boss?.title);
			}
			if (e.type === 'bossPhase') showBanner('phase', '¡El jefe se enfurece!', `Fase ${e.phase + 1}`);
			if (e.type === 'build' || e.type === 'merge' || e.type === 'upgrade' || e.type === 'sell' || e.type === 'death' || e.type === 'destroyed' || e.type === 'repair' || e.type === 'unitDeath' || e.type === 'structureHit') structural = true;
			if ((e.type === 'victory' || e.type === 'defeat') && !overTimer) {
				placing = null;
				mergeMode = false;
				overTimer = setTimeout(finish, e.type === 'victory' ? 900 : 1300);
			}
		}
		if (structural) hud.rev++;
		if (selectedId != null && !sim.buildings.has(selectedId)) selectedId = null;
	}

	function finish() {
		const r = sim.result();
		result = r;
		rewards = saveStore.recordResult(r);
		screen = 'results';
		loop?.stop();
	}

	let toastTimer: ReturnType<typeof setTimeout> | null = null;
	function showToast(text: string) {
		toast = { text, id: Date.now() };
		if (toastTimer) clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (toast = null), 1800);
	}

	// ── Entrada ──
	function tileFromEvent(e: PointerEvent) {
		const rect = canvas.getBoundingClientRect();
		const w = renderer!.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
		return { x: Math.floor(w.x), y: Math.floor(w.y) };
	}

	function onPointerDown(e: PointerEvent) {
		if (screen !== 'playing' || paused || !renderer) return;
		if (e.button === 2) {
			if (heroSelected && !aiming) {
				const w = worldFromEvent(e);
				sim.moveHero(w.x, w.y);
				return;
			}
			cancelAll();
			return;
		}
		const t = tileFromEvent(e);
		view.hover = t;
		const b = sim.buildingAt(t.x, t.y);
		pointer = { id: e.pointerId, sx: e.clientX, sy: e.clientY, tx: t.x, ty: t.y, buildingId: !placing && b ? b.id : null, dragging: false };
		canvas.setPointerCapture(e.pointerId);
	}

	function onPointerMove(e: PointerEvent) {
		if (!renderer) return;
		kbCursor = null;
		if (aiming) view.aim = worldFromEvent(e);
		const t = tileFromEvent(e);
		view.hover = sim.tileAt(t.x, t.y) ? t : null;
		if (!pointer || pointer.id !== e.pointerId) return;
		if (!pointer.dragging && pointer.buildingId != null && Math.hypot(e.clientX - pointer.sx, e.clientY - pointer.sy) > 8) {
			pointer.dragging = true;
			selectedId = pointer.buildingId;
			mergeMode = false;
		}
		if (pointer.dragging && pointer.buildingId != null) view.drag = { id: pointer.buildingId, x: t.x, y: t.y };
	}

	function onPointerUp(e: PointerEvent) {
		if (!pointer || pointer.id !== e.pointerId) return;
		const t = tileFromEvent(e);
		const p = pointer;
		pointer = null;
		view.drag = null;
		if (e.pointerType !== 'mouse') view.hover = null;
		if (p.dragging && p.buildingId != null) {
			dropBuilding(p.buildingId, t.x, t.y);
			return;
		}
		tap(t.x, t.y, worldFromEvent(e));
	}

	function dropBuilding(id: number, x: number, y: number) {
		const src = sim.buildings.get(id);
		if (!src || (src.tileX === x && src.tileY === y)) return;
		const target = sim.buildingAt(x, y);
		// Solo se puede soltar sobre una gemela para fusionar: las estructuras no se recolocan.
		if (target) {
			if (sim.merge(id, target.id).ok) selectedId = target.id;
		} else if (sim.tileAt(x, y)) showToast('Las estructuras no se pueden recolocar: arrástrala sobre una gemela para fusionar.');
	}

	function tap(x: number, y: number, w: { x: number; y: number }) {
		if (!sim.tileAt(x, y)) return;
		// Habilidad del héroe apuntada
		if (aiming) {
			if (sim.castAbility(w.x, w.y).ok) hud.rev++;
			aiming = false;
			return;
		}
		// Tocar al héroe lo selecciona
		const h = sim.hero;
		if (!placing && h && h.alive && Math.hypot(w.x - h.x, w.y - (h.y - 0.35)) < 0.6) {
			heroSelected = !heroSelected;
			selectedId = null;
			mergeMode = false;
			audio.play('click');
			return;
		}
		// Con el héroe seleccionado, tocar el suelo lo mueve
		if (heroSelected && !placing && !sim.buildingAt(x, y)) {
			sim.moveHero(w.x, w.y);
			return;
		}
		if (placing) {
			const existing = sim.buildingAt(x, y);
			if (existing) {
				placing = null;
				selectedId = existing.id;
				selectedSeen = true;
				return;
			}
			const res = sim.build(placing, x, y);
			if (res.ok && sim.gold < getBuildingDef(placing).baseCost) placing = null;
			return;
		}
		const b = sim.buildingAt(x, y);
		if (mergeMode && selectedId != null) {
			if (b && b.id !== selectedId) {
				if (sim.merge(selectedId, b.id).ok) selectedId = b.id;
			}
			mergeMode = false;
			return;
		}
		if (b) {
			heroSelected = false;
			selectedId = selectedId === b.id ? null : b.id;
			if (selectedId != null) selectedSeen = true;
			audio.play('click');
		} else {
			selectedId = null;
		}
	}

	function cancelAll() {
		placing = null;
		mergeMode = false;
		selectedId = null;
		heroSelected = false;
		aiming = false;
	}

	function worldFromEvent(e: PointerEvent) {
		const rect = canvas.getBoundingClientRect();
		return renderer!.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
	}

	function toggleHero() {
		if (!sim.hero) return;
		heroSelected = !heroSelected;
		if (heroSelected) {
			selectedId = null;
			placing = null;
			mergeMode = false;
		}
		audio.play('click');
	}

	function useAbility() {
		const h = sim.hero;
		if (!h) return;
		if (aiming) {
			aiming = false;
			return;
		}
		const def = getHeroDef(h.defId);
		if (def.active.targeted === 'self') {
			if (sim.castAbility(h.x, h.y).ok) hud.rev++;
			return;
		}
		if (h.abilityCooldown > 0 || !h.alive) {
			sim.castAbility(h.x, h.y); // muestra el motivo
			return;
		}
		aiming = true;
		placing = null;
		view.aim = { x: h.x + 1, y: h.y };
	}

	function selectBuild(id: string | null) {
		placing = id;
		selectedId = null;
		mergeMode = false;
		audio.play('click');
	}

	function startWave() {
		if (sim.startNextWave().ok) {
			hud.rev++;
		}
	}

	function togglePause() {
		if (screen !== 'playing') return;
		paused = !paused;
		if (loop) loop.paused = paused;
		audio.play('click');
	}

	function toggleSpeed() {
		speed = speed === 1 ? 2 : 1;
		if (loop) loop.speed = speed;
		audio.play('click');
	}

	/** Casilla señalada con el teclado (accesibilidad: se puede jugar sin ratón ni pantalla táctil). */
	let kbCursor: { x: number; y: number } | null = null;

	function onKey(e: KeyboardEvent) {
		if (screen !== 'playing') return;
		if (e.target instanceof HTMLInputElement) return;
		if (e.key === 'Escape') {
			if (placing || selectedId != null || mergeMode || heroSelected || aiming) cancelAll();
			else togglePause();
			return;
		}
		if (e.key === ' ') {
			e.preventDefault();
			togglePause();
			return;
		}
		if (paused) return;
		// Cursor de teclado: flechas para moverlo, E para actuar en la casilla (como un toque).
		if (e.key.startsWith('Arrow')) {
			e.preventDefault();
			const c = kbCursor ?? view.hover ?? { x: sim.castle.x, y: sim.castle.y };
			const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key] ?? [0, 0];
			kbCursor = { x: Math.max(0, Math.min(sim.width - 1, c.x + d[0])), y: Math.max(0, Math.min(sim.height - 1, c.y + d[1])) };
			view.hover = kbCursor;
			if (aiming) view.aim = { x: kbCursor.x + 0.5, y: kbCursor.y + 0.5 };
			return;
		}
		if ((e.key === 'e' || e.key === 'E') && kbCursor) {
			tap(kbCursor.x, kbCursor.y, { x: kbCursor.x + 0.5, y: kbCursor.y + 0.5 });
			return;
		}
		if (e.key === 'h' || e.key === 'H') toggleHero();
		else if (e.key === 'q' || e.key === 'Q') useAbility();
		else if (e.key === 'f' || e.key === 'F') toggleSpeed();
		else if (e.key === 'Enter') startWave();
		else if ((e.key === 'm' || e.key === 'M') && info?.partners) mergeMode = !mergeMode;
		else if (/^[1-9]$/.test(e.key)) {
			const ordered = FAMILY_ORDER.flatMap((f) => level.availableBuildings.filter((b) => getBuildingDef(b).family === f));
			const id = ordered[+e.key - 1];
			if (id) selectBuild(placing === id ? null : id);
		}
	}

	function setTarget(m: TargetMode) {
		if (selectedId != null) {
			sim.setTargetMode(selectedId, m);
			hud.rev++;
		}
	}

	function beginPlay() {
		const lv = chosenHero ? (level.sandbox ? Math.max(5, heroLevel(saveStore.data, chosenHero)) : heroLevel(saveStore.data, chosenHero)) : 1;
		sim.setHero(chosenHero ? { id: chosenHero, level: lv } : null);
		if (chosenHero && saveStore.data.selectedHero !== chosenHero) saveStore.selectHero(chosenHero);
		screen = 'playing';
		audio.unlock();
		audio.play('click');
	}

	onMount(() => {
		renderer = new Renderer(canvas, sim);
		const resize = () => {
			const r = stage.getBoundingClientRect();
			renderer!.resize(r.width, r.height, Math.min(2, window.devicePixelRatio || 1));
		};
		resize();
		const ro = new ResizeObserver(resize);
		ro.observe(stage);
		loop = new GameLoop(step, frame);
		loop.start();
		const onBlur = () => {
			if (screen === 'playing' && !paused) togglePause();
		};
		window.addEventListener('blur', onBlur);
		return () => {
			ro.disconnect();
			loop?.stop();
			window.removeEventListener('blur', onBlur);
			if (overTimer) clearTimeout(overTimer);
			if (toastTimer) clearTimeout(toastTimer);
			if (bannerTimer) clearTimeout(bannerTimer);
		};
	});
</script>

<svelte:window onkeydown={onKey} />

<div class="game">
	<TopBar {hud} levelLabel="{level.number}. {level.name}" {paused} {speed} onPause={togglePause} onSpeed={toggleSpeed} />

	<div class="stage" bind:this={stage}>
		<canvas
			bind:this={canvas}
			aria-label="Mapa de batalla de {level.name}. Con teclado: flechas para mover el cursor y E para actuar."
			class:placing={!!placing || aiming}
			onpointerdown={onPointerDown}
			onpointermove={onPointerMove}
			onpointerup={onPointerUp}
			onpointercancel={() => {
				pointer = null;
				view.drag = null;
			}}
			onpointerleave={(e) => {
				if (!pointer && e.pointerType === 'mouse') view.hover = null;
			}}
			oncontextmenu={(e) => e.preventDefault()}
		></canvas>

		{#if screen === 'playing'}
			{#if hud.boss}
				<BossBar boss={hud.boss} />
			{:else if hint}
				<Hint text={hint.text} onDismiss={dismissHint} />
			{/if}
			<div class="left-stack" class:covered={!!info}>
				<HeroCard {hud} selected={heroSelected} {aiming} onSelect={toggleHero} onAbility={useAbility} />
				<WavePanel {hud} {preview} onStart={startWave} />
			</div>
			{#if info}
				<InfoPanel
					{info}
					gold={hud.gold}
					{mergeMode}
					onMerge={() => (mergeMode = !mergeMode)}
					onUpgrade={() => selectedId != null && sim.upgrade(selectedId)}
					onSell={() => {
						if (selectedId != null) sim.sell(selectedId);
						selectedId = null;
					}}
					onTarget={setTarget}
					onRepair={() => selectedId != null && sim.repair(selectedId)}
					onClose={() => {
						selectedId = null;
						mergeMode = false;
					}}
				/>
			{/if}
			<Banner {banner} />
			{#if toast}
				{#key toast.id}<div class="toast" role="alert">{toast.text}</div>{/key}
			{/if}
		{/if}

		{#if screen === 'briefing'}
			<Briefing {level} {bestStars} hero={chosenHero} onHero={(id) => (chosenHero = id)} onStart={beginPlay} onBack={onExit} />
		{:else if screen === 'results' && result && rewards}
			<Results {level} {result} {rewards} {hasNext} onRetry={onRestart} onNext={onNext} onMap={onExit} />
		{:else if paused}
			<PauseMenu onResume={togglePause} {onRestart} {onExit} />
		{/if}
	</div>

	<BuildPanel available={level.availableBuildings} gold={hud.gold} {placing} onSelect={selectBuild} />
</div>

<style>
	.game {
		position: fixed;
		inset: 0;
		display: flex;
		flex-direction: column;
		background: #2b3324;
		touch-action: none;
		user-select: none;
	}
	.stage {
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		cursor: pointer;
		touch-action: none;
	}
	canvas.placing {
		cursor: crosshair;
	}
	.left-stack {
		position: absolute;
		left: 0.75rem;
		bottom: 0.75rem;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		z-index: 4;
		pointer-events: none;
	}
	.left-stack > :global(*) {
		pointer-events: auto;
	}
	@media (max-width: 720px), (max-height: 500px) {
		.left-stack {
			left: 0.4rem;
			bottom: 0.4rem;
			gap: 0.3rem;
		}
		.left-stack.covered {
			display: none;
		}
	}
	.toast {
		position: absolute;
		left: 50%;
		bottom: 5.5rem;
		transform: translateX(-50%);
		background: #4a1f1c;
		border: 2px solid #c8684f;
		border-radius: 4px;
		padding: 0.4rem 0.8rem;
		font-weight: 700;
		font-size: 0.9rem;
		z-index: 8;
		animation: toast 1.8s ease-out forwards;
		pointer-events: none;
		white-space: nowrap;
	}
	@keyframes toast {
		0% {
			transform: translate(-50%, 8px);
			opacity: 0;
		}
		10%,
		80% {
			transform: translate(-50%, 0);
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
</style>
