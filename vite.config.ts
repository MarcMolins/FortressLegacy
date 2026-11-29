import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({ pages: 'build', assets: 'build' }),
			// Router por hash: el build funciona en cualquier hosting estático o subruta sin reescrituras.
			router: { type: 'hash' },
			paths: { relative: true },
			alias: { $lib: 'src/lib' },
			appDir: 'app'
		})
	],
	test: { include: ['tests/**/*.test.ts'], environment: 'node' }
});
