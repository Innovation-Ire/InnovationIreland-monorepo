<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import PageHero from '$lib/components/PageHero.svelte';
	import Button from '$lib/components/Button.svelte';
	import { communities } from '$lib/data/communities';
	import { counties } from '$lib/data/counties';
	import { links } from '$lib/data/site';
	import '$lib/styles/forms.css';

	let { form } = $props();

	let sending = $state(false);
	let age = $state('');

	const values = $derived(form && 'values' in form ? form.values : undefined);
	const errors = $derived(form && 'errors' in form ? (form.errors as Record<string, string>) : {});
	const done = $derived(form && 'sent' in form ? form : undefined);
	const preselect = $derived(values?.community ?? page.url.searchParams.get('community') ?? '');
	const under16 = $derived(Number(age || values?.age) > 0 && Number(age || values?.age) < 16);
</script>

<svelte:head>
	<title>Join a community - Innovation Ireland</title>
	<meta
		name="description"
		content="Join an Innovation Ireland community near you. Free, run by young people, no experience needed."
	/>
</svelte:head>

<PageHero
	title="Join a community."
	lede="Free to join and run by young people. No experience needed. Fill in the form and the team will reply by email."
/>

<section class="section">
	<div class="wrap grid">
		<div>
			{#if done?.sent}
				<div class="form-result" role="status">
					<h2>Thanks{done.name ? `, ${done.name}` : ''}.</h2>
					<p>We've received your sign-up. The team will email you soon.</p>
					<Button href="/events" variant="outline">See what's on</Button>
				</div>
			{:else if done && done.fallback}
				<div class="form-result" role="status">
					<h2>Send your details by email.</h2>
					<p>Open the prefilled email, check your details and press send.</p>
					<Button href={done.fallback}>Open email</Button>
					<p class="form-small">
						Nothing opened? Email <a href={links.contact}>{links.contactEmail}</a> and tell us your
						name, age and county.
					</p>
				</div>
			{:else}
				<form
					class="form"
					method="POST"
					novalidate
					use:enhance={() => {
						sending = true;
						return async ({ update }) => {
							await update({ reset: false });
							sending = false;
							// the form is swapped for a message (or shows errors); bring it into view
							document.querySelector('.form-result, [aria-invalid="true"]')?.scrollIntoView({ block: 'center' });
						};
					}}
				>
					<div class="row">
						<label class="field">
							<span class="label">First name</span>
							<input name="name" autocomplete="given-name" maxlength="80" required value={values?.name ?? ''} aria-invalid={!!errors.name} />
							{#if errors.name}<small class="err">{errors.name}</small>{/if}
						</label>
						<label class="field">
							<span class="label">Age</span>
							<input
								name="age"
								type="number"
								inputmode="numeric"
								min="10"
								max="25"
								required
								value={values?.age ?? ''}
								oninput={(e) => (age = e.currentTarget.value)}
								aria-invalid={!!errors.age}
							/>
							{#if errors.age}<small class="err">{errors.age}</small>{/if}
						</label>
					</div>

					<label class="field">
						<span class="label">Email</span>
						<input name="email" type="email" autocomplete="email" maxlength="160" required value={values?.email ?? ''} aria-invalid={!!errors.email} />
						{#if errors.email}<small class="err">{errors.email}</small>{/if}
					</label>

					<div class="row">
						<label class="field">
							<span class="label">County</span>
							<span class="select-control">
								<select name="county" required aria-invalid={!!errors.county}>
									<option value="" disabled selected={!values?.county}>Pick your county</option>
									{#each counties as county (county)}
										<option value={county} selected={values?.county === county}>{county}</option>
									{/each}
								</select>
								<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
							</span>
							{#if errors.county}<small class="err">{errors.county}</small>{/if}
						</label>
						<label class="field">
							<span class="label">Which community?</span>
							<span class="select-control">
								<select name="community" required aria-invalid={!!errors.community}>
									<option value="" disabled selected={!preselect}>Pick one</option>
									{#each communities as c (c.id)}
										<option value={c.id} selected={preselect === c.id}>{c.name}, {c.county}</option>
									{/each}
									<option value="none" selected={preselect === 'none'}>None near me yet</option>
								</select>
								<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
							</span>
							{#if errors.community}<small class="err">{errors.community}</small>{/if}
						</label>
					</div>

					{#if under16 || errors.guardian}
						<label class="check">
							<input type="checkbox" name="guardian" checked={values?.guardian ?? false} />
							<span>I'm under 16 and a parent or guardian knows I'm signing up.</span>
						</label>
						{#if errors.guardian}<small class="err">{errors.guardian}</small>{/if}
					{/if}

					<!-- honeypot: hidden from people, tempting for bots -->
					<div class="hp" aria-hidden="true">
						<label>Website <input name="website" tabindex="-1" autocomplete="off" /></label>
					</div>

					<div class="submit">
						<Button type="submit" size="lg" disabled={sending}>{sending ? 'Sending...' : 'Join'}</Button>
						<p class="form-small">
							We only use this to get in touch about Innovation Ireland. <a href="/privacy">Privacy</a>
						</p>
					</div>
				</form>
			{/if}
		</div>

		<aside class="side">
			<h2>What happens next</h2>
			<ol>
				<li><strong>The team reads your sign-up.</strong></li>
				<li><strong>We email you</strong> with meeting details.</li>
				<li><strong>Come along.</strong> Bring a laptop if you have one.</li>
			</ol>
			<div class="start">
				<h3>Nothing near you?</h3>
				<p>Apply to start a group in your town. We'll help you set it up.</p>
				<Button href={links.startCommunity} variant="outline">Start a community</Button>
			</div>
		</aside>
	</div>
</section>

<style>
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
		gap: clamp(2rem, 6vw, 5rem);
		align-items: start;
	}

	.side h2 {
		font-size: var(--fs-h3);
		margin-bottom: 1.25rem;
	}

	.side ol {
		display: grid;
		gap: 1rem;
		counter-reset: step;
	}

	.side li {
		position: relative;
		padding-left: 2.6rem;
		color: var(--ink-2);
		counter-increment: step;
	}

	.side li::before {
		content: counter(step);
		position: absolute;
		left: 0;
		top: -0.1rem;
		display: grid;
		place-items: center;
		width: 1.8rem;
		height: 1.8rem;
		border-radius: 8px;
		background: var(--green);
		color: #fff;
		font-weight: 800;
		font-size: 0.9rem;
	}

	.side strong {
		color: var(--ink);
	}

	.start {
		margin-top: 2.5rem;
		padding: 1.5rem;
		border: 1.5px dashed #bfc5c0;
		border-radius: 16px;
	}

	.start h3 {
		margin-bottom: 0.5rem;
	}

	.start p {
		color: var(--ink-2);
		font-size: 0.95rem;
	}

	@media (max-width: 860px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
