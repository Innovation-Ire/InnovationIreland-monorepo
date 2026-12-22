import { defineParams } from '@sveltejs/kit/params';

export function eventSlug(value: string | null) {
	if (value && /^[a-z0-9][a-z0-9-]{0,62}$/.test(value)) return value;
}

export const params = defineParams({ event: eventSlug });
