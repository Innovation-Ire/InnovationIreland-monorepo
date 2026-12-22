<script lang="ts">
	import PageHero from '$lib/components/PageHero.svelte';
	import Button from '$lib/components/Button.svelte';
</script>

<svelte:head>
	<title>Join a community - Innovation Ireland</title>
</svelte:head>

<PageHero
	title="Join a community."
	lede="Registration will open when the account portal is available. You’ll be able to sign in, choose a community and register your interest."
>
	<Button href="/communities" variant="secondary">Explore communities</Button>
</PageHero>
