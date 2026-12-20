<script lang="ts">
	import PageHero from '$lib/components/PageHero.svelte';
	import EventList from '$lib/components/EventList.svelte';
	import RecentEvents from '$lib/components/RecentEvents.svelte';
	import Button from '$lib/components/Button.svelte';
	import Cta from '$lib/components/sections/Cta.svelte';
	import { pastEvents } from '$lib/data/events';
	import { photos } from '$lib/data/photos';
	import { reveal } from '$lib/motion';
	import Photo from '$lib/components/Photo.svelte';
</script>

<svelte:head>
	<title>Events - Innovation Ireland</title>
	<meta
		name="description"
		content="Innovation Ireland hackathons, workshops and build days for young people across Ireland."
	/>
</svelte:head>

<PageHero
	title="Events."
	lede="Hackathons, workshops and build days with young people from across Ireland."
/>

<section class="section">
	<div class="wrap">
		<h2 class="title" use:reveal>Coming up</h2>
		<EventList detailed />
	</div>
</section>

<section class="section" id="recent">
	<div class="wrap">
		<h2 class="title" use:reveal>Recent events</h2>
		<RecentEvents />
	</div>
</section>

<section class="section tint">
	<div class="wrap">
		<h2 class="title" use:reveal>Earlier events</h2>
		<ul class="past">
			{#each pastEvents as ev, i (ev.photo)}
				<li use:reveal={i}>
					<div class="photo">
						<Photo photo={photos[ev.photo]} sizes="(max-width: 900px) 50vw, 300px" />
					</div>
					<p><strong>{ev.title}</strong> <span>{ev.place}</span></p>
				</li>
			{/each}
		</ul>
	</div>
</section>

<section class="section press">
	<div class="wrap grid">
		<div use:reveal>
			<h2>FutureHack: 80+ students, one weekend.</h2>
			<div class="copy">
				<p>
					More than 80 students aged 13 to 19 from across Ireland came to PorterShed in Galway for
					FutureHack. At the student-led hackathon, they worked on solutions to city problems:
					sustainability, traffic, security, infrastructure and urban planning.
				</p>
				<p>
					Founded by Innovation Ireland and led by Johnathan McPhilbin and Lukas Lydon, the winning
					team built a data-driven concept using trends, graphs and heat-map visualisations to
					identify where future infrastructure investment may be needed across Galway.
				</p>
				<blockquote>
					"Young people did not simply participate in an innovation programme designed for them.
					They took the initiative to create one, bring peers together from around the country and
					connect them with founders, mentors, educators and technology professionals."
				</blockquote>
			</div>
			<div class="actions">
				<Button
					href="https://www.thinkbusiness.ie/articles/futurehack-galway-student-hackathon-young-innovators-city-challenges/"
					variant="outline"
					target="_blank"
					rel="noreferrer"
				>
					Read the write-up
				</Button>
				<Button
					href="https://www.universityofgalway.ie/ideaslab/"
					variant="outline"
					target="_blank"
					rel="noreferrer"
				>
					IdeasLab, University of Galway
				</Button>
			</div>
		</div>
		<div class="photo big" use:reveal={1}>
			<Photo photo={photos.futurehackGroup} sizes="(max-width: 900px) 100vw, 560px" />
		</div>
	</div>
</section>

<Cta />

<style>
	.title {
		margin-bottom: 2.5rem;
	}

	.past {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 1.25rem;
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

	.past p {
		margin: 0.75rem 0 0;
	}

	.past span {
		color: var(--ink-3);
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
		gap: clamp(2rem, 6vw, 5rem);
		align-items: start;
	}

	.press h2 {
		margin-bottom: 1.75rem;
	}

	.copy {
		color: var(--ink-2);
	}

	blockquote {
		margin: 1.75rem 0;
		padding-left: 1.25rem;
		border-left: 3px solid var(--green);
		color: var(--ink);
		font-size: var(--fs-lg);
		font-weight: 500;
		line-height: 1.45;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.big :global(img) {
		aspect-ratio: 4 / 5;
	}

	@media (max-width: 900px) {
		.past {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.grid {
			grid-template-columns: 1fr;
		}

		.big :global(img) {
			aspect-ratio: 4 / 3;
		}
	}
</style>
