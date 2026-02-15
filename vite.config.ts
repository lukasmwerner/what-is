import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

function webSocketPlugin(): Plugin {
	return {
		name: 'websocket-plugin',
		configureServer(server) {
			(globalThis as any).__socketServer = server.httpServer;
		}
	};
}

export default defineConfig({
	plugins: [tailwindcss(), webSocketPlugin(), sveltekit()]
});
