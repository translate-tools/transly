import { FakeTranslator } from 'anylang/translators';
import { anylangAdapter, defineConfig } from 'transly';

/**
 * Seeding the cache from translations that already exist in the project:
 * `existing-locales/de` is translated by hand, so ask transly to fill the
 * cache from it instead of translating everything again.
 *
 * `npx transly cache hydrate -c transly.hydrate.config.ts`
 * `npx transly translate -c transly.hydrate.config.ts`
 *
 * `FakeTranslator` makes newly translated strings obvious: `*[en-de]Text`.
 */
export default defineConfig({
	sourceLang: 'en',
	targetLangs: ['de'],
	localesDir: './existing-locales',
	translateChunk: anylangAdapter(new FakeTranslator()),
});
