<script lang="ts">
	import Arrow from '../Arrow.svelte';
	import Button from '../Button.svelte';
	import Photo from '../Photo.svelte';
	import Sticker from '../Sticker.svelte';
	import Tape from '../Tape.svelte';
	import { photos } from '$lib/data/photos';
	import { tilt } from '$lib/motion';
</script>

<section class="wrap section story">
	<div class="prints">
		<figure use:tilt={5}>
			<Photo photo={photos.dayOneHeadford} sizes="(max-width: 760px) 65vw, 400px" />
			<figcaption>Day one</figcaption>
		</figure>
		<figure use:tilt={5}>
			<Photo photo={photos.vexSecondPlace} sizes="(max-width: 760px) 65vw, 400px" />
			<figcaption>Second place at VEX Robotics</figcaption>
		</figure>
		<div class="sticker"><Sticker rotate={-6} color="#ffda58">Co. Galway</Sticker></div>
	</div>
	<div>
		<Tape text="Our story" rotate={-1.5} />
		<h2>One room.<br />One plug socket.</h2>
		<p class="lede">
			When our school robotics team shut down, we crossed the road and asked Moyne Villa
			football club for a room. We brought our projects along every week. That little group
			in Headford became Innovation Ireland.
		</p>
		<div class="links">
			<Button variant="outline" href="/about">Our story <Arrow /></Button>
			<a href="/projects">See member projects <Arrow /></a>
		</div>
	</div>
</section>

<style>
	.story {
		display: grid;
		grid-template-columns: 1.1fr 1fr;
		align-items: center;
		gap: clamp(3rem, 8vw, 7rem);
	}

	.lede {
		margin-block: 1.5rem 2rem;
	}

	.links, .links > a:not(:global(.btn)) {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 1.2rem;
	}

	.links > a:not(:global(.btn)) {
		font-size: 1rem;
		font-weight: 700;
		text-decoration: none;
		gap: 0.45rem;
		color: var(--green-ink);
	}

	.links a:hover {
		color: var(--ink);
	}

	.prints {
		position: relative;
		aspect-ratio: 1.35;
	}

	figure {
		position: absolute;
		top: 1%;
		left: 3%;
		width: 65%;
		margin: 0;
		background: white;
		padding: 2%;
		border-radius: 4px;
		box-shadow: 0 8px 25px #082d281c, 0 0 0 1px #082d280f;
		rotate: -7deg;
		transform: perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
	}

	figure + figure {
		top: auto;
		bottom: 0;
		left: 34%;
		rotate: 6deg;
	}

	figure:hover {
		z-index: 1;
	}

	/* corners taped down diagonally, like a scrapbook page */
	figure::before {
		content: '';
		position: absolute;
		z-index: 1;
		top: 1%;
		left: -6%;
		width: 22%;
		height: 9%;
		rotate: -40deg;
		background: #94dabaad;
		clip-path: polygon(0 0, 100% 0, 99% 17%, 100% 25%, 98% 48%, 100% 64%, 99% 82%, 100% 100%, 0 100%, 1% 81%, 0 70%, 2% 53%, 0 36%, 1% 22%);
	}

	figure + figure::before {
		top: auto;
		left: auto;
		bottom: 2%;
		right: -6%;
		background: #ffb47bb8;
	}

	figure :global(img) {
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}

	figcaption {
		padding: 0.6rem 0 0.2rem;
		font-size: clamp(0.64rem, 1.2vw, 0.9rem);
		font-weight: 600;
		text-align: center;
	}

	figure:first-child figcaption {
		text-align: left;
		padding-left: 8%;
	}

	.sticker {
		position: absolute;
		top: 1%;
		left: 43%;
		z-index: 2;
	}

	@media (max-width: 760px) {
		.story {
			grid-template-columns: 1fr;
		}

		.prints {
			max-width: 30rem;
			width: 100%;
			margin-inline: auto;
		}
	}
</style>
