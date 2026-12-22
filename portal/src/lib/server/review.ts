import { error } from '@sveltejs/kit';
import { field } from './submissions';

export function reviewFilters(url: URL, statuses: string[] = []) {
	const search = url.searchParams.get('q')?.trim() ?? '';
	const status = url.searchParams.get('status') ?? '';
	const number = Number(url.searchParams.get('p') || 1);
	if (search.length > 100 || /[\x00-\x1f]/.test(search) || (status && !statuses.includes(status)) ||
		!Number.isInteger(number) || number < 1 || number > 10000) error(400, 'Invalid review filters.');
	const params = new URLSearchParams();
	for (const key of ['event', 'q', 'status', 'p']) {
		const value = url.searchParams.get(key);
		if (value) params.set(key, value);
	}
	return { search, status, number, statuses, query: params.toString() };
}

export function targetUser(data: FormData) {
	const id = field(data, 'user', 128);
	if (!/^[\w-]{1,128}$/.test(id)) error(400, 'Invalid user.');
	return id;
}
