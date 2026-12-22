<script lang="ts">
	import AdminList from '../../../lib/AdminList.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<AdminList title="Staff activity" filters={data.filters} more={data.more} searchable={false}>
	{#each data.activity as row}
		<article class="entry">
			<div>
				<h3>{row.action}{row.event ? ' · ' + row.event : ''}</h3>
				<p>{row.actor}{row.subject ? ' · ' + row.subject : ''}</p>
			</div>
			<p>{row.time}</p>
		</article>
	{:else}
		<p>No staff activity yet.</p>
	{/each}
</AdminList>
