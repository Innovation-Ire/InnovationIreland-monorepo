<script lang="ts">
	import PageHero from '$lib/components/PageHero.svelte';
	import Button from '$lib/components/Button.svelte';
	import PhotoFan from '$lib/components/PhotoFan.svelte';
	import { links } from '$lib/data/site';
	import { photos } from '$lib/data/photos';

	const funds = [
		{ photo: photos.galwayOpeningDay, label: 'Community nights' },
		{ photo: photos.futurehackRoom, label: 'Hackathons' },
		{ photo: photos.vexCompetition, label: 'Hardware and tools' }
	];
</script>

<svelte:head>
	<title>Support - Innovation Ireland</title>
	<meta name="color-scheme" content="light" />
	<meta
		name="description"
		content="Support Innovation Ireland's communities, projects and events for young builders across Ireland. Donate through HCB."
	/>
</svelte:head>

<PageHero
	title="Help young people build."
	lede="Support the communities, projects and events that bring young builders together across Ireland."
>
	<Button href="#donate" size="lg" variant="secondary">Support us</Button>
	{#snippet aside()}
		<PhotoFan cards={funds} label="What your support pays for" />
	{/snippet}
</PageHero>

<section class="section" id="donate" aria-labelledby="donate-heading">
	<div class="wrap grid">
		<div class="copy">
			<h2 id="donate-heading">Support the next project.</h2>
			<p class="lede">
				Your donation supports Innovation Ireland, from weekly community nights to hackathons.
			</p>
			<p>
				Donations are processed by HCB under our Spark Innovation Hub account. Choose a one-time
				or monthly donation in the form.
			</p>
			<p>
				Having trouble with the form?
				<a class="text-link" href={links.donationForm} target="_blank" rel="noopener noreferrer">
					Open the donation page in a new tab</a
				>.
			</p>
		</div>
		<iframe
			src={links.donationForm}
			title="Donate to Innovation Ireland through HCB"
			allow="payment"
		></iframe>
	</div>
</section>

<style>
	#donate {
		scroll-margin-top: 80px;
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
		gap: 2rem clamp(2rem, 6vw, 5rem);
		align-items: start;
	}

	h2 {
		margin-bottom: 1.5rem;
	}

	.copy p:not(.lede) {
		color: var(--ink-2);
	}

	iframe {
		display: block;
		width: 100%;
		height: 1300px;
		color-scheme: light;
		background: var(--bg);
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}

	@media (max-width: 820px) {
		.grid {
			grid-template-columns: 1fr;
		}

		iframe {
			height: 1600px;
		}
	}
</style>
