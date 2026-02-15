<script lang="ts">
	let { enabled, buzzed, onBuzz }: { enabled: boolean; buzzed: boolean; onBuzz: () => void } = $props();
</script>

<button
	onclick={onBuzz}
	disabled={!enabled || buzzed}
	class="w-48 h-48 rounded-full text-2xl font-bold uppercase tracking-wider transition-all duration-150 select-none
		{enabled && !buzzed
			? 'bg-red-600 hover:bg-red-500 active:scale-95 text-white shadow-lg shadow-red-600/40 cursor-pointer'
			: buzzed
				? 'bg-yellow-500 text-black shadow-lg shadow-yellow-500/40'
				: 'bg-gray-700 text-gray-500 cursor-not-allowed'
		}"
>
	{#if buzzed}
		Buzzed!
	{:else if enabled}
		Buzz
	{:else}
		Wait
	{/if}
</button>
