import { env } from '$env/dynamic/private';
import { links } from '$lib/data/site';

export type MailConfig = { apiKey: string; to: string; from: string };
export type Mail = { subject: string; text: string; replyTo: string };

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const field = (data: FormData, key: string) => String(data.get(key) ?? '').trim();

/**
 * Resend settings from the environment, or null when no API key is set.
 * The JOIN_* names are still read so an existing deployment keeps working.
 */
export function mailConfig(): MailConfig | null {
	const apiKey = env.RESEND_API_KEY;
	if (!apiKey) return null;
	return {
		apiKey,
		to: env.FORMS_TO_EMAIL || env.JOIN_TO_EMAIL || links.contactEmail,
		from: env.FORMS_FROM_EMAIL || env.JOIN_FROM_EMAIL || 'Innovation Ireland <onboarding@resend.dev>'
	};
}

/** Sends a form submission to the team through Resend. Returns false on any failure. */
export async function sendMail(mail: Mail, config: MailConfig, fetcher: typeof fetch = fetch) {
	try {
		const res = await fetcher('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${config.apiKey}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				from: config.from,
				to: [config.to],
				reply_to: mail.replyTo,
				subject: mail.subject,
				text: mail.text
			})
		});
		if (!res.ok) console.error('Resend rejected the email', res.status, await res.text());
		return res.ok;
	} catch (error) {
		console.error('Could not reach Resend', error);
		return false;
	}
}
