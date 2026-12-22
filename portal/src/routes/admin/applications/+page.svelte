<script lang="ts">
	import AdminList from '../../../lib/AdminList.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<AdminList title={data.selected.name + ' applications'} filters={data.filters} more={data.more} events={data.events} selected={data.selected.slug}>
	{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}
	{#each data.applications as row}
		<article>
			<div class="entry">
				<div>
					<h3>{row.name}</h3>
					<p><a href={'mailto:' + row.email}>{row.email}</a> · {row.applied}</p>
				</div>
				<strong class="status">{row.status}</strong>
			</div>
			{#if row.answer}<p>{row.answer}</p>{/if}
			{#each row.responses as response}
				<div>
					<h4>{response.question}</h4>
					<p class="information">{response.answer}</p>
				</div>
			{/each}
			{#if row.user_id !== data.staffId}
				<form method="POST" class="inline">
					<input type="hidden" name="csrf" value={data.csrf} />
					<input type="hidden" name="user" value={row.user_id} />
					<input type="hidden" name="event" value={data.selected.slug} />
					<input type="hidden" name="from" value={row.status} />
					{#if row.status === 'pending'}
						<button name="status" value="accepted">Accept</button>
						<button class="secondary" name="status" value="declined">Decline</button>
					{:else}
						<button class="secondary" name="status" value="pending">Reopen for review</button>
					{/if}
				</form>
			{/if}
		</article>
	{:else}
		<p>No matching applications.</p>
	{/each}
</AdminList>
