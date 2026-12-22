import { readFile } from 'node:fs/promises';
import { server } from '../build/server/server.js';

await server.init({ env: process.env });
const consoleOnly = process.env.PORTAL_SURFACE === 'admin';

const files = new Map([
	['/assets/portal.css', 'text/css; charset=utf-8'],
	['/assets/favicon.png', 'image/png'],
	['/assets/mark.png', 'image/png'],
	['/assets/dm-sans.woff2', 'font/woff2'],
	['/assets/dm-sans-license.txt', 'text/plain; charset=utf-8'],
	['/assets/schibsted-grotesk.woff2', 'font/woff2'],
	['/assets/schibsted-grotesk-license.txt', 'text/plain; charset=utf-8'],
	['/assets/print-edge.svg', 'image/svg+xml'],
	['/assets/print-edge-mobile.svg', 'image/svg+xml'],
	['/assets/turas-team.png', 'image/png'],
	['/assets/turas-team-mobile.png', 'image/png'],
	['/assets/track-1.webp', 'image/webp'],
	['/assets/track-2.webp', 'image/webp'],
	['/assets/track-3.webp', 'image/webp'],
	['/assets/turas-wordmark.svg', 'image/svg+xml'],
	['/assets/turas.svg', 'image/svg+xml']
]);

async function respond(event) {
	const { method, sourceIp } = event.requestContext.http;
	const path = event.rawPath;
	const domain = event.requestContext.domainName;
	if (consoleOnly !== (path === '/admin' || path.startsWith('/admin/'))) return new Response(null, { status: 404 });
	if (process.env.TURAS_DOMAIN && domain === process.env.TURAS_DOMAIN) {
		if (!['GET', 'HEAD'].includes(method)) return new Response(null, { status: 405 });
		if (path !== '/') return new Response(null, { status: 404 });
		return Response.redirect(process.env.ORIGIN + '/events/turas', 302);
	}
	if (domain !== new URL(process.env.ORIGIN).hostname) return new Response(null, { status: 421 });
	if (!['GET', 'HEAD', 'POST'].includes(method)) return new Response(null, { status: 405 });
	if (files.has(path) && method !== 'POST') {
		return new Response(await readFile(new URL('./client' + path, import.meta.url)), {
			headers: { 'content-type': files.get(path), 'cache-control': path.endsWith('.css') ? 'public, max-age=300' : 'public, max-age=86400' }
		});
	}
	const headers = new Headers(event.headers);
	if (event.cookies) headers.set('cookie', event.cookies.join('; '));
	const body = method === 'POST' ? Buffer.from(event.body ?? '', event.isBase64Encoded ? 'base64' : 'utf8') : undefined;
	if (body && body.length > 16384) return new Response('Form too large', { status: 413 });
	const url = process.env.ORIGIN + path + (event.rawQueryString ? '?' + event.rawQueryString : '');
	return server.respond(new Request(url, { method, headers, body }), { getClientAddress: () => sourceIp });
}

export async function handler(event) {
	const response = await respond(event);
	const headers = Object.fromEntries(response.headers);
	delete headers['set-cookie'];
	headers['strict-transport-security'] = 'max-age=31536000';
	headers['x-content-type-options'] = 'nosniff';
	headers['referrer-policy'] = 'same-origin';
	headers['cache-control'] ??= 'private, no-store';
	headers['content-security-policy'] ??= "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";
	const binary = ['image/png', 'image/webp', 'font/woff2'].includes(headers['content-type']);
	return {
		statusCode: response.status,
		headers,
		cookies: response.headers.getSetCookie(),
		body: event.requestContext.http.method === 'HEAD' ? '' :
			binary ? Buffer.from(await response.arrayBuffer()).toString('base64') : await response.text(),
		isBase64Encoded: binary
	};
}
