<script lang="ts">
	import { page } from '$app/state';
	import { onDestroy } from 'svelte';
	import Buzzer from '$lib/components/Buzzer.svelte';
	import {
		connectToGame,
		disconnect,
		getGameState,
		getMyTeam,
		getEarlyBuzzed,
		emitBuzz
	} from '$lib/stores/game.svelte.js';

	let gameId = $derived(page.params.gameId);
	let state = $derived(getGameState());
	let myTeam = $derived(getMyTeam());

	let teamName = $state('');
	let joined = $state(false);

	function joinGame() {
		if (!teamName.trim()) return;
		connectToGame(gameId, { teamName: teamName.trim() });
		joined = true;
	}

	onDestroy(() => {
		disconnect();
	});

	let isBuzzingEnabled = $derived(state?.buzzingEnabled ?? false);
	let iBuzzed = $derived(state?.buzzedTeam?.id === myTeam?.id);
	let someoneBuzzed = $derived(state?.buzzedTeam != null);
	let didEarlyBuzz = $derived(getEarlyBuzzed());
	let myScore = $derived(
		myTeam ? (state?.teams.find(t => t.id === myTeam!.id)?.score ?? 0) : 0
	);

	// Am I locked out? Early buzzed + buzzing just opened + within 250ms window
	let isLockedOut = $state(false);
	let lockoutTimer: ReturnType<typeof setTimeout> | null = null;

	$effect(() => {
		if (isBuzzingEnabled && didEarlyBuzz && myTeam && state?.earlyBuzzTeams?.includes(myTeam.id)) {
			isLockedOut = true;
			lockoutTimer = setTimeout(() => {
				isLockedOut = false;
			}, 250);
		}
		if (!isBuzzingEnabled && !someoneBuzzed) {
			isLockedOut = false;
			if (lockoutTimer) clearTimeout(lockoutTimer);
		}
	});

	// Allow pressing buzzer during 'clue' phase (before buzzing opens) to detect early buzz
	let canEarlyBuzz = $derived(
		!!(state?.phase === 'clue' && !didEarlyBuzz && !isBuzzingEnabled && !someoneBuzzed)
	);

	function handleBuzz() {
		if (myTeam) {
			emitBuzz(myTeam.id);
		}
	}
</script>

<div class="noise min-h-screen bg-surface text-text-primary flex flex-col items-center justify-center p-6 relative overflow-hidden">
	<!-- Background glow -->
	<div class="absolute inset-0 pointer-events-none">
		{#if isBuzzingEnabled}
			<div class="absolute inset-0 bg-accent-red/3 transition-colors duration-500"></div>
		{:else if iBuzzed}
			<div class="absolute inset-0 bg-gold/3 transition-colors duration-500"></div>
		{/if}
	</div>

	{#if !joined}
		<!-- Join screen -->
		<div class="w-full max-w-sm relative z-10 fade-up">
			<div class="text-center mb-10">
				<h1 class="font-display text-5xl tracking-wider text-gold-gradient leading-none mb-2">WHAT IS...?</h1>
				<div class="w-16 h-px bg-gold-dim/40 mx-auto"></div>
			</div>
			<form onsubmit={(e) => { e.preventDefault(); joinGame(); }} class="space-y-5">
				<input
					type="text"
					bind:value={teamName}
					placeholder="Enter team name"
					class="w-full bg-surface-raised border border-border rounded-lg px-4 py-3.5 text-text-primary text-center font-serif text-lg
						focus:outline-none focus:border-gold-dim transition-colors placeholder:text-text-muted/50"
				/>
				<button
					type="submit"
					disabled={!teamName.trim()}
					class="w-full bg-gradient-to-r from-gold-dim to-gold hover:from-gold hover:to-gold-bright
						disabled:from-surface-overlay disabled:to-surface-raised disabled:text-text-muted disabled:cursor-not-allowed
						text-surface font-display text-xl tracking-wider py-3.5 rounded-lg transition-all"
				>
					Join Game
				</button>
			</form>
		</div>
	{:else if !state}
		<p class="shimmer font-serif text-xl">Connecting...</p>
	{:else}
		<!-- Game screen -->
		<div class="flex flex-col items-center gap-10 relative z-10">
			<!-- Score -->
			<div class="text-center fade-up">
				<p class="font-mono text-xs tracking-[0.2em] text-text-muted uppercase mb-1">{myTeam?.name}</p>
				<p class="font-display text-5xl tracking-wide tabular-nums {myScore < 0 ? 'text-accent-red' : 'text-gold-gradient'}">
					${myScore.toLocaleString()}
				</p>
			</div>

			<!-- Buzzer -->
			<Buzzer
				enabled={isBuzzingEnabled}
				buzzed={iBuzzed}
				lockedOut={isLockedOut}
				{canEarlyBuzz}
				onBuzz={handleBuzz}
			/>

			<!-- Status -->
			<div class="text-center h-8">
				{#if isLockedOut}
					<p class="font-display text-lg tracking-wider text-amber-400 fade-up">Locked out!</p>
				{:else if someoneBuzzed && !iBuzzed}
					<p class="font-serif text-base text-accent-red fade-up">{state.buzzedTeam?.name} buzzed in first</p>
				{:else if iBuzzed}
					<p class="font-display text-lg tracking-wider text-gold fade-up">You buzzed in!</p>
				{:else if isBuzzingEnabled}
					<p class="font-display text-lg tracking-wider text-accent-green animate-pulse">Buzz now!</p>
				{:else if didEarlyBuzz}
					<p class="font-serif text-sm text-amber-400 italic">Too early! You'll be locked out briefly.</p>
				{:else if state.phase === 'board'}
					<p class="font-serif text-sm text-text-muted italic">Waiting for the host to select a clue...</p>
				{:else}
					<p class="font-serif text-sm text-text-muted italic">Waiting...</p>
				{/if}
			</div>
		</div>
	{/if}
</div>
