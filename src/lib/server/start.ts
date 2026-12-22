import { counties } from '$lib/data/counties';
import { EMAIL_RE, field, type Mail } from './mail';

import { venueOptions, interestOptions, frequencyOptions } from '$lib/data/start-options';

export type StartValues = {
	name: string;
	email: string;
	age: string;
	phone: string;
	county: string;
	town: string;
	school: string;
	venue: string;
	venueStatus: string;
	interest: string;
	frequency: string;
	team: string;
	adult: string;
	why: string;
	plans: string;
	experience: string;
	extra: string;
	guardian: boolean;
};

export type StartErrors = Partial<Record<keyof StartValues, string>>;

const keys = [
	'name', 'email', 'age', 'phone', 'county', 'town', 'school', 'venue', 'venueStatus',
	'interest', 'frequency', 'team', 'adult', 'why', 'plans', 'experience', 'extra'
] as const;

const limits: Partial<Record<keyof StartValues, number>> = {
	name: 100, email: 160, phone: 30, town: 80, school: 120, venue: 200, adult: 200,
	team: 1000, why: 1500, plans: 1500, experience: 1000, extra: 1000
};

export function readStartForm(data: FormData): StartValues {
	const v = Object.fromEntries(keys.map((k) => [k, field(data, k)])) as Omit<StartValues, 'guardian'>;
	return { ...v, guardian: data.get('guardian') === 'on' };
}

export function validateStart(v: StartValues): StartErrors {
	const errors: StartErrors = {};
	if (!v.name) errors.name = 'Tell us your name.';
	if (!EMAIL_RE.test(v.email)) errors.email = 'That email address doesn’t look right.';
	const age = Number(v.age);
	if (!v.age || !Number.isInteger(age) || age < 10 || age > 25) errors.age = 'Enter your age as a number.';
	else if (age < 16 && !v.guardian)
		errors.guardian = 'If you’re under 16, please check with a parent or guardian first.';
	if (!counties.includes(v.county)) errors.county = 'Pick your county.';
	if (!v.town) errors.town = 'Tell us the town or area.';
	if (!v.venue) errors.venue = 'Tell us where you could meet, even if it’s just an idea.';
	if (!venueOptions.includes(v.venueStatus)) errors.venueStatus = 'Pick one.';
	if (!interestOptions.includes(v.interest)) errors.interest = 'Pick one.';
	if (!frequencyOptions.includes(v.frequency)) errors.frequency = 'Pick one.';
	if (!v.why) errors.why = 'Tell us why you want to start one.';
	if (!v.plans) errors.plans = 'Tell us a bit about what members would do.';
	for (const [key, max] of Object.entries(limits) as [keyof StartValues, number][]) {
		if (!errors[key] && String(v[key]).length > max) errors[key] = `Keep this under ${max} characters.`;
	}
	return errors;
}

export function startMail(v: StartValues): Mail {
	const section = (title: string, lines: (string | null)[]) =>
		[`== ${title} ==`, ...lines.filter((l) => l !== null)].join('\n');
	return {
		subject: `Community application: ${v.town}, Co. ${v.county} (${v.name})`,
		replyTo: v.email,
		text: [
			section('About them', [
				`Name: ${v.name}`,
				`Age: ${v.age}`,
				`Email: ${v.email}`,
				`Phone: ${v.phone || '-'}`,
				`School or college: ${v.school || '-'}`,
				Number(v.age) < 16 ? 'Under 16: says a parent or guardian knows' : null
			]),
			section('The community', [
				`Where: ${v.town}, Co. ${v.county}`,
				`Meeting place: ${v.venue}`,
				`Venue status: ${v.venueStatus}`,
				`People interested: ${v.interest}`,
				`How often: ${v.frequency}`,
				`Supporting adult: ${v.adult || '-'}`,
				`Who will help run it:\n${v.team || '-'}`
			]),
			section('Their plans', [
				`Why they want to start one:\n${v.why}`,
				'',
				`What members would do:\n${v.plans}`,
				'',
				`Experience running clubs or events:\n${v.experience || '-'}`,
				'',
				`Anything else:\n${v.extra || '-'}`
			])
		].join('\n\n')
	};
}
