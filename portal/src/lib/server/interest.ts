import { sql } from 'drizzle-orm';
import { communities } from '../../../../src/lib/data/communities';
import { db } from './database';

export const groups = [
	...communities.map(({ id, name, county }) => ({ id, label: name + ', ' + county })),
	{ id: 'none', label: 'None near me yet' }
];

export function selectedGroup(url: URL) {
	return groups.find((group) => group.id === url.searchParams.get('community'))?.id;
}

export async function interestFor(userId: string) {
	const { rows } = await db.execute<{
		name: string;
		age: number;
		county: string;
		community: string;
		guardian: boolean;
		status: 'pending' | 'contacted' | 'joined' | 'closed';
	}>(sql`
		SELECT name, age, county, community, guardian, status
		FROM community_interest WHERE user_id = ${userId}
	`);
	const entry = rows[0];
	if (!entry) return null;
	return { ...entry, label: groups.find((group) => group.id === entry.community)?.label ?? entry.community };
}
