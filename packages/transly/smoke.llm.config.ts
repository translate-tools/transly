import 'dotenv/config';

import { defineConfig } from 'smokehouse';

export default defineConfig({
	node: ['latest'],
	packages: [{ file: 'transly.tgz' }],
	log: 'verbose',
	// TODO: use matrix after fix https://github.com/primebitsorg/smokehouse/issues/93
	// Each matrix value is the app context passed to transly as LLM_CONTEXT
	// matrix: {
	// 	context: [
	// 		'A personal banking dashboard: accounts, cards, deposits and payments.',
	// 		'A fishing trip planner: rivers, banks, rods and seasons.',
	// 		'A recipe manager: ingredients, steps and kitchen timers.',
	// 	],
	// },
	tasks: [
		{
			name: 'llm translation',
			dir: 'examples/llm',
			artifacts: ['locales'],
			env: {
				// LLM_CONTEXT: "${{ matrix.context }}",
				OPENAI_API_KEY: '${{ vars.E2E_OPENAI_API_KEY }}',
			},
			run: [
				{
					command: 'npx transly translate',
					expect: {
						contains: '[done]  [ru] ui: 7 key',
					},
				},
				{
					command: 'cat locales/ru/emails.json',
					expect: {
						all: [{ contains: '{{name}}' }],
					},
				},
				{
					command: 'cat locales/fr/emails.json',
					expect: {
						all: [{ contains: '{{name}}' }],
					},
				},
			],
		},
	],
});
