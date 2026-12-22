<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import Arrow from './Arrow.svelte';
	import Button from './Button.svelte';
	import { nav, links } from '$lib/data/site';
	// lossless PNGs resized from the full-res mark; AVIF/WebP re-encoding blurs the chrome highlights
	import markSrcset from '$lib/assets/brand/mark.png?w=22;26;44;52;66;78;104&format=png&as=srcset';
	import mark from '$lib/assets/brand/mark.png?w=104&format=png';

	let open = $state(false);
	let toggle: HTMLButtonElement;
	const home = $derived(page.url.pathname === '/');

	afterNavigate(() => {
		open = false;
	});
</script>

<svelte:window
	onkeydown={(e) => {
		if (open && e.key === 'Escape') {
			open = false;
			toggle.focus();
		}
	}}
/>

<header class="nav" class:home>
	<div class="wrap bar">
		<a class="brand" href="/" aria-label="Innovation Ireland home">
			<img
				src={mark}
				srcset={markSrcset}
				sizes="(max-width: 1010px) 22px, 26px"
				width="26"
				height="46"
				alt=""
			/>
			<span aria-hidden="true">Innovation<br />Ireland</span>
		</a>

		<nav class="links" aria-label="Main">
			{#each nav as link (link.href)}
				<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
					{link.label}
				</a>
			{/each}
		</nav>

		<div class="cta">
			<a class="donate" href={links.donate}>
				<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
					<path d="M20 5a5.4 5.4 0 0 0-8 1 5.4 5.4 0 0 0-8-1c-2.5 2.6-2.4 6 .1 8.5L12 21l7.9-7.5C22.4 11 22.5 7.6 20 5Z"/>
				</svg>
				Support us
			</a>
			<Button href={links.join} size="md">Join us <Arrow /></Button>
		</div>

		<button
			type="button"
			class="burger"
			bind:this={toggle}
			aria-expanded={open}
			aria-controls="mobile-nav"
			aria-label={open ? 'Close menu' : 'Open menu'}
			onclick={() => (open = !open)}
		>
			<span></span>
			<span></span>
		</button>
	</div>

	<div id="mobile-nav" class="panel" class:open inert={!open}>
		<div class="wrap">
			{#each nav as link (link.href)}
				<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
					{link.label}
				</a>
			{/each}
			<a href={links.donate}>Support us</a>
			<div class="panel-cta"><Button href={links.join}>Join us</Button></div>
		</div>
	</div>
</header>

<style>
	.nav {
		position: fixed;
		inset: 0 0 auto;
		z-index: 50;
		background: #fff;
		--green: #00834a;
		--ink: #08281f;
		--sans: var(--display);
		color: var(--ink);
		font-family: var(--sans);
		border-bottom: 1px solid var(--line);
	}

	.home .bar {
		height: clamp(76px, 6.5vw, 96px);
	}

	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 68px;
	}

	/* tricolour "i" mark beside a stacked wordmark */
	.brand {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		font-weight: 850;
		font-size: 1.45rem;
		line-height: 0.84;
		letter-spacing: -0.057em;
		text-decoration: none;
		white-space: nowrap;
	}

	.brand :global(img) {
		width: 26px;
		height: auto;
	}

	.links {
		display: flex;
		gap: clamp(0rem, 0.9vw, 1rem);
	}

	.links a {
		padding: 0.45rem 0.6rem;
		white-space: nowrap;
		font-size: 0.95rem;
		font-weight: 650;
		text-decoration: none;
		color: inherit;
		transition: color 0.15s;
	}

	.links a[aria-current='page'] {
		color: var(--green-ink);
		font-weight: 600;
	}

	.cta {
		display: flex;
		align-items: center;
		gap: 1.6rem;
	}

	.donate {
		display: flex;
		white-space: nowrap;
		gap: 0.4rem;
		align-items: center;
		font-size: 0.95rem;
		font-weight: 650;
		text-decoration: none;
		color: inherit;
	}

	.donate:hover,
	.links a:hover {
		color: var(--green-ink);
	}

	.burger {
		display: none;
		margin-left: auto;
		width: 44px;
		height: 44px;
		border: 0;
		background: none;
		cursor: pointer;
		position: relative;
	}

	.burger span {
		position: absolute;
		left: 12px;
		right: 12px;
		height: 1.5px;
		background: currentColor;
		transition:
			transform 0.3s var(--ease),
			top 0.3s var(--ease);
	}

	.burger span:first-child {
		top: 18px;
	}

	.burger span:last-child {
		top: 25px;
	}

	.burger[aria-expanded='true'] span:first-child {
		top: 21.5px;
		transform: rotate(45deg);
	}

	.burger[aria-expanded='true'] span:last-child {
		top: 21.5px;
		transform: rotate(-45deg);
	}

	.panel {
		display: none;
	}

	.cta :global(.btn) {
		--edge: #00592f;
		--lift: 3px;
		border-radius: 11px;
	}

	@media (min-width: 1011px) and (max-width: 1140px) {
		.links {
			gap: 0;
		}

		.cta {
			gap: 1rem;
		}
	}

	@media (max-width: 1010px) {
		.brand {
			font-size: 1.2rem;
		}

		.brand :global(img) {
			width: 22px;
		}

		.home .bar {
			height: 68px;
		}

		.links,
		.cta {
			display: none;
		}

		.burger {
			display: block;
		}

		.panel {
			display: grid;
			grid-template-rows: 0fr;
			background: #fff;
			color: var(--ink);
			transition: grid-template-rows 0.35s var(--ease);
		}

		.panel.open {
			max-height: calc(100dvh - 68px);
			overflow: auto;
			grid-template-rows: 1fr;
			border-top: 1px solid var(--line);
		}

		.panel > .wrap {
			overflow: hidden;
		}

		.panel.open > .wrap {
			overflow-y: auto;
		}

		.panel a:not(:global(.btn)) {
			display: block;
			padding: 0.9rem 0;
			border-bottom: 1px solid var(--line);
			font-size: 1.15rem;
			font-weight: 600;
			letter-spacing: -0.02em;
			text-decoration: none;
		}

		.panel-cta {
			padding: 1.25rem 0 1.5rem;
		}
	}
</style>
