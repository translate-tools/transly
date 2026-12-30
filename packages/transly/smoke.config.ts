import { defineConfig } from 'smokehouse';

export default defineConfig({
	node: ['latest'],
	packages: [{ file: 'transly.tgz' }],
	log: 'verbose',
	tasks: [
		{
			name: 'smoke cli',
			dir: 'examples/e2e',
			run: [
				{
					command: 'npx transly --help',
					expect: {
						contains: 'Usage: transly',
					},
				},
				{
					command: 'npx transly translate --help',
					expect: {
						contains: '-c, --config <path>',
					},
				},
				{
					command: 'npx transly cache --help',
					expect: {
						contains: 'Fill cache from existing translations',
					},
				},
			],
		},
		{
			// `transly.config.ts` is discovered automatically: no `-c` flag
			name: 'smoke default config',
			dir: 'examples/e2e',
			run: [
				{
					command: 'npx transly translate',
					expect: {
						contains: '[done]  [de] common: 4 key',
					},
				},
				{
					command: 'cat locales/de/common.json',
					expect: {
						contains: '"hello": "Hallo"',
					},
				},
				{
					command: 'npx transly translate',
					expect: {
						contains: '[skip]  [de] common: no changes',
					},
				},
			],
		},
		{
			name: 'smoke anylang config',
			dir: 'examples/e2e',
			run: [
				{
					command: 'npx transly translate -c transly.anylang.config.ts',
					expect: {
						contains: '[done]  [fr] common: 4 key',
					},
				},
				{
					command: 'cat locales/fr/common.json',
					expect: {
						contains: '"hello": "Bonjour"',
					},
				},
			],
		},
		{
			name: 'smoke mock config',
			dir: 'examples/e2e',
			run: [
				{
					command: 'npx transly translate -c transly.mock.config.ts',
					expect: {
						contains: '[done]  [ja] errors: 2 key',
					},
				},
				{
					command: 'cat locales/ja/errors.json',
					expect: {
						contains: '"notFound": "*[en-ja]Page not found"',
					},
				},
			],
		},
		{
			// Incremental translation: editing one source string re-translates
			// only that key, everything else comes from the cache
			name: 'smoke cache incremental',
			dir: 'examples/e2e',
			run: [
				{
					command: 'npx transly translate -c transly.mock.config.ts',
					expect: {
						contains: '[done]  [de] common: 4 key',
					},
				},
				{
					command:
						'node scripts/set-locale-string.js locales/en/common.json hello "Hello, world"',
				},
				{
					command: 'npx transly translate -c transly.mock.config.ts',
					expect: {
						contains: '[done]  [de] common: 1 key',
					},
				},
			],
		},
		{
			// Seeding the cache from existing translations: `cache hydrate`
			// fills the cache from `existing-locales/de`, so the existing
			// translations are kept and only new keys get translated
			name: 'smoke cache hydrate',
			dir: 'examples/e2e',
			run: [
				{
					command: 'npx transly cache hydrate -c transly.hydrate.config.ts',
					expect: {
						contains: 'Hydrating cache',
					},
				},
				{
					command: 'npx transly translate -c transly.hydrate.config.ts',
					expect: {
						contains: '[skip]  [de] common: no changes',
					},
				},
				{
					command: 'cat existing-locales/de/common.json',
					expect: {
						contains: '"hello": "Hallo"',
					},
				},
				{
					command:
						'node scripts/set-locale-string.js existing-locales/en/common.json greeting Welcome',
				},
				{
					command: 'npx transly translate -c transly.hydrate.config.ts',
					expect: {
						contains: '[done]  [de] common: 1 key',
					},
				},
				{
					command: 'cat existing-locales/de/common.json',
					expect: {
						contains: '"greeting": "*[en-de]Welcome"',
					},
				},
			],
		},
		{
			// Dropping the cache forces a full re-translation on the next run
			name: 'smoke cache drop',
			dir: 'examples/e2e',
			run: [
				{
					command: 'npx transly translate -c transly.mock.config.ts',
					expect: {
						contains: '[done]  [de] common: 4 key',
					},
				},
				{
					command: 'npx transly cache drop -c transly.mock.config.ts',
					expect: {
						contains: 'Delete cache directory',
					},
				},
				{
					command: 'npx transly translate -c transly.mock.config.ts',
					expect: {
						contains: '[done]  [de] common: 4 key',
					},
				},
			],
		},
	],
});
