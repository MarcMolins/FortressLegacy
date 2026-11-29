<script lang="ts" module>
	/** Iconos pixel art 8×8 (SVG nítido). Cada letra es un color de la paleta. */
	const COLORS: Record<string, string> = {
		k: '#1c1916',
		y: '#f4c25a',
		o: '#d6ac52',
		d: '#9c7a34',
		r: '#c24a3a',
		R: '#7e2a2c',
		w: '#f1e6c8',
		g: '#9d978a',
		G: '#6d695f',
		b: '#7fb3c6',
		B: '#43607f',
		v: '#79a04c',
		p: '#b37ad0',
		P: '#6e4a8a',
		n: '#7d5232'
	};

	const ICONS: Record<string, string[]> = {
		coin: ['..oooo..', '.oyyyyo.', 'oyyddyyo', 'oyydyyyo', 'oyyyydyo', 'oyyddyyo', '.oyyyyo.', '..oooo..'],
		heart: ['.rr..rr.', 'rwrrrrrr', 'rwrrrrrr', 'rrrrrrrR', '.rrrrrR.', '..rrrR..', '...rR...', '........'],
		skull: ['..wwww..', '.wwwwww.', 'wwkwwkww', 'wwkwwkww', 'wwwwwwww', '.ww..ww.', '.wkwkww.', '..wwww..'],
		flag: ['n.......', 'nrrrr...', 'nrrrrrr.', 'nrrrrR..', 'nRR.....', 'n.......', 'n.......', 'nn......'],
		pause: ['........', '.ww..ww.', '.ww..ww.', '.ww..ww.', '.ww..ww.', '.ww..ww.', '.ww..ww.', '........'],
		play: ['........', '.ww.....', '.wwww...', '.wwwwww.', '.wwwwww.', '.wwww...', '.ww.....', '........'],
		fast: ['........', 'w...w...', 'ww..ww..', 'www.www.', 'www.www.', 'ww..ww..', 'w...w...', '........'],
		restart: ['..wwww..', '.w....w.', 'w......w', 'w.....ww', 'w....www', '.w......', '..www...', '........'],
		menu: ['........', 'wwwwwwww', '........', 'wwwwwwww', '........', 'wwwwwwww', '........', '........'],
		close: ['w......w', '.w....w.', '..w..w..', '...ww...', '...ww...', '..w..w..', '.w....w.', 'w......w'],
		star: ['...yy...', '...yy...', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '.yyddyy.', '.yd..dy.', 'd......d'],
		starEmpty: ['...GG...', '...GG...', 'GGGGGGGG', '.G....G.', '..G..G..', '.G.GG.G.', '.GG..GG.', 'G......G'],
		lock: ['..gggg..', '.g....g.', '.g....g.', 'oooooooo', 'oyyddyyo', 'oyydyyyo', 'oyyyyyyo', 'dddddddd'],
		essence: ['...pp...', '..pwpp..', '.pwppPp.', 'pwpppPPp', '.pppPPp.', '..pPPp..', '...pp...', '........'],
		medal: ['.R....R.', '.RR..RR.', '..RRRR..', '..oooo..', '.oyyyyo.', '.oyddyo.', '.oyyyyo.', '..oooo..'],
		up: ['...vv...', '..vvvv..', '.vvvvvv.', 'vvvvvvvv', '..vvvv..', '..vvvv..', '..vvvv..', '........'],
		merge: ['o......o', 'oo....oo', '.oo..oo.', '..oyyo..', '...yy...', '...yy...', '..yyyy..', '...yy...'],
		target: ['..rrrr..', '.r....r.', 'r..rr..r', 'r.rwwr.r', 'r.rwwr.r', 'r..rr..r', '.r....r.', '..rrrr..'],
		sound: ['....w...', '...ww.w.', 'wwwww..w', 'wwwww.w.', 'wwwww.w.', 'wwwww..w', '...ww.w.', '....w...'],
		mute: ['....w...', '...ww...', 'wwwww.r.', 'wwwww..r', 'wwwwwr..', 'wwwww.r.', '...ww...', '....w...'],
		move: ['...w....', '..www...', '...w....', 'w..w..w.', 'wwwwwww.', 'w..w..w.', '...w....', '..www...'],
		sword: ['......ww', '.....www', '....www.', 'n..www..', '.nwww...', '..nw....', '.n.nn...', 'n.......'],
		shield: ['gggggggg', 'gbbbbbBg', 'gbbbbbBg', 'gbbbbbBg', '.gbbbBg.', '.gbbbBg.', '..gbBg..', '...gg...'],
		boot: ['..nnn...', '..nnn...', '..nnn...', '..nnnn..', '..nnnnn.', '.nnnnnnn', '.kkkkkkk', '........']
	};

	export type IconName = keyof typeof ICONS;
</script>

<script lang="ts">
	let { name, size = 16, title }: { name: IconName | string; size?: number; title?: string } = $props();
	const rows = $derived(ICONS[name] ?? ICONS.close);
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 8 8"
	shape-rendering="crispEdges"
	aria-hidden={title ? undefined : 'true'}
	role={title ? 'img' : undefined}
	aria-label={title}
	class="icon"
>
	{#each rows as row, y}
		{#each row.split('') as ch, x}
			{#if ch !== '.'}
				<rect {x} {y} width="1" height="1" fill={COLORS[ch]} />
			{/if}
		{/each}
	{/each}
</svg>

<style>
	.icon {
		display: inline-block;
		vertical-align: middle;
		flex: none;
	}
</style>
