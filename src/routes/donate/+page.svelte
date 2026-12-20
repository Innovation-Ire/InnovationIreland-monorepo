<script lang="ts">
	import PageHero from '$lib/components/PageHero.svelte';
	import Button from '$lib/components/Button.svelte';
	import Photo from '$lib/components/Photo.svelte';
	import { links } from '$lib/data/site';
	import { photos } from '$lib/data/photos';

	const funds = [
		{ photo: photos.galwayOpeningDay, label: 'Community nights' },
		{ photo: photos.futurehackRoom, label: 'Hackathons' },
		{ photo: photos.vexCompetition, label: 'Hardware and tools' }
	];
</script>

<svelte:head>
	<title>Support - Innovation Ireland</title>
	<meta name="color-scheme" content="light" />
	<meta
		name="description"
		content="Support Innovation Ireland's communities, projects and events for young builders across Ireland. Donate through HCB."
	/>
</svelte:head>

<PageHero
	title="Help young people build."
	lede="Support the communities, projects and events that bring young builders together across Ireland."
>
	<Button href="#donate" size="lg" variant="secondary">Choose an amount</Button>
	{#snippet aside()}
		<!-- what support pays for; the cards fan apart on hover -->
		<ul class="funds" aria-label="What your support pays for">
			{#each funds as fund, i (fund.label)}
				<li style:--o={i - 1}>
					<Photo photo={fund.photo} alt="" sizes="(max-width: 860px) 140px, 220px" />
					<span>{fund.label}</span>
				</li>
			{/each}
		</ul>
	{/snippet}
</PageHero>

<section class="section" id="donate" aria-labelledby="donate-heading">
	<div class="wrap grid">
		<div class="copy">
			<h2 id="donate-heading">Support the next project.</h2>
			<p class="lede">
				Your donation supports Innovation Ireland, from weekly community nights to hackathons.
			</p>
			<p>
				Donations are processed by HCB under our Spark Innovation Hub account. Choose a one-time
				or monthly donation in the form.
			</p>
			<p>
				Having trouble with the form?
				<a class="text-link" href={links.donationForm} target="_blank" rel="noopener noreferrer">
					Open the donation page in a new tab</a
				>.
			</p>
		</div>
		<iframe
			src={links.donationForm}
			title="Donate to Innovation Ireland through HCB"
			allow="payment"
		></iframe>
	</div>
</section>

<style>
	.funds {
		--fan: 0.85;
		position: relative;
		height: clamp(280px, 26vw, 360px);
	}

	.funds:hover {
		--fan: 1;
	}

	.funds li {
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

	.funds li:hover {
		z-index: 3;
	}

	.funds :global(img) {
		width: 100%;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		border-radius: 7px;
	}

	.funds span {
		display: block;
		margin-top: 0.5rem;
		color: var(--ink);
		font-size: 0.85rem;
		font-weight: 700;
	}

	/* the middle card overlaps its left edge */
	.funds li:last-child span {
		text-align: right;
	}

	#donate {
		scroll-margin-top: 80px;
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
		gap: 2rem clamp(2rem, 6vw, 5rem);
		align-items: start;
	}

	h2 {
		margin-bottom: 1.5rem;
	}

	.copy p:not(.lede) {
		color: var(--ink-2);
	}

	iframe {
		display: block;
		width: 100%;
		height: 1300px;
		color-scheme: light;
		background: var(--bg);
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}

	@media (max-width: 820px) {
		.grid {
			grid-template-columns: 1fr;
		}

		iframe {
			height: 1600px;
		}

		.funds {
			height: 250px;
		}

		.funds li {
			width: 130px;
		}
	}
</style>
