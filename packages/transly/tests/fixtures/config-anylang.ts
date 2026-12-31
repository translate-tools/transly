import { FakeTranslator } from 'anylang/translators';

const translator = new FakeTranslator();

export default {
	sourceLang: 'en',
	targetLangs: ['ru'],
	localesDir: './locales',
	async translateChunk(items: { key: string; value: string }[]) {
		const translations = await translator.translateBatch(
			items.map((item) => item.value),
			'en',
			'ru',
		);

		return Object.fromEntries(
			items.map((item, index) => [item.key, translations[index] ?? item.value]),
		);
	},
};
