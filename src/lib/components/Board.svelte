<script lang="ts">
	import type { BoardState } from '$lib/types.js';

	let { board, onSelectClue }: { board: BoardState; onSelectClue: (clueId: number) => void } = $props();

	let values = $derived(
		board.round === 1
			? [200, 400, 600, 800, 1000]
			: board.round === 2
				? [400, 800, 1200, 1600, 2000]
				: []
	);
</script>

{#if board.round !== 'final'}
	<div class="grid gap-1" style="grid-template-columns: repeat({board.categories.length}, 1fr);">
		<!-- Category headers -->
		{#each board.categories as cat}
			<div class="bg-blue-800 p-2 text-center font-bold text-white text-xs sm:text-sm uppercase leading-tight min-h-[3rem] flex items-center justify-center">
				{cat.name}
			</div>
		{/each}

		<!-- Clue cells -->
		{#each values as value}
			{#each board.categories as cat}
				{@const clue = cat.clues.find(c => c.value === value)}
				{#if clue}
					{#if clue.revealed}
						<div class="bg-blue-950/50 p-2 min-h-[3rem]"></div>
					{:else}
						<button
							class="bg-blue-700 hover:bg-blue-600 p-2 text-center font-bold text-yellow-400 text-lg sm:text-2xl cursor-pointer min-h-[3rem] flex items-center justify-center transition-colors"
							onclick={() => onSelectClue(clue.id)}
						>
							${value}
						</button>
					{/if}
				{:else}
					<div class="bg-blue-950/50 p-2 min-h-[3rem]"></div>
				{/if}
			{/each}
		{/each}
	</div>
{/if}
