import { sql } from 'drizzle-orm';
import { db } from './database';

export function field(data: FormData, key: string, max: number) {
	const value = data.get(key);
	if (typeof value !== 'string' || value.length > max || value.includes('\0')) return '';
	return value.trim();
}

export function githubRepository(value: string) {
	const match = /^https:\/\/github\.com\/([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\/([a-z0-9_.-]{1,104})\/?$/i.exec(value.trim());
	if (!match || match[1].includes('--')) return null;
	const name = match[2].replace(/\.git$/i, '');
	if (!name || name.length > 100 || /^\.+$/.test(name)) return null;
	return `https://github.com/${match[1]}/${name}`;
}

export async function eventsFor(userId: string) {
	const { rows } = await db.execute<{
		slug: string;
		name: string;
		status: 'pending' | 'accepted' | 'declined' | null;
	}>(sql`
		SELECT e.slug, e.name, a.status
		FROM event_access e
		LEFT JOIN application a ON a.event_slug = e.slug AND a.user_id = ${userId}
		WHERE e.can_apply OR a.user_id IS NOT NULL
		ORDER BY e.apply_until, e.slug
	`);
	return rows;
}

export async function applicationFor(userId: string, slug: string) {
	const { rows } = await db.execute<{
		name: string;
		can_apply: boolean;
		questions: string;
		revision: number;
		status: 'pending' | 'accepted' | 'declined' | null;
	}>(sql`
		SELECT e.name, e.can_apply, e.questions, e.revision, a.status
		FROM event_access e
		LEFT JOIN application a ON a.event_slug = e.slug AND a.user_id = ${userId}
		WHERE e.slug = ${slug}
	`);
	return rows[0];
}

export async function eventForApplicant(userId: string, slug: string) {
	const { rows } = await db.execute<{
		name: string;
		information: string | null;
		submit_until: string | null;
		event_day: string | null;
		past: boolean;
		can_submit: boolean;
		status: 'pending' | 'accepted';
		applied_at: string;
		title: string | null;
		repository: string | null;
		summary: string | null;
		submitted_at: string | null;
		returned_at: string | null;
	}>(sql`
		SELECT e.name, e.information, e.submit_until, to_char(e.event_day, 'YYYY-MM-DD') AS event_day, e.can_submit,
			COALESCE(e.event_day < (now() AT TIME ZONE 'Europe/Dublin')::date OR now() >= e.submit_until, false) AS past,
			a.status, a.applied_at, p.title, p.repository, p.summary, p.submitted_at, p.returned_at
		FROM event_access e
		JOIN application a ON a.event_slug = e.slug AND a.user_id = ${userId}
		LEFT JOIN project p ON p.event_slug = e.slug AND p.user_id = a.user_id
		WHERE e.slug = ${slug} AND a.status IN ('pending', 'accepted')
	`);
	return rows[0];
}

export async function applyForEvent(userId: string, slug: string, name: string, revision: number, responses: { question: string; answer: string }[]) {
	const { rows } = await db.execute(sql`
		INSERT INTO application (event_slug, user_id, name, responses)
		SELECT slug, ${userId}, ${name}, CAST(${JSON.stringify(responses)} AS jsonb) FROM event_access
		WHERE slug = ${slug} AND can_apply AND revision = ${revision}
		ON CONFLICT (event_slug, user_id) DO NOTHING
		RETURNING applied_at
	`);
	return rows.length > 0;
}

export async function submitProject(userId: string, slug: string, title: string, repository: string, summary: string) {
	const { rows } = await db.execute<{ saved: boolean }>(sql`
		SELECT submit_project(${slug}, ${userId}, ${title}, ${repository}, ${summary}) AS saved
	`);
	return rows[0].saved;
}
