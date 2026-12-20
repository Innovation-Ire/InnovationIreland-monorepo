<script lang="ts">
	import { projects } from '$lib/data/projects';
	import { photos } from '$lib/data/photos';
	import { reveal } from '$lib/motion';
	import Photo from './Photo.svelte';

	let { limit = undefined }: { limit?: number } = $props();

	const angles = [-2, 1.5, -1, 2.2, -1.6, 1];

	const shown = $derived(limit ? projects.slice(0, limit) : projects);
</script>

<ul class="wall" class:preview={!!limit}>
	{#each shown as p, i (p.name)}
		<li class="item" use:reveal={i % 3} style:--a="{angles[i % angles.length]}deg">
			<figure class="print">
				<div class="photo">
					<Photo photo={photos[p.photo]} sizes="(max-width: 560px) 90vw, (max-width: 860px) 50vw, 400px" />
				</div>
				<figcaption>
					{#if p.builder}<span class="builder">{p.builder}</span>{/if}
					<span class="name">{p.name}</span>
					{#if p.line}<span class="line">{p.line}</span>{/if}
				</figcaption>
			</figure>
		</li>
	{/each}
</ul>

<style>
	.wall {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 2.5rem 1.75rem;
		perspective: 1200px;
	}

	/* cards swing up into place rather than just fading */
	.item:global([data-reveal]) {
		transform: rotateX(-18deg);
		transform-origin: 50% 100%;
		transition:
			opacity 0.8s var(--ease),
			translate 0.9s var(--ease),
			transform 1s var(--ease);
		transition-delay: calc(var(--i, 0) * 90ms);
	}

	.item:global([data-shown]) {
		transform: none;
	}

	/* prints: white border, a slight angle that straightens on hover */
	.print {
		display: block;
		margin: 0;
		padding: 0.7rem 0.7rem 1.1rem;
		background: #fff;
		border-radius: 4px;
		box-shadow:
			0 0 0 1px rgba(0, 0, 0, 0.05),
			0 14px 28px -16px rgba(0, 0, 0, 0.4);
		transform: rotate(var(--a));
		transition: transform 0.4s var(--ease);
	}

	.print:hover {
		transform: rotate(0deg) scale(1.02);
	}

	.photo {
		display: block;
		aspect-ratio: 4 / 3;
		margin-bottom: 0.9rem;
		border-radius: 2px;
		overflow: hidden;
		background: var(--surface);
	}

	.photo :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	figcaption {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding-inline: 0.2rem;
	}

	.builder {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--green-ink);
	}

	.name {
		font-size: 1.3rem;
		font-weight: 800;
		letter-spacing: -0.03em;
	}

	.line {
		color: var(--ink-2);
		font-size: 0.95rem;
	}

	@media (max-width: 860px) {
		.wall {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 560px) {
		.wall {
			grid-template-columns: 1fr;
		}
	}
	/* phones: a swipeable row instead of a long stack */
	@media (max-width: 640px) {
		.wall.preview {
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

		.wall.preview::-webkit-scrollbar {
			display: none;
		}

		.wall.preview > li {
			scroll-snap-align: start;
		}
	}
</style>
