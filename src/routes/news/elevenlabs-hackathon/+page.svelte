<script lang="ts">
	import Button from '$lib/components/Button.svelte';
	import Photo from '$lib/components/Photo.svelte';
	import { photos } from '$lib/data/photos';

	const photo = photos.elevenlabsHackathon;

	let copied = $state(false);

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(location.href);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			copied = false;
		}
	}
</script>

<svelte:head>
	<title>ElevenLabs Hackathon | Innovation Galway | Innovation Ireland</title>
	<meta
		name="description"
		content="Innovation Galway's ElevenLabs hackathon: young builders from the west of Ireland, the projects they built, and the prizes."
	/>
</svelte:head>

<article class="story wrap">
	<header class="story-head">
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href="/events#recent">Events</a>
			<span aria-hidden="true">/</span>
			<span>Event recap</span>
		</nav>
		<h1>ElevenLabs Hackathon</h1>
		<p class="standfirst">
			Young builders from the west of Ireland spent a day at PorterShed building with AI audio and
			speech technology. StudyBuddy took first place.
		</p>
		<div class="byline">
			<p>
				<span>By <strong>Innovation Galway</strong></span>
				<time datetime="2026-11-21">21 November 2026</time>
				<span>2 min read</span>
			</p>
			<button type="button" class="share" onclick={copyLink} aria-live="polite">
				{copied ? 'Link copied' : 'Copy link'}
			</button>
		</div>
	</header>

	<figure class="lead-photo">
		<Photo {photo} sizes="(max-width: 1100px) 100vw, 1040px" priority />
		<figcaption>The ElevenLabs Hackathon at PorterShed, Galway.</figcaption>
	</figure>

	<div class="layout">
		<div class="story-body">
			<p class="intro">
				Another hackathon in the books! Innovation Galway is really on a roll. This one was a
				little different, though, with backing from ElevenLabs, one of the leading names in
				AI-powered audio and speech technology. A huge thanks to them for their contribution to
				the day. The goal of this hackathon was to support young developers and builders from the
				west of Ireland as they experiment and build.
			</p>

			<section aria-labelledby="projects-title">
				<h2 id="projects-title">What people built</h2>
				<p>
					We had a wide range of projects on the day, ranging from a real-time inappropriate
					language filter for online games to software that uses voice recognition to suggest
					jobs and college courses to users. But in my opinion (which we all know is dodgy at the
					best of times), the best project of all was StudyBuddy.
				</p>
				<p>
					I think all the projects were insanely impressive for such a young cohort, and it
					really shows how bright the future of tech is in the west of Ireland.
				</p>
			</section>

			<blockquote class="pull">
				<p>It really shows how bright the future of tech is in the west of Ireland.</p>
			</blockquote>

			<section aria-labelledby="prizes-title">
				<h2 id="prizes-title">Prizes and thanks</h2>
				<p>
					A special shoutout to our winners, Daniel Hyland and Cahal David, with their StudyBuddy
					idea. They created a study platform that generates custom AI videos tailored to teach
					students in whatever way they learn best. This project really tied together two aspects
					very well: the use of audio and speech technology and solving a real problem faced by
					young people.
				</p>
				<p>
					All attendees received a free month of the Creator tier on ElevenLabs, while the
					overall winning team won three months of the Pro tier and a pair of AirPods.
				</p>
				<p>
					A huge thanks to ElevenLabs for offering these subscriptions to our attendees and for
					backing the event!
				</p>
			</section>

			<footer class="story-end">
				<Button href="/events#recent" variant="outline">Back to events</Button>
			</footer>
		</div>

		<aside class="facts" aria-labelledby="facts-title">
			<h2 id="facts-title">At a glance</h2>
			<dl>
				<dt>When</dt>
				<dd>Saturday 21 November 2026</dd>
				<dt>Where</dt>
				<dd>PorterShed, Galway</dd>
				<dt>Backed by</dt>
				<dd>ElevenLabs, IdeasLab and PorterShed</dd>
				<dt>Winners</dt>
				<dd>Daniel Hyland and Cahal David, with StudyBuddy</dd>
			</dl>
		</aside>
	</div>
</article>

<style>
	.story {
		--story-space: clamp(2rem, 4vw, 3.5rem);
		max-width: 1100px;
		padding-block: calc(68px + clamp(2rem, 4vw, 3.5rem)) var(--space);
	}

	.crumbs {
		display: flex;
		gap: 0.5rem;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--green-ink);
		margin-bottom: 1.25rem;
	}

	.crumbs a {
		color: inherit;
		text-decoration: none;
	}

	.crumbs a:hover {
		text-decoration: underline;
	}

	.crumbs span {
		color: var(--ink-2);
		font-weight: 500;
	}

	h1 {
		font-size: clamp(2.4rem, 1.4rem + 4.5vw, 4.8rem);
		line-height: 1;
		max-width: 19ch;
		text-wrap: initial;
	}

	.standfirst {
		max-width: 40rem;
		margin: 1.25rem 0 0;
		font-size: clamp(1.15rem, 1rem + 0.5vw, 1.4rem);
		line-height: 1.5;
		color: var(--ink-2);
	}

	.byline {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 1.75rem;
		padding-block: 0.9rem;
		border-block: 1px solid var(--line);
	}

	.byline p {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		margin: 0;
		font-size: 0.9rem;
		color: var(--ink-2);
	}

	.byline strong {
		color: var(--ink);
	}

	.share {
		padding: 0.45rem 0.9rem;
		font: inherit;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--ink);
		background: #fff;
		border: 1.5px solid var(--ink);
		border-radius: 999px;
		cursor: pointer;
	}

	.share:hover {
		background: var(--ink);
		color: #fff;
	}

	.lead-photo {
		margin: var(--story-space) 0;
	}

	.lead-photo :global(img) {
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border-radius: var(--radius);
	}

	figcaption {
		margin-top: 0.6rem;
		font-size: 0.875rem;
		color: var(--ink-2);
	}

	.layout {
		display: grid;
		grid-template-columns: minmax(0, 42rem) minmax(0, 17rem);
		justify-content: space-between;
		gap: 3rem;
		align-items: start;
	}

	.story-body {
		font-size: clamp(1.05rem, 1rem + 0.2vw, 1.15rem);
		line-height: 1.75;
	}

	.story-body p {
		max-width: none;
	}

	.intro {
		font-size: clamp(1.15rem, 1.05rem + 0.3vw, 1.3rem);
		line-height: 1.65;
		color: var(--ink);
	}

	/* drop cap on the opening paragraph */
	.intro::first-letter {
		float: left;
		margin: 0.35rem 0.6rem 0 0;
		font-size: 3.6em;
		font-weight: 800;
		line-height: 0.8;
		color: var(--green);
	}

	section {
		margin-top: var(--story-space);
	}

	h2 {
		font-size: clamp(1.4rem, 1.2rem + 0.5vw, 1.75rem);
		line-height: 1.15;
		margin-bottom: 1rem;
	}

	.pull {
		margin: var(--story-space) 0 0;
		padding: 0.25rem 0 0.25rem 1.5rem;
		border-left: 4px solid var(--green);
	}

	.pull p {
		margin: 0;
		font-size: clamp(1.4rem, 1.1rem + 1vw, 1.9rem);
		font-weight: 800;
		line-height: 1.25;
		letter-spacing: -0.02em;
		color: var(--ink);
	}

	.facts {
		position: sticky;
		top: 96px;
		padding: 1.5rem;
		background: var(--surface, #f3f4f2);
		border-radius: var(--radius);
	}

	.facts h2 {
		font-size: 1rem;
		margin-bottom: 1rem;
	}

	dl {
		display: grid;
		gap: 0.2rem;
		margin: 0;
		font-size: 0.95rem;
	}

	dt {
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--green-ink);
	}

	dd {
		margin: 0 0 0.8rem;
	}

	.story-end {
		margin-top: var(--story-space);
		padding-top: 1.5rem;
	}

	@media (max-width: 860px) {
		.layout {
			grid-template-columns: 1fr;
		}

		.facts {
			position: static;
			order: -1;
		}
	}
</style>
