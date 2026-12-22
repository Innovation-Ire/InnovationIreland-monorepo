import { error } from '@sveltejs/kit';
import { portalAuth } from '../../../../../lib/server/auth';
import { limit } from '../../../../../lib/server/limit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request, params, getClientAddress }) => {
	if (params.provider !== 'google' && params.provider !== 'github') error(404, 'Unknown provider');
	const { auth, socialProviders } = await portalAuth();
	if (!socialProviders[params.provider]) error(404, 'Provider unavailable');
	await limit('callback:' + getClientAddress(), 500);
	return auth.handler(request);
};
