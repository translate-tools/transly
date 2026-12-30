import { FakeTranslator } from 'anylang/translators';
import { anylangAdapter, defineConfig } from 'transly';

export default defineConfig({
	sourceLang: 'en',
	targetLangs: ['ru'],
	localesDir: './locales-fake',
	translateChunk: anylangAdapter(new FakeTranslator()),
});
