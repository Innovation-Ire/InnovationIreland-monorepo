import { fail } from '@sveltejs/kit';
import { readJoinForm, validateJoin, joinMail } from '$lib/server/join';
import { mailConfig, sendMail } from '$lib/server/mail';
import { mailto } from '$lib/data/site';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, fetch }) => {
		const data = await request.formData();

		// honeypot: people never see this field, bots fill it in
		if (String(data.get('website') ?? '').trim()) return { sent: true };

		const values = readJoinForm(data);
		const errors = validateJoin(values);
		if (Object.keys(errors).length > 0) return fail(400, { values, errors });

		const mail = joinMail(values);
		const config = mailConfig();
		if (config && (await sendMail(mail, config, fetch))) return { sent: true, name: values.name };

		// no email service set up (or it failed): hand the visitor a ready-made email instead
		return { sent: false, name: values.name, fallback: mailto(mail.subject, mail.text) };
	}
};
