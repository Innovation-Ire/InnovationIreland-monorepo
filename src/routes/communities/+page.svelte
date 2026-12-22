<script lang="ts">
	import PageHero from '$lib/components/PageHero.svelte';
	import IrelandMap from '$lib/components/IrelandMap.svelte';
	import CommunityCards from '$lib/components/CommunityCards.svelte';
	import Button from '$lib/components/Button.svelte';
	import Cta from '$lib/components/sections/Cta.svelte';
	import { photos } from '$lib/data/photos';
	import { links } from '$lib/data/site';
	import { reveal } from '$lib/motion';
	import Photo from '$lib/components/Photo.svelte';
</script>

<svelte:head>
	<title>Communities - Innovation Ireland</title>
	<meta
		name="description"
		content="Young people run their own Innovation Ireland communities in Galway City, Ballina, Laois and Ennis, and you can start one where you live."
	/>
</svelte:head>

<PageHero
	title="Local communities."
	lede="Young people run Innovation Ireland groups in Galway City, Ballina, Laois and Ennis, meeting locally to work on their projects."
>
	<Button href={links.join} size="lg" variant="secondary">Join a community</Button>
	<Button href={links.startCommunity} size="lg" variant="outline">Start one</Button>
	{#snippet aside()}
		<div class="map-panel"><IrelandMap /></div>
	{/snippet}
</PageHero>

<section class="section tint">
	<div class="wrap">
		<h2 class="title" use:reveal>Where we meet</h2>
		<CommunityCards />
	</div>
</section>

<section class="section start" id="start-one">
	<div class="wrap grid">
		<div use:reveal>
			<h2>Nothing near you? Start one.</h2>
			<p class="lede">
				We've helped start four communities. Have a room and a few interested people? Email us for help.
			</p>
			<div class="actions">
				<Button href={links.startCommunity} size="lg">Start a community</Button>
				<Button href={links.join} size="lg" variant="outline">Or join one</Button>
			</div>
		</div>
		<figure use:reveal={1}>
			<div class="photo">
				<Photo photo={photos.galwayOpeningDay} sizes="(max-width: 820px) 100vw, 600px" />
			</div>
			<figcaption>Galway City, opening day.</figcaption>
		</figure>
	</div>
</section>

<Cta />

<style>
	.map-panel {
		height: clamp(475px, 50vw, 675px);
	}

	@media (max-width: 900px) {
		.map-panel {
			height: min(137.5vw, 600px);
			margin-inline: calc(var(--gutter) * -1);
		}
	}

	.title {
		margin-bottom: 2.5rem;
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: clamp(2rem, 6vw, 5rem);
		align-items: center;
	}

	h2 {
		margin-bottom: 1.5rem;
	}

	.lede {
		margin-bottom: 1rem;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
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
