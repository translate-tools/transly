import { FakeTranslator } from 'anylang/translators';
import { anylangAdapter, defineConfig } from 'transly';

/**
 * Offline, deterministic translator for demos and smoke tests: every string
 * comes back as `*[source-target]Text`.
 * `npx transly translate -c transly.mock.config.ts`
 */
export default defineConfig({
	sourceLang: 'en',
	targetLangs: ['de', 'es', 'fr', 'ja', 'ru'],
	localesDir: './locales',
	translateChunk: anylangAdapter(new FakeTranslator()),
});
