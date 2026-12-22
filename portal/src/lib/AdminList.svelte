<script lang="ts">
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import type { reviewFilters } from './server/review';

	let { title, filters, more, events, selected, children, searchable = true }: {
		title: string;
		filters: ReturnType<typeof reviewFilters>;
		more: boolean;
		events?: { name: string; slug: string }[];
		selected?: string;
		children: Snippet;
		searchable?: boolean;
	} = $props();

	function link(number: number) {
		const params = new URLSearchParams(filters.query);
		params.set('p', String(number));
		return '?' + params.toString();
	}
</script>

<svelte:head><title>{title} · Admin · Innovation Ireland</title></svelte:head>

<div class="toolbar">
	<h2>{title}</h2>
	{#if searchable}
		<form method="GET" class="inline">
			{#if events && events.length > 1}
				<select name="event" aria-label="Event">
					{#each events as event}
						<option value={event.slug} selected={event.slug === selected}>{event.name}</option>
					{/each}
				</select>
			{:else if selected}
				<input type="hidden" name="event" value={selected} />
			{/if}
			{#if filters.statuses.length}
				<select name="status" aria-label="Status">
					<option value="">All statuses</option>
					{#each filters.statuses as status}
						<option value={status} selected={filters.status === status}>{status[0].toUpperCase() + status.slice(1)}</option>
					{/each}
				</select>
			{/if}
			<input type="search" name="q" value={filters.search} placeholder="Search" aria-label={'Search ' + title} maxlength="100" />
			<button class="secondary">Filter</button>
			{#if filters.search || filters.status}<a href={page.url.pathname + (selected ? '?event=' + selected : '')}>Reset</a>{/if}
		</form>
	{/if}
</div>

<div class="records">
	{@render children()}
</div>

{#if more || filters.number > 1}
	<nav class="pagination" aria-label="Pages">
		{#if filters.number > 1}<a href={link(filters.number - 1)}>Previous</a>{/if}
		Page {filters.number}
		{#if more}<a href={link(filters.number + 1)}>Next</a>{/if}
	</nav>
{/if}
