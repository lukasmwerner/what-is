<script lang="ts">
	import { page } from '$app/state';
	import { onMount, onDestroy } from 'svelte';
	import Buzzer from '$lib/components/Buzzer.svelte';
	import {
		connectToGame,
		disconnect,
		getGameState,
		getMyTeam,
		emitBuzz
	} from '$lib/stores/game.js';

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
	let myScore = $derived(
		myTeam ? (state?.teams.find(t => t.id === myTeam!.id)?.score ?? 0) : 0
	);

	function handleBuzz() {
		if (myTeam) {
			emitBuzz(gameId, myTeam.id);
		}
	}
</script>

<div class="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center p-4">
	{#if !joined}
		<!-- Join screen -->
		<div class="w-full max-w-sm">
			<h1 class="text-3xl font-bold text-yellow-400 text-center mb-8">What Is...?</h1>
			<form onsubmit={(e) => { e.preventDefault(); joinGame(); }} class="space-y-4">
				<input
					type="text"
					bind:value={teamName}
					placeholder="Enter team name"
					class="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white text-center text-lg focus:outline-none focus:border-yellow-400"
				/>
				<button
					type="submit"
					disabled={!teamName.trim()}
					class="w-full bg-yellow-500 hover:bg-yellow-400 disabled:bg-gray-700 disabled:text-gray-500 text-black font-bold py-3 rounded-lg text-lg transition-colors"
				>
					Join Game
				</button>
			</form>
		</div>
	{:else if !state}
		<p class="text-gray-400">Connecting...</p>
	{:else}
		<!-- Game screen -->
		<div class="flex flex-col items-center gap-8">
			<!-- Score -->
			<div class="text-center">
				<p class="text-gray-400 text-sm">{myTeam?.name}</p>
				<p class="text-3xl font-bold tabular-nums {myScore < 0 ? 'text-red-400' : 'text-yellow-400'}">
					${myScore.toLocaleString()}
				</p>
			</div>

			<!-- Buzzer -->
			<Buzzer
				enabled={isBuzzingEnabled}
				buzzed={iBuzzed}
				onBuzz={handleBuzz}
			/>

			<!-- Status -->
			<div class="text-center text-sm">
				{#if someoneBuzzed && !iBuzzed}
					<p class="text-red-400">{state.buzzedTeam?.name} buzzed in first</p>
				{:else if iBuzzed}
					<p class="text-yellow-400">You buzzed in!</p>
				{:else if isBuzzingEnabled}
					<p class="text-green-400 animate-pulse">Buzz now!</p>
				{:else if state.phase === 'board'}
					<p class="text-gray-500">Waiting for the host to select a clue...</p>
				{:else}
					<p class="text-gray-500">Waiting...</p>
				{/if}
			</div>
		</div>
	{/if}
</div>
