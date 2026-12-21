// URLs returned by vite-imagetools for query-string image imports (see Nav and Footer)
declare module '*&as=srcset' {
	const srcset: string;
	export default srcset;
}

declare module '*&format=png' {
	const src: string;
	export default src;
}
