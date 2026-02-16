import { Server as SocketIOServer } from 'socket.io';
import type { Server as HTTPServer } from 'http';
import {
	getOrCreateGameState,
	addTeam,
	selectClue,
	enableBuzzing,
	buzz,
	recordEarlyBuzz,
	dismissBuzz,
	adjustScore,
	answerCorrect,
	answerWrong,
	skipClue,
	setDailyDoubleWager,
	setFinalWagers,
	showFinalClue,
	scoreFinalAnswers,
	advanceRound
} from './game.js';
import { getGame, verifyHostSecret } from './db.js';

let io: SocketIOServer | null = null;

export function getIO(): SocketIOServer | null {
	return io;
}

export function setupWebSocket(server: HTTPServer): SocketIOServer {
	if (io) return io;

	// In production, server.js creates the socket.io instance ahead of time
	const existingIO = (globalThis as any).__socketIO;
	if (existingIO) {
		io = existingIO;
	} else {
		io = new SocketIOServer(server, {
			cors: { origin: '*' }
		});
	}

	io.on('connection', (socket) => {
		socket.on('join-game', ({ gameId, teamName, teamId, isHost, hostSecret }: { gameId: string; teamName?: string; teamId?: string; isHost?: boolean; hostSecret?: string }) => {
			const game = getGame(gameId);
			if (!game) {
				socket.emit('error', { message: 'Game not found' });
				return;
			}

			socket.join(gameId);
			const state = getOrCreateGameState(gameId);

			if (isHost) {
				if (!hostSecret || !verifyHostSecret(gameId, hostSecret)) {
					socket.emit('error', { message: 'Invalid host secret' });
					return;
				}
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

		// Helper: require host privileges using socket.data set during join
		function requireHost(callback: (gameId: string) => void) {
			if (!socket.data.isHost || !socket.data.gameId) {
				socket.emit('error', { message: 'Not authorized' });
				return;
			}
			callback(socket.data.gameId);
		}

		// Host-only events — use gameId from socket.data, not from client payload
		socket.on('select-clue', ({ clueId }: { clueId: number }) => {
			requireHost((gameId) => {
				const clue = selectClue(gameId, clueId);
				if (clue) {
					io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
				}
			});
		});

		socket.on('hover-clue', ({ clueId }: { clueId: number | null }) => {
			requireHost((gameId) => {
				socket.to(gameId).emit('hover-clue', { clueId });
			});
		});

		socket.on('enable-buzzing', () => {
			requireHost((gameId) => {
				enableBuzzing(gameId);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});

		// Player event — uses gameId from socket.data, teamId from payload
		socket.on('buzz', ({ teamId }: { teamId: string }) => {
			const gameId = socket.data.gameId;
			if (!gameId || !socket.data.teamId) return;
			// Only allow buzzing with your own team ID
			if (teamId !== socket.data.teamId) return;

			const state = getOrCreateGameState(gameId);
			// If buzzing isn't open yet but there's an active clue, record as early buzz
			if (!state.buzzingEnabled && state.activeClue && !state.buzzedTeam) {
				const recorded = recordEarlyBuzz(gameId, teamId);
				if (recorded) {
					socket.emit('early-buzz');
				}
				return;
			}

			const team = buzz(gameId, teamId);
			if (team) {
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			}
		});

		socket.on('answer-correct', () => {
			requireHost((gameId) => {
				answerCorrect(gameId);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});

		socket.on('answer-wrong', () => {
			requireHost((gameId) => {
				answerWrong(gameId);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});

		socket.on('skip-clue', () => {
			requireHost((gameId) => {
				skipClue(gameId);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});

		socket.on('dismiss-buzz', () => {
			requireHost((gameId) => {
				dismissBuzz(gameId);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});

		socket.on('adjust-score', ({ teamId, newScore }: { teamId: string; newScore: number }) => {
			requireHost((gameId) => {
				adjustScore(gameId, teamId, newScore);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});

		socket.on('daily-double-wager', ({ teamId, wager }: { teamId: string; wager: number }) => {
			requireHost((gameId) => {
				setDailyDoubleWager(gameId, teamId, wager);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});

		socket.on('final-wagers', ({ wagers }: { wagers: Record<string, number> }) => {
			requireHost((gameId) => {
				setFinalWagers(gameId, wagers);
				showFinalClue(gameId);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});

		socket.on('score-final', ({ results }: { results: Record<string, boolean> }) => {
			requireHost((gameId) => {
				scoreFinalAnswers(gameId, results);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});

		socket.on('next-round', () => {
			requireHost((gameId) => {
				advanceRound(gameId);
				io!.to(gameId).emit('game-state', getOrCreateGameState(gameId));
			});
		});
	});

	return io;
}
