import { beforeAll, describe, expect, it } from 'vitest';

import { BergamotTranslator } from './bergamotTranslator';

vi.setConfig({ testTimeout: 40_000 });

describe.sequential('BergamotTranslator', () => {
	const translator = new BergamotTranslator();

	// Loads the en→ru models once, so downloads stay out of per-test timeouts
	beforeAll(() => translator.translate('Hello', 'en', 'ru'), 180_000);

	it('returns an empty list for an empty batch', async () => {
		const translations = await translator.translateBatch([], 'en', 'ru');

		expect(translations).toEqual([]);
	});

	it('keeps double brace placeholders and translates the prose', async () => {
		const [translation] = await translator.translateBatch(
			['My name is {{name}}, I like {{hobby}}'],
			'en',
			'ru',
		);

		expect(translation).toContain('{{name}}');
		expect(translation).toContain('{{hobby}}');
		expect(translation).toMatch(/меня зовут/i);
	});

	it('keeps dollar placeholders', async () => {
		const translation = await translator.translate(
			'Hi $user, the ${item} costs $price',
			'en',
			'ru',
		);

		expect(translation).toContain('$user');
		expect(translation).toContain('${item}');
		expect(translation).toContain('$price');
	});

	it('keeps single brace, printf and template placeholders', async () => {
		const translation = await translator.translate(
			'Hello {name}, you have %s and <%= count %>',
			'en',
			'ru',
		);

		expect(translation).toContain('{name}');
		expect(translation).toContain('%s');
		expect(translation).toContain('<%= count %>');
	});

	it('keeps all placeholders of a mixed text', async () => {
		const [translation] = await translator.translateBatch(
			['Hello {name}, you paid $price on ${date} for %(count)s items'],
			'en',
			'ru',
		);

		expect(translation).toContain('{name}');
		expect(translation).toContain('$price');
		expect(translation).toContain('${date}');
		expect(translation).toContain('%(count)s');
		expect(translation).not.toContain('<b');
		expect(translation).not.toContain('<p>');
	});

	it('translates plain text and leaks no markup', async () => {
		const translation = await translator.translate('Hello world', 'en', 'ru');

		expect(translation).toMatch(/привет|здравствуй/i);
		expect(translation).not.toContain('<');
	});

	it('keeps placeholders when translating a single text', async () => {
		const translation = await translator.translate('My name is {{name}}', 'en', 'ru');

		expect(translation).toContain('{{name}}');
	});

	it('passes empty and whitespace-only texts through untouched', async () => {
		const translations = await translator.translateBatch(
			['', '   ', 'Hello'],
			'en',
			'ru',
		);

		expect(translations[0]).toBe('');
		expect(translations[1]).toBe('   ');
		expect(translations[2]).toMatch(/привет|здравству/i);
	});
});

describe.sequential('BergamotTranslator with custom placeholder patterns', () => {
	const translator = new BergamotTranslator({
		placeholderPatterns: [/\[\[\w+\]\]/g],
	});

	beforeAll(() => translator.translate('Hello', 'en', 'ru'), 180_000);

	it('protects only the configured placeholder syntax', async () => {
		const [translation] = await translator.translateBatch(
			['Hello [[name]]'],
			'en',
			'ru',
		);

		expect(translation).toContain('[[name]]');
		expect(translation).not.toContain('<b');
	});
});
