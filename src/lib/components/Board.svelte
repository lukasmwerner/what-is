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
	<div class="bg-board rounded-lg p-1.5 sm:p-2 shadow-2xl shadow-black/50 border border-board-cell/30">
		<div class="grid gap-1 sm:gap-1.5" style="grid-template-columns: repeat({board.categories.length}, 1fr);">
			<!-- Category headers -->
			{#each board.categories as cat}
				<div class="bg-board-header border border-board-cell/20 p-2 sm:p-3 text-center min-h-[3.5rem] sm:min-h-[4rem] flex items-center justify-center">
					<span class="font-display text-sm sm:text-base md:text-lg tracking-wider text-text-primary uppercase leading-tight">
						{cat.name}
					</span>
				</div>
			{/each}

			<!-- Clue cells -->
			{#each values as value}
				{#each board.categories as cat}
					{@const clue = cat.clues.find(c => c.value === value)}
					{#if clue}
						{#if clue.revealed}
							<div class="bg-board-empty border border-board-cell/10 min-h-[3rem] sm:min-h-[3.5rem]"></div>
						{:else}
							<button
								class="board-cell bg-board-cell hover:bg-board-cell-hover border border-board-cell/30 hover:border-gold-dim/30
									text-center cursor-pointer min-h-[3rem] sm:min-h-[3.5rem] flex items-center justify-center
									transition-all duration-200 active:scale-95"
								onclick={() => onSelectClue(clue.id)}
							>
								<span class="font-display text-xl sm:text-2xl md:text-3xl tracking-wide text-gold-gradient">
									${value}
								</span>
							</button>
						{/if}
					{:else}
						<div class="bg-board-empty border border-board-cell/10 min-h-[3rem] sm:min-h-[3.5rem]"></div>
					{/if}
				{/each}
			{/each}
		</div>
	</div>
{/if}
