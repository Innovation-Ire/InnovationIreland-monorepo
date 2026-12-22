import { getRequestEvent } from '$app/server';
import { error, redirect } from '@sveltejs/kit';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { admin } from 'better-auth/plugins/admin';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { db } from './database';
import * as schema from './schema';

const mail = new SESv2Client();
const staffOnly = process.env.PORTAL_SURFACE === 'admin';
export const owners = (process.env.PORTAL_OWNER_IDS ?? '').split(',').filter((id) => /^[\w-]{1,128}$/.test(id));

async function discardProviderTokens() {
	return { data: { accessToken: null, refreshToken: null, idToken: null } };
}

async function configure() {
	const { ORIGIN, AUTH_SECRET_ARN, MAIL_FROM, DATABASE_URL, CLUSTER_ARN, DATABASE_SECRET_ARN } = process.env;
	const OAUTH_SECRET_ARN = staffOnly ? undefined : process.env.OAUTH_SECRET_ARN;
	if (!ORIGIN || !MAIL_FROM || new URL(ORIGIN).origin !== ORIGIN) throw new Error('Invalid portal origin or sender');
	const local = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(ORIGIN) && !process.env.AWS_LAMBDA_FUNCTION_NAME;
	if (local ? !DATABASE_URL : !ORIGIN.startsWith('https://') || !AUTH_SECRET_ARN || (!OAUTH_SECRET_ARN && !staffOnly) || !CLUSTER_ARN || !DATABASE_SECRET_ARN) {
		throw new Error('Incomplete portal configuration');
	}

	let settings = process.env;
	if (AUTH_SECRET_ARN) {
		const secrets = new SecretsManagerClient();
		const [signing, oauth] = await Promise.all([
			secrets.send(new GetSecretValueCommand({ SecretId: AUTH_SECRET_ARN })),
			OAUTH_SECRET_ARN ? secrets.send(new GetSecretValueCommand({ SecretId: OAUTH_SECRET_ARN })) : undefined
		]);
		if (OAUTH_SECRET_ARN && !oauth?.SecretString) throw new Error('Missing provider settings');
		settings = { ...JSON.parse(oauth?.SecretString ?? '{}'), BETTER_AUTH_SECRET: signing.SecretString };
	}

	const { BETTER_AUTH_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = settings;
	if (!BETTER_AUTH_SECRET || BETTER_AUTH_SECRET.length < 32) throw new Error('Missing authentication secret');
	const socialProviders = {
		github: GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET
			? { clientId: GITHUB_CLIENT_ID, clientSecret: GITHUB_CLIENT_SECRET }
			: undefined,
		google: GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
			? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET }
			: undefined
	};
	const auth = betterAuth({
		appName: 'Innovation Ireland',
		baseURL: ORIGIN,
		secret: BETTER_AUTH_SECRET,
		trustedOrigins: [ORIGIN],
		database: drizzleAdapter(db, { provider: 'pg', schema, transaction: true }),
		databaseHooks: {
			account: {
				create: { before: discardProviderTokens },
				update: { before: discardProviderTokens }
			}
		},
		socialProviders,
		session: { expiresIn: 7 * 86400, freshAge: 900 },
		verification: { storeIdentifier: 'hashed' },
		account: {
			encryptOAuthTokens: true,
			accountLinking: { disableImplicitLinking: true, allowDifferentEmails: true }
		},
		advanced: {
			useSecureCookies: !local,
			cookiePrefix: 'innovation',
			ipAddress: { disableIpTracking: true },
			defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' }
		},
		logger: { disabled: true },
		telemetry: { enabled: false },
		onAPIError: { errorURL: ORIGIN + '/' },
		plugins: [
			admin({ adminUserIds: owners }),
			emailOTP({
				otpLength: 6,
				expiresIn: 300,
				allowedAttempts: 5,
				storeOTP: 'hashed',
				async sendVerificationOTP({ email, otp, type }) {
					if (type !== 'sign-in' || !/^\d{6}$/.test(otp)) throw new Error('Invalid sign-in code');
					await mail.send(new SendEmailCommand({
						FromEmailAddress: MAIL_FROM,
						Destination: { ToAddresses: [email] },
						Content: { Simple: {
							Subject: { Data: 'Your Innovation Ireland sign-in code' },
							Body: {
								Text: { Data: `Your sign-in code is ${otp}. It expires in five minutes. If you did not request this, ignore this email.` },
								Html: { Data: `<div style="background:#fff;color:#111311;padding:32px;font:16px/24px 'Schibsted Grotesk',Arial,sans-serif">
									<strong style="font-size:20px">Innovation Ireland</strong>
									<h1 style="font-size:24px;line-height:32px">Your sign-in code</h1>
									<p style="color:#0d7448;font-size:32px;letter-spacing:4px;font-weight:bold">${otp}</p>
									<p>Enter this code in the portal within five minutes. Never share it with anyone.</p>
									<p>If you didn't request a code, you can ignore this email.</p>
								</div>` }
							}
						} }
					}));
				}
			}),
			sveltekitCookies(getRequestEvent)
		]
	});
	return { auth, socialProviders, secret: BETTER_AUTH_SECRET };
}

let cached: ReturnType<typeof configure> | undefined;

export function portalAuth() {
	return cached ??= configure().catch((error) => {
		cached = undefined;
		throw error;
	});
}

export async function member(headers: Headers, destination?: string) {
	const { auth } = await portalAuth();
	const session = await auth.api.getSession({ headers });
	if (session?.user.emailVerified && !session.user.banned) return session;
	if (destination) redirect(303, '/?' + destination);
	error(403, 'Sign in with a verified email first.');
}
