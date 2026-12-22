import { error, fail, redirect } from '@sveltejs/kit';
import { member } from '../../../../lib/server/auth';
import { limit } from '../../../../lib/server/limit';
import { applicationFor, applyForEvent, field } from '../../../../lib/server/submissions';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, params, locals }) => {
	const { user } = await member(request.headers, 'event=' + params.slug);
	const event = await applicationFor(user.id, params.slug);
	if (!event) error(404, 'Event not found.');
	if (event.status === 'declined') redirect(303, '/');
	if (event.status) redirect(303, '/events/' + params.slug);
	return { event, email: user.email, name: user.name, csrf: locals.csrf };
};

export const actions = {
	default: async ({ request, params }) => {
		const { user } = await member(request.headers);
		await limit('member:' + user.id, 40);
		const data = await request.formData();
		const name = field(data, 'name', 80);
		const event = await applicationFor(user.id, params.slug);
		if (!event?.can_apply) return fail(409, { name, responses: [], message: 'Applications are closed.' });
		if ((event.questions || data.has('revision')) && data.get('revision') !== String(event.revision)) {
			return fail(409, { name, responses: [], message: 'The application has changed. Check the questions and try again.' });
		}
		const responses = event.questions ? event.questions.split('\n').map((question, i) => ({
			question, answer: field(data, 'answer' + i, 500)
		})) : [];
		if (!name || /[\r\n]/.test(name)) return fail(400, { name, responses, message: 'Enter your name, up to 80 characters.' });
		if (responses.some((response) => !response.answer)) {
			return fail(400, { name, responses, message: 'Answer each question in 500 characters or fewer.' });
		}
		if (!await applyForEvent(user.id, params.slug, name, event.revision, responses)) {
			return fail(409, { name, responses: [], message: 'No new application was saved. Check the deadline and your existing applications.' });
		}
		redirect(303, '/events/' + params.slug);
	}
} satisfies Actions;
