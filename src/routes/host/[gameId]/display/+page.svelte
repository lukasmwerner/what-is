<script lang="ts">
	import { page } from '$app/state';
	import { onMount, onDestroy } from 'svelte';
	import Board from '$lib/components/Board.svelte';
	import ClueDisplay from '$lib/components/ClueDisplay.svelte';
	import Scoreboard from '$lib/components/Scoreboard.svelte';
	import {
		connectToGame,
		disconnect,
		getGameState
	} from '$lib/stores/game.svelte.js';

	let gameId = $derived(page.params.gameId);
	let state = $derived(getGameState());

	onMount(() => {
		connectToGame(gameId, { isHost: true });
	});

	onDestroy(() => {
		disconnect();
	});
</script>

<div class="noise min-h-screen bg-board text-text-primary flex flex-col overflow-hidden">
	{#if !state}
		<div class="flex items-center justify-center min-h-screen">
			<p class="shimmer font-serif text-2xl">Connecting...</p>
		</div>
	{:else}
		<!-- Top bar with title and scores -->
		<div class="bg-surface-raised/80 border-b border-border px-6 py-3 flex items-center justify-between">
			<div class="flex items-center gap-4">
				<h1 class="font-display text-3xl tracking-wider text-gold-gradient">WHAT IS...?</h1>
				<div class="h-5 w-px bg-border"></div>
				<span class="font-mono text-sm tracking-[0.15em] text-text-muted uppercase">
					Round {state.round === 'final' ? 'Final' : state.round}
				</span>
			</div>
			<!-- Inline scores -->
			<div class="flex items-center gap-4">
				{#each [...state.teams].sort((a, b) => b.score - a.score) as team}
					<div class="flex items-center gap-2 bg-surface-overlay/50 border border-border rounded px-3 py-1.5">
						<span class="font-serif text-sm text-text-primary">{team.name}</span>
						<span class="font-mono text-sm font-semibold tabular-nums {team.score < 0 ? 'text-accent-red' : 'text-gold'}">
							${team.score.toLocaleString()}
						</span>
					</div>
				{/each}
			</div>
		</div>

		<!-- Main display area -->
		<div class="flex-1 flex items-center justify-center p-6 overflow-auto">
			{#if state.phase === 'board'}
				<div class="w-full max-w-7xl">
					<Board board={state.board} onSelectClue={() => {}} />
				</div>

			{:else if state.phase === 'daily-double-wager'}
				<div class="flex flex-col items-center justify-center fade-up">
					<div class="relative">
						<h2 class="font-display text-8xl tracking-wider text-gold-gradient">DAILY DOUBLE</h2>
						<div class="absolute -inset-6 border border-gold-dim/20 rounded-lg -z-10"></div>
					</div>
				</div>

			{:else if state.phase === 'clue' || state.phase === 'buzzing' || state.phase === 'answer'}
				<div class="w-full">
					{#if state.activeClue}
						<ClueDisplay clue={state.activeClue} showAnswer={false} />
					{/if}

					{#if state.buzzedTeam}
						<div class="fixed bottom-8 left-1/2 -translate-x-1/2 fade-up">
							<div class="bg-surface-raised/90 backdrop-blur-sm border border-gold-dim/30 rounded-lg px-8 py-3">
								<span class="font-display text-2xl tracking-wider text-gold">{state.buzzedTeam.name}</span>
							</div>
						</div>
					{:else if state.phase === 'buzzing'}
						<div class="fixed bottom-8 left-1/2 -translate-x-1/2">
							<div class="bg-surface-raised/90 backdrop-blur-sm border border-border rounded-lg px-8 py-3">
								<span class="shimmer font-serif text-lg">Buzzers open...</span>
							</div>
						</div>
					{/if}
				</div>

			{:else if state.phase === 'final-wager'}
				<div class="flex flex-col items-center justify-center fade-up">
					<h2 class="font-display text-7xl tracking-wider text-gold-gradient mb-4">FINAL ROUND</h2>
					{#if state.board.categories.length > 0}
						<p class="font-serif text-3xl italic text-text-muted">{state.board.categories[0].name}</p>
					{/if}
				</div>

			{:else if state.phase === 'final-clue'}
				<div class="w-full">
					{#if state.activeClue}
						<ClueDisplay clue={state.activeClue} showAnswer={false} />
					{/if}
				</div>

			{:else if state.phase === 'final-answer'}
				<div class="flex flex-col items-center justify-center fade-up">
					<h2 class="font-display text-8xl tracking-wider text-gold-gradient mb-12">GAME OVER</h2>
					<div class="w-full max-w-lg">
						<Scoreboard teams={state.teams} />
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>
