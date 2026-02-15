<script lang="ts">
	let { onUpload }: { onUpload: (file: File) => void } = $props();
	let dragOver = $state(false);
	let fileInput: HTMLInputElement;

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		dragOver = false;
		const file = e.dataTransfer?.files[0];
		if (file) onUpload(file);
	}

	function handleFileSelect(e: Event) {
		const target = e.target as HTMLInputElement;
		const file = target.files?.[0];
		if (file) onUpload(file);
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="group relative rounded-lg p-10 text-center cursor-pointer transition-all duration-300
		{dragOver
			? 'gold-border bg-gold/5 scale-[1.01]'
			: 'border border-border hover:border-gold-dim/40 bg-surface-raised/50 hover:bg-surface-raised'
		}"
	ondragover={(e) => { e.preventDefault(); dragOver = true; }}
	ondragleave={() => dragOver = false}
	ondrop={handleDrop}
	onclick={() => fileInput.click()}
>
	<!-- Corner accents -->
	<div class="absolute top-0 left-0 w-4 h-4 border-t border-l border-gold-dim/40 rounded-tl-lg transition-colors group-hover:border-gold-dim"></div>
	<div class="absolute top-0 right-0 w-4 h-4 border-t border-r border-gold-dim/40 rounded-tr-lg transition-colors group-hover:border-gold-dim"></div>
	<div class="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-gold-dim/40 rounded-bl-lg transition-colors group-hover:border-gold-dim"></div>
	<div class="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-gold-dim/40 rounded-br-lg transition-colors group-hover:border-gold-dim"></div>

	<input
		bind:this={fileInput}
		type="file"
		accept=".xlsx,.csv"
		class="hidden"
		onchange={handleFileSelect}
	/>

	<div class="mb-3">
		<svg class="w-10 h-10 mx-auto text-text-muted group-hover:text-gold-dim transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
			<path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
		</svg>
	</div>
	<p class="font-serif text-lg text-text-primary mb-1 group-hover:text-gold transition-colors">Drop your spreadsheet here</p>
	<p class="font-mono text-xs text-text-muted tracking-wide">.xlsx or .csv</p>
</div>
