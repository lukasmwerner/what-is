export type ClueType = 'TEXT' | 'IMAGE' | 'AUDIO' | 'VIDEO';
export type Round = 1 | 2 | 'final';

export interface Clue {
	id: number;
	game_id: string;
	round: Round;
	category: string;
	value: number;
	clue_text: string;
	answer: string;
	is_daily_double: boolean;
	type: ClueType;
	top_caption: string;
	bottom_caption: string;
	answer_type: ClueType;
	answer_top_caption: string;
	answer_bottom_caption: string;
	revealed: boolean;
}

export interface Team {
	id: string;
	game_id: string;
	name: string;
	score: number;
}

export interface Game {
	id: string;
	host_secret: string;
	created_at: string;
}

export interface Category {
	name: string;
	clues: Clue[];
}

export interface BoardState {
	round: Round;
	categories: Category[];
}

export interface GameState {
	gameId: string;
	round: Round;
	board: BoardState;
	teams: Team[];
	activeClue: Clue | null;
	buzzingEnabled: boolean;
	buzzedTeam: Team | null;
	dailyDoubleWager: number | null;
	earlyBuzzTeams: string[];
	buzzingOpenedAt: number | null;
	phase: 'board' | 'clue' | 'buzzing' | 'answer' | 'daily-double-wager' | 'final-wager' | 'final-clue' | 'final-answer';
}
