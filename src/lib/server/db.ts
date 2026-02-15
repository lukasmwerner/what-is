import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';
import type { Clue, Game, Team, Round } from '$lib/types.js';

let db: InstanceType<typeof Database>;

function getDb() {
	if (!db) {
		const dbDir = path.resolve('db');
		if (!existsSync(dbDir)) {
			mkdirSync(dbDir, { recursive: true });
		}
		const dbPath = path.resolve('db/what-is-game.db');
		db = new Database(dbPath);

		db.pragma('journal_mode = WAL');
		db.pragma('foreign_keys = ON');

		db.exec(`
			CREATE TABLE IF NOT EXISTS games (
				id TEXT PRIMARY KEY,
				host_secret TEXT NOT NULL DEFAULT '',
				created_at TEXT NOT NULL DEFAULT (datetime('now'))
			);

			CREATE TABLE IF NOT EXISTS clues (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
				round TEXT NOT NULL,
				category TEXT NOT NULL,
				value INTEGER NOT NULL DEFAULT 0,
				clue_text TEXT NOT NULL,
				answer TEXT NOT NULL,
				is_daily_double INTEGER NOT NULL DEFAULT 0,
				type TEXT NOT NULL DEFAULT 'TEXT',
				top_caption TEXT NOT NULL DEFAULT '',
				bottom_caption TEXT NOT NULL DEFAULT '',
				answer_type TEXT NOT NULL DEFAULT 'TEXT',
				answer_top_caption TEXT NOT NULL DEFAULT '',
				answer_bottom_caption TEXT NOT NULL DEFAULT '',
				revealed INTEGER NOT NULL DEFAULT 0
			);

			CREATE TABLE IF NOT EXISTS teams (
				id TEXT PRIMARY KEY,
				game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
				name TEXT NOT NULL,
				score INTEGER NOT NULL DEFAULT 0
			);
		`);

		// Migration: add host_secret column if missing (for existing databases)
		const cols = db.prepare("PRAGMA table_info(games)").all() as { name: string }[];
		if (!cols.some(c => c.name === 'host_secret')) {
			db.exec("ALTER TABLE games ADD COLUMN host_secret TEXT NOT NULL DEFAULT ''");
		}
	}
	return db;
}

export function createGame(id: string, hostSecret: string): Game {
	const stmt = getDb().prepare('INSERT INTO games (id, host_secret) VALUES (?, ?)');
	stmt.run(id, hostSecret);
	return getGame(id)!;
}

export function verifyHostSecret(gameId: string, secret: string): boolean {
	const game = getGame(gameId);
	return !!game && game.host_secret === secret;
}

export function deleteOldGames(maxAgeMs: number = 24 * 60 * 60 * 1000): string[] {
	const cutoff = new Date(Date.now() - maxAgeMs).toISOString().replace('T', ' ').slice(0, 19);
	const old = getDb().prepare('SELECT id FROM games WHERE created_at < ?').all(cutoff) as { id: string }[];
	const ids = old.map(r => r.id);
	if (ids.length > 0) {
		getDb().prepare('DELETE FROM games WHERE created_at < ?').run(cutoff);
	}
	return ids;
}

export function getGame(id: string): Game | undefined {
	return getDb().prepare('SELECT * FROM games WHERE id = ?').get(id) as Game | undefined;
}

export function insertClue(clue: Omit<Clue, 'id' | 'revealed'>): void {
	const stmt = getDb().prepare(`
		INSERT INTO clues (game_id, round, category, value, clue_text, answer, is_daily_double, type, top_caption, bottom_caption, answer_type, answer_top_caption, answer_bottom_caption)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`);
	stmt.run(
		clue.game_id,
		String(clue.round),
		clue.category,
		clue.value,
		clue.clue_text,
		clue.answer,
		clue.is_daily_double ? 1 : 0,
		clue.type,
		clue.top_caption,
		clue.bottom_caption,
		clue.answer_type,
		clue.answer_top_caption,
		clue.answer_bottom_caption
	);
}

export function insertCluesBatch(clues: Omit<Clue, 'id' | 'revealed'>[]): void {
	const insertMany = getDb().transaction((items: Omit<Clue, 'id' | 'revealed'>[]) => {
		for (const clue of items) {
			insertClue(clue);
		}
	});
	insertMany(clues);
}

export function getCluesByGameAndRound(gameId: string, round: Round): Clue[] {
	const rows = getDb().prepare('SELECT * FROM clues WHERE game_id = ? AND round = ? ORDER BY category, value').all(gameId, String(round)) as any[];
	return rows.map(row => ({
		...row,
		round: row.round === 'final' ? 'final' as const : Number(row.round) as 1 | 2,
		is_daily_double: Boolean(row.is_daily_double),
		revealed: Boolean(row.revealed)
	}));
}

export function getCluesByGame(gameId: string): Clue[] {
	const rows = getDb().prepare('SELECT * FROM clues WHERE game_id = ? ORDER BY round, category, value').all(gameId) as any[];
	return rows.map(row => ({
		...row,
		round: row.round === 'final' ? 'final' as const : Number(row.round) as 1 | 2,
		is_daily_double: Boolean(row.is_daily_double),
		revealed: Boolean(row.revealed)
	}));
}

export function markClueRevealed(clueId: number): void {
	getDb().prepare('UPDATE clues SET revealed = 1 WHERE id = ?').run(clueId);
}

export function addTeam(id: string, gameId: string, name: string): Team {
	getDb().prepare('INSERT INTO teams (id, game_id, name, score) VALUES (?, ?, ?, 0)').run(id, gameId, name);
	return { id, game_id: gameId, name, score: 0 };
}

export function getTeamsByGame(gameId: string): Team[] {
	return getDb().prepare('SELECT * FROM teams WHERE game_id = ?').all(gameId) as Team[];
}

export function updateTeamScore(teamId: string, score: number): void {
	getDb().prepare('UPDATE teams SET score = ? WHERE id = ?').run(score, teamId);
}

export default getDb;
