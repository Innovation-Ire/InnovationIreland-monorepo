declare namespace App {
	interface Locals {
		csrf: string;
		staff: {
			id: string;
			email: string;
			owner: boolean;
			session: string;
			fresh: boolean;
			verified: boolean;
		};
	}
}
