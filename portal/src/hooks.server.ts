import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { randomBytes } from 'node:crypto';
import { error, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { member, owners } from './lib/server/auth';
import { db } from './lib/server/database';
import { limit } from './lib/server/limit';

const surface = process.env.PORTAL_SURFACE;

export const handle: Handle = async ({ event, resolve }) => {
	const { request, cookies, url, locals } = event;
	const secure = url.protocol === 'https:';
	const key = secure ? '__Host-portal-csrf' : 'portal-csrf';
	let token = cookies.get(key);
	if (!token || !/^[a-f0-9]{64}$/.test(token)) {
		token = randomBytes(32).toString('hex');
		cookies.set(key, token, { path: '/', httpOnly: true, sameSite: 'lax', secure });
	}
	locals.csrf = token;

	if (request.method === 'POST') {
		if (request.headers.get('origin') !== process.env.ORIGIN ||
			request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/x-www-form-urlencoded' ||
			Number(request.headers.get('content-length')) > 16384 ||
			(await request.clone().formData()).get('csrf') !== token) {
			console.warn('Rejected portal form');
			return new Response('Reload the page and try again.', { status: 403 });
		}
	}

	const adminRoute = event.route.id?.split('/')[1] === 'admin';
	if (surface && (surface === 'admin') !== adminRoute) error(404, 'Page not found.');
	if (adminRoute) {
		const { user, session } = await member(request.headers, request.method === 'GET' ? 'admin=1' : undefined);
		const owner = owners.includes(user.id);
		if (!owner && user.role !== 'admin') {
			console.warn('Rejected administrator access');
			error(403, 'Administrator access is required.');
		}
		const { rows } = await db.execute<{ verified: boolean }>(sql`
			SELECT COALESCE(admin_until > now(), false) AS verified FROM auth_session
			WHERE id = ${session.id} AND user_id = ${user.id} AND expires_at > now() AND impersonated_by IS NULL
		`);
		if (!rows.length) error(403, 'Please sign in again.');
		locals.staff = {
			id: user.id, email: user.email, owner, session: session.id,
			fresh: Date.now() - session.createdAt.getTime() < 900000,
			verified: rows[0].verified
		};
		if (locals.staff.verified && request.method === 'POST' && event.route.id === '/admin/verify') {
			error(409, 'This staff session is already verified.');
		}
		if (!locals.staff.verified && event.route.id !== '/admin/verify') {
			if (request.method === 'POST') error(403, 'Verify your administrator session again.');
			redirect(303, '/admin/verify');
		}
		if (request.method === 'POST') await limit('staff-write:' + user.id, 200);
	}

	const response = await resolve(event);
	response.headers.set('cache-control', 'private, no-store');
	response.headers.set('referrer-policy', 'same-origin');
	response.headers.set('x-content-type-options', 'nosniff');
	const images = event.route.id === '/admin/verify' ? "'self' data:" : "'self'";
	response.headers.set('content-security-policy', `default-src 'none'; style-src 'self'; font-src 'self'; img-src ${images}; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https://github.com https://accounts.google.com`);
	if (secure) response.headers.set('strict-transport-security', 'max-age=31536000');
	return response;
};

export const handleError: HandleServerError = ({ kind }) => {
	if (kind === 'unknown') console.error('Portal request failed');
};
