<script lang="ts">
	import type { Team } from '$lib/types.js';

	let { teams }: { teams: Team[] } = $props();

	let sorted = $derived([...teams].sort((a, b) => b.score - a.score));
</script>

<div class="space-y-3">
	<div class="flex items-center gap-2">
		<div class="w-6 h-px bg-gold-dim/40"></div>
		<h2 class="font-display text-sm tracking-[0.25em] text-text-muted uppercase">Scores</h2>
		<div class="flex-1 h-px bg-gold-dim/20"></div>
	</div>

	{#each sorted as team, i}
		<div class="group flex justify-between items-center bg-surface-raised border border-border rounded px-3 py-2.5 transition-colors hover:border-gold-dim/20">
			<div class="flex items-center gap-2 min-w-0">
				<span class="font-mono text-xs text-text-muted w-4">{i + 1}</span>
				<span class="font-serif text-base text-text-primary truncate">{team.name}</span>
			</div>
			<span class="font-mono text-sm font-semibold tabular-nums ml-3 {team.score < 0 ? 'text-accent-red' : 'text-gold'}">
				${team.score.toLocaleString()}
			</span>
		</div>
	{/each}

	{#if teams.length === 0}
		<p class="font-serif text-sm text-text-muted italic text-center py-4">Waiting for teams...</p>
	{/if}
</div>
