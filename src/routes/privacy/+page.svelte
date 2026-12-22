<script lang="ts">
	import PageHero from '$lib/components/PageHero.svelte';
	import { openConsent } from '$lib/analytics';
	import { links } from '$lib/data/site';
</script>

<svelte:head>
	<title>Privacy & cookies - Innovation Ireland</title>
	<meta
		name="description"
		content="What Innovation Ireland collects when you visit this site, why, and how to opt out."
	/>
</svelte:head>

<PageHero title="Privacy & cookies." lede="We use anonymised pageviews to understand how people use this site." />

<section class="section privacy">
	<div class="wrap">
		<div class="copy prose">
		<h2>What we collect</h2>
		<p>
			We use <a href="https://posthog.com" target="_blank" rel="noreferrer">PostHog</a>, an analytics
			tool hosted in the EU, to see which pages get visited and roughly how people move through the
			site. It records things like the page you're on, your browser and device type, and a
			randomly generated ID stored in your browser so repeat visits during a session can be
			grouped together. We don't ask for your name or email through this, and we don't build a
			profile tied to who you are.
		</p>

		<h2>Cookies</h2>
		<p>
			PostHog sets a cookie (and uses local storage) to remember that random ID between page
			loads. That's the only cookie this site sets. There are no advertising cookies, no
			third-party trackers, and we don't sell or share data with anyone.
		</p>

		<h2>Your choice</h2>
		<p>
			Nothing is tracked until you press "Allow" on the "Can we use analytics cookies?" prompt. If you press "No
			thanks", or ignore it, no analytics run and no cookie is set. You can change your mind at
			any time:
			<button type="button" class="inline" onclick={openConsent}>open analytics settings</button>.
		</p>

		<h2>When you join</h2>
		<p>
			If you fill in the <a href="/join">join form</a>, we get your first name, age, email, county
			and which community you picked. If you <a href="/start-a-community">apply to start a
			community</a>, we also get the answers you give in that application. Both are
			sent to the team by email (through Resend, the service we use to send it) and only used to
			get in touch about Innovation Ireland. We don't add you to a mailing list without asking,
			and we never share them. Email us any time to have your details deleted.
		</p>

		<h2>Who to contact</h2>
		<p>
			If you want to know more, or want any data linked to your visit removed, email
			<a href={links.contact}>{links.contactEmail}</a>.
		</p>
		</div>
	</div>
</section>

<style>
	.copy {
		max-width: 68ch;
	}

	.inline {
		padding: 0;
		border: 0;
		background: none;
		color: var(--green-ink);
		font-weight: 600;
		cursor: pointer;
	}

	h2 {
		font-size: var(--fs-h3);
		margin-top: clamp(2rem, 4vw, 3rem);
		margin-bottom: 0.9rem;
	}

	h2:first-child {
		margin-top: 0;
	}

	p {
		font-size: var(--fs-base);
		line-height: 1.6;
	}

</style>
