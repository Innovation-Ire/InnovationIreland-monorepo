<script lang="ts">
	import { page } from '$app/state';
	import Arrow from '../../../lib/Arrow.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const event = $derived(data.event);
	const editable = $derived(event.can_submit && (!event.repository || event.returned_at));
	const date = new Intl.DateTimeFormat('en-IE', {
		dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Dublin'
	});
</script>

<svelte:head>
	<title>{event.name} · Innovation Ireland</title>
</svelte:head>

<div class="wrap split">
	<h1>
		{#if page.params.slug === 'turas'}
			<img class="wordmark" src="/assets/turas-wordmark.svg" alt="Turas" width="660" height="224" />
		{:else}
			{event.name}
		{/if}
	</h1>
	<div class="intro">
		<h2>{event.status === 'pending' ? 'Application received' : 'Your place is confirmed'}</h2>
		{#if event.information}<p class="information">{event.information}</p>{/if}
		{#if event.event_day}
			<p>Hackathon day · {new Date(event.event_day).toLocaleDateString('en-IE', { dateStyle: 'long', timeZone: 'Europe/Dublin' })}</p>
		{/if}
		{#if event.status === 'pending'}
			<p>You applied on {date.format(new Date(event.applied_at))} Irish time. Check back here for the organisers’ decision.</p>
		{/if}
		<div class="actions">
			{#if event.status === 'accepted' && (event.can_submit || event.repository)}
				<a class="button" href="#project">{editable ? 'Go to project form' : 'View submission'} <Arrow /></a>
			{:else if data.tracks}
				<a class="button" href="#tracks">Explore the tracks <Arrow /></a>
			{/if}
			<a href="/">Back to my account</a>
		</div>
	</div>
</div>

{#if event.status === 'accepted'}
	<section id="project">
		<div class="wrap split">
			<div class="intro">
				<h2>{editable && event.returned_at ? 'Update your project' : event.repository ? 'Project submitted' : 'Your project'}</h2>
				{#if event.submitted_at}
					<p>Submitted on {date.format(new Date(event.submitted_at))} Irish time.</p>
				{/if}
				{#if event.submit_until && editable}
					<p>Submit by {date.format(new Date(event.submit_until))} Irish time.</p>
				{:else if editable}
					<p>Submit before midnight Irish time today.</p>
				{/if}
			</div>
			{#if event.repository && !editable}
				<div class="receipt">
					<h3>{event.title}</h3>
					<p>{event.summary}</p>
					<a href={event.repository} target="_blank" rel="noopener noreferrer">View {event.repository.slice(19)} on GitHub <Arrow /></a>
				</div>
			{:else if event.can_submit}
				<form method="POST" action="#project">
					<input type="hidden" name="csrf" value={data.csrf} />
					{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}
					<label>Project name<input name="title" maxlength="100" value={form?.title ?? event.title ?? ''} required /></label>
					<div class="repository">
						<label>GitHub repository
							<input type="url" name="repository" placeholder="https://github.com/owner/project" maxlength="200" value={form?.url ?? event.repository ?? ''} aria-describedby="repo-hint" required />
						</label>
						<p class="hint" id="repo-hint">Make sure organisers can open the link. Your code stays on GitHub.</p>
					</div>
					<label>What did you build?
						<textarea name="summary" rows="4" maxlength="1000" required>{form?.summary ?? event.summary ?? ''}</textarea>
					</label>
					<p class="hint">Check your details before submitting. Only an organiser can reopen your submission.</p>
					<button>{event.returned_at ? 'Replace submission' : 'Submit project'} <Arrow /></button>
				</form>
			{:else}
				<p>{event.past ? 'Project submissions have closed.' : 'Project submissions are closed. Organisers can open them on the hackathon day.'}</p>
			{/if}
		</div>
	</section>
{/if}
