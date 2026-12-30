import { GoogleTranslator } from 'anylang/translators';
import { anylangAdapter, defineConfig } from 'transly';

/**
 * Plug a specific service from anylang:
 * `npx transly translate -c transly.anylang.config.ts`
 */
export default defineConfig({
	sourceLang: 'en',
	targetLangs: ['de', 'es', 'fr', 'ja', 'ru'],
	localesDir: './locales',
	// Free endpoints rate-limit parallel requests
	concurrency: 2,
	translateChunk: anylangAdapter(new GoogleTranslator()),
});
