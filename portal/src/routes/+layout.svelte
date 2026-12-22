<script lang="ts">
	import { page } from '$app/state';
	import Arrow from '../lib/Arrow.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const turas = $derived(page.url.pathname.startsWith('/events/') && page.params.slug === 'turas');
</script>

{#snippet navigation()}
	<nav aria-label="Innovation Ireland">
		{#if page.url.pathname !== '/'}
			<a href="/">My account</a>
		{:else}
			<a href="https://innovationireland.org/communities">Communities</a>
		{/if}
		{#if page.data.tracks}
			<a href="#tracks">Tracks</a>
			{#if page.data.event?.status === 'accepted' && (page.data.event.can_submit || page.data.event.repository)}
				<a href="#project">Your project</a>
			{/if}
			<a href="mailto:team@innovationireland.org">Contact</a>
		{:else}
			<a href="https://innovationireland.org/events">Events</a>
			<a href="https://innovationireland.org/projects">Projects</a>
			<a href="https://innovationireland.org/about">About</a>
		{/if}
		<a href="https://innovationireland.org/donate">Support us</a>
		<a href="/join">Join us</a>
	</nav>
{/snippet}

<div class={['site', { turas }]}>
	<header>
		<div class="wrap bar">
			<a class="brand" href="https://innovationireland.org" aria-label="Innovation Ireland home">
				<img src="/assets/mark.png" alt="" width="26" height="46" />
				Innovation<br />Ireland
			</a>
			{@render navigation()}
			{#if page.data.email && page.data.csrf}
				<form method="POST" action="/?/logout">
					<input type="hidden" name="csrf" value={page.data.csrf} />
					<button>Sign out <Arrow /></button>
				</form>
			{:else if page.url.pathname !== '/' || page.error}
				<a class="button" href="/">My account <Arrow /></a>
			{:else}
				<a class="button" href="mailto:team@innovationireland.org">Contact us <Arrow /></a>
			{/if}
			<details>
				<summary aria-label="Menu">
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
						<path d="M4 6h16M4 12h16M4 18h16" />
					</svg>
				</summary>
				{@render navigation()}
			</details>
		</div>
	</header>

	{@render children()}

	<footer>
		<div class="wrap">
			<a href="mailto:team@innovationireland.org">team@innovationireland.org</a>
			<a href="/privacy">Privacy</a>
		</div>
	</footer>
</div>
