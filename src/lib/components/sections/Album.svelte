<script lang="ts">
	import Arrow from '../Arrow.svelte';
	import Photo from '../Photo.svelte';
	import { photos } from '$lib/data/photos';
	
	const prints = [
		{ photo: photos.stripeYoungScientist, caption: 'Stripe Young Scientist' },
		{ photo: photos.futurehackRoom, caption: 'Ideas at FutureHack' },
		{ photo: photos.teamAtLaptop, caption: 'It works!' },
		{ photo: photos.futurehackGroup, caption: 'The FutureHack crew' },
		{ photo: photos.vexCompetition, caption: 'VEX Robotics' },
		{ photo: photos.galwayOpeningDay, caption: 'Opening day in Galway' },
		{ photo: photos.dayOneHeadford, caption: 'Day one in Headford' },
		{ photo: photos.nightBuildRoom, caption: 'Late night build' },
		{ photo: photos.futurehackJudges, caption: 'Judging at FutureHack' },
		{ photo: photos.vexSecondPlace, caption: 'Second place at VEX Robotics' },
		{ photo: photos.hackclubHackathon, caption: 'Hack Club hackathon' },
		{ photo: photos.galwayClubEvening, caption: 'Galway club evening' }
	];

	let visible = $state([0, 1, 2, 3]);

	function shuffle() {
		const pool = prints.map((_, i) => i).filter((i) => !visible.includes(i));
		visible = visible.map(() => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
	}

	let viewer: HTMLDialogElement;
	let active = $state(0);
	let current = $derived(prints[active]);
	let startX = 0;

	function open(index: number) {
		active = index;
		viewer.showModal();
	}

	function turn(by: number) {
		active = (active + by + prints.length) % prints.length;
	}

	function onKey(event: KeyboardEvent) {
		if (!viewer.open) return;
		if (event.key === 'ArrowLeft') turn(-1);
		if (event.key === 'ArrowRight') turn(1);
	}

	function swipe(event: TouchEvent) {
		const dx = event.changedTouches[0].clientX - startX;
		if (Math.abs(dx) > 50) turn(dx > 0 ? -1 : 1);
	}
</script>

<svelte:window onkeydown={onKey} />

<section aria-label="Community photo album" class="album">
	<div class="prints">
		{#each visible as index, slot (slot)}
			{@const print = prints[index]}
			<button
				type="button"
				class="print"
				aria-haspopup="dialog"
				aria-label="View photo: {print.caption}"
				onclick={() => open(index)}
			>
				{#key index}
					<Photo photo={print.photo} sizes="(max-width: 900px) 36vw, (max-width: 1680px) 23vw, 380px" />
				{/key}
			</button>
		{/each}
	</div>
	<button type="button" class="shuffle" onclick={shuffle}>
		<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
			<path d="M3 5h2c5 0 9 14 14 14h2m-3-3 3 3-3 3M3 19h2c5 0 9-14 14-14h2m-3-3 3 3-3 3" />
		</svg>
		Shuffle photos
	</button>
</section>

<dialog
	bind:this={viewer}
	aria-label="Community photos"
	ontouchstart={(event) => (startX = event.touches[0].clientX)}
	ontouchend={swipe}
	onpointerdown={(event) => {
		if (event.target === viewer) viewer.close();
	}}
>
	<div class="sheet">
		<button type="button" class="close" aria-label="Close album" onclick={() => viewer.close()}>
			<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
				<path d="M4 4l12 12m0-12L4 16" />
			</svg>
		</button>
		<div class="full">
			{#key active}
				<Photo photo={current.photo} sizes="(max-width: 960px) 95vw, 900px" />
			{/key}
		</div>
		<div class="controls">
			<button type="button" class="prev" aria-label="Previous photo" onclick={() => turn(-1)}><Arrow /></button>
			<p aria-live="polite" aria-atomic="true">
				{current.caption}
				<span>{active + 1} / {prints.length}</span>
			</p>
			<button type="button" aria-label="Next photo" onclick={() => turn(1)}><Arrow /></button>
		</div>
	</div>
</dialog>

<style>
	button {
		border: 0;
		padding: 0;
		background: white;
		cursor: pointer;
	}

	.print {
		position: absolute;
		width: 20%;
		padding: clamp(0.5rem, 0.7vw, 0.8rem);
		rotate: var(--angle);
		border-radius: 3px;
		box-shadow: 0 1px 4px #16291926, 0 12px 24px -8px #122c222b;
		transition: rotate 0.35s var(--ease), scale 0.35s var(--ease);
		cursor: zoom-in;
	}

	.print::before {
		content: '';
		position: absolute;
		z-index: 1;
		width: 38%;
		height: 14%;
		top: -6%;
		left: 31%;
		rotate: var(--slant);
		background: var(--tape);
		clip-path: polygon(0 0, 100% 0, 99% 17%, 100% 25%, 98% 48%, 100% 64%, 99% 82%, 100% 100%, 0 100%, 1% 81%, 0 70%, 2% 53%, 0 36%, 1% 22%);
	}

	.print:nth-child(1) {
		--angle: -10deg;
		--slant: 4deg;
		--tape: #ffe574ca;
		top: 12%;
		left: 2%;
	}

	.print:nth-child(2) {
		--angle: 7deg;
		--slant: -12deg;
		--tape: #94dabaad;
		bottom: 12%;
		left: 6%;
		width: 21.5%;
	}

	.print:nth-child(3) {
		--angle: 9deg;
		--slant: -4deg;
		--tape: #9cd4f0bd;
		top: 12%;
		right: 2%;
	}

	.print:nth-child(4) {
		--angle: -6deg;
		--slant: 11deg;
		--tape: #ffb47bb8;
		bottom: 11%;
		right: 5%;
		width: 22%;
	}

	.print :global(img) {
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		animation: develop 0.35s var(--ease);
	}

	@keyframes develop {
		from { opacity: 0.3; }
	}

	.print:is(:hover, :focus-visible) {
		z-index: 2;
		rotate: 0deg;
		scale: 1.06;
	}

	.shuffle {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		margin-top: 1.8rem;
		padding: 0.65rem;
		background: transparent;
		color: var(--ink-2);
		font-size: 0.9rem;
		font-weight: 650;
	}

	.shuffle:hover {
		color: var(--green-ink);
	}

	.shuffle svg {
		transition: rotate 0.35s var(--ease);
	}

	.shuffle:hover svg {
		rotate: -15deg;
	}

	:global(html:has(dialog[open])) {
		overflow: hidden;
	}

	dialog {
		border: 0;
		padding: 0;
		border-radius: 12px;
		color: var(--ink);
		max-width: 94vw;
		max-height: 94dvh;
	}

	dialog::backdrop {
		background: #041b19de;
	}

	.sheet {
		padding: clamp(0.5rem, 1.4vw, 1rem);
	}

	dialog button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: #e7f6ec;
	}

	dialog button:hover {
		color: white;
		background: var(--green);
	}

	.close {
		position: absolute;
		z-index: 1;
		right: 1.35rem;
		top: 1.35rem;
		background: #fff;
		box-shadow: 0 2px 8px #0002;
	}

	.full {
		touch-action: pan-y pinch-zoom;
	}

	.full :global(img) {
		width: min(88vw, 56rem);
		height: min(66vw, 68dvh, 42rem);
		object-fit: contain;
		background: #f1f5f3;
	}

	.controls {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.9rem 0.5rem 0;
		gap: 0.6rem;
	}

	.prev :global(svg) {
		rotate: 180deg;
	}

	p {
		text-align: center;
		font-size: clamp(1rem, 2.5vw, 1.3rem);
		font-weight: 750;
		letter-spacing: -0.035em;
		line-height: 1.25;
		margin: 0;
	}

	p span {
		display: block;
		letter-spacing: 0.02em;
		font-size: 0.82rem;
		color: var(--ink-2);
		margin-top: 0.25rem;
	}

	@media (min-width: 901px) and (max-width: 1100px) {
		.print:nth-child(2) {
			left: 3%;
		}

		.print:nth-child(4) {
			right: 3%;
		}
	}

	@media (max-width: 900px) {
		.prints {
			display: flex;
			align-items: center;
			justify-content: center;
			padding: clamp(2.8rem, 8vw, 4.5rem) 0 0.5rem;
		}

		.prints .print {
			position: relative;
			inset: auto;
			flex: none;
			width: min(34vw, 14rem);
			padding: clamp(0.32rem, 1vw, 0.55rem);
		}

		.print + .print {
			margin-left: -7vw;
		}

		.print:first-child :global(img) {
			object-position: left;
		}

		.print:nth-child(odd) {
			top: -0.6rem;
		}

		.shuffle {
			margin-top: 1rem;
		}
	}
</style>
