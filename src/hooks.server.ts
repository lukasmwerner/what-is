import { setupWebSocket } from '$lib/server/websocket.js';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	const g = globalThis as any;
	if (!g.__wsInitialized && g.__socketServer) {
		setupWebSocket(g.__socketServer);
		g.__wsInitialized = true;
	}
	return resolve(event);
};
