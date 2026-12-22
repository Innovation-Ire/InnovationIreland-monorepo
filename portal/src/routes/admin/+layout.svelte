<script lang="ts">
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const sections = [
		['/admin', 'Events'], ['/admin/applications', 'Applications'], ['/admin/projects', 'Projects'],
		['/admin/interests', 'Community interest'], ['/admin/accounts', 'Accounts'], ['/admin/activity', 'Activity']
	];
</script>

<main class="admin">
	<div class="account">
		<div class="wrap entry">
			<h1>Admin panel</h1>
			{#if data.unlocked}
				<form method="POST" action="/admin?/lock">
					<input type="hidden" name="csrf" value={data.csrf} />
					<button class="secondary">Lock panel</button>
				</form>
			{:else}
				<a href="/">My account</a>
			{/if}
		</div>
	</div>
	<div class="wrap">
		{#if data.unlocked}
			<nav class="tabs" aria-label="Administration">
				{#each sections as [path, title], index}
					<a href={path + (data.selected && index < 3 ? '?event=' + data.selected.slug : '')} aria-current={page.url.pathname === path ? 'page' : undefined}>{title}</a>
				{/each}
			</nav>
		{/if}
		{@render children()}
	</div>
</main>
