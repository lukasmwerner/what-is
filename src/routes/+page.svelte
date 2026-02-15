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

			goto(`/host/${data.gameId}?secret=${data.hostSecret}`);
		} catch {
			errors = ['Failed to upload file. Please try again.'];
		} finally {
			loading = false;
		}
	}
</script>

<div class="noise min-h-screen bg-surface flex items-center justify-center p-6 relative overflow-hidden">
	<!-- Background decorative elements -->
	<div class="absolute inset-0 overflow-hidden pointer-events-none">
		<div class="absolute top-1/4 -left-32 w-96 h-96 rounded-full bg-board-cell/10 blur-3xl"></div>
		<div class="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full bg-gold/5 blur-3xl"></div>
		<!-- Geometric lines -->
		<div class="absolute top-0 left-1/2 -translate-x-1/2 w-px h-32 bg-gradient-to-b from-transparent via-gold-dim/30 to-transparent"></div>
		<div class="absolute bottom-0 left-1/2 -translate-x-1/2 w-px h-32 bg-gradient-to-t from-transparent via-gold-dim/30 to-transparent"></div>
	</div>

	<div class="max-w-lg w-full relative z-10">
		<!-- Title block -->
		<div class="text-center mb-12">
			<div class="inline-flex items-center gap-3 mb-4">
				<div class="w-12 h-px bg-gradient-to-r from-transparent to-gold-dim"></div>
				<span class="font-mono text-xs tracking-[0.3em] text-text-muted uppercase">Game Show</span>
				<div class="w-12 h-px bg-gradient-to-l from-transparent to-gold-dim"></div>
			</div>
			<h1 class="font-display text-7xl sm:text-8xl tracking-wide text-gold-gradient leading-none">
				WHAT IS
			</h1>
			<div class="flex items-center justify-center gap-2 mt-1">
				<div class="w-8 h-px bg-gold-dim/50"></div>
				<span class="font-display text-5xl sm:text-6xl tracking-wide text-gold-gradient">. . . ?</span>
				<div class="w-8 h-px bg-gold-dim/50"></div>
			</div>
		</div>

		<FileUpload onUpload={handleUpload} />

		<div class="mt-6 text-center">
			<a
				href="https://docs.google.com/spreadsheets/d/1e3W_rAHazspi7WGdbCJWGpU8GL0qqj5y66ZMFV422wk/copy"
				target="_blank"
				rel="noopener noreferrer"
				class="inline-flex items-center gap-2 font-mono text-xs tracking-wide text-text-muted hover:text-gold-dim transition-colors"
			>
				<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
					<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
				</svg>
				Copy spreadsheet template
			</a>
		</div>

		{#if loading}
			<div class="mt-8 text-center">
				<p class="shimmer font-serif text-lg tracking-wide">Preparing your game...</p>
			</div>
		{/if}

		{#if errors.length > 0}
			<div class="mt-8 gold-border rounded-lg bg-accent-red/5 p-5">
				<h2 class="font-display text-xl tracking-wide text-accent-red mb-3">Import Errors</h2>
				<ul class="space-y-1.5">
					{#each errors as error}
						<li class="text-accent-red/80 font-mono text-sm leading-relaxed">{error}</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</div>
