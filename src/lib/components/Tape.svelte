<script lang="ts">
	import { reveal } from '$lib/motion';

	/* A strip of embossed label-maker tape, used as a small section label. The
	   letters punch in one at a time the first time it scrolls into view. */
	let {
		text,
		rotate = -2,
		color = 'var(--ink)'
	}: {
		text: string;
		rotate?: number;
		color?: string;
	} = $props();

	const letters = $derived([...text.toUpperCase()]);
</script>

<span class="tape" style:--r="{rotate}deg" style:--tape={color} use:reveal>
	<span class="visually-hidden">{text}</span>
	{#each letters as letter, i (i)}
		<span class="letter" style:--n={i} aria-hidden="true">{letter === ' ' ? '\u00a0' : letter}</span>
	{/each}
</span>

<style>
	.tape {
		display: inline-flex;
		align-items: center;
		padding: 0.42rem 0.9rem 0.38rem;
		background: var(--tape);
		color: #fff;
		font-family: var(--display);
		font-size: 0.8rem;
		font-weight: 800;
		letter-spacing: 0.16em;
		line-height: 1;
		rotate: var(--r);
		/* serrated ends, like it was cut with the tape cutter */
		clip-path: polygon(
			0 0, 100% 0, 99% 20%, 100% 40%, 99% 60%, 100% 80%, 100% 100%,
			0 100%, 1% 80%, 0 60%, 1% 40%, 0 20%
		);
		user-select: none;
	}

	/* raised plastic letters: lit from above, a dark rim underneath */
	.letter {
		display: inline-block;
		text-shadow:
			0 -1px 0 rgba(255, 255, 255, 0.35),
			0 1px 0 rgba(0, 0, 0, 0.45);
	}

	.tape:global([data-reveal]) .letter {
		opacity: 0;
		translate: 0 2px;
		transition:
			opacity 0.05s linear,
			translate 0.15s var(--ease);
		transition-delay: calc(0.25s + var(--n) * 45ms);
	}

	.tape:global([data-reveal][data-shown]) .letter {
		opacity: 1;
		translate: 0 0;
	}

	/* the strip itself shouldn't slide in like other revealed elements */
	.tape:global([data-reveal]) {
		opacity: 1;
		translate: none;
	}
</style>
