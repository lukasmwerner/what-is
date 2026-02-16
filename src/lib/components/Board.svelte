<script lang="ts">
	import type { BoardState } from '$lib/types.js';

	let { board, onSelectClue, hoveredClueId = null, onHoverClue }: {
		board: BoardState;
		onSelectClue: (clueId: number) => void;
		hoveredClueId?: number | null;
		onHoverClue?: (clueId: number | null) => void;
	} = $props();

	let values = $derived(
		board.round === 1
			? [200, 400, 600, 800, 1000]
			: board.round === 2
				? [400, 800, 1200, 1600, 2000]
				: []
	);
</script>

{#if board.round !== 'final'}
	<div class="bg-board rounded-lg p-2 sm:p-3 shadow-2xl shadow-black/50 border border-board-cell/30 h-full">
		<div class="grid gap-1.5 sm:gap-2 h-full" style="grid-template-columns: repeat({board.categories.length}, 1fr); grid-template-rows: auto repeat({values.length}, 1fr);">
			<!-- Category headers -->
			{#each board.categories as cat}
				<div class="bg-board-header border border-board-cell/20 p-2 sm:p-4 text-center flex items-center justify-center">
					<span class="font-display text-base sm:text-lg md:text-xl lg:text-2xl tracking-wider text-text-primary uppercase leading-tight">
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
							<div class="bg-board-empty border border-board-cell/10"></div>
						{:else}
							<button
								class="board-cell border text-center cursor-pointer flex items-center justify-center
									transition-all duration-200 active:scale-95
									{hoveredClueId === clue.id
										? 'bg-board-cell-hover border-gold-dim/30 scale-[1.02] cell-highlighted'
										: 'bg-board-cell hover:bg-board-cell-hover border-board-cell/30 hover:border-gold-dim/30'
									}"
								onclick={() => onSelectClue(clue.id)}
								onmouseenter={() => onHoverClue?.(clue.id)}
								onmouseleave={() => onHoverClue?.(null)}
							>
								<span class="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl tracking-wide text-gold-gradient">
									${value}
								</span>
							</button>
						{/if}
					{:else}
						<div class="bg-board-empty border border-board-cell/10"></div>
					{/if}
				{/each}
			{/each}
		</div>
	</div>
{/if}
