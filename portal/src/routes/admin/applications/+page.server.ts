import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { db } from '../../../lib/server/database';
import { reviewFilters, targetUser } from '../../../lib/server/review';
import { field } from '../../../lib/server/submissions';
import { eventSlug } from '../../../params';
import type { Actions, PageServerLoad } from './$types';

const statuses = ['pending', 'accepted', 'declined'];

export const load: PageServerLoad = async ({ url, parent }) => {
	const { selected } = await parent();
	const filters = reviewFilters(url, statuses);
	const { rows } = await db.execute<{
		user_id: string;
		name: string;
		email: string;
		status: string;
		applied: string;
		answer: string | null;
		responses: string;
	}>(sql`
		SELECT a.user_id, a.name, u.email, a.status, a.answer, a.responses::text,
			to_char(a.applied_at AT TIME ZONE 'Europe/Dublin', 'DD Mon YYYY, HH24:MI') AS applied
		FROM application a JOIN auth_user u ON u.id = a.user_id
		WHERE a.event_slug = ${selected.slug} AND (${filters.status} = '' OR a.status = ${filters.status})
			AND strpos(lower(a.name || ' ' || u.email), lower(${filters.search})) > 0
		ORDER BY (a.status = 'pending') DESC, a.applied_at, a.user_id
		LIMIT 26 OFFSET ${(filters.number - 1) * 25}
	`);
	const applications = rows.slice(0, 25).map((row) => ({
		...row, responses: JSON.parse(row.responses) as { question: string; answer: string }[]
	}));
	return { applications, more: rows.length > 25, filters };
};

export const actions = {
	default: async ({ request, locals, url }) => {
		const data = await request.formData();
		const user = targetUser(data);
		const slug = eventSlug(field(data, 'event', 63));
		const from = field(data, 'from', 12);
		const status = field(data, 'status', 12);
		const filters = reviewFilters(url, statuses);
		if (!slug || !statuses.includes(from) || !statuses.includes(status) || from === status ||
			(from !== 'pending' && status !== 'pending')) error(400, 'Invalid application decision.');
		if (user === locals.staff.id) error(403, 'Another organiser must review your application.');
		const { rows } = await db.execute(sql`
			WITH changed AS (
				UPDATE application SET status = ${status}
				WHERE user_id = ${user} AND event_slug = ${slug} AND status = ${from}
				RETURNING user_id
			)
			INSERT INTO staff_log (actor, action, subject, event_slug)
			SELECT ${locals.staff.id}, ${'Application ' + status}, user_id, ${slug} FROM changed RETURNING id
		`);
		if (!rows.length) return fail(409, { message: 'This application has changed. Check its current status.' });
		redirect(303, '/admin/applications?' + filters.query);
	}
} satisfies Actions;
