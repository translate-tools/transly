import {
	BergamotNodeTranslator,
	type BergamotNodeTranslatorOptions,
} from 'anylang/translators/Bergamot/node';

import {
	decodeHtmlPlaceholders,
	DEFAULT_PLACEHOLDER_PATTERNS,
	encodeHtmlPlaceholders,
} from './placeholderHtml';

export type BergamotTranslatorOptions = Omit<BergamotNodeTranslatorOptions, 'html'> & {
	/** Placeholder syntaxes to protect; replaces the defaults when passed */
	placeholderPatterns?: readonly RegExp[];
};

/**
 * Local Bergamot translator that keeps i18n placeholders intact.
 *
 * The underlying translator runs in HTML mode: placeholders are wrapped into
 * `<b source="…">` elements before the translation and restored from their
 * `source` attributes afterwards, so `{{name}}` never reaches the engine as
 * prose to translate.
 */
export class BergamotTranslator extends BergamotNodeTranslator {
	private readonly placeholderPatterns: readonly RegExp[];

	constructor(options: BergamotTranslatorOptions = {}) {
		const { placeholderPatterns, ...translatorOptions } = options;

		super({ ...translatorOptions, html: true });

		this.placeholderPatterns = placeholderPatterns ?? DEFAULT_PLACEHOLDER_PATTERNS;
	}

	override async translateBatch(
		texts: string[],
		from: string,
		to: string,
	): Promise<(string | null)[]> {
		const pending: { index: number; html: string; placeholders: string[] }[] = [];

		texts.forEach((text, index) => {
			// HTML mode requires markup, and whitespace has nothing to translate
			if (text.trim().length === 0) {
				return;
			}

			const { html, placeholders } = encodeHtmlPlaceholders(
				text,
				this.placeholderPatterns,
			);
			pending.push({ index, html, placeholders });
		});

		const translations = await super.translateBatch(
			pending.map((item) => item.html),
			from,
			to,
		);

		const result: (string | null)[] = [...texts];

		for (const [position, item] of pending.entries()) {
			const translation = translations[position];

			if (translation === null) {
				result[item.index] = null;
				continue;
			}

			result[item.index] = decodeHtmlPlaceholders(translation, item.placeholders);
		}

		return result;
	}
}
