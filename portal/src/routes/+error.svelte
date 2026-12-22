<script lang="ts">
	import type { ErrorProps } from './$types';

	let { error }: ErrorProps = $props();
</script>

<svelte:head><title>Portal · Innovation Ireland</title></svelte:head>
<main class="prose">
	{#if error.status === 404}
		<h1>Page not found</h1>
		<p>Check the link or go back to your hackathons.</p>
	{:else}
		<h1>{error.status >= 500 ? 'Please try again' : 'Request unavailable'}</h1>
		<p>{error.status >= 500 ? 'The portal could not complete your request. Check your account before submitting again.' : error.message}</p>
	{/if}
	<a href="/">Return to the portal</a>
</main>
