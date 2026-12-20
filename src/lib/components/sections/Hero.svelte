<script lang="ts">
	import Arrow from '../Arrow.svelte';
	import Button from '../Button.svelte';
	import Album from './Album.svelte';
	import Sticker from '../Sticker.svelte';
	import { links, memberCount } from '$lib/data/site';
	import { communities } from '$lib/data/communities';
</script>

<section class="hero" aria-labelledby="intro">
	<div class="board" data-drag-area>
		<div class="copy">
			<span class="peel free" aria-hidden="true">
				<Sticker draggable rotate={8}>Free to join</Sticker>
			</span>
			<span class="peel led" aria-hidden="true">
				<Sticker draggable shape="circle" color="#ffda58" rotate={-12}>Youth-led</Sticker>
			</span>
			<a class="members" href="#communities">
				<span class="faces" aria-hidden="true">
					{#each [0, 1, 2, 3] as index}
						<span style:background-position-x="{index * 100 / 3}%"></span>
					{/each}
				</span>
				<span><strong>{memberCount}</strong> members across <strong>{communities.length}</strong> communities</span>
			</a>
			<h1 id="intro">Ireland’s home for<br /><span>young builders.</span></h1>
			<p>
				Build projects, make friends and take part in hackathons
				with our free, youth-led community across Ireland.
			</p>
			<div class="actions">
				<Button href={links.join} size="lg">Join the community <Arrow /></Button>
				<Button href="/events" size="lg" variant="outline">Explore events</Button>
			</div>
		</div>
		<Album />
	</div>
</section>

<style>
	.hero {
		margin-top: clamp(76px, 6.5vw, 96px);
		overflow: clip;
		text-align: center;
		background-color: #f9fbf9;
		background-image: radial-gradient(circle, #183a2924 0.85px, transparent 1px);
		background-size: 19px 19px;
		border-bottom: 1px solid var(--line);
	}

	.board {
		position: relative;
		max-width: 1680px;
		margin-inline: auto;
		padding-block: clamp(5rem, 6.4vw, 7rem) clamp(3.5rem, 5vw, 5.5rem);
	}

	.copy {
		position: relative;
		margin-inline: auto;
		width: fit-content;
		max-width: 100%;
	}

	/* stickers slapped on the board; visitors can peel them off and move them.
	   No z-index here, so the sticker's own one stacks against the photos. */
	.peel {
		position: absolute;
	}

	.free {
		top: -2.9rem;
		right: 6%;
	}

	.led {
		bottom: 2.6rem;
		left: -4.5rem;
	}

	h1 {
		font-size: min(6.5vw, 6.85rem);
		font-weight: 850;
		letter-spacing: -0.064em;
		line-height: 0.98;
		color: #0e241c;
	}

	h1 span {
		color: var(--green);
	}

	p {
		margin: 1.65rem auto 2rem;
		max-width: min(53ch, 46vw);
		font-size: clamp(1.07rem, 1.45vw, 1.375rem);
		line-height: 1.5;
		font-weight: 500;
		color: var(--ink-2);
		letter-spacing: -0.023em;
		text-wrap: balance;
	}

	.actions, .members, .faces {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.actions {
		gap: 1rem;
	}

	.actions :global(.btn) {
		--lift: 4px;
		gap: 0.7rem;
		font-size: 1.04rem;
		letter-spacing: -0.02em;
		height: 3.35rem;
		border-radius: 13px;
	}

	.members {
		margin: 0 auto 1.75rem;
		width: fit-content;
		gap: 0.75rem;
		font-size: 0.92rem;
		font-weight: 550;
		letter-spacing: -0.02em;
		text-decoration: none;
	}

	.members strong {
		font-weight: 800;
	}

	.faces span {
		width: 2.1rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #fff url('/img/members.webp') 0 center / 400% 100%;
		border: 2px solid #fff;
		box-shadow: 0 2px 2px #142e451f;
		transition: transform 0.3s var(--ease);
	}

	.faces span + span {
		margin-left: -0.52rem;
	}

	.members:hover .faces span:nth-child(odd) {
		transform: translateY(-4px);
	}

	@media (max-width: 1010px) {
		.hero {
			margin-top: 68px;
		}
	}

	@media (min-width: 901px) and (max-width: 1060px) {
		.actions :global(.btn) {
			font-size: 0.95rem;
			padding-inline: 1.1rem;
		}
	}

	@media (max-width: 900px) {
		.peel {
			display: none;
		}

		.board {
			padding: 3.8rem 0 2rem;
		}

		h1 {
			font-size: min(10.9vw, 4.35rem);
		}

		p {
			max-width: min(49ch, 88vw);
		}
	}

	@media (max-width: 580px) {
		.board {
			padding-top: 2.65rem;
		}

		.members {
			font-size: clamp(0.75rem, 3.15vw, 0.9rem);
			margin-bottom: 1.45rem;
			gap: 0.55rem;
		}

		.faces span {
			width: 1.75rem;
		}

		h1 {
			font-size: 11.3vw;
			line-height: 1.02;
		}

		p {
			font-size: 1rem;
			margin: 1.25rem auto 1.5rem;
			max-width: min(88vw, 37ch);
		}

		.actions {
			gap: 0.6rem;
		}

		.actions :global(.btn) {
			gap: 0.4rem;
			font-size: clamp(0.8rem, 3.6vw, 1rem);
			padding: 0 3.5vw;
			height: 2.9rem;
			border-radius: 11px;
		}

		.actions :global(svg) {
			width: 1.1rem;
		}
	}
</style>
