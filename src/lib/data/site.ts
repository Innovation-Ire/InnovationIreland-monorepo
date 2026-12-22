import { env } from '$env/dynamic/public';

export type NavLink = { label: string; href: string };

export const portal = env.PUBLIC_PORTAL_ENABLED === 'true' ? 'https://portal.innovationireland.org' : null;

export const nav: NavLink[] = [
	{ label: 'Communities', href: '/communities' },
	{ label: 'Events', href: '/events' },
	{ label: 'Projects', href: '/projects' },
	{ label: 'Partners', href: '/partners' },
	{ label: 'About', href: '/about' },
	...(portal ? [{ label: 'My account', href: portal }] : [])
];

const contactEmail = 'team@innovationireland.org';

/** A mailto: link to the team with the subject and body already filled in. */
export function mailto(subject: string, body = '') {
	const params = [`subject=${encodeURIComponent(subject)}`];
	if (body) params.push(`body=${encodeURIComponent(body)}`);
	return `mailto:${contactEmail}?${params.join('&')}`;
}

export const links = {
	join: '/join',
	startCommunity: '/start-a-community',
	partner: '/partners',
	becomePartner: mailto('Partnering with Innovation Ireland'),
	donate: '/donate',
	donationForm: 'https://hcb.hackclub.com/donations/start/spark-innovation-hub?background=ffffff',
	contact: `mailto:${contactEmail}`,
	contactEmail
};

export const memberCount = '300+';
export const communityCount = 5;

export const timeline = [
	{ step: 'Robotics team shut down', note: '' },
	{ step: 'Crossed the road', note: null },
	{ step: 'Moyne Villa clubhouse', note: 'one room, one plug socket' },
	{ step: 'Started building', note: 'weekly meetings' },
	{ step: `${memberCount} young people`, note: '' }
];
