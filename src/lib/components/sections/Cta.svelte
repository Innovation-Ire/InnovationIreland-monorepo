<script lang="ts">
	import Button from '../Button.svelte';
	import { links } from '$lib/data/site';
	import { photos } from '$lib/data/photos';
	import { scrollProgress } from '$lib/motion';
	import Photo from '../Photo.svelte';

	const cards = [
		{ photo: photos.scifestAwards, label: 'SciFest' },
		{ photo: photos.futurehackRoom, label: 'FutureHack' },
		{ photo: photos.vexSecondPlace, label: 'VEX Robotics' }
	];
</script>

<section class="cta green" use:scrollProgress>
	<div class="wrap grid">
		<div>
			<h2>Join a community<br /><span class="accent">near you.</span></h2>
			<p class="lede">
				Meet other young people and work on your projects together. Free to join, with no
				experience needed.
			</p>
			<div class="actions">
				<Button href={links.join} size="lg" variant="secondary">Join a community</Button>
				<Button href={links.startCommunity} size="lg" variant="outline">Start one</Button>
				<Button href={links.donate} size="lg" variant="outline">
					Support
				</Button>
			</div>
		</div>

		<!-- a stack of photo cards that fans out as the section scrolls into view -->
		<div class="deck" aria-hidden="true">
			{#each cards as card, i (card.label)}
				<figure class="card" style:--o={i - 1}>
					<Photo photo={card.photo} alt="" sizes="(max-width: 860px) 160px, 240px" />
					<figcaption>{card.label}</figcaption>
				</figure>
			{/each}
		</div>
	</div>
</section>

<style>
	.cta {
		--p: 0.5;
		padding-block: var(--space);
		overflow: hidden;
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
		gap: 3rem;
		align-items: center;
	}

	h2 {
		font-size: clamp(2.4rem, 1.4rem + 4vw, 4.8rem);
		letter-spacing: -0.04em;
		margin-bottom: 1.5rem;
	}

	.accent {
		color: var(--ink);
	}

	.lede {
		color: rgba(255, 255, 255, 0.88);
		margin-bottom: 2.25rem;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.deck {
		/* 0 while the section enters, 1 by the time it is centred */
		--fan: clamp(0, calc((var(--p) - 0.12) * 2.8), 1);
		position: relative;
		height: clamp(300px, 30vw, 400px);
		perspective: 1200px;
	}

	.card {
		position: absolute;
		left: 50%;
		top: 50%;
		width: clamp(180px, 17vw, 240px);
		margin: 0;
		padding: 0.6rem 0.6rem 0.75rem;
		background: #fff;
		border-radius: 12px;
		box-shadow:
			0 1px 0 rgba(0, 0, 0, 0.06),
			0 18px 40px -16px rgba(0, 0, 0, 0.45);
		transform: translate(-50%, -50%)
			translateX(calc(var(--o) * var(--fan) * 62%))
			translateY(calc(var(--o) * var(--o) * var(--fan) * 8%))
			rotateZ(calc(var(--o) * var(--fan) * 9deg))
			rotateY(calc(var(--o) * var(--fan) * -14deg));
		z-index: calc(2 - var(--o) * var(--o));
	}

	.card :global(img) {
		width: 100%;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		border-radius: 7px;
	}

	figcaption {
		margin-top: 0.55rem;
		color: var(--ink);
		font-size: 0.85rem;
		font-weight: 700;
	}

	@media (max-width: 860px) {
		.grid {
			grid-template-columns: 1fr;
		}

		.deck {
			order: -1;
			height: 300px;
		}

		.card {
			width: 140px;
		}
	}

	@media (max-width: 520px) {
		.actions {
			flex-direction: column;
			align-items: stretch;
		}

		.deck {
			height: 250px;
		}
	}
</style>
