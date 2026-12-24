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
	/** Original placeholders with their surrounding whitespace, in order */
	placeholders: string[];
};

const escapeText = (value: string) =>
	value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const escapeAttribute = (value: string) => escapeText(value).replaceAll('"', '&quot;');

/**
 * Inner text for the placeholder element. A translator may move punctuation
 * (`{`, `}`) out of the element and duplicate the element itself, so the inner
 * text is reduced to a plain word: a single token the model keeps inside the
 * element. The exact source fragment lives in the `source` attribute.
 */
const toMarkerText = (placeholder: string) => {
	const text = placeholder.replace(/[^\p{L}\p{N}]+/gu, '');
	return text.length > 1 ? text : 'placeholder';
};

/**
 * Whitespace that survives inside an HTML attribute value: parsers keep spaces
 * and non-breaking spaces, while tabs and newlines are turned into spaces
 */
const isSpace = (char: string) => /[^\S\n\r\t]/.test(char);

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

const isSamePlaceholders = (
	restored: readonly string[],
	expected: readonly string[],
) => {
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
 * the `<p>` root element, as expected by a translator running in HTML mode.
 *
 * Whitespace around a placeholder is recorded in its `source` attribute, so
 * the translator may drop it without losing the spacing of the source text.
 */
export const encodeHtmlPlaceholders = (
	text: string,
	patterns: readonly RegExp[] = DEFAULT_PLACEHOLDER_PATTERNS,
): EncodedText => {
	const placeholders: string[] = [];
	let html = '';
	let cursor = 0;
	let ownedUntil = 0;

	if (patterns.length > 0) {
		const matches = [...text.matchAll(combinePatterns(patterns))];

		for (const [position, match] of matches.entries()) {
			const placeholder = match[0];

			if (placeholder.length === 0) {
				continue;
			}

			const start = match.index ?? cursor;
			const end = start + placeholder.length;
			const nextStart = matches[position + 1]?.index ?? text.length;

			let leadStart = start;
			while (leadStart > ownedUntil && isSpace(text[leadStart - 1])) {
				leadStart -= 1;
			}

			let trailEnd = end;
			while (trailEnd < nextStart && isSpace(text[trailEnd])) {
				trailEnd += 1;
			}

			const fragment = text.slice(leadStart, trailEnd);
			ownedUntil = trailEnd;

			html += escapeText(text.slice(cursor, start));
			html += `<b source="${escapeAttribute(fragment)}">`;
			html += `${toMarkerText(placeholder)}</b>`;

			placeholders.push(fragment);
			cursor = end;
		}
	}

	html += escapeText(text.slice(cursor));

	return { html: `<p>${html}</p>`, placeholders };
};

/**
 * Restores source text from a translation made in HTML mode. Whitespace
 * around a placeholder comes from its `source` attribute, so it is restored
 * even when the translator dropped it at the markup boundary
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
	let swallowLeadingSpace = false;

	for (const match of body.matchAll(placeholderTagPattern)) {
		const start = match.index ?? cursor;
		const source = unescapeHtml(match[1]);

		let segment = assertNoMarkup(body.slice(cursor, start), html);

		if (swallowLeadingSpace) {
			segment = segment.replace(/^\s+/, '');
		}
		if (/^\s/.test(source)) {
			segment = segment.replace(/\s+$/, '');
		}

		swallowLeadingSpace = /\s$/.test(source);

		restored.push(source);
		chunks.push(unescapeHtml(segment), source);

		cursor = start + match[0].length;
	}

	let tail = assertNoMarkup(body.slice(cursor), html);

	if (swallowLeadingSpace) {
		tail = tail.replace(/^\s+/, '');
	}
	chunks.push(unescapeHtml(tail));

	assertSamePlaceholders(restored, expectedPlaceholders, html);

	return chunks.join('');
};
