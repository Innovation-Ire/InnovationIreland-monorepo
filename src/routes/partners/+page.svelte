<script lang="ts">
	import PageHero from '$lib/components/PageHero.svelte';
	import PartnerLogos from '$lib/components/PartnerLogos.svelte';
	import Button from '$lib/components/Button.svelte';
	import Cta from '$lib/components/sections/Cta.svelte';
	import { partnerAsks } from '$lib/data/partners';
	import { photos } from '$lib/data/photos';
	import { links } from '$lib/data/site';
	import { reveal } from '$lib/motion';
	import Photo from '$lib/components/Photo.svelte';
	import PhotoFan from '$lib/components/PhotoFan.svelte';
</script>

<svelte:head>
	<title>Partners - Innovation Ireland</title>
	<meta
		name="description"
		content="Support Innovation Ireland with equipment, venues, mentoring or event funding for young people across Ireland."
	/>
</svelte:head>

<PageHero
	title="Support Innovation Ireland."
	lede="We’re run by young people across Ireland. Help our local communities and events with equipment, venues, mentoring or funding."
>
	<Button href={links.becomePartner} size="lg" variant="secondary">Become a partner</Button>
	{#snippet aside()}
		<PhotoFan
			label="Events our partners have backed"
			cards={[
				{ photo: photos.futurehackGroup, label: 'PorterShed' },
				{ photo: photos.elevenlabsHackathon, label: 'ElevenLabs' },
				{ photo: photos.hackclubHackathon, label: 'Hack Club' }
			]}
		/>
	{/snippet}
</PageHero>

<section class="section tint">
	<div class="wrap grid">
		<div use:reveal>
				<h2>How you can help</h2>
			<ol class="asks">
				{#each partnerAsks as ask, i (ask)}
					<li><span class="n">{String(i + 1).padStart(2, '0')}</span>{ask}</li>
				{/each}
			</ol>
		</div>
		<figure use:reveal={1}>
			<div class="photo">
				<Photo photo={photos.iseSponsorship} sizes="(max-width: 820px) 100vw, 600px" />
			</div>
			<figcaption>ISE, backing the Galway opening day.</figcaption>
		</figure>
	</div>
</section>

<section class="section">
	<div class="wrap">
		<h2 class="title" use:reveal>Supported by</h2>
		<PartnerLogos showKind />

	</div>
</section>

<Cta />

<style>
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: clamp(2rem, 6vw, 5rem);
		align-items: center;
	}

	h2 {
		margin-bottom: 2rem;
	}

	.asks {
		border-top: 1px solid var(--line);
	}

	.asks li {
		display: flex;
		gap: 1.25rem;
		padding-block: 1.1rem;
		border-bottom: 1px solid var(--line);
		font-size: var(--fs-lg);
		font-weight: 600;
		letter-spacing: -0.01em;
	}

	.n {
		color: var(--green-ink);
		font-variant-numeric: tabular-nums;
	}

	figure {
		margin: 0;
	}

	.photo {
		border-radius: var(--radius);
		overflow: hidden;
	}

	.photo :global(img) {
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}

	figcaption {
		margin-top: 0.75rem;
		font-size: 0.9rem;
		color: var(--ink-3);
	}

	@media (max-width: 820px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
