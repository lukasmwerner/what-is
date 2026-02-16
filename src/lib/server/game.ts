import type { Clue, Team, Round, GameState, BoardState, Category } from '$lib/types.js';
import { getCluesByGameAndRound, getTeamsByGame, markClueRevealed, updateTeamScore, addTeam as dbAddTeam, deleteOldGames } from './db.js';
import crypto from 'crypto';

const games = new Map<string, GameState>();
const gameLastActive = new Map<string, number>();

// Cleanup games older than 24 hours from DB, and evict inactive in-memory state after 2 hours
const CLEANUP_INTERVAL = 60 * 60 * 1000; // 1 hour
const MEMORY_EVICT_MS = 2 * 60 * 60 * 1000; // 2 hours
const DB_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

setInterval(() => {
	// Evict stale in-memory game states
	const now = Date.now();
	for (const [gameId, lastActive] of gameLastActive) {
		if (now - lastActive > MEMORY_EVICT_MS) {
			games.delete(gameId);
			gameLastActive.delete(gameId);
		}
	}
	// Delete old games from DB (cascades to clues and teams)
	deleteOldGames(DB_MAX_AGE_MS);
}, CLEANUP_INTERVAL);

export function getOrCreateGameState(gameId: string): GameState {
	let state = games.get(gameId);
	if (!state) {
		state = initGameState(gameId, 1);
		games.set(gameId, state);
	}
	gameLastActive.set(gameId, Date.now());
	return state;
}

export function getGameState(gameId: string): GameState | undefined {
	return games.get(gameId);
}

function initGameState(gameId: string, round: Round): GameState {
	const board = buildBoard(gameId, round);
	const teams = getTeamsByGame(gameId);
	return {
		gameId,
		round,
		board,
		teams,
		activeClue: null,
		buzzingEnabled: false,
		buzzedTeam: null,
		dailyDoubleWager: null,
		earlyBuzzTeams: [],
		buzzingOpenedAt: null,
		phase: 'board'
	};
}

function buildBoard(gameId: string, round: Round): BoardState {
	const clues = getCluesByGameAndRound(gameId, round);
	const categoryMap = new Map<string, Clue[]>();

	for (const clue of clues) {
		if (!categoryMap.has(clue.category)) {
			categoryMap.set(clue.category, []);
		}
		categoryMap.get(clue.category)!.push(clue);
	}

	const categories: Category[] = [];
	for (const [name, catClues] of categoryMap) {
		categories.push({ name, clues: catClues.sort((a, b) => a.value - b.value) });
	}

	return { round, categories };
}

export function addTeam(gameId: string, name: string): Team {
	const teamId = crypto.randomBytes(4).toString('hex');
	const team = dbAddTeam(teamId, gameId, name);
	const state = getOrCreateGameState(gameId);
	state.teams.push(team);
	return team;
}

export function selectClue(gameId: string, clueId: number): Clue | null {
	const state = getOrCreateGameState(gameId);
	for (const cat of state.board.categories) {
		for (const clue of cat.clues) {
			if (clue.id === clueId && !clue.revealed) {
				state.activeClue = clue;
				if (clue.is_daily_double) {
					state.phase = 'daily-double-wager';
				} else {
					state.phase = 'clue';
				}
				return clue;
			}
		}
	}
	return null;
}

export function enableBuzzing(gameId: string): void {
	const state = getOrCreateGameState(gameId);
	state.buzzingEnabled = true;
	state.buzzedTeam = null;
	state.buzzingOpenedAt = Date.now();
	state.phase = 'buzzing';
}

const LOCKOUT_MS = 250;

export function recordEarlyBuzz(gameId: string, teamId: string): boolean {
	const state = getOrCreateGameState(gameId);
	if (!state.activeClue || state.buzzingEnabled || state.buzzedTeam) return false;
	if (!state.earlyBuzzTeams.includes(teamId)) {
		state.earlyBuzzTeams.push(teamId);
	}
	return true;
}

export function buzz(gameId: string, teamId: string): Team | null {
	const state = getOrCreateGameState(gameId);
	if (!state.buzzingEnabled || state.buzzedTeam) return null;

	// Enforce lockout for early buzzers
	if (state.earlyBuzzTeams.includes(teamId) && state.buzzingOpenedAt) {
		if (Date.now() - state.buzzingOpenedAt < LOCKOUT_MS) {
			return null;
		}
	}

	const team = state.teams.find(t => t.id === teamId);
	if (!team) return null;

	state.buzzedTeam = team;
	state.buzzingEnabled = false;
	state.phase = 'answer';
	return team;
}

export function dismissBuzz(gameId: string): void {
	const state = getOrCreateGameState(gameId);
	if (!state.buzzedTeam || !state.activeClue) return;
	state.buzzedTeam = null;
	state.buzzingEnabled = true;
	state.buzzingOpenedAt = Date.now();
	state.phase = 'buzzing';
}

export function adjustScore(gameId: string, teamId: string, newScore: number): void {
	const state = getOrCreateGameState(gameId);
	const team = state.teams.find(t => t.id === teamId);
	if (!team) return;
	team.score = newScore;
	updateTeamScore(team.id, team.score);
}

export function answerCorrect(gameId: string): void {
	const state = getOrCreateGameState(gameId);
	if (!state.activeClue || !state.buzzedTeam) return;

	const value = state.dailyDoubleWager ?? state.activeClue.value;
	state.buzzedTeam.score += value;
	updateTeamScore(state.buzzedTeam.id, state.buzzedTeam.score);

	markClueRevealed(state.activeClue.id);
	state.activeClue.revealed = true;
	resetClueState(state);
	checkRoundComplete(state);
}

export function answerWrong(gameId: string): void {
	const state = getOrCreateGameState(gameId);
	if (!state.activeClue || !state.buzzedTeam) return;

	const value = state.dailyDoubleWager ?? state.activeClue.value;
	state.buzzedTeam.score -= value;
	updateTeamScore(state.buzzedTeam.id, state.buzzedTeam.score);

	if (state.activeClue.is_daily_double) {
		// Daily double: wrong answer ends the clue
		markClueRevealed(state.activeClue.id);
		state.activeClue.revealed = true;
		resetClueState(state);
		checkRoundComplete(state);
	} else {
		// Regular clue: open buzzing to remaining teams
		state.buzzedTeam = null;
		state.buzzingEnabled = true;
		state.phase = 'buzzing';
	}
}

export function skipClue(gameId: string): void {
	const state = getOrCreateGameState(gameId);
	if (!state.activeClue) return;

	markClueRevealed(state.activeClue.id);
	state.activeClue.revealed = true;
	resetClueState(state);
	checkRoundComplete(state);
}

export function setDailyDoubleWager(gameId: string, teamId: string, wager: number): void {
	const state = getOrCreateGameState(gameId);
	state.dailyDoubleWager = wager;
	state.buzzedTeam = state.teams.find(t => t.id === teamId) ?? null;
	state.phase = 'clue';
}

export function startFinalRound(gameId: string): void {
	const state = getOrCreateGameState(gameId);
	state.round = 'final';
	state.board = buildBoard(gameId, 'final');
	state.phase = 'final-wager';
	state.activeClue = null;
	state.buzzedTeam = null;
	state.buzzingEnabled = false;
	state.dailyDoubleWager = null;
}

export function setFinalWagers(gameId: string, wagers: Record<string, number>): void {
	const state = getOrCreateGameState(gameId);
	// Store wagers in a temporary field via the state
	(state as any)._finalWagers = wagers;
}

export function showFinalClue(gameId: string): void {
	const state = getOrCreateGameState(gameId);
	if (state.board.categories.length > 0 && state.board.categories[0].clues.length > 0) {
		state.activeClue = state.board.categories[0].clues[0];
	}
	state.phase = 'final-clue';
}

export function scoreFinalAnswers(gameId: string, results: Record<string, boolean>): void {
	const state = getOrCreateGameState(gameId);
	const wagers = (state as any)._finalWagers as Record<string, number> || {};

	for (const team of state.teams) {
		const wager = wagers[team.id] || 0;
		const correct = results[team.id] ?? false;
		team.score += correct ? wager : -wager;
		updateTeamScore(team.id, team.score);
	}

	if (state.activeClue) {
		markClueRevealed(state.activeClue.id);
		state.activeClue.revealed = true;
	}

	state.phase = 'final-answer';
}

export function advanceRound(gameId: string): void {
	const state = getOrCreateGameState(gameId);
	if (state.round === 1) {
		state.round = 2;
		state.board = buildBoard(gameId, 2);
		resetClueState(state);
	} else if (state.round === 2) {
		startFinalRound(gameId);
	}
}

function resetClueState(state: GameState): void {
	state.activeClue = null;
	state.buzzedTeam = null;
	state.buzzingEnabled = false;
	state.dailyDoubleWager = null;
	state.earlyBuzzTeams = [];
	state.buzzingOpenedAt = null;
	state.phase = 'board';
}

function checkRoundComplete(state: GameState): void {
	if (state.round === 'final') return;
	const allRevealed = state.board.categories.every(cat =>
		cat.clues.every(clue => clue.revealed)
	);
	if (allRevealed) {
		if (state.round === 1) {
			advanceRound(state.gameId);
		} else if (state.round === 2) {
			startFinalRound(state.gameId);
		}
	}
}
