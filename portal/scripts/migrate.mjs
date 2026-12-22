import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import { drizzle as aurora } from 'drizzle-orm/aws-data-api/pg';
import { drizzle as postgres } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import { dataApi } from '../src/lib/server/data-api.ts';

const directory = new URL('../migrations/', import.meta.url);

async function migrate(db, events, passwords) {
	return db.transaction(async (tx) => {
		await tx.execute(sql`CREATE TABLE IF NOT EXISTS portal_migration (name text PRIMARY KEY, digest text NOT NULL)`);
		await tx.execute(sql`LOCK TABLE portal_migration IN EXCLUSIVE MODE`);
		const applied = await tx.execute(sql`SELECT name, digest FROM portal_migration`);
		for (const name of (await readdir(directory)).filter((file) => /^\d{3}-[a-z-]+\.sql$/.test(file)).sort()) {
			const source = await readFile(new URL(name, directory), 'utf8');
			const digest = createHash('sha256').update(source).digest('hex');
			const previous = applied.rows.find((row) => row.name === name);
			if (previous && previous.digest !== digest) throw new Error('Applied migration changed');
			if (previous) continue;
			await tx.execute(sql.raw(source));
			await tx.execute(sql`INSERT INTO portal_migration (name, digest) VALUES (${name}, ${digest})`);
		}
		for (const [slug, event] of Object.entries(events)) {
			await tx.execute(sql`
				INSERT INTO event (slug, name, information, apply_until, submit_until)
				VALUES (${slug}, ${event.name}, ${event.information ?? null}, CAST(${event.apply_until} AS timestamptz), CAST(${event.submit_until} AS timestamptz))
				ON CONFLICT (slug) DO UPDATE SET name = excluded.name,
					information = COALESCE(excluded.information, event.information),
					apply_until = excluded.apply_until, submit_until = excluded.submit_until
				WHERE NOT event.managed_in_portal
					AND (event.name, event.information, event.apply_until, event.submit_until)
					IS DISTINCT FROM (excluded.name, COALESCE(excluded.information, event.information), excluded.apply_until, excluded.submit_until)
			`);
		}
		if (!passwords) return;
		await tx.execute(sql`SELECT set_config('portal.app_password', ${passwords.app}, true) IS NOT NULL`);
		await tx.execute(sql`SELECT set_config('portal.console_password', ${passwords.console}, true) IS NOT NULL`);
		await tx.execute(sql`
			DO $roles$
			BEGIN
				IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'portal_app') THEN
					CREATE ROLE portal_app LOGIN;
				END IF;
				IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'portal_review') THEN
					ALTER ROLE portal_review NOLOGIN;
					REVOKE ALL ON application FROM portal_review;
					REVOKE SELECT (event_slug, user_id, status), UPDATE (status) ON application FROM portal_review;
				END IF;
				IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'portal_console') THEN
					CREATE ROLE portal_console LOGIN;
				END IF;
				EXECUTE format('ALTER ROLE portal_app PASSWORD %L', current_setting('portal.app_password'));
				EXECUTE format('ALTER ROLE portal_console PASSWORD %L', current_setting('portal.console_password'));
				REVOKE CREATE ON SCHEMA public FROM PUBLIC;
				GRANT USAGE ON SCHEMA public TO portal_app, portal_console;
				REVOKE UPDATE, DELETE ON auth_user FROM portal_app;
				REVOKE INSERT, UPDATE ON auth_session FROM portal_app;
				REVOKE INSERT (event_slug, user_id, title, repository, summary) ON project FROM portal_app;
				GRANT SELECT, INSERT, UPDATE, DELETE ON auth_account, auth_verification, request_limit TO portal_app;
				GRANT SELECT, INSERT, UPDATE (name, email_verified, image, updated_at) ON auth_user TO portal_app;
				GRANT SELECT, DELETE, INSERT (id, user_id, token, expires_at, ip_address, user_agent, created_at, updated_at, impersonated_by),
					UPDATE (expires_at, updated_at) ON auth_session TO portal_app;
				GRANT SELECT ON event_access, application, project TO portal_app;
				GRANT INSERT (event_slug, user_id, name, responses) ON application TO portal_app;
				GRANT SELECT, DELETE, INSERT (user_id, name, age, county, community, guardian),
					UPDATE (name, age, county, community, guardian, updated_at) ON community_interest TO portal_app;
				GRANT EXECUTE ON FUNCTION submit_project(text, text, text, text, text) TO portal_app;
				GRANT SELECT, INSERT, UPDATE ON request_limit, event TO portal_console;
				GRANT SELECT, INSERT, UPDATE, DELETE ON staff_factor TO portal_console;
				GRANT SELECT, INSERT ON staff_log TO portal_console;
				GRANT SELECT, DELETE, UPDATE (role, banned, ban_reason, ban_expires, updated_at) ON auth_user TO portal_console;
				GRANT SELECT, DELETE, UPDATE (admin_until, expires_at, updated_at) ON auth_session TO portal_console;
				GRANT SELECT (user_id, provider_id) ON auth_account TO portal_console;
				GRANT SELECT ON event_access TO portal_console;
				GRANT SELECT, UPDATE (status) ON application, community_interest TO portal_console;
				GRANT SELECT, UPDATE (returned_at) ON project TO portal_console;
			END
			$roles$
		`);
	});
}

export async function handler({ events = {} }) {
	const { CLUSTER_ARN, ADMIN_SECRET_ARN, DATABASE_SECRET_ARN, CONSOLE_SECRET_ARN } = process.env;
	const secrets = new SecretsManagerClient();
	try {
		const [app, console] = await Promise.all([DATABASE_SECRET_ARN, CONSOLE_SECRET_ARN].map(async (SecretId) => {
			const { SecretString } = await secrets.send(new GetSecretValueCommand({ SecretId }));
			return JSON.parse(SecretString).password;
		}));
		const db = aurora(dataApi, { database: 'portal', resourceArn: CLUSTER_ARN, secretArn: ADMIN_SECRET_ARN });
		await migrate(db, events, { app, console });
		return { migrated: true };
	} catch (error) {
		throw new Error('Portal migration failed: ' + (error.cause?.name ?? error.name));
	}
}

if (import.meta.main) {
	if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL for local migrations');
	const db = postgres(process.env.DATABASE_URL);
	try {
		await migrate(db, {}, null);
	} finally {
		await db.$client.end();
	}
}
