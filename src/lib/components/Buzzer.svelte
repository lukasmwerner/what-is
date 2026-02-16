<script lang="ts">
	let { enabled, buzzed, lockedOut = false, canEarlyBuzz = false, onBuzz }: {
		enabled: boolean;
		buzzed: boolean;
		lockedOut?: boolean;
		canEarlyBuzz?: boolean;
		onBuzz: () => void;
	} = $props();

	let isClickable = $derived((enabled && !buzzed && !lockedOut) || canEarlyBuzz);
</script>

<div class="relative flex items-center justify-center">
	<!-- Outer ring glow -->
	{#if enabled && !buzzed && !lockedOut}
		<div class="absolute w-56 h-56 rounded-full bg-accent-red/10 animate-ping" style="animation-duration: 2s;"></div>
	{/if}

	<!-- Shadow/base disc -->
	<div class="absolute w-52 h-52 rounded-full {enabled && !buzzed && !lockedOut ? 'bg-accent-red/20' : buzzed ? 'bg-gold/20' : 'bg-surface-overlay/50'} blur-md"></div>

	<button
		onclick={onBuzz}
		disabled={!isClickable}
		class="relative w-48 h-48 rounded-full font-display text-3xl tracking-[0.15em] uppercase select-none
			transition-all duration-150
			{enabled && !buzzed && !lockedOut
				? 'bg-gradient-to-b from-red-500 to-red-700 text-white active:scale-90 cursor-pointer buzzer-active border-2 border-red-400/30'
				: buzzed
					? 'bg-gradient-to-b from-gold-bright to-gold text-surface buzzer-buzzed border-2 border-gold-bright/50'
					: lockedOut
						? 'bg-gradient-to-b from-amber-800 to-amber-950 text-amber-400 border-2 border-amber-700/50 cursor-not-allowed'
						: canEarlyBuzz
							? 'bg-gradient-to-b from-surface-overlay to-surface-raised text-text-muted cursor-pointer border-2 border-border hover:border-red-900/50 active:scale-95'
							: 'bg-gradient-to-b from-surface-overlay to-surface-raised text-text-muted cursor-not-allowed border-2 border-border'
			}
			shadow-[inset_0_2px_0_rgba(255,255,255,0.1),inset_0_-4px_12px_rgba(0,0,0,0.3)]"
	>
		{#if buzzed}
			Buzzed!
		{:else if lockedOut}
			Locked
		{:else if enabled}
			Buzz
		{:else}
			Wait
		{/if}
	</button>
</div>
