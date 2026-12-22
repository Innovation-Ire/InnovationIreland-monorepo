import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { db } from '../../../lib/server/database';
import { groups } from '../../../lib/server/interest';
import { reviewFilters, targetUser } from '../../../lib/server/review';
import { field } from '../../../lib/server/submissions';
import type { Actions, PageServerLoad } from './$types';

const statuses = ['pending', 'contacted', 'joined', 'closed'];

export const load: PageServerLoad = async ({ url }) => {
	const filters = reviewFilters(url, statuses);
	const { rows } = await db.execute<{
		user_id: string;
		name: string;
		email: string;
		age: number;
		county: string;
		community: string;
		status: string;
		updated: string;
		version: string;
	}>(sql`
		SELECT i.user_id, i.name, u.email, i.age, i.county, i.community, i.status,
			to_char(i.updated_at AT TIME ZONE 'Europe/Dublin', 'DD Mon YYYY, HH24:MI') AS updated,
			i.updated_at::text AS version
		FROM community_interest i JOIN auth_user u ON u.id = i.user_id
		WHERE (${filters.status} = '' OR i.status = ${filters.status})
			AND strpos(lower(i.name || ' ' || u.email || ' ' || i.county || ' ' || replace(i.community, '-', ' ')), lower(${filters.search})) > 0
		ORDER BY (i.status = 'pending') DESC, i.updated_at, i.user_id
		LIMIT 26 OFFSET ${(filters.number - 1) * 25}
	`);
	const interests = rows.slice(0, 25).map((row) => ({
		...row, community: groups.find((group) => group.id === row.community)?.label ?? row.community
	}));
	return { interests, more: rows.length > 25, filters };
};

export const actions = {
	default: async ({ request, locals, url }) => {
		const data = await request.formData();
		const user = targetUser(data);
		const from = field(data, 'from', 12);
		const status = field(data, 'status', 12);
		const version = field(data, 'version', 50);
		const filters = reviewFilters(url, statuses);
		if (!version || !statuses.includes(from) || !statuses.includes(status)) error(400, 'Invalid community status.');
		if (user === locals.staff.id) error(403, 'Another organiser must review your registration.');
		if (status === from) return fail(400, { message: 'Select a different status.' });
		const { rows } = await db.execute(sql`
			WITH changed AS (
				UPDATE community_interest SET status = ${status}
				WHERE user_id = ${user} AND status = ${from} AND updated_at::text = ${version}
				RETURNING user_id
			)
			INSERT INTO staff_log (actor, action, subject)
			SELECT ${locals.staff.id}, ${'Community interest ' + status}, user_id FROM changed RETURNING id
		`);
		if (!rows.length) return fail(409, { message: 'This registration has changed. Check the latest details.' });
		redirect(303, '/admin/interests?' + filters.query);
	}
} satisfies Actions;
