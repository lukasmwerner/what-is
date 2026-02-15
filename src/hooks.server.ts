import { setupWebSocket } from '$lib/server/websocket.js';
import type { Handle } from '@sveltejs/kit';

let wsInitialized = false;

export const handle: Handle = async ({ event, resolve }) => {
	if (!wsInitialized) {
		// Access the underlying HTTP server from the global set by the Vite plugin
		const httpServer = (globalThis as any).__socketServer;
		if (httpServer) {
			setupWebSocket(httpServer);
			wsInitialized = true;
		}
	}
	return resolve(event);
};
