import { createHmac } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { db } from './database';
import { portalAuth } from './auth';

export async function limit(subject: string, maximum: number) {
	const key = createHmac('sha256', (await portalAuth()).secret).update(subject).digest('hex');
	const result = await db.execute(sql`
		INSERT INTO request_limit (key, hits, resets_at) VALUES (${key}, 1, now() + interval '5 minutes')
		ON CONFLICT (key) DO UPDATE SET
			hits = CASE WHEN request_limit.resets_at <= now() THEN 1 ELSE request_limit.hits + 1 END,
			resets_at = CASE WHEN request_limit.resets_at <= now() THEN excluded.resets_at ELSE request_limit.resets_at END
		RETURNING hits
	`);
	if (Number(result.rows[0].hits) > maximum) {
		console.warn('Portal rate limit reached');
		error(429, 'Too many requests. Try again in five minutes.');
	}
}
