import {
	createFallbackTranslator,
	GoogleTranslator,
	type TranslatorInstanceMembers,
	type TranslatorOptions,
} from 'anylang/translators';

import { anylangAdapter } from './anylang';
import { BergamotTranslator, type BergamotTranslatorOptions } from './bergamotTranslator';
import type { TranslateChunkFn } from './types';

export type DefaultTranslatorOptions = {
	/** Options for the local Bergamot translator */
	bergamot?: BergamotTranslatorOptions;
	/** Options for the Google Translate fallback */
	google?: TranslatorOptions;
	/** Called when a translator fails and the next one in the list is tried */
	onTranslatorError?: (error: unknown, translator: TranslatorInstanceMembers) => void;
};

/**
 * Creates the default free translator: local Bergamot models with Google
 * Translate as the network fallback.
 *
 * Bergamot runs on device and protects placeholders, so it goes first; Google
 * Translate is used for language pairs without models and when Bergamot fails.
 */
export const createDefaultTranslator = (
	options: DefaultTranslatorOptions = {},
): TranslateChunkFn => {
	const FallbackTranslator = createFallbackTranslator([
		{
			languages: new Set(GoogleTranslator.getSupportedLanguages()),
			languageDetection: GoogleTranslator.isSupportedAutoFrom(),
			translator: new GoogleTranslator(options.google),
		},
		{
			languages: new Set(BergamotTranslator.getSupportedLanguages()),
			languageDetection: BergamotTranslator.isSupportedAutoFrom(),
			translator: new BergamotTranslator(options.bergamot),
		},
	]);

	return anylangAdapter(
		new FallbackTranslator({ onTranslatorError: options.onTranslatorError }),
		FallbackTranslator.getSupportedLanguages(),
	);
};
