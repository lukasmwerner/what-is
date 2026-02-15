<script lang="ts">
	import type { Clue } from '$lib/types.js';

	let { clue, showAnswer = false, large = false }: { clue: Clue; showAnswer?: boolean; large?: boolean } = $props();

	let content = $derived(showAnswer ? clue.answer : clue.clue_text);
	let type = $derived(showAnswer ? clue.answer_type : clue.type);
	let topCaption = $derived(showAnswer ? clue.answer_top_caption : clue.top_caption);
	let bottomCaption = $derived(showAnswer ? clue.answer_bottom_caption : clue.bottom_caption);
</script>

<div class="clue-reveal flex flex-col items-center justify-center min-h-[60vh] p-8 sm:p-12 text-center relative">
	<!-- Decorative frame -->
	<div class="absolute inset-4 sm:inset-8 border border-gold-dim/15 rounded-lg pointer-events-none"></div>

	{#if topCaption}
		<p class="font-serif text-lg italic text-text-muted mb-6">{topCaption}</p>
	{/if}

	{#key `${clue.id}-${showAnswer}`}
		<div class="clue-reveal">
			{#if type === 'TEXT'}
				<p class="font-serif font-semibold leading-relaxed text-text-primary
					{large ? 'text-4xl sm:text-5xl md:text-6xl lg:text-7xl max-w-5xl' : 'text-2xl sm:text-4xl md:text-5xl max-w-3xl'}">
					{content}
				</p>
			{:else if type === 'IMAGE'}
				<img src={content} alt="Clue" class="max-w-full max-h-[50vh] rounded-lg shadow-2xl shadow-black/50" />
			{:else if type === 'AUDIO'}
				<audio controls src={content} class="w-full max-w-md">
					<track kind="captions" />
				</audio>
			{:else if type === 'VIDEO'}
				<!-- svelte-ignore a11y_media_has_caption -->
				<video controls src={content} class="max-w-full max-h-[50vh] rounded-lg shadow-2xl shadow-black/50"></video>
			{/if}
		</div>
	{/key}

	{#if bottomCaption}
		<p class="font-serif text-lg italic text-text-muted mt-6">{bottomCaption}</p>
	{/if}

	{#if showAnswer}
		<div class="absolute top-6 right-6 sm:top-10 sm:right-10">
			<span class="font-mono text-xs tracking-[0.2em] text-gold-dim uppercase">Answer</span>
		</div>
	{/if}
</div>
