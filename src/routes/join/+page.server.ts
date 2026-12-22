import { redirect } from '@sveltejs/kit';
import { communities } from '$lib/data/communities';
import { portal } from '$lib/data/site';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	if (!portal) return {};
	const community = url.searchParams.get('community');
	const target = new URL('/join', portal);
	if (community && (community === 'none' || communities.some((c) => c.id === community))) {
		target.searchParams.set('community', community);
	}
	redirect(303, target.href);
};
