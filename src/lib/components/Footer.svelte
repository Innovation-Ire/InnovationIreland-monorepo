<script lang="ts">
	import { nav, links } from '$lib/data/site';
	import { openConsent } from '$lib/analytics';
	import markSrcset from '$lib/assets/brand/mark.png?w=24;48;72;96&format=png&as=srcset';
	import mark from '$lib/assets/brand/mark.png?w=96&format=png';

	const year = new Date().getFullYear();
</script>

<footer class="footer dark">
	<div class="wrap">
		<div class="top">
			<div class="brand">
				<a class="logo" href="/" aria-label="Innovation Ireland home">
					<img src={mark} srcset={markSrcset} sizes="24px" width="24" height="42" alt="" />
					<span aria-hidden="true">Innovation<br />Ireland</span>
				</a>
				<p>A nonprofit community for young people, run by young people across Ireland.</p>
				<a class="email" href={links.contact}>{links.contactEmail}</a>
			</div>

			<div class="cols">
				<div>
					<h2>Explore</h2>
					<ul>
						{#each nav as link (link.href)}
							<li><a href={link.href}>{link.label}</a></li>
						{/each}
					</ul>
				</div>
				<div>
					<h2>Get involved</h2>
					<ul>
						<li><a href={links.join}>Join a community</a></li>
						<li><a href={links.startCommunity}>Start a community</a></li>
						<li><a href={links.partner}>Partner with us</a></li>
						<li><a href={links.donate}>Support us</a></li>
					</ul>
				</div>
				<div>
					<h2>Site</h2>
					<ul>
						<li><a href="/privacy">Privacy</a></li>
						<li><button type="button" onclick={openConsent}>Analytics settings</button></li>
						<li><a href={links.contact}>Contact</a></li>
					</ul>
				</div>
			</div>
		</div>

		<div class="bottom">
			<span>© {year} Innovation Ireland</span>
			<span>Nonprofit · Ireland</span>
		</div>
	</div>
</footer>

<style>
	.footer {
		font-family: var(--display);
		padding-top: clamp(4rem, 8vw, 6rem);
	}

	.top {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
		gap: 3rem;
	}

	.logo {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		font-weight: 850;
		font-size: 1.35rem;
		line-height: 0.84;
		letter-spacing: -0.057em;
		text-decoration: none;
		margin-bottom: 1.25rem;
	}

	.logo :global(img) {
		width: 24px;
		height: auto;
	}

	.brand p {
		color: var(--on-dark-2);
		max-width: 34ch;
	}

	.email {
		color: #fff;
		text-decoration: none;
		font-weight: 600;
	}

	.email:hover {
		text-decoration: underline;
	}

	.cols {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 2rem;
	}

	h2 {
		font-size: 0.95rem;
		font-weight: 700;
		letter-spacing: -0.01em;
		color: #fff;
		margin-bottom: 1rem;
	}

	li + li {
		margin-top: 0.55rem;
	}

	li a,
	li button {
		color: var(--on-dark);
		text-decoration: none;
		background: none;
		border: 0;
		padding: 0;
		cursor: pointer;
		opacity: 0.85;
		font-size: 0.95rem;
	}

	li a:hover,
	li button:hover {
		opacity: 1;
		color: #fff;
	}

	.bottom {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem 2rem;
		margin-top: clamp(3rem, 6vw, 4.5rem);
		padding-block: 1.5rem;
		border-top: 1px solid var(--dark-line);
		font-size: 0.85rem;
		color: var(--on-dark-2);
	}

	@media (max-width: 820px) {
		.top {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 520px) {
		.cols {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
