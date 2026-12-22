<script lang="ts">
	import Photo from './Photo.svelte';
	import type { photos } from '$lib/data/photos';

	type Card = { photo: (typeof photos)[keyof typeof photos]; label: string };

	/* three captioned photo cards for a page header; they fan apart on hover */
	let { cards, label }: { cards: Card[]; label: string } = $props();
</script>

<ul class="fan" aria-label={label}>
	{#each cards as card, i (card.label)}
		<li style:--o={i - 1}>
			<Photo photo={card.photo} alt="" sizes="(max-width: 860px) 140px, 220px" />
			<span>{card.label}</span>
		</li>
	{/each}
</ul>

<style>
	.fan {
		--fan: 0.85;
		position: relative;
		height: clamp(280px, 26vw, 360px);
	}

	.fan:hover {
		--fan: 1;
	}

	li {
		position: absolute;
		left: 50%;
		top: 50%;
		width: clamp(150px, 13vw, 190px);
		padding: 0.55rem 0.55rem 0.7rem;
		background: #fff;
		border-radius: 12px;
		box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.45);
		transform: translate(-50%, -50%) translateX(calc(var(--o) * var(--fan) * 100%))
			translateY(calc(var(--o) * var(--o) * var(--fan) * 8%)) rotate(calc(var(--o) * var(--fan) * 9deg));
		z-index: calc(2 - var(--o) * var(--o));
		transition: transform 0.5s var(--ease);
	}

	li:hover {
		z-index: 3;
	}

	.fan :global(img) {
		width: 100%;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		border-radius: 7px;
	}

	span {
		display: block;
		margin-top: 0.5rem;
		color: var(--ink);
		font-size: 0.85rem;
		font-weight: 700;
	}

	/* the middle card overlaps its left edge */
	li:last-child span {
		text-align: right;
	}

	@media (max-width: 820px) {
		.fan {
			height: 250px;
		}

		li {
			width: 130px;
		}
	}
</style>
