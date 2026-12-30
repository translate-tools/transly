import { defineConfig } from 'smokehouse';

export default defineConfig({
	node: ['latest'],
	packages: [{ file: 'transly.tgz' }],
	tasks: [
		{
			name: 'smoke',
			dir: 'examples/e2e',
			run: [
				{
					command: 'cat locales/ru/common.json',
					expect: {
						not: { exitCode: 0 },
					},
				},
				{
					command: 'npx transly --help',
				},
				// 'npx transly translate',
				// {
				// 	command: 'cat locales/ru/common.json',
				// 	expect: {
				// 		all: [
				// 			{
				// 				matches: {
				// 					pattern: 'привет', flags: 'i'
				// 				}
				// 			}
				// 		]
				// 	},
				// },
			],
		},
	],
});
