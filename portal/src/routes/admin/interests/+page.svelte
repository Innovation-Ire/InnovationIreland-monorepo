<script lang="ts">
	import AdminList from '../../../lib/AdminList.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<AdminList title="Community interest" filters={data.filters} more={data.more}>
	{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}
	{#each data.interests as row}
		<article>
			<div class="entry">
				<div>
					<h3>{row.name} · {row.community}</h3>
					<p><a href={'mailto:' + row.email}>{row.email}</a> · {row.updated}</p>
					<p>Age {row.age} · {row.county}{row.age < 16 ? ' · Guardian awareness confirmed' : ''}</p>
				</div>
				{#if row.user_id !== data.staffId}
					<form method="POST" class="inline">
						<input type="hidden" name="csrf" value={data.csrf} />
						<input type="hidden" name="user" value={row.user_id} />
						<input type="hidden" name="from" value={row.status} />
						<input type="hidden" name="version" value={row.version} />
						<select name="status" aria-label={'Registration status for ' + row.name}>
							{#each data.filters.statuses as status}
								<option value={status} selected={row.status === status}>{status[0].toUpperCase() + status.slice(1)}</option>
							{/each}
						</select>
						<button class="secondary">Update</button>
					</form>
				{:else}
					<strong class="status">{row.status}</strong>
				{/if}
			</div>
		</article>
	{:else}
		<p>No matching registrations.</p>
	{/each}
</AdminList>
