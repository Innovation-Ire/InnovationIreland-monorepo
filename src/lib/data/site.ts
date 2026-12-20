export type NavLink = { label: string; href: string };

export const nav: NavLink[] = [
	{ label: 'Communities', href: '/communities' },
	{ label: 'Events', href: '/events' },
	{ label: 'Projects', href: '/projects' },
	{ label: 'Partners', href: '/partners' },
	{ label: 'About', href: '/about' }
];

const contactEmail = 'team@innovationireland.org';

/** A mailto: link to the team with the subject and body already filled in. */
export function mailto(subject: string, body = '') {
	const params = [`subject=${encodeURIComponent(subject)}`];
	if (body) params.push(`body=${encodeURIComponent(body)}`);
	return `mailto:${contactEmail}?${params.join('&')}`;
}

const startCommunityBody = `Hi Innovation Ireland,

I'd like to start a community.

My name:
My age:
Town / county:
School (if any):
Where we could meet (a room, a club, a library...):
How many people might come:
Anything else:
`;

export const links = {
	join: '/join',
	startCommunity: mailto('Starting an Innovation Ireland community', startCommunityBody),
	partner: '/partners',
	becomePartner: mailto('Partnering with Innovation Ireland'),
	sponsorship: '/docs/why-partner-with-innovation-ireland.pdf',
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
