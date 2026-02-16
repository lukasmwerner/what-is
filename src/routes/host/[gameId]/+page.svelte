<script lang="ts">
	import { page } from '$app/state';
	import { onMount, onDestroy } from 'svelte';
	import Board from '$lib/components/Board.svelte';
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
		emitDismissBuzz,
		emitAdjustScore,
		emitHoverClue,
		emitDailyDoubleWager,
		emitFinalWagers,
		emitScoreFinal
	} from '$lib/stores/game.svelte.js';

	let gameId = $derived(page.params.gameId);
	let hostSecret = $derived(page.url.searchParams.get('secret') ?? '');
	let state = $derived(getGameState());

	// Daily double wager input
	let ddWagerTeamId = $state('');
	let ddWager = $state(0);

	// Final round wagers
	let finalWagers = $state<Record<string, number>>({});
	let finalResults = $state<Record<string, boolean>>({});

	onMount(() => {
		connectToGame(gameId, { isHost: true, hostSecret });
	});

	onDestroy(() => {
		disconnect();
	});

	function handleSelectClue(clueId: number) {
		emitSelectClue(clueId);
	}

	function handleEnableBuzzing() {
		emitEnableBuzzing();
	}

	function handleCorrect() {
		emitAnswerCorrect();
	}

	function handleWrong() {
		emitAnswerWrong();
	}

	function handleSkip() {
		emitSkipClue();
	}

	function handleDismissBuzz() {
		emitDismissBuzz();
	}

	// Score editing
	let editingTeamId = $state<string | null>(null);
	let editScore = $state(0);

	function startEditScore(teamId: string, currentScore: number) {
		editingTeamId = teamId;
		editScore = currentScore;
	}

	function saveScore() {
		if (editingTeamId !== null) {
			emitAdjustScore(editingTeamId, editScore);
			editingTeamId = null;
		}
	}

	function cancelEdit() {
		editingTeamId = null;
	}

	function handleDDWager() {
		if (ddWagerTeamId && ddWager > 0) {
			emitDailyDoubleWager(ddWagerTeamId, ddWager);
		}
	}

	function handleFinalWagers() {
		emitFinalWagers(finalWagers);
	}

	function handleScoreFinal() {
		emitScoreFinal(finalResults);
	}

	let playUrl = $derived(typeof window !== 'undefined' ? `${window.location.origin}/play/${gameId}` : '');
	let displayUrl = $derived(typeof window !== 'undefined' ? `${window.location.origin}/host/${gameId}/display?secret=${hostSecret}` : '');
	let copied = $state(false);

	function copyUrl() {
		navigator.clipboard.writeText(playUrl);
		copied = true;
		setTimeout(() => copied = false, 2000);
	}

	function openDisplay() {
		window.open(displayUrl, 'game-display', 'popup');
	}
</script>

<div class="noise min-h-screen bg-surface text-text-primary">
	{#if !state}
		<div class="flex items-center justify-center min-h-screen">
			<p class="shimmer font-serif text-xl">Connecting to game...</p>
		</div>
	{:else}
		<div class="flex h-screen">
			<!-- Main content -->
			<div class="flex-1 flex flex-col overflow-hidden">
				<!-- Top bar -->
				<div class="bg-surface-raised border-b border-border px-5 py-2.5 flex items-center justify-between">
					<div class="flex items-center gap-4">
						<h1 class="font-display text-2xl tracking-wider text-gold-gradient">WHAT IS...?</h1>
						<div class="h-4 w-px bg-border"></div>
						<span class="font-mono text-xs tracking-[0.15em] text-text-muted uppercase">
							Round {state.round === 'final' ? 'Final' : state.round}
						</span>
					</div>
					<div class="flex items-center gap-3">
						<button
							onclick={openDisplay}
							class="font-mono text-xs tracking-wide bg-board-cell/50 hover:bg-board-cell border border-border hover:border-gold-dim/30 px-3 py-1.5 rounded transition-all"
						>
							Open Display
						</button>
						<span class="font-mono text-xs text-text-muted truncate max-w-48 hidden sm:block">{playUrl}</span>
						<button
							onclick={copyUrl}
							class="font-mono text-xs tracking-wide bg-surface-overlay hover:bg-board-cell/50 border border-border hover:border-gold-dim/30 px-3 py-1.5 rounded transition-all"
						>
							{copied ? 'Copied!' : 'Copy Link'}
						</button>
					</div>
				</div>

				<!-- Game area -->
				<div class="flex-1 overflow-auto p-4 sm:p-6">
					{#if state.phase === 'board'}
						<div class="h-full">
							<Board board={state.board} onSelectClue={handleSelectClue} onHoverClue={emitHoverClue} />
						</div>

					{:else if state.phase === 'daily-double-wager'}
						<div class="flex flex-col items-center justify-center min-h-[60vh] fade-up">
							<div class="relative mb-10">
								<h2 class="font-display text-6xl sm:text-7xl tracking-wider text-gold-gradient">DAILY DOUBLE</h2>
								<div class="absolute -inset-4 border border-gold-dim/20 rounded-lg -z-10"></div>
							</div>
							<div class="bg-surface-raised border border-border rounded-lg p-6 w-full max-w-md">
								<label class="block font-mono text-xs tracking-wider text-text-muted uppercase mb-2">Team</label>
								<select bind:value={ddWagerTeamId} class="w-full bg-surface-overlay border border-border text-text-primary rounded px-3 py-2.5 mb-5 font-serif focus:outline-none focus:border-gold-dim">
									<option value="">Select team...</option>
									{#each state.teams as team}
										<option value={team.id}>{team.name} (${team.score.toLocaleString()})</option>
									{/each}
								</select>
								<label class="block font-mono text-xs tracking-wider text-text-muted uppercase mb-2">Wager</label>
								<input type="number" bind:value={ddWager} min="0"
									class="w-full bg-surface-overlay border border-border text-text-primary rounded px-3 py-2.5 mb-5 font-mono focus:outline-none focus:border-gold-dim" />
								<button onclick={handleDDWager}
									class="w-full bg-gradient-to-r from-gold-dim to-gold hover:from-gold hover:to-gold-bright text-surface font-display text-lg tracking-wider py-2.5 rounded transition-all">
									Set Wager
								</button>
							</div>
						</div>

					{:else if state.phase === 'clue' || state.phase === 'buzzing' || state.phase === 'answer'}
						<div class="max-w-3xl mx-auto space-y-6">
							{#if state.activeClue}
								<!-- Clue text (always visible to host) -->
								<div class="bg-surface-raised border border-border rounded-lg p-6">
									<div class="flex items-center gap-2 mb-3">
										<span class="font-mono text-xs tracking-[0.2em] text-text-muted uppercase">Clue</span>
										<span class="font-mono text-xs text-gold-dim">${state.activeClue.value}</span>
									</div>
									<p class="font-serif text-xl leading-relaxed text-text-primary">{state.activeClue.clue_text}</p>
								</div>

								<!-- Answer (always visible to host) -->
								<div class="bg-accent-green/5 border border-accent-green/20 rounded-lg p-6">
									<span class="font-mono text-xs tracking-[0.2em] text-accent-green uppercase mb-3 block">Answer</span>
									<p class="font-serif text-xl leading-relaxed text-accent-green">{state.activeClue.answer}</p>
								</div>
							{/if}

							<!-- Controls -->
							<div class="bg-surface-raised border border-border rounded-lg p-4">
								<div class="flex items-center justify-center gap-3 flex-wrap">
									{#if state.phase === 'clue'}
										<button onclick={handleEnableBuzzing}
											class="bg-accent-green/90 hover:bg-accent-green text-surface font-display text-sm tracking-wider px-5 py-2.5 rounded transition-all">
											Enable Buzzing
										</button>
									{/if}

									{#if state.buzzedTeam}
										<span class="font-display text-lg tracking-wide text-gold fade-up">{state.buzzedTeam.name} buzzed in!</span>
										<button onclick={handleCorrect}
											class="bg-accent-green/90 hover:bg-accent-green text-surface font-display text-sm tracking-wider px-5 py-2.5 rounded transition-all">
											Correct
										</button>
										<button onclick={handleWrong}
											class="bg-accent-red/90 hover:bg-accent-red text-white font-display text-sm tracking-wider px-5 py-2.5 rounded transition-all">
											Wrong
										</button>
										<button onclick={handleDismissBuzz}
											class="bg-surface-overlay hover:bg-board-cell/50 border border-border hover:border-gold-dim/30 font-mono text-xs tracking-wide px-4 py-2.5 rounded transition-all">
											Skip Player
										</button>
									{:else if state.phase === 'buzzing'}
										<span class="shimmer font-serif text-base">Waiting for buzz...</span>
										{#if state.earlyBuzzTeams.length > 0}
											<span class="font-mono text-xs text-amber-400">
												Locked out: {state.earlyBuzzTeams.length}
											</span>
										{/if}
									{/if}

									<div class="h-6 w-px bg-border mx-1"></div>

									<button onclick={handleSkip}
										class="bg-surface-overlay hover:bg-board-cell/50 border border-border hover:border-gold-dim/30 font-mono text-xs tracking-wide px-4 py-2.5 rounded transition-all">
										Skip
									</button>
								</div>
							</div>
						</div>

					{:else if state.phase === 'final-wager'}
						<div class="flex flex-col items-center justify-center min-h-[60vh] fade-up">
							<h2 class="font-display text-5xl sm:text-6xl tracking-wider text-gold-gradient mb-3">FINAL ROUND</h2>
							{#if state.board.categories.length > 0}
								<p class="font-serif text-xl italic text-text-muted mb-10">{state.board.categories[0].name}</p>
							{/if}
							<div class="bg-surface-raised border border-border rounded-lg p-6 w-full max-w-md space-y-4">
								<h3 class="font-mono text-xs tracking-[0.2em] text-text-muted uppercase">Team Wagers</h3>
								{#each state.teams as team}
									<div class="flex items-center gap-3">
										<span class="font-serif text-base text-text-primary flex-1">{team.name}</span>
										<input
											type="number"
											min="0"
											max={Math.max(team.score, 0)}
											value={finalWagers[team.id] || 0}
											oninput={(e) => finalWagers[team.id] = Number((e.target as HTMLInputElement).value)}
											class="bg-surface-overlay border border-border text-text-primary rounded px-3 py-1.5 w-28 font-mono text-sm focus:outline-none focus:border-gold-dim"
										/>
									</div>
								{/each}
								<button onclick={handleFinalWagers}
									class="w-full bg-gradient-to-r from-gold-dim to-gold hover:from-gold hover:to-gold-bright text-surface font-display text-lg tracking-wider py-2.5 rounded transition-all mt-2">
									Show Final Clue
								</button>
							</div>
						</div>

					{:else if state.phase === 'final-clue'}
						<div class="max-w-3xl mx-auto space-y-6">
							{#if state.activeClue}
								<div class="bg-surface-raised border border-border rounded-lg p-6">
									<span class="font-mono text-xs tracking-[0.2em] text-text-muted uppercase mb-3 block">Final Clue</span>
									<p class="font-serif text-xl leading-relaxed text-text-primary">{state.activeClue.clue_text}</p>
								</div>

								<div class="bg-accent-green/5 border border-accent-green/20 rounded-lg p-6">
									<span class="font-mono text-xs tracking-[0.2em] text-accent-green uppercase mb-3 block">Answer</span>
									<p class="font-serif text-xl leading-relaxed text-accent-green">{state.activeClue.answer}</p>
								</div>
							{/if}

							<div class="bg-surface-raised border border-border rounded-lg p-4">
								<div class="flex flex-col items-center gap-4">
									<div class="flex flex-wrap gap-3 justify-center">
										{#each state.teams as team}
											<label class="flex items-center gap-2 bg-surface-overlay border border-border px-3 py-2 rounded cursor-pointer hover:border-gold-dim/30 transition-colors">
												<input
													type="checkbox"
													checked={finalResults[team.id] || false}
													onchange={(e) => finalResults[team.id] = (e.target as HTMLInputElement).checked}
													class="accent-gold"
												/>
												<span class="font-serif text-sm text-text-primary">{team.name}</span>
											</label>
										{/each}
									</div>
									<button onclick={handleScoreFinal}
										class="bg-gradient-to-r from-gold-dim to-gold hover:from-gold hover:to-gold-bright text-surface font-display tracking-wider px-6 py-2.5 rounded transition-all">
										Score Final Round
									</button>
								</div>
							</div>
						</div>

					{:else if state.phase === 'final-answer'}
						<div class="flex flex-col items-center justify-center min-h-[60vh] fade-up">
							<h2 class="font-display text-6xl sm:text-7xl tracking-wider text-gold-gradient mb-10">GAME OVER</h2>
							<div class="w-full max-w-md">
								<Scoreboard teams={state.teams} />
							</div>
						</div>
					{/if}
				</div>
			</div>

			<!-- Sidebar -->
			<div class="w-64 bg-surface-raised border-l border-border p-4 overflow-auto flex flex-col gap-6">
				<!-- Editable scoreboard -->
				<div class="space-y-3">
					<div class="flex items-center gap-2">
						<div class="w-6 h-px bg-gold-dim/40"></div>
						<h2 class="font-display text-sm tracking-[0.25em] text-text-muted uppercase">Scores</h2>
						<div class="flex-1 h-px bg-gold-dim/20"></div>
					</div>

					{#each [...state.teams].sort((a, b) => b.score - a.score) as team, i}
						<div class="group bg-surface-raised border border-border rounded px-3 py-2 transition-colors hover:border-gold-dim/20">
							{#if editingTeamId === team.id}
								<div class="flex items-center gap-2 w-full">
									<span class="font-serif text-sm text-text-primary truncate flex-1">{team.name}</span>
									<input
										type="number"
										bind:value={editScore}
										onkeydown={(e) => { if (e.key === 'Enter') saveScore(); if (e.key === 'Escape') cancelEdit(); }}
										class="w-20 bg-surface-overlay border border-gold-dim/50 text-text-primary rounded px-2 py-1 font-mono text-xs text-right focus:outline-none"
									/>
									<button onclick={saveScore} class="text-accent-green text-xs font-mono">OK</button>
									<button onclick={cancelEdit} class="text-text-muted text-xs font-mono">X</button>
								</div>
							{:else}
								<div class="flex items-center justify-between">
									<div class="flex items-center gap-2 min-w-0">
										<span class="font-mono text-xs text-text-muted w-4">{i + 1}</span>
										<span class="font-serif text-sm text-text-primary truncate">{team.name}</span>
									</div>
									<button
										onclick={() => startEditScore(team.id, team.score)}
										class="font-mono text-sm font-semibold tabular-nums ml-3 {team.score < 0 ? 'text-accent-red' : 'text-gold'} hover:underline cursor-pointer"
										title="Click to edit score"
									>
										${team.score.toLocaleString()}
									</button>
								</div>
								<div class="flex items-center justify-end gap-1 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
									<button
										onclick={() => emitAdjustScore(team.id, team.score - (state?.activeClue?.value ?? 200))}
										class="bg-surface-overlay hover:bg-accent-red/20 border border-border hover:border-accent-red/30 text-text-muted hover:text-accent-red font-mono text-xs w-6 h-6 rounded flex items-center justify-center transition-all"
										title="Subtract {state?.activeClue?.value ?? 200}"
									>&minus;</button>
									<span class="font-mono text-[10px] text-text-muted tabular-nums px-1">{state?.activeClue?.value ?? 200}</span>
									<button
										onclick={() => emitAdjustScore(team.id, team.score + (state?.activeClue?.value ?? 200))}
										class="bg-surface-overlay hover:bg-accent-green/20 border border-border hover:border-accent-green/30 text-text-muted hover:text-accent-green font-mono text-xs w-6 h-6 rounded flex items-center justify-center transition-all"
										title="Add {state?.activeClue?.value ?? 200}"
									>+</button>
								</div>
							{/if}
						</div>
					{/each}

					{#if state.teams.length === 0}
						<p class="font-serif text-sm text-text-muted italic text-center py-4">Waiting for teams...</p>
					{/if}
				</div>
				<div class="mt-auto pt-4 border-t border-border">
					<p class="font-mono text-xs text-text-muted text-center">Game {gameId}</p>
				</div>
			</div>
		</div>
	{/if}
</div>
