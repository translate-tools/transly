import { describe, expect, it } from 'vitest';

import { createDefaultTranslator } from './defaultTranslator';

describe('createDefaultTranslator', () => {
	it('returns a translate chunk function', () => {
		const translateChunk = createDefaultTranslator();

		expect(translateChunk).toBeTypeOf('function');
	});

	it('creates an independent translator per call', () => {
		expect(createDefaultTranslator()).not.toBe(createDefaultTranslator());
	});
});
