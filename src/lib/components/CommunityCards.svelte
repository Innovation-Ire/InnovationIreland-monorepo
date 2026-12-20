<script lang="ts">
	import IrelandMap from './IrelandMap.svelte';
	import { communities } from '$lib/data/communities';
	import { links } from '$lib/data/site';
	import { reveal } from '$lib/motion';
</script>

<ul class="cards">
	{#each communities as c, i (c.id)}
		<li use:reveal={i}>
			<a class="card" href="{links.join}?community={c.id}">
				<span class="locator"><IrelandMap mini tone="light" highlight={c.id} /></span>
				<span class="county">{c.county}</span>
				<span class="name">{c.name}</span>
				{#if c.blurb}<span class="blurb">{c.blurb}</span>{/if}
				{#if c.frequency}<span class="county">{c.frequency}</span>{/if}
				<span class="go">Join {c.name}</span>
			</a>
		</li>
	{/each}
	<li use:reveal={communities.length}>
		<a class="card start" href={links.startCommunity}>
			<span class="plus" aria-hidden="true">+</span>
			<span class="county">Your town</span>
			<span class="name">Nothing near you?</span>
			<span class="blurb">Email us about starting a local group.</span>
			<span class="go">Start a community</span>
		</a>
	</li>
</ul>

<style>
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
		gap: 1rem;
		perspective: 1000px;
	}

	li {
		display: flex;
	}

	.card {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		width: 100%;
		padding: 1.25rem;
		background: #fff;
		border: 1px solid var(--line);
		border-radius: 16px;
		text-decoration: none;
		transition:
			transform 0.35s var(--ease),
			border-color 0.2s,
			box-shadow 0.35s var(--ease);
	}

	.card:hover {
		border-color: #cdd2cc;
		box-shadow: 0 18px 30px -20px rgba(0, 0, 0, 0.3);
	}

	.locator {
		display: block;
		height: 120px;
		margin: -0.25rem 0 0.9rem;
	}

	.county {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--ink-3);
	}

	.name {
		font-size: 1.6rem;
		font-weight: 800;
		letter-spacing: -0.035em;
		line-height: 1.1;
	}

	.blurb {
		color: var(--ink-2);
		font-size: 0.95rem;
		line-height: 1.45;
	}

	.go {
		margin-top: auto;
		padding-top: 1rem;
		font-weight: 700;
		font-size: 0.9rem;
		color: var(--green-ink);
	}

	.start {
		border: 1.5px dashed #bfc5c0;
		background: transparent;
	}

	.start:hover {
		border-color: var(--orange);
	}

	.plus {
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3rem;
		margin: 2.25rem 0 2.6rem;
		border-radius: 50%;
		background: var(--orange);
		color: #fff;
		font-size: 1.6rem;
		font-weight: 700;
		line-height: 1;
	}

	.start .go {
		color: #c4541b;
	}
	/* phones: a swipeable row instead of a long stack */
	@media (max-width: 640px) {
		.cards {
			grid-template-columns: none;
			grid-auto-flow: column;
			grid-auto-columns: 78%;
			overflow-x: auto;
			overscroll-behavior-x: contain;
			scroll-snap-type: x mandatory;
			margin-inline: calc(var(--gutter) * -1);
			padding: 0.5rem var(--gutter) 1.25rem;
			scroll-padding-inline: var(--gutter);
			scrollbar-width: none;
		}

		.cards::-webkit-scrollbar {
			display: none;
		}

		.cards > li {
			scroll-snap-align: start;
		}
	}
</style>
