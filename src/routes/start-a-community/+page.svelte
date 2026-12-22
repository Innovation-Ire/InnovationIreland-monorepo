<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHero from '$lib/components/PageHero.svelte';
	import Button from '$lib/components/Button.svelte';
	import { counties } from '$lib/data/counties';
	import { links } from '$lib/data/site';
	import { venueOptions, interestOptions, frequencyOptions } from '$lib/data/start-options';
	import '$lib/styles/forms.css';

	let { form } = $props();

	let sending = $state(false);
	let age = $state('');

	const values = $derived(form && 'values' in form ? form.values : undefined);
	const errors = $derived(form && 'errors' in form ? (form.errors as Record<string, string>) : {});
	const done = $derived(form && 'sent' in form ? form : undefined);
	const under16 = $derived(Number(age || values?.age) > 0 && Number(age || values?.age) < 16);
</script>

<svelte:head>
	<title>Start a community - Innovation Ireland</title>
	<meta
		name="description"
		content="Apply to start an Innovation Ireland community in your town. Tell us where you'd meet and who's interested, and we'll help you set it up."
	/>
</svelte:head>

<PageHero
	title="Start a community."
	lede="Have a room and a few people who want to build things? Tell us about your plans and we'll help you get your community started."
/>

<section class="section">
	<div class="wrap grid">
		<div>
			{#if done?.sent}
				<div class="form-result" role="status">
					<h2>Thanks{done.name ? `, ${done.name}` : ''}.</h2>
					<p>We've received your application. The team will read it and email you to talk it through.</p>
					<Button href="/communities" variant="outline">See our communities</Button>
				</div>
			{:else if done && done.fallback}
				<div class="form-result" role="status">
					<h2>Send your application by email.</h2>
					<p>Open the prefilled email, check your answers and press send.</p>
					<Button href={done.fallback}>Open email</Button>
					<p class="form-small">
						Nothing opened? Email <a href={links.contact}>{links.contactEmail}</a> and tell us where
						you'd like to start a community.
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
							document.querySelector('.form-result, [aria-invalid="true"]')?.scrollIntoView({ block: 'center' });
						};
					}}
				>
					<fieldset>
						<legend>About you</legend>
						<div class="row">
							<label class="field">
								<span class="label">Full name</span>
								<input name="name" autocomplete="name" maxlength="100" required value={values?.name ?? ''} aria-invalid={!!errors.name} />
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
						<div class="row">
							<label class="field">
								<span class="label">Email</span>
								<input name="email" type="email" autocomplete="email" maxlength="160" required value={values?.email ?? ''} aria-invalid={!!errors.email} />
								{#if errors.email}<small class="err">{errors.email}</small>{/if}
							</label>
							<label class="field">
								<span class="label">Phone <span class="opt">optional</span></span>
								<input name="phone" type="tel" autocomplete="tel" maxlength="30" value={values?.phone ?? ''} aria-invalid={!!errors.phone} />
								{#if errors.phone}<small class="err">{errors.phone}</small>{/if}
							</label>
						</div>
						<label class="field">
							<span class="label">School or college <span class="opt">optional</span></span>
							<input name="school" autocomplete="organization" maxlength="120" value={values?.school ?? ''} aria-invalid={!!errors.school} />
							{#if errors.school}<small class="err">{errors.school}</small>{/if}
						</label>
					</fieldset>

					<fieldset>
						<legend>Your community<span>Where it would be and who would come.</span></legend>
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
								<span class="label">Town or area</span>
								<input name="town" maxlength="80" required value={values?.town ?? ''} aria-invalid={!!errors.town} />
								{#if errors.town}<small class="err">{errors.town}</small>{/if}
							</label>
						</div>
						<label class="field">
							<span class="label">Where could you meet?</span>
							<span class="hint">A classroom, a club room, a library, a community centre...</span>
							<input name="venue" maxlength="200" required value={values?.venue ?? ''} aria-invalid={!!errors.venue} />
							{#if errors.venue}<small class="err">{errors.venue}</small>{/if}
						</label>
						<div class="row three">
							{@render choice('venueStatus', 'Is the room sorted?', venueOptions)}
							{@render choice('interest', 'How many are interested?', interestOptions)}
							{@render choice('frequency', 'How often would you meet?', frequencyOptions)}
						</div>
						<label class="field">
							<span class="label">Who will help you run it? <span class="opt">optional</span></span>
							<span class="hint">Friends or classmates who'd organise it with you.</span>
							<textarea name="team" rows="3" maxlength="1000" aria-invalid={!!errors.team}>{values?.team ?? ''}</textarea>
							{#if errors.team}<small class="err">{errors.team}</small>{/if}
						</label>
						<label class="field">
							<span class="label">A supporting adult <span class="opt">optional</span></span>
							<span class="hint">A teacher, parent or club leader who backs the idea, with how to reach them.</span>
							<input name="adult" maxlength="200" value={values?.adult ?? ''} aria-invalid={!!errors.adult} />
							{#if errors.adult}<small class="err">{errors.adult}</small>{/if}
						</label>
					</fieldset>

					<fieldset>
						<legend>Your plans</legend>
						<label class="field">
							<span class="label">Why do you want to start a community?</span>
							<textarea name="why" rows="4" maxlength="1500" required aria-invalid={!!errors.why}>{values?.why ?? ''}</textarea>
							{#if errors.why}<small class="err">{errors.why}</small>{/if}
						</label>
						<label class="field">
							<span class="label">What would members build or work on?</span>
							<span class="hint">Robots, apps, games, competitions... whatever your group is into.</span>
							<textarea name="plans" rows="4" maxlength="1500" required aria-invalid={!!errors.plans}>{values?.plans ?? ''}</textarea>
							{#if errors.plans}<small class="err">{errors.plans}</small>{/if}
						</label>
						<label class="field">
							<span class="label">Have you run a club or event before? <span class="opt">optional</span></span>
							<textarea name="experience" rows="3" maxlength="1000" aria-invalid={!!errors.experience}>{values?.experience ?? ''}</textarea>
							{#if errors.experience}<small class="err">{errors.experience}</small>{/if}
						</label>
						<label class="field">
							<span class="label">Anything else we should know? <span class="opt">optional</span></span>
							<textarea name="extra" rows="3" maxlength="1000" aria-invalid={!!errors.extra}>{values?.extra ?? ''}</textarea>
							{#if errors.extra}<small class="err">{errors.extra}</small>{/if}
						</label>
					</fieldset>

					{#if under16 || errors.guardian}
						<label class="check">
							<input type="checkbox" name="guardian" checked={values?.guardian ?? false} />
							<span>I'm under 16 and a parent or guardian knows I'm applying.</span>
						</label>
						{#if errors.guardian}<small class="err">{errors.guardian}</small>{/if}
					{/if}

					<!-- honeypot: hidden from people, tempting for bots -->
					<div class="hp" aria-hidden="true">
						<label>Website <input name="website" tabindex="-1" autocomplete="off" /></label>
					</div>

					<div class="submit">
						<Button type="submit" size="lg" disabled={sending}>{sending ? 'Sending...' : 'Send application'}</Button>
						<p class="form-small">
							We only use this to get in touch about your community. <a href="/privacy">Privacy</a>
						</p>
					</div>
				</form>
			{/if}
		</div>

		<aside class="side">
			<h2>What happens next</h2>
			<ol>
				<li><strong>The team reads your application.</strong></li>
				<li><strong>We email you</strong> to talk through your plans.</li>
				<li><strong>We help you plan</strong> your first session.</li>
			</ol>
			<div class="note">
				<h3>Just want to join?</h3>
				<p>If there's already a community near you, you can sign up in a minute.</p>
				<Button href={links.join} variant="outline">Join a community</Button>
			</div>
		</aside>
	</div>
</section>

{#snippet choice(name: string, label: string, options: string[])}
	<label class="field">
		<span class="label">{label}</span>
		<span class="select-control">
			<select {name} required aria-invalid={!!errors[name]}>
				<option value="" disabled selected={!values?.[name as keyof typeof values]}>Pick one</option>
				{#each options as option (option)}
					<option value={option} selected={values?.[name as keyof typeof values] === option}>{option}</option>
				{/each}
			</select>
			<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
		</span>
		{#if errors[name]}<small class="err">{errors[name]}</small>{/if}
	</label>
{/snippet}

<style>
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
		gap: clamp(2rem, 6vw, 5rem);
		align-items: start;
	}

	.form .row.three {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	.side {
		position: sticky;
		top: 100px;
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

	.note {
		margin-top: 2.5rem;
		padding: 1.5rem;
		border: 1.5px dashed #bfc5c0;
		border-radius: 16px;
	}

	.note h3 {
		margin-bottom: 0.5rem;
	}

	.note p {
		color: var(--ink-2);
		font-size: 0.95rem;
	}

	@media (max-width: 960px) {
		.form .row.three {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 860px) {
		.grid {
			grid-template-columns: 1fr;
		}

		.side {
			position: static;
		}
	}
</style>
