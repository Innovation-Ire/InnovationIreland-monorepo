<script lang="ts">
	import Hero from '$lib/components/sections/Hero.svelte';
	import Supporters from '$lib/components/sections/Supporters.svelte';
	import Story from '$lib/components/sections/Story.svelte';
	import IrelandMap from '$lib/components/IrelandMap.svelte';
	import EventList from '$lib/components/EventList.svelte';
	import Photo from '$lib/components/Photo.svelte';
	import Button from '$lib/components/Button.svelte';
	import Arrow from '$lib/components/Arrow.svelte';
	import { tilt } from '$lib/motion';
	import { communities } from '$lib/data/communities';
	import { recentEvents, upcomingEvents } from '$lib/data/events';
	import { photos } from '$lib/data/photos';
	import { links } from '$lib/data/site';

	let highlight = $state<string | null>(null);
</script>

<svelte:head>
	<title>Innovation Ireland – Ireland’s home for young builders</title>
	<meta
		name="description"
		content="Innovation Ireland is a nonprofit community of 100+ young builders across Ireland. Join a local community, build projects and take part in hackathons."
	/>
</svelte:head>

<div class="home">
	<Hero />
	<Supporters />

	<section id="communities" class="section">
		<div class="wrap local">
			<div>
				<h2>Find your community.</h2>
				<p class="lede">Pick a group on the map or the list to join. No experience needed.</p>
				<ul>
					{#each communities as community, i (community.id)}
						<li>
							<a
								href="{links.join}?community={community.id}"
								class:active={highlight === community.id}
								onpointerenter={() => (highlight = community.id)}
								onpointerleave={() => (highlight = null)}
								onfocus={() => (highlight = community.id)}
								onblur={() => (highlight = null)}
							>
								<span class="number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
								<strong>{community.name}</strong>
								<span>{community.county}</span>
								<Arrow />
							</a>
						</li>
					{/each}
				</ul>
				<p class="start">No group nearby? <a href={links.startCommunity}>Start a community <Arrow /></a></p>
			</div>
			<div class="island"><IrelandMap tone="light" linked bind:highlight /></div>
		</div>
	</section>

	<section class="section events tint">
		<div class="wrap">
			<div class="title">
				<h2>{upcomingEvents.length ? 'Upcoming events.' : 'Recent events.'}</h2>
				<Button variant="outline" href="/events">All events <Arrow /></Button>
			</div>
			{#if upcomingEvents.length}
				<EventList />
			{:else}
				<ol>
					{#each recentEvents.slice(0, 3) as event (event.date + event.name)}
						<li>
							<a href={event.writeup || event.href || '/events'}>
								{#if event.photo}
									<div class="photo" use:tilt={6}>
										<Photo photo={photos[event.photo]} sizes="(max-width: 760px) 95vw, 400px" position={event.photoPosition} />
									</div>
								{/if}
								<time datetime={event.date}>{event.when}</time>
								<h3>{event.name} <Arrow /></h3>
								<p>{event.venue}</p>
							</a>
						</li>
					{/each}
				</ol>
			{/if}
		</div>
	</section>

	<Story />

	<section class="join green grid-lines">
		<div class="wrap">
			<h2>Come build with us.</h2>
			<p>Free to join. No experience needed.</p>
			<Button href={links.join} variant="secondary" size="lg">Join the community <Arrow /></Button>
		</div>
	</section>
</div>

<style>
	.home {
		--sans: var(--display);
		--ink: #09271e;
		--ink-2: #38534b;
		--green: #00834a;
		--green-deep: #005533;
		--line: #dbe7e2;
		--space: clamp(4rem, 7vw, 7rem);
		font-family: var(--sans);
		color: var(--ink);
	}

	.home :global(h2) {
		font-size: clamp(2.45rem, 4.1vw, 4rem);
		letter-spacing: -0.06em;
	}

	#communities {
		padding-top: clamp(2.5rem, 4vw, 4rem);
		scroll-margin-top: clamp(68px, 6.5vw, 96px);
	}

	.local {
		display: grid;
		grid-template-columns: 1.1fr 1fr;
		gap: 5vw;
		align-items: center;
	}

	.lede {
		margin-block: 1.25rem 2rem;
	}

	.island {
		height: clamp(26rem, 38vw, 35rem);
	}

	ul {
		border-top: 1px solid var(--line);
	}

	ul a {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.875rem 0;
		border-bottom: 1px solid var(--line);
		text-decoration: none;
		transition: color 0.2s, padding 0.2s;
	}

	ul a.active {
		color: var(--green-ink);
		padding-left: 0.5rem;
	}

	ul .number {
		margin: 0;
		color: var(--green-ink);
		font: 600 0.85rem ui-monospace, monospace;
	}

	strong {
		font-size: 1.35rem;
		letter-spacing: -0.03em;
	}

	ul span {
		margin-left: auto;
		color: var(--ink-2);
		font-size: 0.95rem;
	}

	.start {
		margin: 1.5rem 0 0;
	}

	.start a {
		display: inline-flex;
		gap: 0.35rem;
		align-items: center;
		color: var(--green-ink);
		font-weight: 700;
		text-decoration: none;
	}

	.events {
		background-color: #ebf8ff;
		--minor: #00506d08;
		--major: #00506d09;
	}

	.title, h3 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.title {
		margin-bottom: 2.5rem;
		flex-wrap: wrap;
	}

	ol {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 1.5rem;
	}

	ol a {
		display: block;
		text-decoration: none;
	}

	.photo {
		position: relative;
		margin-bottom: 1.35rem;
		padding: 0.55rem;
		background: #fff;
		border-radius: 3px;
		box-shadow: 0 1px 4px #16291922, 0 14px 26px -12px #122c2240;
		rotate: var(--angle, -1.5deg);
		transform: perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
		transition:
			rotate 0.35s var(--ease),
			transform 0.35s var(--ease),
			box-shadow 0.35s var(--ease);
	}

	/* a strip of masking tape holding each print to the page */
	.photo::before {
		content: '';
		position: absolute;
		z-index: 1;
		top: -0.7rem;
		left: 36%;
		width: 28%;
		height: 1.6rem;
		rotate: var(--slant, 3deg);
		background: var(--tape, #ffe574ca);
		clip-path: polygon(0 0, 100% 0, 99% 17%, 100% 25%, 98% 48%, 100% 64%, 99% 82%, 100% 100%, 0 100%, 1% 81%, 0 70%, 2% 53%, 0 36%, 1% 22%);
	}

	li:nth-child(2) .photo {
		--angle: 1.2deg;
		--slant: -6deg;
		--tape: #9cd4f0bd;
	}

	li:nth-child(3) .photo {
		--angle: -0.8deg;
		--slant: 8deg;
		--tape: #ffb47bb8;
	}

	.photo :global(img) {
		aspect-ratio: 3 / 2;
		width: 100%;
		object-fit: cover;
	}

	ol a:is(:hover, :focus-visible) .photo {
		rotate: 0deg;
		box-shadow: 0 1px 4px #16291922, 0 26px 34px -16px #122c2250;
	}

	time {
		color: var(--green-ink);
		font-size: 0.875rem;
		font-weight: 700;
	}

	h3 {
		margin: 0.5rem 0;
		letter-spacing: -0.04em;
	}

	h3 :global(svg) {
		flex-shrink: 0;
		rotate: -45deg;
	}

	ol p {
		color: var(--ink-2);
		font-size: 1rem;
		margin: 0;
	}

	.join {
		padding-block: var(--space);
		text-align: center;
	}

	.join p {
		font-size: var(--fs-lg);
		margin: 1rem 0 1.75rem;
	}

	/* the hovered community's number turns into the same orange pin as the map */
	ul .number {
		padding: 0.15rem 0.3rem;
		border-radius: 3px;
		transition:
			background-color 0.2s,
			color 0.2s,
			rotate 0.25s var(--ease);
	}

	ul a.active .number {
		background: #ff752c;
		color: #fff;
		rotate: -6deg;
	}

	@media (max-width: 760px) {
		.local, ol {
			grid-template-columns: 1fr;
			gap: 2.75rem;
		}

		ul a {
			gap: 0.6rem;
		}

		strong {
			font-size: 1.12rem;
		}

		ul span {
			font-size: 0.82rem;
		}

		.island {
			height: min(105vw, 26rem);
		}
	}
</style>
