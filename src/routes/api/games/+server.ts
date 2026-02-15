import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import * as XLSX from 'xlsx';
import { createGame, insertCluesBatch } from '$lib/server/db.js';
import type { Clue, ClueType, Round } from '$lib/types.js';
import crypto from 'crypto';

const VALID_TYPES: ClueType[] = ['TEXT', 'IMAGE', 'AUDIO', 'VIDEO'];
const ROUND1_VALUES = [200, 400, 600, 800, 1000];
const ROUND2_VALUES = [400, 800, 1200, 1600, 2000];

export const POST: RequestHandler = async ({ request }) => {
	const formData = await request.formData();
	const file = formData.get('file') as File | null;

	if (!file) {
		return json({ error: 'No file uploaded' }, { status: 400 });
	}

	const buffer = await file.arrayBuffer();
	const workbook = XLSX.read(buffer);
	const sheet = workbook.Sheets[workbook.SheetNames[0]];
	const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);

	if (rows.length === 0) {
		return json({ error: 'Spreadsheet is empty' }, { status: 400 });
	}

	const errors: string[] = [];
	const clues: Omit<Clue, 'id' | 'revealed'>[] = [];

	const gameId = crypto.randomBytes(4).toString('hex');

	// Group by round to validate
	const roundCategories: Record<string, Set<string>> = { '1': new Set(), '2': new Set(), 'final': new Set() };

	for (let i = 0; i < rows.length; i++) {
		const row = rows[i];
		const rowNum = i + 2; // 1-indexed + header row

		// Accept 'round' or 'd' as the round column
		const roundRaw = String(row['round'] ?? row['d'] ?? '').trim().toLowerCase();

		// Skip empty rows
		if (!roundRaw) continue;
		let round: Round;
		if (roundRaw === '1') round = 1;
		else if (roundRaw === '2') round = 2;
		else if (roundRaw === 'final') round = 'final';
		else {
			errors.push(`Row ${rowNum}: Invalid round "${row['round']}" (must be 1, 2, or final)`);
			continue;
		}

		const category = String(row['cat'] ?? '').trim();
		if (!category) {
			errors.push(`Row ${rowNum}: Missing category`);
			continue;
		}

		const valueRaw = Number(row['val'] ?? 0);
		const clueText = String(row['q'] ?? '').trim();
		const answer = String(row['a'] ?? '').trim();

		if (!clueText) {
			errors.push(`Row ${rowNum}: Missing clue text`);
			continue;
		}
		if (!answer) {
			errors.push(`Row ${rowNum}: Missing answer`);
			continue;
		}

		// Validate value based on round
		if (round === 1 && !ROUND1_VALUES.includes(valueRaw)) {
			errors.push(`Row ${rowNum}: Invalid value ${valueRaw} for round 1 (must be ${ROUND1_VALUES.join(', ')})`);
			continue;
		}
		if (round === 2 && !ROUND2_VALUES.includes(valueRaw)) {
			errors.push(`Row ${rowNum}: Invalid value ${valueRaw} for round 2 (must be ${ROUND2_VALUES.join(', ')})`);
			continue;
		}

		const ddRaw = String(row['dd'] ?? 'FALSE').trim().toUpperCase();
		const isDD = ddRaw === 'TRUE';

		const type = (String(row['type'] ?? 'TEXT').trim().toUpperCase()) as ClueType;
		if (!VALID_TYPES.includes(type)) {
			errors.push(`Row ${rowNum}: Invalid type "${row['type']}"`);
			continue;
		}

		const answerType = (String(row['answerType'] ?? 'TEXT').trim().toUpperCase()) as ClueType;
		if (!VALID_TYPES.includes(answerType)) {
			errors.push(`Row ${rowNum}: Invalid answerType "${row['answerType']}"`);
			continue;
		}

		roundCategories[String(round)].add(category);

		clues.push({
			game_id: gameId,
			round,
			category,
			value: round === 'final' ? 0 : valueRaw,
			clue_text: clueText,
			answer,
			is_daily_double: isDD,
			type,
			top_caption: String(row['topCaption'] ?? '').trim(),
			bottom_caption: String(row['bottomCaption'] ?? '').trim(),
			answer_type: answerType,
			answer_top_caption: String(row['answerTopCaption'] ?? '').trim(),
			answer_bottom_caption: String(row['answerBottomCaption'] ?? '').trim()
		});
	}

	// Validate category counts
	if (roundCategories['1'].size > 0 && roundCategories['1'].size !== 6) {
		errors.push(`Round 1 must have exactly 6 categories (found ${roundCategories['1'].size})`);
	}
	if (roundCategories['2'].size > 0 && roundCategories['2'].size !== 6) {
		errors.push(`Round 2 must have exactly 6 categories (found ${roundCategories['2'].size})`);
	}
	if (roundCategories['final'].size > 0 && roundCategories['final'].size !== 1) {
		errors.push(`Final round must have exactly 1 category (found ${roundCategories['final'].size})`);
	}

	if (errors.length > 0) {
		return json({ errors }, { status: 400 });
	}

	const hostSecret = crypto.randomBytes(8).toString('hex');
	createGame(gameId, hostSecret);
	insertCluesBatch(clues);

	return json({ gameId, hostSecret });
};
