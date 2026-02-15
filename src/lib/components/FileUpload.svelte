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
	class="border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors
		{dragOver ? 'border-yellow-400 bg-yellow-400/10' : 'border-gray-600 hover:border-gray-400'}"
	ondragover={(e) => { e.preventDefault(); dragOver = true; }}
	ondragleave={() => dragOver = false}
	ondrop={handleDrop}
	onclick={() => fileInput.click()}
>
	<input
		bind:this={fileInput}
		type="file"
		accept=".xlsx,.csv"
		class="hidden"
		onchange={handleFileSelect}
	/>
	<p class="text-lg text-gray-300 mb-2">Drop your spreadsheet here</p>
	<p class="text-sm text-gray-500">or click to browse (.xlsx, .csv)</p>
</div>
