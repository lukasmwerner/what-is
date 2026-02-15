import { io, type Socket } from 'socket.io-client';
import type { GameState, Team } from '$lib/types.js';

let socket: Socket | null = null;
let gameState = $state<GameState | null>(null);
let myTeam = $state<Team | null>(null);
let connected = $state(false);

export function getGameState() {
	return gameState;
}

export function getMyTeam() {
	return myTeam;
}

export function isConnected() {
	return connected;
}

export function connectToGame(gameId: string, options: { teamName?: string; isHost?: boolean }) {
	if (socket) {
		socket.disconnect();
	}

	socket = io({ transports: ['websocket', 'polling'] });

	socket.on('connect', () => {
		connected = true;
		socket!.emit('join-game', { gameId, ...options });
	});

	socket.on('disconnect', () => {
		connected = false;
	});

	socket.on('game-state', (state: GameState) => {
		gameState = state;
	});

	socket.on('team-joined', ({ team }: { team: Team }) => {
		myTeam = team;
	});

	socket.on('teams-updated', ({ teams }: { teams: Team[] }) => {
		if (gameState) {
			gameState = { ...gameState, teams };
		}
	});

	socket.on('error', ({ message }: { message: string }) => {
		console.error('Game error:', message);
	});
}

export function emitSelectClue(gameId: string, clueId: number) {
	socket?.emit('select-clue', { gameId, clueId });
}

export function emitEnableBuzzing(gameId: string) {
	socket?.emit('enable-buzzing', { gameId });
}

export function emitBuzz(gameId: string, teamId: string) {
	socket?.emit('buzz', { gameId, teamId });
}

export function emitAnswerCorrect(gameId: string) {
	socket?.emit('answer-correct', { gameId });
}

export function emitAnswerWrong(gameId: string) {
	socket?.emit('answer-wrong', { gameId });
}

export function emitSkipClue(gameId: string) {
	socket?.emit('skip-clue', { gameId });
}

export function emitDailyDoubleWager(gameId: string, teamId: string, wager: number) {
	socket?.emit('daily-double-wager', { gameId, teamId, wager });
}

export function emitFinalWagers(gameId: string, wagers: Record<string, number>) {
	socket?.emit('final-wagers', { gameId, wagers });
}

export function emitScoreFinal(gameId: string, results: Record<string, boolean>) {
	socket?.emit('score-final', { gameId, results });
}

export function emitNextRound(gameId: string) {
	socket?.emit('next-round', { gameId });
}

export function disconnect() {
	socket?.disconnect();
	socket = null;
	gameState = null;
	myTeam = null;
	connected = false;
}
