<script lang="ts">
	import AdminList from '../../../lib/AdminList.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<AdminList title={data.selected.name + ' projects'} filters={data.filters} more={data.more} events={data.events} selected={data.selected.slug}>
	{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}
	{#each data.projects as row}
		<article>
			<div class="entry">
				<div>
					<h3>{row.title}</h3>
					<p>{row.name} · <a href={'mailto:' + row.email}>{row.email}</a> · {row.submitted}</p>
				</div>
				<a href={row.repository} target="_blank" rel="noopener noreferrer">View {row.repository.slice(19)} on GitHub</a>
			</div>
			<p class="information">{row.summary}</p>
			{#if row.user_id !== data.staffId && (row.eligible || row.returned)}
				<form method="POST" class="inline">
					<input type="hidden" name="csrf" value={data.csrf} />
					<input type="hidden" name="user" value={row.user_id} />
					<input type="hidden" name="event" value={data.selected.slug} />
					<button class="secondary" name="action" value={row.returned ? 'lock' : 'return'}>
						{row.returned ? 'Cancel replacement' : 'Allow one replacement'}
					</button>
				</form>
			{/if}
		</article>
	{:else}
		<p>No matching projects.</p>
	{/each}
</AdminList>
