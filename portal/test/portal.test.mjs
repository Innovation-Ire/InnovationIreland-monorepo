import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { base32 } from '@better-auth/utils/base32';
import { createOTP } from '@better-auth/utils/otp';
import { createServer } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { once } from 'node:events';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import pg from 'pg';

test('private portal, from migration to project receipt', { timeout: 180000 }, async (t) => {
	const bin = dirname(realpathSync(execFileSync('which', ['postgres'], { encoding: 'utf8' }).trim()));
	const host = mkdtempSync(join(tmpdir(), 'ii-pg-'));
	const data = join(host, 'pg');
	execFileSync(join(bin, 'initdb'), ['-D', data, '--no-locale', '-E', 'UTF8', '-U', 'postgres', '--auth-host=reject', '--auth-local=trust']);
	execFileSync(join(bin, 'pg_ctl'), ['-D', data, '-l', join(host, 'pg.log'), '-o', `-k ${host} -c listen_addresses=''`, 'start']);
	const pools = new Map();
	const transactions = new Map();
	const busy = new Set();
	let appCalls = 0;
	let authReads = 0;
	const signing = randomBytes(32).toString('hex');
	const mail = [];
	const aws = createServer(async (req, res) => {
		let body = '';
		for await (const chunk of req) body += chunk;
		const input = JSON.parse(body);
		res.setHeader('content-type', 'application/json');
		try {
			const target = req.headers['x-amz-target'];
			if (target?.endsWith('GetSecretValue')) {
				if (['signing', 'oauth'].includes(input.SecretId)) {
					authReads++;
					return res.end(JSON.stringify({ SecretString: input.SecretId === 'oauth' ? JSON.stringify(config) : signing }));
				}
				assert.ok(['app', 'console'].includes(input.SecretId));
				return res.end(JSON.stringify({ SecretString: JSON.stringify({ password: randomBytes(32).toString('hex') }) }));
			}
			if (req.url === '/v2/email/outbound-emails') {
				mail.push(input);
				return res.end(JSON.stringify({ MessageId: randomUUID() }));
			}
			const db = pools.get(input.secretArn);
			if (input.secretArn === 'app') appCalls++;
			if (req.url === '/BeginTransaction') {
				const client = await db.connect();
				await client.query('BEGIN');
				const transactionId = randomUUID();
				transactions.set(transactionId, client);
				return res.end(JSON.stringify({ transactionId }));
			}
			const client = input.transactionId ? transactions.get(input.transactionId) : db;
			if (req.url === '/CommitTransaction' || req.url === '/RollbackTransaction') {
				await client.query(req.url === '/CommitTransaction' ? 'COMMIT' : 'ROLLBACK');
				transactions.delete(input.transactionId);
				client.release();
				return res.end('{}');
			}
			assert.equal(req.url, '/Execute');
			if (input.transactionId) {
				assert.ok(!busy.has(input.transactionId), 'Data API transactions must run one statement at a time');
				busy.add(input.transactionId);
			}
			const result = await client.query({
				text: input.sql.replace(/:(\d+)/g, '$$$1'),
				rowMode: 'array',
				values: input.parameters?.map(({ value }) => value.isNull ? null : Object.values(value)[0])
			});
			busy.delete(input.transactionId);
			res.end(JSON.stringify({
				columnMetadata: result.fields.map(({ name }) => ({ name })),
				records: result.rows.map((row) => row.map((value) => {
					if (value === null) return { isNull: true };
					if (typeof value === 'boolean') return { booleanValue: value };
					if (typeof value === 'number') return { longValue: value };
					return { stringValue: value instanceof Date ? value.toISOString() : value };
				})),
				numberOfRecordsUpdated: result.rowCount ?? 0
			}));
		} catch (error) {
			console.error('Local database failed', req.url, error.code ?? error.name);
			res.writeHead(400, { 'x-amzn-errortype': 'DatabaseErrorException' });
			res.end('{}');
		}
	});
	t.after(async () => {
		aws.closeAllConnections();
		aws.close();
		for (const client of transactions.values()) client.release(true);
		for (const db of pools.values()) await db.end();
		execFileSync(join(bin, 'pg_ctl'), ['-D', data, 'stop', '-m', 'fast']);
		rmSync(host, { recursive: true, force: true });
	});
	aws.listen(0, '127.0.0.1');
	await once(aws, 'listening');
	const origin = 'https://portal.example.test';
	const config = {
		GITHUB_CLIENT_ID: 'test-github', GITHUB_CLIENT_SECRET: randomUUID(),
		GOOGLE_CLIENT_ID: 'test-google', GOOGLE_CLIENT_SECRET: randomUUID()
	};
	const { privateKey, publicKey } = await generateKeyPair('RS256');
	const jwk = await exportJWK(publicKey);
	const email = 'builder@example.test';
	let googleSubject = 'test-id';
	let googleEmail = 'google@example.test';
	t.mock.method(globalThis, 'fetch', async (input) => {
		const url = input instanceof Request ? input.url : String(input);
		switch (url) {
			case 'https://github.com/login/oauth/access_token':
				return Response.json({ access_token: randomUUID(), token_type: 'bearer', scope: 'read:user user:email' });
			case 'https://api.github.com/user':
				return Response.json({ id: 937, login: 'example-builder', name: 'Test', email: null });
			case 'https://api.github.com/user/emails':
				return Response.json([{ email, verified: true, primary: true }]);
			case 'https://www.googleapis.com/oauth2/v3/certs':
				return Response.json({ keys: [{ ...jwk, kid: 'test', alg: 'RS256' }] });
			case 'https://oauth2.googleapis.com/token': {
				const id = await new SignJWT({ email: googleEmail, email_verified: true, name: 'Google Test' })
					.setProtectedHeader({ alg: 'RS256', kid: 'test' })
					.setIssuedAt().setExpirationTime('5m').setSubject(googleSubject)
					.setIssuer('https://accounts.google.com').setAudience(config.GOOGLE_CLIENT_ID)
					.sign(privateKey);
				return Response.json({ access_token: randomUUID(), id_token: id, scope: 'openid email profile' });
			}
			default:
				throw new Error('Unexpected request in provider test');
		}
	});
	Object.assign(process.env, {
		AWS_REGION: 'eu-west-1',
		AWS_ENDPOINT_URL: 'http://127.0.0.1:' + aws.address().port,
		AWS_ACCESS_KEY_ID: 'example',
		AWS_SECRET_ACCESS_KEY: randomUUID(),
		AWS_EC2_METADATA_DISABLED: 'true',
		ORIGIN: origin, TURAS_DOMAIN: '',
		PORTAL_SURFACE: 'web', PORTAL_OWNER_IDS: 'test-owner',
		CONSOLE_SECRET_ARN: 'console',
		CLUSTER_ARN: 'arn:aws:rds:eu-west-1:123456789012:cluster:test',
		ADMIN_SECRET_ARN: 'admin', DATABASE_SECRET_ARN: 'app',
		AUTH_SECRET_ARN: 'signing', OAUTH_SECRET_ARN: 'oauth', MAIL_FROM: 'access@portal.example.test'
	});
	for (const [key, user] of [['admin', 'postgres'], ['app', 'portal_app'], ['console', 'portal_console']]) {
		pools.set(key, new pg.Pool({ database: 'postgres', host, user, port: 5432 }));
	}
	const { handler: migrate } = await import('../dist/migrate/scripts/index.mjs');
	const { handler } = await import('../dist/web/index.mjs');
	process.env.PORTAL_SURFACE = 'admin';
	process.env.DATABASE_SECRET_ARN = 'console';
	const { handler: staffHandler } = await import('../dist/web/index.mjs?admin');
	process.env.DATABASE_SECRET_ARN = 'app';
	process.env.PORTAL_SURFACE = 'web';
	const events = {
		turas: { name: 'Turas', apply_until: '2099-01-01T10:00:00Z', submit_until: '2099-01-02T10:00:00Z' },
		closed: { name: 'Past event', apply_until: '2000-01-01T10:00:00Z', submit_until: '2000-01-02T10:00:00Z' }
	};
	const admin = pools.get('admin');
	await migrate({});
	assert.deepEqual((await admin.query('SELECT slug, apply_until, submit_until FROM event')).rows, [
		{ slug: 'turas', apply_until: null, submit_until: null }
	]);
	await migrate({ events: { closed: events.closed } });
	const review = pools.get('console');
	for (const query of [
		"UPDATE application SET status = 'accepted'", "UPDATE auth_user SET role = 'admin'",
		"INSERT INTO auth_user (id, name, email, role) VALUES ('bad','Example','example@example.test','admin')",
		'UPDATE auth_session SET admin_until = now()', 'UPDATE event SET submissions_enabled = true',
		"UPDATE community_interest SET status = 'joined'", 'SELECT * FROM staff_factor',
		'SELECT * FROM staff_log', 'INSERT INTO project DEFAULT VALUES'
	]) await assert.rejects(pools.get('app').query(query), { code: '42501' });
	for (const query of ['SELECT access_token FROM auth_account', 'DELETE FROM staff_log', 'SELECT * FROM auth_verification']) {
		await assert.rejects(review.query(query), { code: '42501' });
	}
	const jar = new Map();
	async function page(path, form, cookies = jar, sourceIp = '127.0.0.1', headers = {}) {
		const [rawPath, rawQueryString = ''] = path.split('?');
		const response = await (rawPath.startsWith('/admin') ? staffHandler : handler)({
			rawPath, rawQueryString,
			requestContext: { domainName: headers.host ?? 'portal.example.test', http: { method: form ? 'POST' : 'GET', sourceIp } },
			headers: { host: 'portal.example.test', origin, accept: 'text/html', 'content-type': 'application/x-www-form-urlencoded', ...headers },
			cookies: [...cookies.values()],
			body: form ? new URLSearchParams({ csrf: cookies.get('__Host-portal-csrf')?.split('=')[1], ...form }).toString() : undefined
		});
		for (const cookie of response.cookies) {
			const pair = cookie.split(';')[0];
			cookies.set(pair.split('=')[0], pair);
			assert.match(cookie, /HttpOnly/i);
			assert.match(cookie, /Secure/i);
			assert.doesNotMatch(cookie, /;\s*Domain=/i);
		}
		assert.ok(response.headers['content-security-policy']);
		assert.ok(response.headers['strict-transport-security']);
		assert.ok(response.statusCode < 500, 'Unexpected server error for ' + path);
		return response;
	}
	const turas = '/events/turas';
	const apply = turas + '/apply';
	const alias = { host: 'hackturas.ie' };
	assert.equal((await handler({ rawPath: '/admin', requestContext: { http: { method: 'GET' } } })).statusCode, 404);
	assert.equal((await staffHandler({ rawPath: '/', requestContext: { http: { method: 'GET' } } })).statusCode, 404);
	assert.equal((await page('/', null, new Map(), '127.0.0.1', alias)).statusCode, 421);
	process.env.TURAS_DOMAIN = alias.host;
	const forward = await page('/?next=https://other.example.test', null, new Map(), '127.0.0.1', alias);
	assert.equal(forward.statusCode, 302);
	assert.equal(forward.headers.location, origin + turas);
	assert.deepEqual(forward.cookies, []);
	assert.equal((await page('/', {}, new Map(), '127.0.0.1', alias)).statusCode, 405);
	assert.equal((await page('/api/auth/callback/google', null, new Map(), '127.0.0.1', alias)).statusCode, 404);
	process.env.TURAS_DOMAIN = '';
	const home = await page('/');
	assert.equal(home.statusCode, 200);
	assert.equal(home.headers['referrer-policy'], 'same-origin');
	assert.equal(appCalls, 0, 'An anonymous landing page must not query the database');
	assert.equal((await page('/assets/portal.css')).statusCode, 200);
	assert.equal((await page('/assets/favicon.png')).isBase64Encoded, true);
	assert.equal((await page('/assets/mark.png')).isBase64Encoded, true);
	assert.equal((await page('/assets/dm-sans.woff2')).isBase64Encoded, true);
	assert.equal((await page('/assets/turas.svg')).headers['content-type'], 'image/svg+xml');
	assert.equal((await page('/assets/turas-wordmark.svg')).headers['content-type'], 'image/svg+xml');
	assert.equal((await page('/assets/print-edge.svg')).headers['content-type'], 'image/svg+xml');
	assert.equal((await page('/assets/turas-team.png')).isBase64Encoded, true);
	assert.equal((await page('/assets/schibsted-grotesk.woff2')).isBase64Encoded, true);
	assert.equal((await page('/privacy')).statusCode, 200);
	assert.doesNotMatch(home.body, /<script|posthog|turas|Easter 2027/i);
	assert.match(home.body, /Continue with GitHub/);
	assert.match(home.body, /Continue with Google/);
	assert.match(home.body, /Support us/);
	assert.match(home.body, /Join us/);
	assert.equal((await page('/admin')).headers.location, '/?admin=1');
	assert.equal((await page('/join?community=galway-city')).headers.location, '/?join=1&community=galway-city');
	assert.equal((await page('/join?community=invalid')).headers.location, '/?join=1');
	assert.equal((await page('/join?/register', { name: 'Test' })).statusCode, 403);
	assert.equal((await page('/api/auth/admin/list-users')).statusCode, 404);
	assert.equal((await page(turas)).headers.location, '/?event=turas');
	assert.equal((await page(apply)).headers.location, '/?event=turas');
	assert.equal((await page('/events/bad!slug')).statusCode, 404);
	assert.doesNotMatch((await page('/?event=//evil.example.test')).body, /evil.example.test/);
	assert.equal((await page('/api/auth/get-session')).statusCode, 404);
	assert.equal((await page(apply, { csrf: 'invalid' })).statusCode, 403);
	assert.equal((await page('/?/email', { email }, jar, '127.0.0.1', { origin: 'https://other.example.test' })).statusCode, 403);
	assert.equal((await page('/?/email', { email }, jar, '127.0.0.1', { 'content-type': 'application/json' })).statusCode, 403);
	assert.equal((await page('/?/email', { email: 'a'.repeat(16384) })).statusCode, 413);
	assert.equal(mail.length, 0);
	assert.equal((await page(apply, {})).statusCode, 403);
	assert.equal((await page(turas, {})).statusCode, 403);
	for (const [provider, hostname] of [['github', 'github.com'], ['google', 'accounts.google.com']]) {
		const start = await page('/?/social&' + (provider === 'github' ? 'event=turas' : 'join=1&community=galway-city'), { provider });
		assert.equal(start.statusCode, 303);
		const target = new URL(start.headers.location);
		assert.equal(target.hostname, hostname);
		assert.equal(target.searchParams.get('redirect_uri'), origin + '/api/auth/callback/' + provider);
		assert.doesNotMatch(target.searchParams.get('scope'), /repo|drive|gmail/);
		assert.ok(target.searchParams.get('state'));
		const callback = await page('/api/auth/callback/' + provider + '?code=fixture&state=' + target.searchParams.get('state'));
		assert.equal(callback.statusCode, 302);
		assert.equal(callback.headers.location, provider === 'github' ? turas : '/join?community=galway-city');
		assert.match((await page('/')).body, /<h1>My account/);
		assert.equal((await page('/?/logout', {})).statusCode, 303);
	}
	async function googleCallback(link = false) {
		const start = await page('/?/social', { provider: 'google', link: link ? 'yes' : 'no' });
		const state = new URL(start.headers.location).searchParams.get('state');
		return page('/api/auth/callback/google?code=fixture&state=' + state);
	}
	googleSubject = 'second-google-user';
	googleEmail = email;
	assert.match((await googleCallback()).headers.location, /account_not_linked/);
	assert.doesNotMatch((await page('/')).body, /<h1>My account/);
	assert.equal((await admin.query('SELECT count(*) FROM auth_user')).rows[0].count, '2');
	const sent = await page('/?/email&event=turas', { email });
	assert.match(sent.body, /verify&amp;event=turas/);
	assert.match(sent.body, /Check your email/);
	assert.match(sent.body, /pattern="\[0-9\]\{6\}"/);
	assert.equal(mail.length, 1);
	const code = mail[0].Content.Simple.Body.Text.Data.match(/\d{6}/)[0];
	assert.ok(mail[0].Content.Simple.Body.Html.Data.includes(code));
	assert.equal((await admin.query('SELECT count(*) FROM auth_verification WHERE value LIKE $1', [code + '%'])).rows[0].count, '0');
	const signedIn = await page('/?/verify&event=turas', { email, code });
	assert.equal(signedIn.headers.location, turas);
	assert.equal(signedIn.statusCode, 303);
	assert.ok(signedIn.cookies.some((cookie) => cookie.includes('session_token')));
	const dashboard = await page('/');
	assert.match(dashboard.body, /<h1>My account/);
	assert.match(dashboard.body, /GitHub connected/);
	assert.doesNotMatch(dashboard.body, /Admin panel/);
	assert.equal((await page('/admin')).statusCode, 403);
	assert.equal((await page('/admin/accounts', { user: 'test-owner', action: 'suspend' })).statusCode, 403);
	const memberId = (await admin.query('SELECT id FROM auth_user WHERE email = $1', [email])).rows[0].id;
	const memberInterest = { name: 'Test', age: '15', county: 'Galway', community: 'galway-city', email: 'forged@example.test', user_id: 'test-owner' };
	assert.match((await page('/join?community=galway-city')).body, /value="galway-city" selected/);
	assert.equal((await page('/join?/register', memberInterest)).statusCode, 400);
	assert.equal((await page('/join?/register', { ...memberInterest, age: '26' })).statusCode, 400);
	assert.equal((await page('/join?/register', { ...memberInterest, age: '16', community: 'unknown' })).statusCode, 400);
	assert.equal((await page('/join?/register', { ...memberInterest, guardian: 'on' })).headers.location, '/join');
	assert.match((await page('/')).body, /Interest registered/);
	assert.equal((await review.query('SELECT user_id FROM community_interest')).rows[0].user_id, memberId);

	async function signIn(address, query = '') {
		const cookies = new Map();
		await page('/' + (query ? '?' + query : ''), undefined, cookies);
		const suffix = query ? '&' + query : '';
		const sent = await page('/?/email' + suffix, { email: address }, cookies);
		assert.equal(sent.statusCode, 200);
		const code = mail.at(-1).Content.Simple.Body.Text.Data.match(/\d{6}/)[0];
		const response = await page('/?/verify' + suffix, { email: address, code }, cookies);
		return { cookies, response };
	}
	const ownerEmail = 'staff@example.test';
	await admin.query("INSERT INTO auth_user (id, name, email, email_verified) VALUES ('test-owner', 'Staff', $1, true)", [ownerEmail]);
	const { cookies: owner, response: login } = await signIn(ownerEmail, 'admin=1');
	assert.equal(login.headers.location, '/admin');
	assert.match((await page('/', null, owner)).body, /Admin panel/);
	assert.equal((await page('/admin', null, owner)).headers.location, '/admin/verify');
	assert.equal((await page('/admin?/save', {}, owner)).statusCode, 403);
	const challenge = '/admin/verify';
	async function enrol(cookies) {
		assert.match((await page(challenge, null, cookies)).body, /Set up authenticator/);
		assert.equal((await page(challenge + '?/enrol', {}, cookies)).headers.location, challenge);
		const setup = await page(challenge, null, cookies);
		assert.ok(setup.body.includes('data:image/png;base64,'));
		assert.match(setup.headers['content-security-policy'], /img-src 'self' data:/);
		const secret = setup.body.match(/<code>([A-Z2-7]+=*)<\/code>/)[1];
		const otp = createOTP(base32.decode(secret));
		const code = await otp.totp();
		assert.equal((await page(challenge + '?/verify', { code: code === '000000' ? '111111' : '000000' }, cookies)).statusCode, 403);
		const accepted = await page(challenge + '?/verify', { code: await otp.totp() }, cookies);
		assert.equal(accepted.headers.location, '/admin');
		assert.equal((await page(challenge + '?/enrol', {}, cookies)).statusCode, 409);
		return code;
	}
	const staffCode = await enrol(owner);
	const panel = await page('/admin', null, owner);
	assert.match(panel.body, /Project submissions closed/);
	assert.doesNotMatch(panel.body, /Open submissions/);
	assert.equal((await page('/admin?event=unknown', null, owner)).statusCode, 404);
	assert.equal((await page('/admin?/save', { csrf: 'wrong' }, owner)).statusCode, 403);
	assert.equal((await page('/admin/accounts', { user: 'test-owner', action: 'demote' }, owner)).statusCode, 403);
	assert.match((await page('/admin/accounts?q=builder', null, owner)).body, /GitHub/);
	const interests = await page('/admin/interests?status=pending&q=galway', null, owner);
	assert.match(interests.body, /Guardian awareness confirmed/);
	assert.ok(interests.body.includes(email));
	assert.doesNotMatch(interests.body, /forged@example/);
	const version = interests.body.match(/name="version" value="([^"]+)"/)[1];
	const update = { user: memberId, status: 'contacted', from: 'pending', version };
	assert.equal((await page('/admin/interests', update, owner)).statusCode, 303);
	assert.equal((await page('/admin/interests', update, owner)).statusCode, 409);
	assert.match((await page('/join')).body, /team has been in touch/);
	assert.equal((await page('/join?/register', { ...memberInterest, age: '17', community: 'ballina' })).statusCode, 303);
	assert.equal((await page('/admin/interests', update, owner)).statusCode, 409);
	assert.match((await page('/')).body, /Interest registered/);
	assert.equal((await page('/join?/withdraw', { user: 'test-owner' })).headers.location, '/');
	assert.match((await page('/admin/interests', null, owner)).body, /No matching registrations/);
	assert.match((await page('/')).body, /My account/);
	assert.match(dashboard.body, /href="\/events\/turas\/apply"/);
	assert.doesNotMatch(dashboard.body, /Past event|Easter 2027|2099|turas-wordmark|Submit project/);
	assert.equal((await page(turas)).headers.location, apply);
	assert.equal((await page('/?event=turas')).headers.location, turas);
	assert.equal((await page('/?event=//evil.example.test')).statusCode, 200);
	const before = await page(apply);
	assert.match(before.body, /Apply for Turas/);
	assert.match(before.body, /turas-wordmark/);
	assert.match(before.body, /Submit application/);
	assert.doesNotMatch(before.body, /Easter 2027|2099|name="answer"|Submit project|proposed tracks|Hardware/);
	assert.equal((await page('/events/unknown/apply')).statusCode, 404);
	googleEmail = 'linked@example.test';
	assert.equal((await googleCallback(true)).headers.location, '/');
	assert.match((await page('/')).body, /Google connected/);
	assert.match((await page('/admin/accounts?q=builder', null, owner)).body, /GitHub, Google/);
	assert.equal((await admin.query('SELECT count(*) FROM auth_account WHERE access_token IS NOT NULL OR id_token IS NOT NULL OR refresh_token IS NOT NULL')).rows[0].count, '0');
	const application = { name: 'Test' };
	const project = { title: 'Demo', repository: 'https://github.com/example/project.git', summary: '<script>example</script>' };
	assert.equal((await page('/events/closed/apply', application)).statusCode, 409);
	assert.equal((await page(apply, { name: 'a'.repeat(81) })).statusCode, 400);
	assert.equal((await page(apply, { name: '   ' })).statusCode, 400);
	assert.equal((await page(turas, project)).headers.location, apply);
	assert.equal((await page(apply, { ...application, event: 'closed', user_id: 'other', email: 'forged@example.test' })).headers.location, turas);
	assert.equal((await page(apply, application)).headers.location, turas);
	assert.equal((await page(apply)).headers.location, turas);
	const pending = await page(turas);
	assert.equal(pending.headers['cache-control'], 'private, no-store');
	assert.match(pending.body, /Application received/);
	assert.match(pending.body, /Easter 2027/);
	assert.match(pending.body, /Three proposed tracks/);
	assert.match(pending.body, /Hardware/);
	assert.equal((await page('/assets/track-1.webp')).isBase64Encoded, true);
	assert.doesNotMatch(pending.body, /Submit project/);
	assert.doesNotMatch((await page('/')).body, /Easter 2027|2099/);
	assert.equal((await page(turas, project)).statusCode, 409);
	await migrate({ events: { future: { ...events.turas, name: 'Future test', information: 'Private venue' } } });
	assert.doesNotMatch((await page('/')).body, /Private venue/);
	assert.equal((await page('/events/future')).headers.location, '/events/future/apply');
	assert.doesNotMatch((await page('/events/future/apply')).body, /Private venue|turas-wordmark/);
	assert.equal((await page('/events/future/apply', application)).statusCode, 303);
	const future = await page('/events/future');
	assert.match(future.body, /Private venue/);
	assert.doesNotMatch(future.body, /Hardware|Easter 2027|turas-wordmark/);
	const decision = { user: memberId, event: 'turas', from: 'pending', status: 'accepted' };
	assert.equal((await page('/admin/applications?event=future', { ...decision, event: 'future', status: 'declined' }, owner)).statusCode, 303);
	assert.equal((await page('/events/future')).headers.location, '/events/future/apply');
	assert.equal((await page('/events/future/apply')).headers.location, '/');
	assert.equal((await page('/events/future/apply', application)).headers.location, '/');
	assert.equal((await page('/events/future', project)).headers.location, '/events/future/apply');
	assert.doesNotMatch((await page('/')).body, /Private venue/);
	const queue = await page('/admin/applications?event=turas&status=pending', null, owner);
	assert.ok(queue.body.includes(email));
	assert.equal((await page('/admin/applications', decision, owner)).statusCode, 303);
	assert.equal((await page('/admin/applications', { ...decision, status: 'declined' }, owner)).statusCode, 409);
	assert.equal((await page('/admin/applications', { ...decision, user: 'test-owner' }, owner)).statusCode, 403);
	assert.equal((await page('/admin/applications', { ...decision, status: 'pending', from: 'accepted' }, owner)).statusCode, 303);
	assert.match((await page(turas)).body, /Application received/);
	assert.equal((await page('/admin/applications', decision, owner)).statusCode, 303);
	assert.match((await page(turas)).body, /Project submissions are closed/);
	assert.equal((await page(turas, project)).statusCode, 409);
	await migrate({ events: { turas: { ...events.closed, name: events.turas.name } } });
	assert.match((await page(turas)).body, /Project submissions have closed/);
	assert.equal((await page(turas, project)).statusCode, 409);
	await migrate({ events });
	const { today, tomorrow } = (await admin.query("SELECT (now() AT TIME ZONE 'Europe/Dublin')::date::text AS today, ((now() AT TIME ZONE 'Europe/Dublin')::date + 1)::text AS tomorrow")).rows[0];
	const settings = { slug: 'turas', name: 'Turas', applications: 'on', information: 'Private venue', questions: '', day: today, cutoff: '', apply: '' };
	async function versionOf(slug = 'turas') {
		return (await review.query('SELECT revision FROM event WHERE slug = $1', [slug])).rows[0].revision;
	}
	const create = { ...settings, create: 'yes', slug: 'workshop', name: 'Workshop', day: tomorrow, questions: 'What will you build?\r\nWho is it for?' };
	assert.equal((await page('/admin?/save&new=1', create, owner)).statusCode, 303);
	assert.equal((await page('/admin?/save&new=1', create, owner)).statusCode, 409);
	const workshop = '/events/workshop/apply';
	const questionForm = await page(workshop);
	assert.match(questionForm.body, /What will you build/);
	assert.doesNotMatch(questionForm.body, /Private venue/);
	const revision = await versionOf('workshop');
	const answers = { name: 'Test', revision, answer0: 'Weather station', answer1: 'My school' };
	assert.equal((await page(workshop, { ...answers, revision: -1 })).statusCode, 409);
	assert.equal((await page(workshop, { ...answers, answer0: '' })).statusCode, 400);
	assert.equal((await page(workshop, answers)).statusCode, 303);
	assert.equal((await page('/admin?/save&event=workshop', { ...create, create: '', questions: 'Another question', applications: '', revision }, owner)).statusCode, 303);
	const oldAnswers = await page('/admin/applications?event=workshop', null, owner);
	assert.match(oldAnswers.body, /What will you build/);
	assert.match(oldAnswers.body, /Weather station/);
	assert.doesNotMatch(oldAnswers.body, /Another question/);
	assert.equal((await page(workshop, answers, owner)).statusCode, 409);
	const save = '/admin?/save&event=turas';
	const toggle = '/admin?/submissions&event=turas';
	const original = await versionOf();
	for (const values of [{ day: '2027-02-29' }, { day: today + '0' }, { cutoff: '30:00' }, { cutoff: '12:00:00' }, { questions: '1\n2\n3\n4\n5\n6' }]) {
		assert.equal((await page(save, { ...settings, revision: original, ...values }, owner)).statusCode, 400);
	}
	assert.equal((await page(save, { ...settings, day: tomorrow, revision: original }, owner)).statusCode, 303);
	assert.equal((await page(save, { ...settings, revision: original }, owner)).statusCode, 409);
	assert.equal((await page(toggle, { slug: 'turas', state: 'open', revision: await versionOf() }, owner)).statusCode, 409);
	await review.query("UPDATE event SET submissions_enabled = true WHERE slug = 'turas'");
	assert.equal((await review.query("SELECT submissions_enabled FROM event WHERE slug = 'turas'")).rows[0].submissions_enabled, false);
	assert.equal((await page(turas, project)).statusCode, 409);
	assert.equal((await page(save, { ...settings, cutoff: '00:00', revision: await versionOf() }, owner)).statusCode, 303);
	assert.equal((await page(toggle, { slug: 'turas', state: 'open', revision: await versionOf() }, owner)).statusCode, 409);
	assert.equal((await page(save, { ...settings, revision: await versionOf() }, owner)).statusCode, 303);
	assert.match((await page('/admin', null, owner)).body, /Open submissions/);
	assert.doesNotMatch((await page(turas)).body, /Submit project/);
	assert.equal((await page(turas, project)).statusCode, 409);
	const open = { slug: 'turas', state: 'open', revision: await versionOf() };
	assert.equal((await page(toggle, open)).statusCode, 403);
	assert.equal((await page(toggle, open, owner)).statusCode, 303);
	assert.match((await page(turas)).body, /Submit project/);
	assert.equal((await page(toggle, { ...open, state: 'close' }, owner)).statusCode, 409);
	assert.equal((await page(toggle, { ...open, state: 'close', revision: await versionOf() }, owner)).statusCode, 303);
	assert.equal((await page(turas, project)).statusCode, 409);
	assert.equal((await page(toggle, { ...open, revision: await versionOf() }, owner)).statusCode, 303);
	assert.equal((await page(save, { ...settings, day: tomorrow, revision: await versionOf() }, owner)).statusCode, 303);
	assert.equal((await page(save, { ...settings, revision: await versionOf() }, owner)).statusCode, 303);
	assert.equal((await page(turas, project)).statusCode, 409);
	assert.equal((await page(toggle, { ...open, revision: await versionOf() }, owner)).statusCode, 303);
	await migrate({ events });
	assert.match((await page(turas)).body, /Submit project/);
	for (const repository of ['http://github.com/a/b', 'https://github.com.evil.example/a/b', 'https://github.com/a/..', 'https://github.com/user/repo/tree/main', 'https://github.com/a/b?token=bad']) {
		assert.equal((await page(turas, { ...project, repository })).statusCode, 400);
	}
	const attempts = await Promise.all([page(turas, project), page(turas, project)]);
	assert.deepEqual(attempts.map(({ statusCode }) => statusCode).sort(), [303, 409]);
	assert.doesNotMatch((await page('/')).body, /example\/project/);
	const receipt = await page(turas);
	assert.match(receipt.body, /href="https:\/\/github.com\/example\/project"/);
	assert.doesNotMatch(receipt.body, /<script>example/);
	const correction = { event: 'turas', user: memberId, action: 'return' };
	const projects = '/admin/projects?event=turas';
	assert.match((await page(projects, null, owner)).body, /example\/project on GitHub/);
	assert.equal((await page(projects, correction, owner)).statusCode, 303);
	assert.match((await page(turas)).body, /Replace submission/);
	assert.equal((await page(projects, { ...correction, action: 'lock' }, owner)).statusCode, 303);
	assert.doesNotMatch((await page(turas)).body, /Replace submission/);
	assert.equal((await page(projects, correction, owner)).statusCode, 303);
	assert.equal((await page(toggle, { ...open, state: 'close', revision: await versionOf() }, owner)).statusCode, 303);
	assert.equal((await page(turas, { ...project, title: 'Too late' })).statusCode, 409);
	assert.match((await page(turas)).body, /Project submitted/);
	assert.equal((await page(toggle, { ...open, revision: await versionOf() }, owner)).statusCode, 303);
	assert.equal((await page(turas, { ...project, title: 'Corrected project' })).statusCode, 303);
	assert.equal((await page(turas, project)).statusCode, 409);
	assert.match((await page(turas)).body, /Corrected project/);
	const totals = await page('/admin', undefined, owner);
	assert.match(totals.body, /0 pending · 1 accepted · 0 declined/);
	assert.match(totals.body, /1 project received/);
	assert.equal((await page('/?/logout', {})).statusCode, 303);
	assert.doesNotMatch((await page('/')).body, /<h1>My account/);
	assert.equal((await googleCallback()).headers.location, '/');
	assert.match((await page(turas)).body, /example\/project/);
	assert.equal((await page('/?/logout', {})).statusCode, 303);
	assert.equal((await page('/?/verify', { email, code })).statusCode, 400);
	await page('/?/email', { email });
	await page('/?/email', { email });
	assert.equal((await page('/?/email', { email })).statusCode, 429);

	const helperEmail = 'helper@example.test';
	const helper = await signIn(helperEmail, 'join=1&community=galway-city');
	assert.equal(helper.response.headers.location, '/join?community=galway-city');
	const helperId = (await review.query('SELECT id FROM auth_user WHERE email = $1', [helperEmail])).rows[0].id;
	const manage = '/admin/accounts?q=helper';
	const grant = { user: helperId, action: 'promote', confirm: helperEmail };
	assert.equal((await page(manage, { ...grant, confirm: 'wrong@example.test' }, owner)).statusCode, 409);
	assert.equal((await page(manage, grant, owner)).statusCode, 303);
	assert.equal((await page('/admin', null, helper.cookies)).headers.location, '/?admin=1');
	const staff = (await signIn(helperEmail)).cookies;
	assert.equal((await page('/admin/applications', null, staff)).headers.location, challenge);
	await enrol(staff);
	assert.match((await page('/admin/accounts', null, staff)).body, /Suspend account/);
	assert.doesNotMatch((await page('/admin/accounts', null, staff)).body, /Grant admin access|Delete account/);
	assert.equal((await page(manage, { ...grant, user: memberId, confirm: email }, staff)).statusCode, 403);
	assert.equal((await page(manage, { user: 'test-owner', action: 'suspend' }, staff)).statusCode, 403);
	assert.equal((await page(manage, { user: memberId, action: 'remove', confirm: email }, staff)).statusCode, 403);
	assert.equal((await page('/admin?/lock', {}, staff)).headers.location, '/');
	assert.equal((await page('/admin', undefined, staff)).headers.location, challenge);
	assert.match((await page('/', undefined, staff)).body, /My account/);
	assert.equal((await page(manage, { ...grant, action: 'reset' }, owner)).statusCode, 303);
	assert.equal((await page('/admin', null, staff)).headers.location, '/?admin=1');
	assert.equal((await review.query('SELECT 1 FROM staff_factor WHERE user_id = $1', [helperId])).rowCount, 0);
	assert.equal((await page(manage, { ...grant, action: 'demote' }, owner)).statusCode, 303);
	const ordinary = (await signIn(helperEmail)).cookies;
	assert.equal((await page('/admin', null, ordinary)).statusCode, 403);
	assert.equal((await page(manage, { ...grant, action: 'revoke' }, owner)).statusCode, 303);
	assert.equal((await page('/join', null, ordinary)).headers.location, '/?join=1');
	const memberEmail = 'sample@example.test';
	const sample = (await signIn(memberEmail)).cookies;
	const sampleId = (await review.query('SELECT id FROM auth_user WHERE email = $1', [memberEmail])).rows[0].id;
	assert.equal((await page('/join?/register', { ...memberInterest, age: '17' }, sample)).statusCode, 303);
	assert.equal((await page(manage, { user: sampleId, action: 'suspend' }, owner)).statusCode, 303);
	assert.equal((await page('/join?/register', memberInterest, sample)).statusCode, 403);
	assert.equal((await signIn(memberEmail)).response.statusCode, 400);
	assert.equal((await page(manage, { user: sampleId, action: 'restore' }, owner)).statusCode, 303);
	assert.equal((await signIn(memberEmail)).response.statusCode, 303);
	assert.equal((await page(manage, { user: sampleId, action: 'remove', confirm: 'other@example.test' }, owner)).statusCode, 409);
	assert.equal((await page(manage, { user: sampleId, action: 'remove', confirm: memberEmail }, owner)).statusCode, 303);
	assert.equal((await review.query('SELECT 1 FROM community_interest WHERE user_id = $1', [sampleId])).rowCount, 0);
	const activity = await page('/admin/activity', null, owner);
	assert.match(activity.body, /Deleted account/);
	assert.match(activity.body, /Removed admin access/);
	assert.doesNotMatch(activity.body, /sample@example.test/);
	assert.equal((await page('/admin/activity?p=0', null, owner)).statusCode, 400);
	await admin.query("UPDATE auth_session SET admin_until = now() - interval '1 minute' WHERE user_id = 'test-owner'");
	assert.equal((await page('/admin', null, owner)).headers.location, challenge);
	assert.equal((await page(toggle, { ...open, state: 'close', revision: await versionOf() }, owner)).statusCode, 403);
	assert.equal((await page(challenge + '?/verify', { code: staffCode }, owner)).statusCode, 403);
	assert.equal((await page('/admin', null, owner)).headers.location, challenge);

	const users = Array.from({ length: process.env.PORTAL_EVENT_TEST === '1' ? 700 : 50 }, (_, i) => ({
		email: `test-${i}@example.test`,
		cookies: new Map()
	}));
	for (let i = 0; i < users.length; i += 25) {
		const ip = '192.0.2.' + (1 + i / 25);
		await Promise.all(users.slice(i, i + 25).map(async (user) => {
			await page('/', undefined, user.cookies, ip);
			assert.equal((await page('/?/email', { email: user.email }, user.cookies, ip)).statusCode, 200);
			const message = mail.find((sent) => sent.Destination.ToAddresses[0] === user.email);
			const code = message.Content.Simple.Body.Text.Data.match(/\d{6}/)[0];
			assert.equal((await page('/?/verify', { email: user.email, code }, user.cookies, ip)).statusCode, 303);
			if (user === users[0]) {
				assert.equal((await page(turas, undefined, user.cookies, ip)).headers.location, apply);
				assert.doesNotMatch((await page(apply, undefined, user.cookies, ip)).body, /Easter 2027|example\/project/);
				assert.equal((await page(turas, { ...project, user_id: memberId }, user.cookies, ip)).headers.location, apply);
			}
			assert.equal((await page(apply, application, user.cookies, ip)).statusCode, 303);
		}));
	}
	await review.query("UPDATE application SET status = 'accepted' WHERE status = 'pending'");
	let start = appCalls;
	await Promise.all(users.map(async ({ cookies }) => {
		const account = await page('/', undefined, cookies);
		assert.match(account.body, /Open Turas/);
		assert.doesNotMatch(account.body, /Easter 2027|example\/project/);
		const form = await page(turas, undefined, cookies);
		assert.match(form.body, /Submit project/);
		assert.doesNotMatch(form.body, /example\/project/);
	}));
	t.diagnostic(`${users.length} concurrent account and event visits, ${appCalls - start} Data API calls`);
	start = appCalls;
	await Promise.all(users.map(async ({ cookies }, i) => {
		const submitted = await page(turas, { ...project, title: `Project ${i}` }, cookies);
		assert.equal(submitted.statusCode, 303);
	}));
	t.diagnostic(`${users.length} concurrent submissions, ${appCalls - start} Data API calls`);
	assert.equal((await review.query('SELECT count(*) FROM project')).rows[0].count, String(users.length + 1));
	start = appCalls;
	await Promise.all(users.map(async ({ cookies }, i) => {
		const receipt = await page(turas, undefined, cookies);
		assert.ok(receipt.body.includes(`<h3>Project ${i}</h3>`));
	}));
	t.diagnostic(`${users.length} personalised receipts, ${appCalls - start} Data API calls`);
	assert.equal(authReads, 3, 'Only the public Lambda should load OAuth settings and each Lambda should load signing settings once');
});
