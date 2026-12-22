<script lang="ts">
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Verify administrator · Innovation Ireland</title></svelte:head>

<section class="account-section">
	<h2>{data.enrolled ? 'Verify your identity' : 'Set up an authenticator'}</h2>
	<div class="intro">
		{#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}
		{#if data.setup && data.qr}
			<p>Scan this code in your authenticator app within ten minutes.</p>
			<img width="220" height="220" src={data.qr} alt="Set up your authenticator with the QR code or the key below" />
			<details class="disclosure">
				<summary>Enter a setup key instead</summary>
				<code>{data.setup}</code>
			</details>
		{:else if data.enrolled}
			<p>Use your authenticator to unlock the admin panel for 30 minutes.</p>
		{:else if data.fresh}
			<p>Add your Innovation Ireland account to an authenticator app to protect member and applicant details.</p>
			<form method="POST" action="?/enrol">
				<input type="hidden" name="csrf" value={data.csrf} />
				<button>Set up authenticator</button>
			</form>
		{:else}
			<p>Sign out and sign in again before setting up your authenticator.</p>
		{/if}
		{#if data.enrolled || data.setup}
			<form method="POST" action="?/verify">
				<input type="hidden" name="csrf" value={data.csrf} />
				<label>Authenticator code<input name="code" inputmode="numeric" pattern={'[0-9]{6}'} maxlength="6" autocomplete="one-time-code" required /></label>
				<button>Verify and continue</button>
			</form>
		{/if}
	</div>
</section>
