<script lang="ts">
	import { page } from '$app/state';
	import Arrow from '../../../../lib/Arrow.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Apply for {data.event.name} · Innovation Ireland</title>
</svelte:head>

<div class="wrap split">
	{#if page.params.slug === 'turas'}
		<img class="wordmark" src="/assets/turas-wordmark.svg" alt="" width="660" height="224" />
	{:else}
		<h1>{data.event.name}</h1>
	{/if}
	<div class="intro">
		{#if page.params.slug === 'turas'}
			<h1>Apply for Turas</h1>
		{:else}
			<h2>Application</h2>
		{/if}
		{#if data.event.can_apply}
			<p>Submit your application to see the event details. The organisers will review your application before confirming your place.</p>
			<form method="POST">
				<input type="hidden" name="csrf" value={data.csrf} />
				{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}
				<label>Your name<input name="name" maxlength="80" autocomplete="name" value={form?.name ?? data.name} required /></label>
				<label>Email address<input type="email" value={data.email} readonly /></label>
				{#if data.event.questions}
					<input type="hidden" name="revision" value={data.event.revision} />
					{#each data.event.questions.split('\n') as question, i}
						<label>{question}<textarea name={'answer' + i} maxlength="500" rows="3" required>{form?.responses?.[i]?.answer ?? ''}</textarea></label>
					{/each}
				{/if}
				<div class="actions">
					<button>Submit application <Arrow /></button>
					<a href="/">Back to my account</a>
				</div>
			</form>
		{:else}
			<p>Applications have closed.</p>
			<a href="/">Back to my account</a>
		{/if}
	</div>
</div>
