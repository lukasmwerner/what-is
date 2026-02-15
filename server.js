import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { handler } from './build/handler.js';

const port = process.env.PORT || 3000;
const server = createServer(handler);

// Create socket.io instance and store on globalThis
// Game handlers are attached by hooks.server.ts on first request
const io = new SocketIOServer(server, { cors: { origin: '*' } });
globalThis.__socketIO = io;
globalThis.__socketServer = server;

server.listen(port, () => {
	console.log(`Server running on port ${port}`);
});
