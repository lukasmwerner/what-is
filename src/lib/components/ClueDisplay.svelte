<script lang="ts">
	import type { Clue } from '$lib/types.js';

	let { clue, showAnswer = false }: { clue: Clue; showAnswer?: boolean } = $props();

	let content = $derived(showAnswer ? clue.answer : clue.clue_text);
	let type = $derived(showAnswer ? clue.answer_type : clue.type);
	let topCaption = $derived(showAnswer ? clue.answer_top_caption : clue.top_caption);
	let bottomCaption = $derived(showAnswer ? clue.answer_bottom_caption : clue.bottom_caption);
</script>

<div class="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
	{#if topCaption}
		<p class="text-gray-300 text-lg mb-4">{topCaption}</p>
	{/if}

	{#if type === 'TEXT'}
		<p class="text-white text-2xl sm:text-4xl font-semibold leading-relaxed max-w-3xl">{content}</p>
	{:else if type === 'IMAGE'}
		<img src={content} alt="Clue" class="max-w-full max-h-[50vh] rounded-lg" />
	{:else if type === 'AUDIO'}
		<audio controls src={content} class="w-full max-w-md">
			<track kind="captions" />
		</audio>
	{:else if type === 'VIDEO'}
		<!-- svelte-ignore a11y_media_has_caption -->
		<video controls src={content} class="max-w-full max-h-[50vh] rounded-lg"></video>
	{/if}

	{#if bottomCaption}
		<p class="text-gray-300 text-lg mt-4">{bottomCaption}</p>
	{/if}
</div>
