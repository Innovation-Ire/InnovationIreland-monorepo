import { randomBytes } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { createOTP } from '@better-auth/utils/otp';
import { constantTimeEqual, symmetricDecrypt, symmetricEncrypt } from 'better-auth/crypto';
import { sql } from 'drizzle-orm';
import { toDataURL } from 'qrcode';
import { portalAuth } from '../../../lib/server/auth';
import { db } from '../../../lib/server/database';
import { limit } from '../../../lib/server/limit';
import { field } from '../../../lib/server/submissions';
import type { Actions, PageServerLoad } from './$types';

async function factor(staff: App.Locals['staff']) {
	const { rows } = await db.execute<{ secret: string; enrolled: boolean }>(sql`
		SELECT secret, last_step IS NOT NULL AS enrolled FROM staff_factor WHERE user_id = ${staff.id}
			AND (last_step IS NOT NULL OR (setup_session = ${staff.session} AND created_at > now() - interval '10 minutes'))
	`);
	return rows[0];
}

export const load: PageServerLoad = async ({ locals: { staff } }) => {
	if (staff.verified) redirect(303, '/admin');
	const record = await factor(staff);
	if (!record) return { fresh: staff.fresh, enrolled: false };
	if (record.enrolled) return { enrolled: true };
	const key = await symmetricDecrypt({ key: (await portalAuth()).secret, data: record.secret });
	const uri = createOTP(key).url('Innovation Ireland', staff.email);
	return { enrolled: false, setup: new URL(uri).searchParams.get('secret'), qr: await toDataURL(uri, { margin: 2, width: 220 }) };
};

export const actions = {
	enrol: async ({ locals: { staff } }) => {
		if (!staff.fresh) return fail(403, { message: 'Sign in again before setting up your authenticator.' });
		await limit('staff-setup:' + staff.id, 5);
		const secret = await symmetricEncrypt({ key: (await portalAuth()).secret, data: randomBytes(20).toString('base64url') });
		const { rows } = await db.execute(sql`
			INSERT INTO staff_factor (user_id, secret, setup_session) VALUES (${staff.id}, ${secret}, ${staff.session})
			ON CONFLICT (user_id) DO UPDATE SET secret = excluded.secret, setup_session = excluded.setup_session, created_at = now()
			WHERE staff_factor.last_step IS NULL RETURNING user_id
		`);
		if (!rows.length) return fail(409, { message: 'An authenticator is already active.' });
		redirect(303, '/admin/verify');
	},
	verify: async ({ request, locals: { staff } }) => {
		await limit('staff-code:' + staff.id, 6);
		const code = field(await request.formData(), 'code', 6);
		const record = await factor(staff);
		if (!record || !/^\d{6}$/.test(code)) return fail(400, { message: 'Use a six-digit code from your authenticator.' });
		const secret = await symmetricDecrypt({ key: (await portalAuth()).secret, data: record.secret });
		const step = Math.floor(Date.now() / 30000);
		if (!constantTimeEqual(code, await createOTP(secret).hotp(step))) {
			console.warn('Rejected staff authenticator code');
			return fail(403, { message: 'That code didn’t work. Try the next code.' });
		}
		const { rows } = await db.execute(sql`
			WITH accepted AS (
				UPDATE staff_factor SET last_step = ${step}, setup_session = NULL
				WHERE user_id = ${staff.id} AND secret = ${record.secret}
					AND (last_step < ${step} OR (last_step IS NULL AND setup_session = ${staff.session} AND created_at > now() - interval '10 minutes'))
				RETURNING user_id
			), unlocked AS (
				UPDATE auth_session SET admin_until = now() + interval '30 minutes'
				FROM accepted WHERE auth_session.id = ${staff.session} AND auth_session.user_id = accepted.user_id
				RETURNING auth_session.user_id
			)
			INSERT INTO staff_log (actor, action, subject) SELECT user_id, 'Verified staff session', user_id FROM unlocked RETURNING id
		`);
		if (!rows.length) return fail(403, { message: 'Wait for a new code, then try again.' });
		redirect(303, '/admin');
	}
} satisfies Actions;
