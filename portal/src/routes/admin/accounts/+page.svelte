<script lang="ts">
	import AdminList from '../../../lib/AdminList.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

{#snippet target(id: string)}
	<input type="hidden" name="csrf" value={data.csrf} />
	<input type="hidden" name="user" value={id} />
{/snippet}

{#snippet confirm(id: string, action: string, title: string, consequence: string)}
	<details class="disclosure">
		<summary>{title}</summary>
		<form method="POST">
			{@render target(id)}
			<p>{consequence}</p>
			<label>Type the account email to confirm<input type="email" name="confirm" required maxlength="254" autocomplete="off" /></label>
			<button class="secondary" name="action" value={action}>{title}</button>
		</form>
	</details>
{/snippet}

<AdminList title="Accounts" filters={data.filters} more={data.more}>
	{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}
	{#each data.accounts as row}
		<article>
			<div class="entry">
				<div>
					<h3>{row.name ? row.name + ' · ' : ''}{row.email}{row.id === data.staffId ? ' (you)' : ''}</h3>
					<p>{row.email_verified ? 'Email verified' : 'Email unverified'}{row.providers ? ' · ' + row.providers.replace('github', 'GitHub').replace('google', 'Google') : ''} · {row.sessions} active {row.sessions === 1 ? 'session' : 'sessions'}</p>
				</div>
				<strong class="status">{row.banned ? 'Suspended' : row.role === 'user' ? 'Member' : row.role}</strong>
			</div>
			{#if row.id !== data.staffId}
				{#if row.role === 'user' || (row.role === 'admin' && data.owner)}
					<form class="inline" method="POST">
						{@render target(row.id)}
						{#if row.sessions}<button class="secondary" name="action" value="revoke">Sign out everywhere</button>{/if}
						{#if row.role === 'user'}
							<button class="secondary" name="action" value={row.banned ? 'restore' : 'suspend'}>{row.banned ? 'Restore account' : 'Suspend account'}</button>
						{:else}
							<button class="secondary" name="action" value="demote">Remove admin access</button>
						{/if}
					</form>
				{/if}
				{#if data.owner}
					{#if row.role === 'user'}
						{#if row.email_verified && !row.banned}
							{@render confirm(row.id, 'promote', 'Grant admin access', 'This person will be able to manage events and see member details after setting up an authenticator. All existing sessions will end.')}
						{/if}
						{@render confirm(row.id, 'remove', 'Delete account', 'This permanently deletes the account, linked sign-ins, community interest, applications and projects.')}
					{:else}
						{@render confirm(row.id, 'reset', 'Reset authenticator', 'Verify the person’s identity first. They will be signed out and must set up an authenticator again.')}
					{/if}
				{/if}
			{/if}
		</article>
	{:else}
		<p>No matching accounts.</p>
	{/each}
</AdminList>
