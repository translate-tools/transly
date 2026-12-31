import { defineConfig } from 'transly';

/**
 * Default setup: `npx transly translate` finds this file automatically and
 * translates with the built-in free translator, so no API key is required.
 */
export default defineConfig({
	sourceLang: 'en',
	targetLangs: ['de', 'es', 'fr', 'ja', 'ru'],
	localesDir: './locales',
	// Free endpoints rate-limit parallel requests
	concurrency: 2,
});
