<script lang="ts">
	import { onMount } from 'svelte';
	import { partners } from '$lib/data/partners';
	import { communityCount, links, memberCount } from '$lib/data/site';

	const logo = (name: string) => partners.find((p) => p.name === name)?.logo;

	/* each way to help, with the partner who already does it (or an open slot) */
	const perks = [
		{ tab: 'A room', partner: 'Moyne Villa F.C.', line: 'gave us our very first room, back when we were one group in Headford.' },
		{ tab: 'Hackathons', partner: 'PorterShed', line: 'hosts our meet-ups and hackathons in Galway.' },
		{ tab: 'Funding', partner: 'ISE @ UL', line: 'backed our Galway City opening day.' },
		{ tab: 'Mentors', partner: null, line: 'Engineers who can mentor members on their projects. This slot is still open.' }
	];

	let active = $state(0);
	let held = $state(false);
	const perk = $derived(perks[active]);

	// cycles through the perks until someone hovers or picks one
	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const timer = setInterval(() => {
			if (!held) active = (active + 1) % perks.length;
		}, 3500);
		return () => clearInterval(timer);
	});
</script>

<div
	class="pass"
	role="group"
	aria-label="Ways partners help"
	onpointerenter={() => (held = true)}
	onpointerleave={() => (held = false)}
	onfocusin={() => (held = true)}
>
	<div class="main">
		<p class="kicker"><span>Partner pass</span><span>No. 001</span></p>
		<div class="tabs" role="tablist" aria-label="Ways to help">
			{#each perks as p, i (p.tab)}
				<button
					type="button"
					role="tab"
					id="perk-tab-{i}"
					aria-selected={active === i}
					aria-controls="perk-panel"
					class:on={active === i}
					onclick={() => {
						active = i;
						held = true;
					}}
				>
					{p.tab}
				</button>
			{/each}
		</div>
		<div class="panel" id="perk-panel" role="tabpanel" aria-labelledby="perk-tab-{active}">
			{#key active}
				<div class="perk">
					{#if perk.partner}
						<span class="logo"><img src={logo(perk.partner)} alt="" /></span>
						<p><strong>{perk.partner}</strong> {perk.line}</p>
					{:else}
						<span class="stamp">Wanted</span>
						<p>{perk.line} <a href={links.becomePartner}>Could it be you?</a></p>
					{/if}
				</div>
			{/key}
		</div>
	</div>
	<div class="stub" aria-hidden="true">
		<span class="admit">Admit</span>
		<strong>{memberCount}</strong>
		<span>young builders across {communityCount} communities</span>
	</div>
</div>

<style>
	.pass {
		--notch: 18px;
		--stub: 9.5rem;
		display: grid;
		grid-template-columns: minmax(0, 1fr) var(--stub);
		max-width: 37rem;
		margin-left: auto;
		color: var(--ink);
		background: #fff;
		border-radius: 18px;
		box-shadow: 0 30px 60px -28px rgba(0, 0, 0, 0.55);
		rotate: -2deg;
		/* half-circle bites where the stub tears off */
		mask:
			radial-gradient(circle var(--notch) at calc(100% - var(--stub)) 0, #0000 98%, #000) top / 100% 51%
				no-repeat,
			radial-gradient(circle var(--notch) at calc(100% - var(--stub)) 100%, #0000 98%, #000) bottom /
				100% 51% no-repeat;
	}

	.main {
		display: grid;
		gap: 1.1rem;
		padding: 1.5rem 1.5rem 1.6rem;
	}

	.kicker {
		display: flex;
		justify-content: space-between;
		margin: 0;
		font: 600 0.75rem ui-monospace, monospace;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--green-ink);
	}

	.kicker span + span {
		color: var(--ink-3);
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.tabs button {
		padding: 0.4rem 0.8rem;
		font: inherit;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--ink);
		border-radius: 999px;
		cursor: pointer;
		transition:
			background-color 0.2s,
			color 0.2s;
	}

	.tabs button:hover {
		background: #fff;
	}

	.tabs button.on {
		background: var(--green-deep);
		border-color: var(--green-deep);
		color: #fff;
	}

	.panel {
		min-height: 8.5rem;
	}

	.perk {
		display: grid;
		gap: 0.75rem;
		animation: in 0.4s var(--ease);
	}

	@keyframes in {
		from {
			opacity: 0;
			translate: 0 6px;
		}
	}

	.logo {
		display: grid;
		place-items: start;
		height: 48px;
	}

	.logo img {
		height: 48px;
		width: auto;
		max-width: 140px;
		object-fit: contain;
	}

	.stamp {
		justify-self: start;
		padding: 0.2rem 0.7rem;
		font: 800 1.1rem var(--display);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #d9631c;
		border: 2.5px solid #d9631c;
		border-radius: 6px;
		rotate: -6deg;
	}

	.perk p {
		margin: 0;
		font-size: 1rem;
		line-height: 1.5;
		color: var(--ink-2);
	}

	.perk strong {
		color: var(--ink);
	}

	.perk a {
		color: var(--green-ink);
		font-weight: 700;
	}

	.stub {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.2rem;
		padding: 1.25rem;
		background: #eaf6ef;
		border-left: 2px dashed #bfd9c9;
		border-radius: 0 18px 18px 0;
	}

	.admit {
		font: 600 0.7rem ui-monospace, monospace;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--green-ink);
	}

	.stub strong {
		font-size: 2.6rem;
		font-weight: 850;
		letter-spacing: -0.05em;
		line-height: 1;
	}

	.stub span:last-child {
		font-size: 0.85rem;
		line-height: 1.35;
		color: var(--ink-2);
	}

	@media (max-width: 900px) {
		.pass {
			margin: 0;
			rotate: 0deg;
		}
	}

	@media (max-width: 520px) {
		.pass {
			grid-template-columns: 1fr;
			mask: none;
		}

		.stub {
			border-left: 0;
			border-top: 2px dashed #bfd9c9;
			border-radius: 0 0 18px 18px;
		}
	}
</style>
