/**
 * Helpers that pass i18n text through a translator running in HTML mode.
 *
 * HTML mode keeps markup and attribute values intact while translating text
 * nodes. So every placeholder found in the source text is wrapped into a `<b>`
 * element that keeps the original text in its `source` attribute, and after
 * the translation the markup is turned back into the exact source placeholders.
 */

/** Placeholder syntaxes protected from translation by default */
export const DEFAULT_PLACEHOLDER_PATTERNS: readonly RegExp[] = [
	/\$\{[^{}]*\}/g, // ${name}
	/\{\{[^{}]*\}\}/g, // {{name}}
	/\{[^{}]*\}/g, // {name}, {0}
	/\$\w+/g, // $name
	/%\(\w+\)\w/g, // %(name)s
	/%(?:\d+\$)?\w/g, // %s, %1$s
	/<%[\s\S]*?%>/g, // <%= name %>
];

const rootElementPattern = /^\s*<p(?:\s[^>]*)?>([\s\S]*)<\/p\s*>\s*$/;

const placeholderTagPattern = /<b\b[^>]*\bsource="([^"]*)"[^>]*>[\s\S]*?<\/b\s*>/g;

const markupPattern = /<\/?\w[^>]*>/;

/** Text encoded into HTML, with the placeholders it contains */
export type EncodedText = {
	/** Text to pass to a translator running in HTML mode */
	html: string;
	/** Original placeholders in order of appearance */
	placeholders: string[];
};

const escapeText = (value: string) =>
	value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const escapeAttribute = (value: string) => escapeText(value).replaceAll('"', '&quot;');

/**
 * Inner text for the placeholder element. A translator may move punctuation
 * (`{`, `}`) out of the element and duplicate the element itself, so the inner
 * text is reduced to a plain word: a single token the model keeps inside the
 * element. The exact original text lives in the `source` attribute.
 */
const toMarkerText = (placeholder: string) => {
	const text = placeholder.replace(/[^\p{L}\p{N}]+/gu, '');
	return text.length > 1 ? text : 'placeholder';
};

const unescapeHtml = (value: string) =>
	value
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replaceAll('&quot;', '"')
		.replaceAll('&#39;', "'")
		.replaceAll('&amp;', '&');

/**
 * Merges patterns into one alternation, so a single scan resolves overlapping
 * syntaxes by the order of the list, e.g. `${name}` before `$name`
 */
const combinePatterns = (patterns: readonly RegExp[]) =>
	new RegExp(patterns.map((pattern) => `(?:${pattern.source})`).join('|'), 'g');

const countValues = (values: readonly string[]) => {
	const counts = new Map<string, number>();

	for (const value of values) {
		counts.set(value, (counts.get(value) ?? 0) + 1);
	}

	return counts;
};

const isSamePlaceholders = (restored: readonly string[], expected: readonly string[]) => {
	if (restored.length !== expected.length) {
		return false;
	}

	const restoredCounts = countValues(restored);

	for (const [placeholder, count] of countValues(expected)) {
		if (restoredCounts.get(placeholder) !== count) {
			return false;
		}
	}

	return true;
};

const assertNoMarkup = (segment: string, html: string): string => {
	const markup = markupPattern.exec(segment);

	if (!markup) {
		return segment;
	}

	throw new Error(
		`Translated text contains unexpected markup "${markup[0]}" in "${html}"`,
	);
};

const assertSamePlaceholders = (
	restored: readonly string[],
	expected: readonly string[],
	html: string,
) => {
	if (isSamePlaceholders(restored, expected)) {
		return;
	}

	throw new Error(
		`Placeholders changed during translation, expected ${JSON.stringify(expected)}, got ${JSON.stringify(restored)} in "${html}"`,
	);
};

/**
 * Wraps placeholders into `<b source="…">` elements and the text itself into
 * the `<p>` root element, as expected by a translator running in HTML mode
 */
export const encodeHtmlPlaceholders = (
	text: string,
	patterns: readonly RegExp[] = DEFAULT_PLACEHOLDER_PATTERNS,
): EncodedText => {
	const placeholders: string[] = [];
	let html = '';
	let cursor = 0;

	if (patterns.length > 0) {
		for (const match of text.matchAll(combinePatterns(patterns))) {
			const placeholder = match[0];
			const index = match.index ?? cursor;

			if (placeholder.length === 0) {
				continue;
			}

			html += escapeText(text.slice(cursor, index));
			html += `<b source="${escapeAttribute(placeholder)}">`;
			html += `${toMarkerText(placeholder)}</b>`;

			placeholders.push(placeholder);
			cursor = index + placeholder.length;
		}
	}

	html += escapeText(text.slice(cursor));

	return { html: `<p>${html}</p>`, placeholders };
};

/**
 * Restores source text from a translation made in HTML mode
 *
 * @throws Error when the translation is not wrapped in the root element, lost
 * or changed a placeholder, or contains markup we did not put there
 */
export const decodeHtmlPlaceholders = (
	html: string,
	expectedPlaceholders: readonly string[],
): string => {
	const root = rootElementPattern.exec(html);

	if (!root) {
		throw new Error(`Translated text is not wrapped in <p> element: "${html}"`);
	}

	const body = root[1];
	const restored: string[] = [];
	const chunks: string[] = [];
	let cursor = 0;

	for (const match of body.matchAll(placeholderTagPattern)) {
		const index = match.index ?? cursor;
		const segment = assertNoMarkup(body.slice(cursor, index), html);

		chunks.push(unescapeHtml(segment));

		const source = unescapeHtml(match[1]);
		restored.push(source);
		chunks.push(source);

		cursor = index + match[0].length;
	}

	chunks.push(unescapeHtml(assertNoMarkup(body.slice(cursor), html)));

	assertSamePlaceholders(restored, expectedPlaceholders, html);

	return chunks.join('');
};
