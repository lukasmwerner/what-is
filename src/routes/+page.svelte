<script lang="ts">
	import FileUpload from '$lib/components/FileUpload.svelte';
	import { goto } from '$app/navigation';

	let errors = $state<string[]>([]);
	let loading = $state(false);

	async function handleUpload(file: File) {
		loading = true;
		errors = [];

		const formData = new FormData();
		formData.append('file', file);

		try {
			const res = await fetch('/api/games', { method: 'POST', body: formData });
			const data = await res.json();

			if (!res.ok) {
				errors = data.errors || [data.error || 'Unknown error'];
				return;
			}

			goto(`/host/${data.gameId}`);
		} catch {
			errors = ['Failed to upload file. Please try again.'];
		} finally {
			loading = false;
		}
	}
</script>

<div class="min-h-screen bg-gray-950 flex items-center justify-center p-4">
	<div class="max-w-lg w-full">
		<h1 class="text-4xl font-bold text-yellow-400 text-center mb-2">What Is...?</h1>
		<p class="text-gray-400 text-center mb-8">Upload your game spreadsheet to get started</p>

		<FileUpload onUpload={handleUpload} />

		{#if loading}
			<p class="text-center text-gray-400 mt-4">Creating game...</p>
		{/if}

		{#if errors.length > 0}
			<div class="mt-6 bg-red-900/50 border border-red-700 rounded-lg p-4">
				<h2 class="text-red-400 font-semibold mb-2">Import Errors</h2>
				<ul class="text-red-300 text-sm space-y-1">
					{#each errors as error}
						<li>{error}</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</div>
