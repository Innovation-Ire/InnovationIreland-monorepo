import { build } from 'esbuild';
import { cp, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await build({
	entryPoints: { 'web/index': 'scripts/lambda.mjs', 'migrate/scripts/index': 'scripts/migrate.mjs' },
	outdir: 'dist',
	outExtension: { '.js': '.mjs' },
	platform: 'node',
	target: 'node22',
	format: 'esm',
	bundle: true,
	minify: true,
	banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
	external: ['pg-native', 'bun:sqlite']
});
await cp('build/client', 'dist/web/client', { recursive: true });
await cp('migrations', 'dist/migrate/migrations', { recursive: true });
