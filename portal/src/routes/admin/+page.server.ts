import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { db } from '../../lib/server/database';
import { field } from '../../lib/server/submissions';
import { eventSlug } from '../../params';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent, url }) => {
	const { selected } = await parent();
	if (url.searchParams.has('new') || !selected) return { event: null };
	const { rows } = await db.execute<{
		slug: string;
		name: string;
		information: string | null;
		day: string | null;
		apply: string | null;
		cutoff: string | null;
		questions: string;
		applications_enabled: boolean;
		can_apply: boolean;
		can_submit: boolean;
		on_day: boolean;
		revision: number;
		pending: number;
		accepted: number;
		declined: number;
		projects: number;
	}>(sql`
		SELECT slug, name, information, questions, applications_enabled, can_apply, can_submit, on_day, revision,
			(SELECT count(*)::int FROM application WHERE event_slug = e.slug AND status = 'pending') AS pending,
			(SELECT count(*)::int FROM application WHERE event_slug = e.slug AND status = 'accepted') AS accepted,
			(SELECT count(*)::int FROM application WHERE event_slug = e.slug AND status = 'declined') AS declined,
			(SELECT count(*)::int FROM project WHERE event_slug = e.slug) AS projects,
			to_char(event_day, 'YYYY-MM-DD') AS day,
			to_char(apply_until AT TIME ZONE 'Europe/Dublin', 'YYYY-MM-DD"T"HH24:MI') AS apply,
			to_char(submit_until AT TIME ZONE 'Europe/Dublin', 'HH24:MI') AS cutoff
		FROM event_access e WHERE slug = ${selected.slug}
	`);
	return { event: rows[0] };
};

function validDate(day: string) {
	return /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= '2000-01-01' &&
		Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
}

function revision(data: FormData) {
	const number = field(data, 'revision', 9);
	if (!/^\d{1,9}$/.test(number)) error(400, 'Invalid event version.');
	return Number(number);
}

export const actions = {
	lock: async ({ locals: { staff } }) => {
		await db.execute(sql`
			WITH locked AS (
				UPDATE auth_session SET admin_until = NULL WHERE id = ${staff.session} AND user_id = ${staff.id} RETURNING user_id
			)
			INSERT INTO staff_log (actor, action, subject) SELECT user_id, 'Locked staff session', user_id FROM locked
		`);
		redirect(303, '/');
	},
	save: async ({ request, locals }) => {
		const data = await request.formData();
		const create = data.get('create') === 'yes';
		const slug = eventSlug(field(data, 'slug', 63));
		const name = field(data, 'name', 120);
		const information = field(data, 'information', 4200).replaceAll('\r\n', '\n');
		const questions = field(data, 'questions', 1300).split('\n').map((line) => line.trim()).filter(Boolean);
		const apply = field(data, 'apply', 16);
		const day = field(data, 'day', 10);
		const cutoff = field(data, 'cutoff', 5);
		const enabled = data.get('applications') === 'on';
		const values = { name, slug, information, questions: questions.join('\n'), day, cutoff, apply, applications_enabled: enabled };
		if (!slug || !name || /[\r\n]/.test(name)) {
			return fail(400, { values, message: 'Enter an event name and a short URL using lowercase letters, digits and hyphens.' });
		}
		if (Object.entries({ information: 4200, questions: 1300, apply: 16, day: 10, cutoff: 5 }).some(([key, max]) => {
			const raw = data.get(key);
			return typeof raw !== 'string' || raw.length > max || raw.includes('\0');
		}) || information.length > 4000 || questions.length > 5 || questions.some((question) => question.length > 200)) {
			return fail(400, { values, message: 'Check the information and dates. Use up to five questions of 200 characters each.' });
		}
		const time = /^([01]\d|2[0-3]):[0-5]\d$/;
		if ((day && !validDate(day)) || (cutoff && (!day || !time.test(cutoff))) ||
			(apply && (!validDate(apply.slice(0, 10)) || apply[10] !== 'T' || !time.test(apply.slice(11)))) ||
			(day && apply && apply > day + 'T' + (cutoff || '23:59'))) {
			return fail(400, { values, message: 'Use valid Irish dates and times. Applications must close by the end of submissions.' });
		}
		const deadline = cutoff ? day + 'T' + cutoff : null;
		const changed = create ? sql`
			INSERT INTO event (slug, name, information, questions, event_day, apply_until, submit_until, applications_enabled, managed_in_portal)
			VALUES (${slug}, ${name}, ${information || null}, ${values.questions}, CAST(${day || null} AS date),
				CAST(${apply || null} AS timestamp) AT TIME ZONE 'Europe/Dublin',
				CAST(${deadline} AS timestamp) AT TIME ZONE 'Europe/Dublin', ${enabled}, true)
			ON CONFLICT (slug) DO NOTHING RETURNING slug
		` : sql`
			UPDATE event SET name = ${name}, information = ${information || null}, questions = ${values.questions},
				event_day = CAST(${day || null} AS date), applications_enabled = ${enabled}, managed_in_portal = true,
				apply_until = CAST(${apply || null} AS timestamp) AT TIME ZONE 'Europe/Dublin',
				submit_until = CAST(${deadline} AS timestamp) AT TIME ZONE 'Europe/Dublin'
			WHERE slug = ${slug} AND revision = ${revision(data)} RETURNING slug
		`;
		const { rows } = await db.execute(sql`
			WITH changed AS (${changed})
			INSERT INTO staff_log (actor, action, subject, event_slug)
			SELECT ${locals.staff.id}, ${create ? 'Created event' : 'Updated event'}, slug, slug FROM changed RETURNING id
		`);
		if (!rows.length) return fail(409, { values: create ? values : undefined, message: create ? 'That event URL already exists.' : 'The event changed. Check the latest settings before saving again.' });
		redirect(303, '/admin?event=' + slug + '&saved=1');
	},
	submissions: async ({ request, locals }) => {
		const data = await request.formData();
		const slug = eventSlug(field(data, 'slug', 63));
		const state = data.get('state');
		if (!slug || (state !== 'open' && state !== 'close')) error(400, 'Invalid submission setting.');
		const { rows } = await db.execute(sql`
			WITH changed AS (
				UPDATE event SET submissions_enabled = ${state === 'open'}
				WHERE slug = ${slug} AND revision = ${revision(data)} AND submissions_enabled <> ${state === 'open'}
					AND (${state === 'close'} OR submission_window(event_day, submit_until))
				RETURNING slug
			)
			INSERT INTO staff_log (actor, action, subject, event_slug)
			SELECT ${locals.staff.id}, ${state === 'open' ? 'Opened submissions' : 'Closed submissions'}, slug, slug FROM changed RETURNING id
		`);
		if (!rows.length) return fail(409, { values: undefined, message: 'Check the event day, cutoff and latest submission settings.' });
		redirect(303, '/admin?event=' + slug);
	}
} satisfies Actions;
