<script lang="ts">
	import type { PageProps } from './$types';
	import Arrow from '../lib/Arrow.svelte';

	let { data, form }: PageProps = $props();
	const providers = { github: 'GitHub', google: 'Google' };
	const follow = $derived(data.query ? '&' + data.query : '');
</script>

<svelte:head>
	<title>{data.email ? 'My account' : form?.sentTo ? 'Check your email' : 'Sign in'} · Innovation Ireland</title>
</svelte:head>

{#snippet csrf()}
	<input type="hidden" name="csrf" value={data.csrf} />
{/snippet}

{#snippet messages()}
	{#if data.authError}
		<p class="notice" role="alert">We couldn't connect that account. Sign in by email, then connect it under Sign-in methods.</p>
	{/if}
	{#if form?.message}
		<p class="notice" role="alert">{form.message}</p>
	{/if}
{/snippet}

{#if !data.email}
	<main class="signin">
		<div class="wrap split">
			<div class="intro">
				{#if form?.sentTo}
					<h1>Check your email</h1>
					<p>Enter the six-digit code sent to <strong>{form.sentTo}</strong>. It expires in five minutes.</p>
				{:else}
					<h1>Sign in</h1>
					{#if data.query.startsWith('join=')}
						<p>Sign in or create your Innovation Ireland account, then register your interest in a community.</p>
					{:else}
						<p>{data.event === 'turas' ? 'Use your Innovation Ireland account to continue to Turas.' : 'Join a community, apply for events and manage your projects with one account.'}</p>
					{/if}
				{/if}
			</div>
			<div class="signin-options">
				{@render messages()}
				{#if form?.sentTo}
					<form method="POST" action={"?/verify" + follow}>
						{@render csrf()}
						<input type="hidden" name="email" value={form.sentTo} />
						<label for="code">Sign-in code</label>
						<div class="field-action">
							<input id="code" name="code" inputmode="numeric" pattern={'[0-9]{6}'} maxlength="6" autocomplete="one-time-code" required />
							<button>Sign in <Arrow /></button>
						</div>
					</form>
					<a href={data.query ? '/?' + data.query : '/'}>Request a new code or use another account</a>
				{:else}
					{#if data.providers.length}
						<form class="providers" method="POST" action={"?/social" + follow}>
							{@render csrf()}
							{#each data.providers as provider}
								<button class="secondary" name="provider" value={provider}>Continue with {providers[provider]} <Arrow /></button>
							{/each}
						</form>
						<div class="divider">or</div>
					{/if}
					<form method="POST" action={"?/email" + follow}>
						{@render csrf()}
						<label for="email">Email address</label>
						<div class="field-action">
							<input type="email" id="email" name="email" placeholder="you@example.com" maxlength="254" autocomplete="email" required />
							<button>Send code <Arrow /></button>
						</div>
						<p class="hint">Your first sign-in creates an account. Use the same email for each event.</p>
					</form>
				{/if}
			</div>
		</div>
	</main>
{:else if !data.verified}
	<main class="prose">
		<h1>Verify your email</h1>
		<p>Sign out and request a code at {data.email} before applying for an event.</p>
	</main>
{:else}
	<main>
		<div class="account">
			<div class="wrap entry">
				<div>
					<h1>My account</h1>
					<p>{data.email}</p>
				</div>
				{#if data.isAdmin}<a class="button secondary" href="/admin">Admin panel <Arrow /></a>{/if}
			</div>
		</div>
		<div class="wrap dashboard">
			{@render messages()}
			<section class="account-section">
				<h2>Community</h2>
				<div class="entry">
					{#if data.interest}
						<div>
							<h3>{data.interest.label}</h3>
							<p>{{ pending: 'Interest registered', contacted: 'Contacted', joined: 'Joined', closed: 'Request closed' }[data.interest.status]}</p>
						</div>
						<a class="button secondary" href="/join">View details <Arrow /></a>
					{:else}
						<p>Register your interest in a local group.</p>
						<a class="button" href="/join">Join us <Arrow /></a>
					{/if}
				</div>
			</section>
			<section class="account-section">
				<h2>Hackathons</h2>
				<div>
					{#each data.events as event (event.slug)}
						<div class="entry">
							<div>
								<h3>{event.name}</h3>
								{#if event.status === 'accepted'}
									<p>Your place is confirmed.</p>
								{:else if event.status === 'pending'}
									<p>Application under review.</p>
								{:else if event.status === 'declined'}
									<p>We couldn't offer you a place this time.</p>
								{:else}
									<p>Apply to see the event details.</p>
								{/if}
							</div>
							{#if event.status !== 'declined'}
								<a class="button" href={'/events/' + event.slug + (event.status ? '' : '/apply')}>
									{event.status ? 'Open ' + event.name : 'Apply'} <Arrow />
								</a>
							{/if}
						</div>
					{:else}
						<p>No open applications.</p>
					{/each}
				</div>
			</section>
			<section class="account-section">
				<h2>Sign-in methods</h2>
				<div class="methods">
					<div class="entry">
						<div>
							<h3>Email</h3>
							<p>Get a sign-in code at {data.email}.</p>
						</div>
					</div>
					{#each data.providers as provider}
						<div class="entry">
							{#if data.linked.includes(provider)}
								<p>{providers[provider]} connected</p>
							{:else}
								<h3>{providers[provider]}</h3>
								<form method="POST" action="?/social">
									{@render csrf()}
									<input type="hidden" name="link" value="yes" />
									<button class="secondary" name="provider" value={provider}>Connect {providers[provider]} <Arrow /></button>
								</form>
							{/if}
						</div>
					{/each}
					<details class="disclosure">
						<summary>Account ID</summary>
						<code>{data.userId}</code>
					</details>
				</div>
			</section>
		</div>
	</main>
{/if}
