import { fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { counties } from '../../../../src/lib/data/counties';
import { member } from '../../lib/server/auth';
import { db } from '../../lib/server/database';
import { groups, interestFor, selectedGroup } from '../../lib/server/interest';
import { limit } from '../../lib/server/limit';
import { field } from '../../lib/server/submissions';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, locals, url }) => {
	const community = selectedGroup(url);
	const { user } = await member(request.headers, 'join=1' + (community ? '&community=' + community : ''));
	const interest = await interestFor(user.id);
	return {
		csrf: locals.csrf, email: user.email, name: user.name.split(' ')[0],
		counties, groups, community, interest,
		edit: url.searchParams.has('edit') || (community && community !== interest?.community)
	};
};

export const actions = {
	register: async ({ request }) => {
		const { user } = await member(request.headers);
		await limit('interest:' + user.id, 12);
		const data = await request.formData();
		const name = field(data, 'name', 80);
		const age = field(data, 'age', 2);
		const county = field(data, 'county', 32);
		const community = field(data, 'community', 64);
		const guardian = data.get('guardian') === 'on';
		const values = { name, age, county, community, guardian };
		if (!name || /[\r\n]/.test(name)) return fail(400, { values, message: 'Enter your first name.' });
		if (!/^(1[0-9]|2[0-5])$/.test(age)) return fail(400, { values, message: 'Enter an age between 10 and 25.' });
		if (!counties.includes(county) || !groups.some((group) => group.id === community)) {
			return fail(400, { values, message: 'Choose your county and a community.' });
		}
		if (Number(age) < 16 && !guardian) {
			return fail(400, { values, message: 'If you’re under 16, check with a parent or guardian before registering.' });
		}
		await db.execute(sql`
			INSERT INTO community_interest (user_id, name, age, county, community, guardian)
			VALUES (${user.id}, ${name}, ${Number(age)}, ${county}, ${community}, ${Number(age) < 16 && guardian})
			ON CONFLICT (user_id) DO UPDATE SET
				name = excluded.name, age = excluded.age, county = excluded.county,
				community = excluded.community, guardian = excluded.guardian, updated_at = now()
		`);
		redirect(303, '/join');
	},
	withdraw: async ({ request }) => {
		const { user } = await member(request.headers);
		await limit('interest:' + user.id, 12);
		await db.execute(sql`DELETE FROM community_interest WHERE user_id = ${user.id}`);
		redirect(303, '/');
	}
} satisfies Actions;
