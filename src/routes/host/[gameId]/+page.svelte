<script lang="ts">
	import { page } from '$app/state';
	import { onMount, onDestroy } from 'svelte';
	import Board from '$lib/components/Board.svelte';
	import ClueDisplay from '$lib/components/ClueDisplay.svelte';
	import Scoreboard from '$lib/components/Scoreboard.svelte';
	import {
		connectToGame,
		disconnect,
		getGameState,
		emitSelectClue,
		emitEnableBuzzing,
		emitAnswerCorrect,
		emitAnswerWrong,
		emitSkipClue,
		emitDailyDoubleWager,
		emitFinalWagers,
		emitScoreFinal
	} from '$lib/stores/game.js';

	let gameId = $derived(page.params.gameId);
	let state = $derived(getGameState());
	let showAnswer = $state(false);

	// Daily double wager input
	let ddWagerTeamId = $state('');
	let ddWager = $state(0);

	// Final round wagers
	let finalWagers = $state<Record<string, number>>({});
	let finalResults = $state<Record<string, boolean>>({});

	onMount(() => {
		connectToGame(gameId, { isHost: true });
	});

	onDestroy(() => {
		disconnect();
	});

	function handleSelectClue(clueId: number) {
		showAnswer = false;
		emitSelectClue(gameId, clueId);
	}

	function handleEnableBuzzing() {
		emitEnableBuzzing(gameId);
	}

	function handleCorrect() {
		emitAnswerCorrect(gameId);
		showAnswer = false;
	}

	function handleWrong() {
		emitAnswerWrong(gameId);
	}

	function handleSkip() {
		emitSkipClue(gameId);
		showAnswer = false;
	}

	function handleDDWager() {
		if (ddWagerTeamId && ddWager > 0) {
			emitDailyDoubleWager(gameId, ddWagerTeamId, ddWager);
		}
	}

	function handleFinalWagers() {
		emitFinalWagers(gameId, finalWagers);
	}

	function handleScoreFinal() {
		emitScoreFinal(gameId, finalResults);
	}

	let playUrl = $derived(typeof window !== 'undefined' ? `${window.location.origin}/play/${gameId}` : '');
	let copied = $state(false);

	function copyUrl() {
		navigator.clipboard.writeText(playUrl);
		copied = true;
		setTimeout(() => copied = false, 2000);
	}
</script>

<div class="min-h-screen bg-gray-950 text-white">
	{#if !state}
		<div class="flex items-center justify-center min-h-screen">
			<p class="text-gray-400">Connecting to game...</p>
		</div>
	{:else}
		<div class="flex h-screen">
			<!-- Main content -->
			<div class="flex-1 flex flex-col overflow-hidden">
				<!-- Top bar -->
				<div class="bg-gray-900 border-b border-gray-800 px-4 py-2 flex items-center justify-between">
					<div class="flex items-center gap-4">
						<h1 class="text-yellow-400 font-bold text-lg">What Is...?</h1>
						<span class="text-gray-500 text-sm">Round {state.round === 'final' ? 'Final' : state.round}</span>
					</div>
					<div class="flex items-center gap-2">
						<span class="text-gray-400 text-xs truncate max-w-48">{playUrl}</span>
						<button onclick={copyUrl} class="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded">
							{copied ? 'Copied!' : 'Copy Link'}
						</button>
					</div>
				</div>

				<!-- Game area -->
				<div class="flex-1 overflow-auto p-4">
					{#if state.phase === 'board'}
						<Board board={state.board} onSelectClue={handleSelectClue} />

					{:else if state.phase === 'daily-double-wager'}
						<div class="flex flex-col items-center justify-center min-h-[60vh]">
							<h2 class="text-4xl font-bold text-yellow-400 mb-8">Daily Double!</h2>
							<div class="bg-gray-800 rounded-lg p-6 w-full max-w-md">
								<label class="block text-sm text-gray-400 mb-2">Team</label>
								<select bind:value={ddWagerTeamId} class="w-full bg-gray-700 text-white rounded px-3 py-2 mb-4">
									<option value="">Select team...</option>
									{#each state.teams as team}
										<option value={team.id}>{team.name} (${team.score.toLocaleString()})</option>
									{/each}
								</select>
								<label class="block text-sm text-gray-400 mb-2">Wager</label>
								<input type="number" bind:value={ddWager} min="0" class="w-full bg-gray-700 text-white rounded px-3 py-2 mb-4" />
								<button onclick={handleDDWager} class="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 rounded">
									Set Wager
								</button>
							</div>
						</div>

					{:else if state.phase === 'clue' || state.phase === 'buzzing' || state.phase === 'answer'}
						<div class="relative">
							{#if state.activeClue}
								<ClueDisplay clue={state.activeClue} {showAnswer} />
							{/if}

							<!-- Host controls overlay -->
							<div class="fixed bottom-0 left-0 right-64 bg-gray-900 border-t border-gray-800 p-4">
								<div class="flex items-center justify-center gap-3">
									{#if state.phase === 'clue'}
										<button onclick={handleEnableBuzzing} class="bg-green-600 hover:bg-green-500 px-4 py-2 rounded font-semibold">
											Enable Buzzing
										</button>
									{/if}

									{#if state.buzzedTeam}
										<span class="text-yellow-400 font-bold text-lg">{state.buzzedTeam.name} buzzed in!</span>
										<button onclick={handleCorrect} class="bg-green-600 hover:bg-green-500 px-4 py-2 rounded font-semibold">
											Correct
										</button>
										<button onclick={handleWrong} class="bg-red-600 hover:bg-red-500 px-4 py-2 rounded font-semibold">
											Wrong
										</button>
									{:else if state.phase === 'buzzing'}
										<span class="text-gray-400 animate-pulse">Waiting for buzz...</span>
									{/if}

									<button onclick={() => showAnswer = !showAnswer} class="bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded">
										{showAnswer ? 'Show Clue' : 'Show Answer'}
									</button>
									<button onclick={handleSkip} class="bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded">
										Skip
									</button>
								</div>
							</div>
						</div>

					{:else if state.phase === 'final-wager'}
						<div class="flex flex-col items-center justify-center min-h-[60vh]">
							<h2 class="text-3xl font-bold text-yellow-400 mb-2">Final Round</h2>
							{#if state.board.categories.length > 0}
								<p class="text-xl text-gray-300 mb-8">Category: {state.board.categories[0].name}</p>
							{/if}
							<div class="bg-gray-800 rounded-lg p-6 w-full max-w-md space-y-4">
								<h3 class="text-sm text-gray-400 uppercase tracking-wide">Team Wagers</h3>
								{#each state.teams as team}
									<div class="flex items-center gap-3">
										<span class="text-white flex-1">{team.name}</span>
										<input
											type="number"
											min="0"
											max={Math.max(team.score, 0)}
											value={finalWagers[team.id] || 0}
											oninput={(e) => finalWagers[team.id] = Number((e.target as HTMLInputElement).value)}
											class="bg-gray-700 text-white rounded px-3 py-1 w-28"
										/>
									</div>
								{/each}
								<button onclick={handleFinalWagers} class="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 rounded mt-4">
									Show Final Clue
								</button>
							</div>
						</div>

					{:else if state.phase === 'final-clue'}
						<div class="relative">
							{#if state.activeClue}
								<ClueDisplay clue={state.activeClue} {showAnswer} />
							{/if}
							<div class="fixed bottom-0 left-0 right-64 bg-gray-900 border-t border-gray-800 p-4">
								<div class="flex flex-col items-center gap-4">
									<div class="flex flex-wrap gap-3 justify-center">
										{#each state.teams as team}
											<label class="flex items-center gap-2 bg-gray-800 px-3 py-2 rounded cursor-pointer">
												<input
													type="checkbox"
													checked={finalResults[team.id] || false}
													onchange={(e) => finalResults[team.id] = (e.target as HTMLInputElement).checked}
												/>
												<span class="text-white">{team.name}</span>
											</label>
										{/each}
									</div>
									<div class="flex gap-3">
										<button onclick={() => showAnswer = !showAnswer} class="bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded">
											{showAnswer ? 'Show Clue' : 'Show Answer'}
										</button>
										<button onclick={handleScoreFinal} class="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-2 rounded">
											Score Final Round
										</button>
									</div>
								</div>
							</div>
						</div>

					{:else if state.phase === 'final-answer'}
						<div class="flex flex-col items-center justify-center min-h-[60vh]">
							<h2 class="text-4xl font-bold text-yellow-400 mb-8">Game Over!</h2>
							<div class="w-full max-w-md">
								<Scoreboard teams={state.teams} />
							</div>
						</div>
					{/if}
				</div>
			</div>

			<!-- Sidebar -->
			<div class="w-64 bg-gray-900 border-l border-gray-800 p-4 overflow-auto">
				<Scoreboard teams={state.teams} />
			</div>
		</div>
	{/if}
</div>
