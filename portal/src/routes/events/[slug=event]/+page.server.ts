import { fail, redirect } from '@sveltejs/kit';
import { member } from '../../../lib/server/auth';
import { limit } from '../../../lib/server/limit';
import { eventForApplicant, field, githubRepository, submitProject } from '../../../lib/server/submissions';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, params, locals }) => {
	const { user } = await member(request.headers, 'event=' + params.slug);
	const event = await eventForApplicant(user.id, params.slug);
	if (!event) redirect(303, '/events/' + params.slug + '/apply');
	return {
		event,
		email: user.email,
		csrf: locals.csrf,
		tracks: params.slug === 'turas' ? [
			{ name: 'Hardware', brief: 'Build a device you can use without a keyboard, mouse or touchscreen. What could a hand gesture control?' },
			{ name: 'Sustainability', brief: 'Give discarded parts a second life or run a device on less power. Can you build a light from an old bike wheel?' },
			{ name: 'AI', brief: 'Find patterns in a dataset too big to read by hand. How would you check whether the model got it right?' }
		] : null
	};
};

export const actions = {
	default: async ({ request, params }) => {
		const { user } = await member(request.headers);
		await limit('member:' + user.id, 40);
		const data = await request.formData();
		const title = field(data, 'title', 100);
		const summary = field(data, 'summary', 1000);
		const url = field(data, 'repository', 200);
		const repository = githubRepository(url);
		if (!title || !summary || !repository) {
			return fail(400, { title, summary, url, message: 'Enter a title, description and a GitHub URL like https://github.com/owner/project.' });
		}
		if (!await submitProject(user.id, params.slug, title, repository, summary)) {
			return fail(409, { title, summary, url, message: 'No new project was saved. Check your acceptance, deadline and existing submission.' });
		}
		redirect(303, '/events/' + params.slug);
	}
} satisfies Actions;
