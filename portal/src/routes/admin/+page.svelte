<script lang="ts">
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const event = $derived(data.event);
	const values = $derived(form?.values ?? event);
</script>

<svelte:head><title>Events · Admin · Innovation Ireland</title></svelte:head>

<div class="toolbar">
	<h2>{event ? event.name : 'New event'}</h2>
	<div class="actions">
		{#if data.events.length > 1}
			<form class="inline" method="GET">
				<select name="event" aria-label="Event">
					{#each data.events as option}
						<option value={option.slug} selected={option.slug === event?.slug}>{option.name}</option>
					{/each}
				</select>
				<button class="secondary">View</button>
			</form>
		{/if}
		{#if event}<a href="/admin?new=1">Add event</a>{:else}<a href="/admin">Cancel</a>{/if}
	</div>
</div>

{#if form?.message}<p class="notice" role="alert">{form.message}</p>
{:else if page.url.searchParams.has('saved')}<p role="status">Event saved.</p>{/if}

{#if event}
	<section class="account-section">
		<h3>Event access</h3>
		<div class="settings">
			<div class="entry">
				<div>
					<h4>Applications {event.can_apply ? 'open' : 'closed'}</h4>
					<p>{event.pending} pending · {event.accepted} accepted · {event.declined} declined</p>
				</div>
				<a href={'/admin/applications?event=' + event.slug}>Review applications</a>
			</div>
			<div class="entry">
				<div>
					<h4>Project submissions {event.can_submit ? 'open' : 'closed'}</h4>
					<p>{event.projects} {event.projects === 1 ? 'project' : 'projects'} received.</p>
					{#if event.on_day}
						<a href={'/admin/projects?event=' + event.slug}>View projects</a>
					{:else}
						<p>{event.day ? 'Open submissions on the event day, before the cutoff.' : 'Set the hackathon day first. You can open submissions on that day.'}</p>
					{/if}
				</div>
				{#if event.on_day}
					<form method="POST" action={'?/submissions&event=' + event.slug}>
						<input type="hidden" name="csrf" value={data.csrf} />
						<input type="hidden" name="slug" value={event.slug} />
						<input type="hidden" name="revision" value={event.revision} />
						<button name="state" value={event.can_submit ? 'close' : 'open'}>{event.can_submit ? 'Close submissions' : 'Open submissions'}</button>
					</form>
				{:else}
					<a href={'/admin/projects?event=' + event.slug}>View projects</a>
				{/if}
			</div>
		</div>
	</section>
{/if}

<form method="POST" class="settings-form" action={event ? '?/save&event=' + event.slug : '?/save&new=1'}>
	<input type="hidden" name="csrf" value={data.csrf} />
	<section class="account-section">
		<h3>Event details</h3>
		<div class="settings">
			{#if event}
				<input type="hidden" name="slug" value={event.slug} />
				<input type="hidden" name="revision" value={event.revision} />
			{:else}
				<input type="hidden" name="create" value="yes" />
				<label>Event URL slug<input name="slug" required maxlength="63" value={values?.slug ?? ''} /></label>
			{/if}
			<label>Event name<input name="name" required maxlength="120" value={values?.name ?? ''} /></label>
			<label>Information for applicants<textarea name="information" rows="3" maxlength="4000">{values?.information ?? ''}</textarea></label>
			<div class="fields">
				<label>Hackathon day<input type="date" name="day" value={values?.day ?? ''} /></label>
				<label>Project cutoff in Ireland<input type="time" name="cutoff" value={values?.cutoff ?? ''} /></label>
			</div>
			<p class="hint">Leave the cutoff blank for midnight. Changing the day or cutoff closes submissions. Open them manually on the day.</p>
		</div>
	</section>
	<section class="account-section">
		<h3>Application settings</h3>
		<div class="settings">
			<label class="check"><input type="checkbox" name="applications" checked={values?.applications_enabled ?? false} />Accept applications</label>
			<label>Applications close in Ireland<input type="datetime-local" name="apply" value={values?.apply ?? ''} /></label>
			<label>Application questions<textarea name="questions" rows="4" maxlength="1200">{values?.questions ?? ''}</textarea></label>
			<p class="hint">One per line, up to five. Each question requires an answer. Leave blank to collect only the name and verified email.</p>
			<button>{event ? 'Save changes' : 'Create event'}</button>
		</div>
	</section>
</form>
