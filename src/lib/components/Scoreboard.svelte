<script lang="ts">
	import type { Team } from '$lib/types.js';

	let { teams }: { teams: Team[] } = $props();

	let sorted = $derived([...teams].sort((a, b) => b.score - a.score));
</script>

<div class="space-y-2">
	<h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wide">Scores</h2>
	{#each sorted as team}
		<div class="flex justify-between items-center bg-gray-800 rounded px-3 py-2">
			<span class="text-white font-medium truncate mr-2">{team.name}</span>
			<span class="font-bold tabular-nums {team.score < 0 ? 'text-red-400' : 'text-yellow-400'}">
				${team.score.toLocaleString()}
			</span>
		</div>
	{/each}
	{#if teams.length === 0}
		<p class="text-gray-500 text-sm">No teams yet</p>
	{/if}
</div>
