import { communities } from '$lib/data/communities';
import { counties } from '$lib/data/counties';
import { EMAIL_RE, field, type Mail } from './mail';

export const NONE_NEAR_ME = 'none';

export type JoinValues = {
	name: string;
	age: string;
	email: string;
	county: string;
	community: string;
	guardian: boolean;
};

export type JoinErrors = Partial<Record<keyof JoinValues, string>>;

export function readJoinForm(data: FormData): JoinValues {
	return {
		name: field(data, 'name'),
		age: field(data, 'age'),
		email: field(data, 'email'),
		county: field(data, 'county'),
		community: field(data, 'community'),
		guardian: data.get('guardian') === 'on'
	};
}

export function validateJoin(v: JoinValues): JoinErrors {
	const errors: JoinErrors = {};
	if (!v.name) errors.name = 'Tell us your first name.';
	else if (v.name.length > 80) errors.name = 'Keep this under 80 characters.';
	const age = Number(v.age);
	if (!v.age || !Number.isInteger(age) || age < 10 || age > 25) errors.age = 'Enter your age as a number.';
	else if (age < 16 && !v.guardian)
		errors.guardian = 'If you’re under 16, please check with a parent or guardian first.';
	if (!EMAIL_RE.test(v.email) || v.email.length > 160) errors.email = 'That email address doesn’t look right.';
	if (!counties.includes(v.county)) errors.county = 'Pick your county.';
	if (v.community !== NONE_NEAR_ME && !communities.some((c) => c.id === v.community))
		errors.community = 'Pick a community, or “None near me yet”.';
	return errors;
}

export function communityLabel(id: string) {
	if (id === NONE_NEAR_ME) return 'None near me yet';
	const c = communities.find((c) => c.id === id);
	return c ? `${c.name}, ${c.county}` : id;
}

export function joinMail(v: JoinValues): Mail {
	return {
		subject: `Join request: ${v.name} (${communityLabel(v.community)})`,
		replyTo: v.email,
		text: [
			`Name: ${v.name}`,
			`Age: ${v.age}`,
			`Email: ${v.email}`,
			`County: ${v.county}`,
			`Community: ${communityLabel(v.community)}`,
			Number(v.age) < 16 ? 'Under 16: says a parent or guardian knows' : null
		]
			.filter((line) => line !== null)
			.join('\n')
	};
}
