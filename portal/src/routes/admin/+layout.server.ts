import { error } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { db } from '../../lib/server/database';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	const events = locals.staff.verified
		? (await db.execute<{ name: string; slug: string }>(sql`SELECT name, slug FROM event ORDER BY event_day DESC NULLS LAST, slug`)).rows
		: [];
	const selected = events.find((e) => e.slug === (url.searchParams.get('event') ?? 'turas'));
	if (!selected && url.searchParams.has('event')) error(404, 'Event not found.');
	return {
		csrf: locals.csrf, email: locals.staff.email, owner: locals.staff.owner,
		staffId: locals.staff.id, unlocked: locals.staff.verified, events, selected: selected ?? events[0]
	};
};
