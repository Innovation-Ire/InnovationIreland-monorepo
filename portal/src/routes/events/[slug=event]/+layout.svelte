<script lang="ts">
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<main class="event">
	{@render children()}
	{#if page.params.slug === 'turas'}
		<div class="print">
			<img src="/assets/turas.svg" alt="" width="224" height="227" />
		</div>
		{#if page.data.tracks}
			<section id="tracks">
				<div class="wrap">
					<div class="brief">
						<h2>What will you build?</h2>
						<p>Three proposed tracks</p>
					</div>
					<ol>
						{#each page.data.tracks as track, index}
							<li>
								<img src={'/assets/track-' + (index + 1) + '.webp'} alt="" width="412" height="248" loading="lazy" />
								<b aria-hidden="true">0{index + 1}</b>
								<h3>{track.name}</h3>
								<p>{track.brief}</p>
							</li>
						{/each}
					</ol>
				</div>
			</section>
		{/if}
	{/if}
</main>
