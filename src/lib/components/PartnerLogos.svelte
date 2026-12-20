<script lang="ts">
	import { partners } from '$lib/data/partners';
	import { reveal } from '$lib/motion';

	let { showKind = false }: { showKind?: boolean } = $props();
</script>

<ul class="logos">
	{#each partners as p, i (p.name)}
		<li use:reveal={i % 4}>
			<svelte:element
				this={p.href ? 'a' : 'div'}
				class="tile"
				href={p.href}
				target={p.href ? '_blank' : undefined}
				rel={p.href ? 'noreferrer' : undefined}
			>
				<span class="frame">
					{#if p.logo}
						<img src={p.logo} alt="{p.name} logo" loading="lazy" />
					{:else}
						<span class="fallback">{p.name}</span>
					{/if}
				</span>
				{#if showKind}
					<span class="text">
						<span class="name">{p.name}</span>
						<span class="kind">{p.kind}</span>
					</span>
				{:else}
					<span class="visually-hidden">{p.name}</span>
				{/if}
			</svelte:element>
		</li>
	{/each}
</ul>

<style>
	/* one open row of logos, no boxes; wraps on narrow screens */
	.logos {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 2.5rem 1.5rem;
	}

	.tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.85rem;
		max-width: 8rem;
		text-align: center;
		text-decoration: none;
	}

	.frame {
		display: grid;
		place-items: center;
		height: 56px;
	}

	/* fixed box so logos without an intrinsic size (some SVGs) still show */
	img {
		width: 110px;
		height: 52px;
		object-fit: contain;
		filter: grayscale(1);
		opacity: 0.75;
		transition:
			filter 0.3s,
			opacity 0.3s,
			scale 0.4s var(--ease);
	}

	.tile:hover img {
		filter: none;
		opacity: 1;
		scale: 1.06;
	}

	.fallback {
		font-weight: 700;
	}

	.text {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.name {
		font-weight: 600;
		font-size: 0.95rem;
	}

	.kind {
		font-size: 0.85rem;
		color: var(--ink-3);
	}

	@media (max-width: 600px) {
		.logos {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.tile {
			max-width: none;
		}
	}
</style>
