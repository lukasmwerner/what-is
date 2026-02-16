import { io, type Socket } from 'socket.io-client';
import type { GameState, Team } from '$lib/types.js';

let socket: Socket | null = null;
let gameState = $state<GameState | null>(null);
let myTeam = $state<Team | null>(null);
let connected = $state(false);
let earlyBuzzed = $state(false);
let hoveredClueId = $state<number | null>(null);

// Persist join info for reconnection
let _gameId: string | null = null;
let _options: { teamName?: string; teamId?: string; isHost?: boolean } = {};

export function getGameState() {
	return gameState;
}

export function getMyTeam() {
	return myTeam;
}

export function isConnected() {
	return connected;
}

export function getEarlyBuzzed() {
	return earlyBuzzed;
}

export function getHoveredClueId() {
	return hoveredClueId;
}

export function connectToGame(gameId: string, options: { teamName?: string; isHost?: boolean; hostSecret?: string }) {
	if (socket) {
		socket.disconnect();
	}

	_gameId = gameId;
	_options = { ...options };

	socket = io({ transports: ['websocket', 'polling'] });

	socket.on('connect', () => {
		connected = true;
		// On reconnect, send teamId if we already have one
		const joinPayload: Record<string, any> = { gameId: _gameId, ..._options };
		if (myTeam) {
			joinPayload.teamId = myTeam.id;
		}
		socket!.emit('join-game', joinPayload);
	});

	socket.on('disconnect', () => {
		connected = false;
	});

	socket.on('game-state', (state: GameState) => {
		// Reset early buzz flag when returning to board or new clue
		if (state.phase === 'board') {
			earlyBuzzed = false;
		}
		gameState = state;
	});

	socket.on('early-buzz', () => {
		earlyBuzzed = true;
	});

	socket.on('team-joined', ({ team }: { team: Team }) => {
		myTeam = team;
	});

	socket.on('teams-updated', ({ teams }: { teams: Team[] }) => {
		if (gameState) {
			gameState = { ...gameState, teams };
		}
	});

	socket.on('hover-clue', ({ clueId }: { clueId: number | null }) => {
		hoveredClueId = clueId;
	});

	socket.on('error', ({ message }: { message: string }) => {
		console.error('Game error:', message);
	});
}

export function emitSelectClue(clueId: number) {
	socket?.emit('select-clue', { clueId });
}

export function emitEnableBuzzing() {
	socket?.emit('enable-buzzing');
}

export function emitBuzz(teamId: string) {
	socket?.emit('buzz', { teamId });
}

export function emitAnswerCorrect() {
	socket?.emit('answer-correct');
}

export function emitAnswerWrong() {
	socket?.emit('answer-wrong');
}

export function emitSkipClue() {
	socket?.emit('skip-clue');
}

export function emitDismissBuzz() {
	socket?.emit('dismiss-buzz');
}

export function emitAdjustScore(teamId: string, newScore: number) {
	socket?.emit('adjust-score', { teamId, newScore });
}

export function emitHoverClue(clueId: number | null) {
	socket?.emit('hover-clue', { clueId });
}

export function emitDailyDoubleWager(teamId: string, wager: number) {
	socket?.emit('daily-double-wager', { teamId, wager });
}

export function emitFinalWagers(wagers: Record<string, number>) {
	socket?.emit('final-wagers', { wagers });
}

export function emitScoreFinal(results: Record<string, boolean>) {
	socket?.emit('score-final', { results });
}

export function emitNextRound() {
	socket?.emit('next-round');
}

export function disconnect() {
	socket?.disconnect();
	socket = null;
	gameState = null;
	myTeam = null;
	connected = false;
	_gameId = null;
	_options = {};
}
