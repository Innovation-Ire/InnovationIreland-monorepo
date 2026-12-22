import { sql } from 'drizzle-orm';
import { db } from '../../../lib/server/database';
import { reviewFilters } from '../../../lib/server/review';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const filters = reviewFilters(url);
	const { rows } = await db.execute<{
		actor: string;
		action: string;
		subject: string | null;
		event: string | null;
		time: string;
	}>(sql`
		SELECT COALESCE(a.email, 'Deleted account') AS actor, l.action,
			CASE WHEN l.subject <> l.actor AND l.subject IS DISTINCT FROM l.event_slug
				THEN COALESCE(s.email, 'Deleted account') END AS subject,
			e.name AS event, to_char(l.created_at AT TIME ZONE 'Europe/Dublin', 'DD Mon YYYY, HH24:MI') AS time
		FROM staff_log l LEFT JOIN auth_user a ON l.actor = a.id
		LEFT JOIN auth_user s ON l.subject = s.id LEFT JOIN event e ON l.event_slug = e.slug
		ORDER BY l.id DESC LIMIT 26 OFFSET ${(filters.number - 1) * 25}
	`);
	return { activity: rows.slice(0, 25), more: rows.length > 25, filters };
};
