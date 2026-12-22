import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { db } from '../../../lib/server/database';
import { reviewFilters, targetUser } from '../../../lib/server/review';
import { field } from '../../../lib/server/submissions';
import { eventSlug } from '../../../params';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, parent }) => {
	const { selected } = await parent();
	const filters = reviewFilters(url);
	const { rows } = await db.execute<{
		user_id: string;
		name: string;
		email: string;
		title: string;
		summary: string;
		repository: string;
		submitted: string;
		returned: boolean;
		eligible: boolean;
	}>(sql`
		SELECT p.user_id, a.name, u.email, p.title, p.summary, p.repository,
			to_char(p.submitted_at AT TIME ZONE 'Europe/Dublin', 'DD Mon YYYY, HH24:MI') AS submitted,
			p.returned_at IS NOT NULL AS returned, e.can_submit AND a.status = 'accepted' AS eligible
		FROM project p JOIN application a USING (event_slug, user_id)
		JOIN auth_user u ON u.id = p.user_id JOIN event_access e ON e.slug = p.event_slug
		WHERE p.event_slug = ${selected.slug}
			AND strpos(lower(p.title || ' ' || p.repository || ' ' || a.name || ' ' || u.email), lower(${filters.search})) > 0
		ORDER BY p.submitted_at DESC, p.user_id
		LIMIT 26 OFFSET ${(filters.number - 1) * 25}
	`);
	return { projects: rows.slice(0, 25), more: rows.length > 25, filters };
};

export const actions = {
	default: async ({ request, locals, url }) => {
		const data = await request.formData();
		const user = targetUser(data);
		const slug = eventSlug(field(data, 'event', 63));
		const action = data.get('action');
		const filters = reviewFilters(url);
		if (!slug || (action !== 'return' && action !== 'lock')) error(400, 'Invalid project action.');
		if (user === locals.staff.id) error(403, 'Another organiser must review your project.');
		const { rows } = await db.execute(sql`
			WITH changed AS (
				UPDATE project p SET returned_at = CASE WHEN ${action === 'return'} THEN now() ELSE NULL END
				FROM event_access e, application a
				WHERE p.event_slug = ${slug} AND p.user_id = ${user} AND e.slug = p.event_slug
					AND a.event_slug = p.event_slug AND a.user_id = p.user_id
					AND (p.returned_at IS NULL) = ${action === 'return'}
					AND (${action === 'lock'} OR (e.can_submit AND a.status = 'accepted'))
				RETURNING p.user_id
			)
			INSERT INTO staff_log (actor, action, subject, event_slug)
			SELECT ${locals.staff.id}, ${action === 'return' ? 'Allowed project replacement' : 'Locked project'}, user_id, ${slug}
			FROM changed RETURNING id
		`);
		if (!rows.length) return fail(409, { message: 'Check the submission window and project status.' });
		redirect(303, '/admin/projects?' + filters.query);
	}
} satisfies Actions;
