import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { owners } from '../../../lib/server/auth';
import { db } from '../../../lib/server/database';
import { reviewFilters, targetUser } from '../../../lib/server/review';
import { field } from '../../../lib/server/submissions';
import type { Actions, PageServerLoad } from './$types';

const changes = {
	revoke: 'Revoked sessions',
	suspend: 'Suspended account',
	restore: 'Restored account',
	promote: 'Granted admin access',
	demote: 'Removed admin access',
	reset: 'Reset staff authenticator',
	remove: 'Deleted account'
};

export const load: PageServerLoad = async ({ url }) => {
	const filters = reviewFilters(url);
	const { rows } = await db.execute<{
		id: string;
		email: string;
		name: string;
		email_verified: boolean;
		role: string;
		banned: boolean;
		providers: string | null;
		sessions: number;
	}>(sql`
		SELECT u.id, u.email, u.name, u.email_verified, u.role, u.banned,
			(SELECT string_agg(provider_id, ', ' ORDER BY provider_id) FROM auth_account WHERE user_id = u.id) AS providers,
			(SELECT count(*)::int FROM auth_session WHERE user_id = u.id AND expires_at > now()) AS sessions
		FROM auth_user u WHERE strpos(lower(u.name || ' ' || u.email || ' ' || u.id), lower(${filters.search})) > 0
		ORDER BY u.created_at DESC, u.id LIMIT 26 OFFSET ${(filters.number - 1) * 25}
	`);
	const accounts = rows.slice(0, 25).map((row) => ({
		...row, role: owners.includes(row.id) ? 'owner' : row.role
	}));
	return { accounts, more: rows.length > 25, filters };
};

export const actions = {
	default: async ({ request, locals: { staff }, url }) => {
		const data = await request.formData();
		const user = targetUser(data);
		const action = field(data, 'action', 12);
		if (!Object.hasOwn(changes, action)) error(400, 'Unknown account action.');
		const filters = reviewFilters(url);
		const owner = owners.includes(user);
		if (user === staff.id || (owner && !(staff.owner && action === 'reset')) ||
			(!staff.owner && !['revoke', 'suspend', 'restore'].includes(action))) {
			error(403, 'You cannot make this account change.');
		}
		const email = field(data, 'confirm', 254);
		if (['promote', 'remove', 'reset'].includes(action) && !email) {
			return fail(400, { message: 'Enter the account email address to confirm.' });
		}
		const change = {
			revoke: sql`UPDATE auth_user SET updated_at = now() WHERE id = ${user} AND (${staff.owner} OR role = 'user')`,
			suspend: sql`UPDATE auth_user SET banned = true, updated_at = now() WHERE id = ${user} AND role = 'user' AND NOT banned`,
			restore: sql`UPDATE auth_user SET banned = false, ban_reason = NULL, ban_expires = NULL, updated_at = now()
				WHERE id = ${user} AND role = 'user' AND banned`,
			promote: sql`UPDATE auth_user SET role = 'admin', updated_at = now()
				WHERE id = ${user} AND role = 'user' AND email = ${email} AND email_verified AND NOT banned`,
			demote: sql`UPDATE auth_user SET role = 'user', updated_at = now() WHERE id = ${user} AND role = 'admin'`,
			reset: sql`UPDATE auth_user SET updated_at = now() WHERE id = ${user} AND (role = 'admin' OR ${owner}) AND email = ${email}`,
			remove: sql`DELETE FROM auth_user WHERE id = ${user} AND role = 'user' AND email = ${email}`
		}[action as keyof typeof changes];
		const { rows } = await db.execute(sql`
			WITH changed AS (${change} RETURNING id),
			revoked AS (DELETE FROM auth_session WHERE user_id IN (SELECT id FROM changed) AND ${action !== 'remove'}),
			cleared AS (DELETE FROM staff_factor WHERE user_id IN (SELECT id FROM changed) AND ${action === 'reset' || action === 'demote'})
			INSERT INTO staff_log (actor, action, subject)
			SELECT ${staff.id}, ${changes[action as keyof typeof changes]}, id FROM changed RETURNING id
		`);
		if (!rows.length) return fail(409, { message: 'Check the account email, role and current status.' });
		redirect(303, '/admin/accounts?' + filters.query);
	}
} satisfies Actions;
