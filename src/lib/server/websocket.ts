import { Server as SocketIOServer } from 'socket.io';
import type { Server as HTTPServer } from 'http';
import {
	getOrCreateGameState,
	addTeam,
	selectClue,
	enableBuzzing,
	buzz,
	answerCorrect,
	answerWrong,
	skipClue,
	setDailyDoubleWager,
	setFinalWagers,
	showFinalClue,
	scoreFinalAnswers,
	advanceRound
} from './game.js';
import { getGame } from './db.js';

let io: SocketIOServer | null = null;

export function getIO(): SocketIOServer | null {
	return io;
}

export function setupWebSocket(server: HTTPServer): SocketIOServer {
	if (io) return io;

	io = new SocketIOServer(server, {
		cors: { origin: '*' }
	});

	io.on('connection', (socket) => {
		socket.on('join-game', ({ gameId, teamName, teamId, isHost }: { gameId: string; teamName?: string; teamId?: string; isHost?: boolean }) => {
			const game = getGame(gameId);
			if (!game) {
				socket.emit('error', { message: 'Game not found' });
				return;
			}

			socket.join(gameId);
			const state = getOrCreateGameState(gameId);

			if (isHost) {
				socket.data.isHost = true;
				socket.data.gameId = gameId;
				socket.emit('game-state', state);
			} else if (teamId) {
				// Reconnecting with existing team ID
				const existingTeam = state.teams.find(t => t.id === teamId);
				if (existingTeam) {
					socket.data.teamId = existingTeam.id;
					socket.data.gameId = gameId;
					socket.emit('team-joined', { team: existingTeam });
					socket.emit('game-state', state);
				} else {
					socket.emit('error', { message: 'Team not found' });
				}
			} else if (teamName) {
				const team = addTeam(gameId, teamName);
				socket.data.teamId = team.id;
				socket.data.gameId = gameId;
				socket.emit('team-joined', { team });
				socket.emit('game-state', state);
				// Notify all clients about the new team
				io!.to(gameId).emit('teams-updated', { teams: state.teams });
			}
		});

		socket.on('select-clue', ({ gameId, clueId }: { gameId: string; clueId: number }) => {
			const clue = selectClue(gameId, clueId);
			if (clue) {
				const state = getOrCreateGameState(gameId);
				io!.to(gameId).emit('game-state', state);
			}
		});

		socket.on('enable-buzzing', ({ gameId }: { gameId: string }) => {
			enableBuzzing(gameId);
			const state = getOrCreateGameState(gameId);
			io!.to(gameId).emit('game-state', state);
		});

		socket.on('buzz', ({ gameId, teamId }: { gameId: string; teamId: string }) => {
			const team = buzz(gameId, teamId);
			if (team) {
				const state = getOrCreateGameState(gameId);
				io!.to(gameId).emit('game-state', state);
			}
		});

		socket.on('answer-correct', ({ gameId }: { gameId: string }) => {
			answerCorrect(gameId);
			const state = getOrCreateGameState(gameId);
			io!.to(gameId).emit('game-state', state);
		});

		socket.on('answer-wrong', ({ gameId }: { gameId: string }) => {
			answerWrong(gameId);
			const state = getOrCreateGameState(gameId);
			io!.to(gameId).emit('game-state', state);
		});

		socket.on('skip-clue', ({ gameId }: { gameId: string }) => {
			skipClue(gameId);
			const state = getOrCreateGameState(gameId);
			io!.to(gameId).emit('game-state', state);
		});

		socket.on('daily-double-wager', ({ gameId, teamId, wager }: { gameId: string; teamId: string; wager: number }) => {
			setDailyDoubleWager(gameId, teamId, wager);
			const state = getOrCreateGameState(gameId);
			io!.to(gameId).emit('game-state', state);
		});

		socket.on('final-wagers', ({ gameId, wagers }: { gameId: string; wagers: Record<string, number> }) => {
			setFinalWagers(gameId, wagers);
			showFinalClue(gameId);
			const state = getOrCreateGameState(gameId);
			io!.to(gameId).emit('game-state', state);
		});

		socket.on('score-final', ({ gameId, results }: { gameId: string; results: Record<string, boolean> }) => {
			scoreFinalAnswers(gameId, results);
			const state = getOrCreateGameState(gameId);
			io!.to(gameId).emit('game-state', state);
		});

		socket.on('next-round', ({ gameId }: { gameId: string }) => {
			advanceRound(gameId);
			const state = getOrCreateGameState(gameId);
			io!.to(gameId).emit('game-state', state);
		});
	});

	return io;
}
