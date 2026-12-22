import { error, fail, redirect } from '@sveltejs/kit';
import { isAPIError } from 'better-auth/api';
import { eq } from 'drizzle-orm';
import { member, owners, portalAuth } from '../lib/server/auth';
import { interestFor, selectedGroup } from '../lib/server/interest';
import { db } from '../lib/server/database';
import { limit } from '../lib/server/limit';
import { account } from '../lib/server/schema';
import { eventsFor, field } from '../lib/server/submissions';
import { eventSlug } from '../params';
import type { Actions, PageServerLoad } from './$types';

function destination(url: URL) {
	const event = eventSlug(url.searchParams.get('event'));
	if (event) return { target: '/events/' + event, query: 'event=' + event, event };
	if (url.searchParams.get('join') === '1') {
		const group = selectedGroup(url);
		return { target: '/join' + (group ? '?community=' + group : ''), query: 'join=1' + (group ? '&community=' + group : '') };
	}
	if (url.searchParams.get('admin') === '1') return { target: '/admin', query: 'admin=1' };
	return { target: '/', query: '' };
}

export const load: PageServerLoad = async ({ request, locals, url }) => {
	const { auth, socialProviders } = await portalAuth();
	const session = await auth.api.getSession({ headers: request.headers });
	const user = session?.user.banned ? undefined : session?.user;
	const { target, query, event } = destination(url);
	if (user?.emailVerified && target !== '/') redirect(303, target);
	const [events, accounts, interest] = user?.emailVerified
		? await Promise.all([
			eventsFor(user.id),
			db.select({ providerId: account.providerId }).from(account).where(eq(account.userId, user.id)),
			interestFor(user.id)
		])
		: [[], [], null];
	return {
		csrf: locals.csrf,
		email: user?.email,
		verified: user?.emailVerified,
		userId: user?.id,
		isAdmin: user?.emailVerified && (owners.includes(user.id) || user.role === 'admin'),
		query,
		interest,
		event,
		events,
		providers: (['github', 'google'] as const).filter((key) => socialProviders[key]),
		linked: accounts.map((a) => a.providerId),
		authError: url.searchParams.has('error')
	};
};

export const actions = {
	email: async ({ request, getClientAddress }) => {
		const data = await request.formData();
		const email = field(data, 'email', 254).toLowerCase();
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, { message: 'Enter a valid email address.' });
		const { auth } = await portalAuth();
		await limit('send-ip:' + getClientAddress(), 300);
		await limit('send-email:' + email, 3);
		try {
			await auth.api.sendVerificationOTP({ body: { email, type: 'sign-in' } });
		} catch {
			console.error('Sign-in email failed');
			return fail(503, { message: 'We could not send a code. Try again shortly.' });
		}
		return { sentTo: email };
	},
	verify: async ({ request, getClientAddress, url }) => {
		const data = await request.formData();
		const email = field(data, 'email', 254).toLowerCase();
		const otp = field(data, 'code', 6);
		if (!email || !/^\d{6}$/.test(otp)) return fail(400, { sentTo: email, message: 'Enter all six digits.' });
		await limit('verify-ip:' + getClientAddress(), 600);
		await limit('verify-email:' + email, 10);
		const { auth } = await portalAuth();
		try {
			await auth.api.signInEmailOTP({ headers: request.headers, body: { email, otp } });
		} catch (cause) {
			if (!isAPIError(cause)) throw cause;
			console.warn('Rejected email code');
			return fail(400, { sentTo: email, message: 'That code is invalid or expired. Try again or request a new one.' });
		}
		redirect(303, destination(url).target);
	},
	social: async ({ request, getClientAddress, url }) => {
		const data = await request.formData();
		const provider = data.get('provider');
		const { auth, socialProviders } = await portalAuth();
		if ((provider !== 'github' && provider !== 'google') || !socialProviders[provider]) error(400, 'Unknown provider');
		await limit('social:' + getClientAddress(), 500);
		const headers = request.headers;
		const link = data.get('link') === 'yes';
		const { target, query } = destination(url);
		const callbackURL = link ? '/' : target;
		const errorCallbackURL = !link && query ? '/?' + query : '/';
		const body = { provider, callbackURL, errorCallbackURL, disableRedirect: true };
		if (link) {
			const { session } = await member(headers);
			await limit('member:' + session.userId, 40);
			if (Date.now() - session.createdAt.getTime() > 900000) {
				return fail(403, { message: 'Sign out and sign in again before connecting another account.' });
			}
		}
		const result = link
			? await auth.api.linkSocialAccount({ headers, body })
			: await auth.api.signInSocial({ headers, body });
		if (!result.url) error(400, 'Could not start sign-in.');
		redirect(303, result.url, { external: [provider === 'github' ? 'https://github.com' : 'https://accounts.google.com'] });
	},
	logout: async ({ request }) => {
		const { auth } = await portalAuth();
		await auth.api.signOut({ headers: request.headers });
		redirect(303, '/');
	}
} satisfies Actions;
