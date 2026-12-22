<script lang="ts">
	import Arrow from '../../lib/Arrow.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const values = $derived(form?.values ?? data.interest);
	const selected = $derived(form?.values?.community ?? data.community ?? data.interest?.community);
</script>

<svelte:head><title>Join a community · Innovation Ireland</title></svelte:head>

<main>
	<div class="account">
		<div class="wrap">
			<h1>Join a community</h1>
			<p>{data.email}</p>
		</div>
	</div>
	<div class="wrap account-section register">
		{#if data.interest && !data.edit && !form?.values}
			<h2>Interest registered</h2>
			<div class="intro">
				<h3>{data.interest.label}</h3>
				<p>{data.interest.name} · {data.interest.county}</p>
				{#if data.interest.status === 'joined'}
					<p>You’ve joined this community.</p>
				{:else if data.interest.status === 'closed'}
					<p>The team has closed this request. Contact us if you have questions.</p>
				{:else if data.interest.status === 'contacted'}
					<p>The team has been in touch. Check your email for next steps.</p>
				{:else}
					<p>The team will use your account email to get in touch.</p>
				{/if}
				<div class="actions">
					<a class="button" href="/">My account <Arrow /></a>
					<a href="/join?edit=1">Edit details</a>
				</div>
				<details class="disclosure">
					<summary>Withdraw interest</summary>
					<form method="POST" action="?/withdraw">
						<input type="hidden" name="csrf" value={data.csrf} />
						<p>This removes your registration of interest. Your account and event applications will stay in place.</p>
						<button class="secondary">Confirm withdrawal</button>
					</form>
				</details>
			</div>
		{:else}
			<div class="intro">
				<h2>{data.interest ? 'Update your details' : 'Register interest'}</h2>
				<p>Choose a community and the team will contact you at {data.email}.</p>
				{#if data.interest}<p>Choosing a different community replaces your current request.</p>{/if}
			</div>
			<form method="POST" action="?/register">
				<input type="hidden" name="csrf" value={data.csrf} />
				{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}
				<div class="fields">
					<label>First name<input name="name" autocomplete="given-name" maxlength="80" required value={values?.name ?? data.name} /></label>
					<label>Age<input name="age" type="number" inputmode="numeric" min="10" max="25" required value={values?.age ?? ''} /></label>
				</div>
				<div class="fields">
					<label>County
						<select name="county" required>
							<option value="" disabled selected={!values?.county}>Choose a county</option>
							{#each data.counties as county}
								<option value={county} selected={values?.county === county}>{county}</option>
							{/each}
						</select>
					</label>
					<label>Which community?
						<select name="community" required>
							<option value="" disabled selected={!selected}>Choose a community</option>
							{#each data.groups as group}
								<option value={group.id} selected={selected === group.id}>{group.label}</option>
							{/each}
						</select>
					</label>
				</div>
				<label class="check">
					<input type="checkbox" name="guardian" checked={values?.guardian ?? false} />
					If I’m under 16, a parent or guardian knows I’m registering.
				</label>
				<p class="hint">Only required if you’re under 16. <a href="/privacy">How we use your details</a></p>
				<div class="actions">
					<button>{data.interest ? 'Save changes' : 'Register interest'} <Arrow /></button>
					<a href="/">My account</a>
				</div>
			</form>
		{/if}
	</div>
</main>
