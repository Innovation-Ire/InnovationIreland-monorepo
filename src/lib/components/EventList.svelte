<script lang="ts">
	import Button from './Button.svelte';
	import { upcomingEvents } from '$lib/data/events';
	import { links, portal } from '$lib/data/site';
	import { reveal } from '$lib/motion';

	let { detailed = false }: { detailed?: boolean } = $props();

	const external = (href: string) => /^https?:/.test(href);
</script>

{#if portal}
	<article class="turas" use:reveal>
		<h3>Turas</h3>
		<Button href={portal + '/events/turas'}>Open Turas</Button>
	</article>
{/if}

{#if upcomingEvents.length === 0 && !portal}
	<div class="empty" use:reveal>
		<p class="empty-title">No upcoming events announced.</p>
		<p>We're planning the next one. Join a community to hear about it first.</p>
		<Button href={links.join} variant="outline">Join a community</Button>
	</div>
{:else if upcomingEvents.length}
<ol class="events">
	{#each upcomingEvents as ev, i (ev.name)}
		<li use:reveal={i}>
			<article class="ticket" class:first={i === 0}>
				<div class="main">
					{#if i === 0}<span class="badge">Next up</span>{/if}
					<h3>{ev.name}</h3>
					<p class="meta">
						<span>{ev.venue}{ev.city !== 'TBC' ? `, ${ev.city}` : ''}</span>
						<span>{ev.audience}</span>
					</p>
					{#if detailed || i === 0}
						<p class="desc">{ev.description}</p>
					{/if}
					{#if ev.pdf}
						<a class="pdf" href={ev.pdf} target="_blank" rel="noreferrer">
							{ev.pdfLabel ?? 'Download PDF'}
						</a>
					{/if}
				</div>

				<div class="stub">
					<span class="admit">Admit one</span>
					<span class="when">{ev.when}</span>
					{#if ev.dateNote}<span class="note">{ev.dateNote}</span>{/if}
					<span class="act">
						<Button
							href={ev.href}
							variant={i === 0 ? 'primary' : 'outline'}
							target={external(ev.href) ? '_blank' : undefined}
							rel={external(ev.href) ? 'noreferrer' : undefined}
						>
							{ev.cta}
						</Button>
					</span>
				</div>
			</article>
		</li>
	{/each}
</ol>
{/if}

<style>
	.turas {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 1rem;
		padding-block: 1.5rem;
		border-block: 1px solid var(--line);
		margin-bottom: 1.25rem;
	}

	.turas h3 {
		margin: 0;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.4rem;
		padding: 1.75rem 2rem 1.5rem;
		border: 1.5px dashed #bfc5c0;
		border-radius: 16px;
	}

	.empty p {
		margin: 0;
		color: var(--ink-2);
	}

	.empty .empty-title {
		color: var(--ink);
		font-size: var(--fs-h3);
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	.empty :global(.btn) {
		margin-top: 0.9rem;
	}

	.events {
		display: grid;
		gap: 1.25rem;
		perspective: 1400px;
	}

	/* the shadow lives on the wrapper so the notch mask doesn't clip it */
	.events > li {
		filter: drop-shadow(0 10px 14px rgba(0, 0, 0, 0.07));
	}

	.ticket {
		--notch: 22px;
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 15rem;
		background: #fff;
		border: 1px solid rgba(0, 0, 0, 0.1);
		border-radius: 16px;
		/* bite a half-circle out of the top and bottom edge where the stub tears off */
		mask:
			radial-gradient(circle var(--notch) at calc(100% - 15rem) 0, #0000 98%, #000) top / 100% 51%
				no-repeat,
			radial-gradient(circle var(--notch) at calc(100% - 15rem) 100%, #0000 98%, #000) bottom /
				100% 51% no-repeat;
		transition: transform 0.4s var(--ease);
	}

	.main {
		padding: 1.75rem 2rem;
	}

	.stub {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		padding: 1.75rem 1.75rem 1.5rem;
		border-left: 2px dashed var(--line);
	}

	.first .stub {
		background: #eaf6ef;
	}

	.admit {
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--ink-3);
	}

	.when {
		font-size: 1.35rem;
		font-weight: 800;
		letter-spacing: -0.02em;
		line-height: 1.15;
	}

	.note {
		font-size: 0.85rem;
		color: var(--ink-3);
	}

	.act {
		margin-top: auto;
		padding-top: 1.25rem;
	}

	.badge {
		display: inline-block;
		margin-bottom: 0.75rem;
		padding: 0.3rem 0.7rem;
		border-radius: 8px;
		background: var(--orange);
		color: #111;
		font-size: 0.8rem;
		font-weight: 800;
		transform: rotate(-2deg);
	}

	h3 {
		font-size: clamp(1.4rem, 1.1rem + 1.2vw, 2rem);
		letter-spacing: -0.03em;
		margin-bottom: 0.6rem;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		color: var(--ink-2);
		font-size: 0.95rem;
	}

	.meta span + span::before {
		content: '/';
		margin-right: 1.25rem;
		color: #c5c9c4;
	}

	.desc {
		max-width: 62ch;
		color: var(--ink-2);
	}

	.pdf {
		font-size: 0.9rem;
		font-weight: 700;
		color: var(--green-ink);
		text-decoration: none;
	}

	.pdf:hover {
		text-decoration: underline;
	}

	@media (max-width: 760px) {
		.ticket {
			grid-template-columns: 1fr;
			mask: none;
		}

		.main {
			padding: 1.5rem;
		}

		.meta {
			flex-direction: column;
		}

		.meta span + span::before {
			display: none;
		}

		.act :global(.btn) {
			width: 100%;
		}

		.stub {
			border-left: 0;
			border-top: 2px dashed var(--line);
			padding: 1.25rem 1.5rem 1.5rem;
			border-radius: 0 0 16px 16px;
		}
	}
</style>
