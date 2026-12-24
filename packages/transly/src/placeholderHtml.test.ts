/* eslint-disable @cspell/spellchecker */
import { describe, expect, it } from 'vitest';

import { decodeHtmlPlaceholders, encodeHtmlPlaceholders } from './placeholderHtml';

describe('encodeHtmlPlaceholders', () => {
	it('wraps placeholders into source-tagged elements', () => {
		expect(encodeHtmlPlaceholders('Hello {{name}}, you owe $amount!')).toEqual({
			html: '<p>Hello <b source=" {{name}}">name</b>, you owe <b source=" $amount">amount</b>!</p>',
			placeholders: [' {{name}}', ' $amount'],
		});
	});

	it('resolves overlapping syntaxes by the order of the pattern list', () => {
		expect(encodeHtmlPlaceholders('Total: ${price} for {count} items')).toEqual({
			html: '<p>Total: <b source=" ${price} ">price</b> for <b source=" {count} ">count</b> items</p>',
			placeholders: [' ${price} ', ' {count} '],
		});
	});

	it('escapes markup characters so text is not treated as HTML', () => {
		expect(encodeHtmlPlaceholders('Fish & chips <3')).toEqual({
			html: '<p>Fish &amp; chips &lt;3</p>',
			placeholders: [],
		});
	});

	it('escapes quotes inside the source attribute', () => {
		expect(encodeHtmlPlaceholders('Say <%= say("hi") %>')).toEqual({
			html: '<p>Say <b source=" &lt;%= say(&quot;hi&quot;) %&gt;">sayhi</b></p>',
			placeholders: [' <%= say("hi") %>'],
		});
	});

	it('keeps only word characters in the marker text', () => {
		expect(encodeHtmlPlaceholders('Hi {{user.name}}, see <%= name %>')).toEqual({
			html: '<p>Hi <b source=" {{user.name}}">username</b>, see <b source=" &lt;%= name %&gt;">name</b></p>',
			placeholders: [' {{user.name}}', ' <%= name %>'],
		});
	});

	it('falls back to a neutral marker for punctuation-only placeholders', () => {
		expect(encodeHtmlPlaceholders('Hello %s and {{...}}')).toEqual({
			html: '<p>Hello <b source=" %s ">placeholder</b> and <b source=" {{...}}">placeholder</b></p>',
			placeholders: [' %s ', ' {{...}}'],
		});
	});

	it('records whitespace around placeholders in the source attribute', () => {
		expect(encodeHtmlPlaceholders('a {{item}} b')).toEqual({
			html: '<p>a <b source=" {{item}} ">item</b> b</p>',
			placeholders: [' {{item}} '],
		});
	});

	it('gives whitespace between placeholders to the first one', () => {
		expect(encodeHtmlPlaceholders('{{alpha}} {{beta}}')).toEqual({
			html: '<p><b source="{{alpha}} ">alpha</b> <b source="{{beta}}">beta</b></p>',
			placeholders: ['{{alpha}} ', '{{beta}}'],
		});
	});

	it('accepts custom placeholder patterns', () => {
		expect(encodeHtmlPlaceholders('Hello [[name]]', [/\[\[\w+\]\]/g])).toEqual({
			html: '<p>Hello <b source=" [[name]]">name</b></p>',
			placeholders: [' [[name]]'],
		});
	});
});

describe('decodeHtmlPlaceholders', () => {
	it('restores placeholders from translated markup', () => {
		const html = '<p>Меня зовут <b source="{{name}}">имя</b></p>';
		const text = decodeHtmlPlaceholders(html, ['{{name}}']);

		expect(text).toBe('Меня зовут {{name}}');
	});

	it('accepts placeholders reordered by the translator', () => {
		const html = '<p><b source="{{b}}">бэ</b> и <b source="{{a}}">а</b></p>';
		const text = decodeHtmlPlaceholders(html, ['{{a}}', '{{b}}']);

		expect(text).toBe('{{b}} и {{a}}');
	});

	it('restores whitespace dropped by the translator', () => {
		const text = decodeHtmlPlaceholders(
			'<p>Меня зовут<b source=" {{name}}">имя</b>, мне нравится<b source=" {{hobby}}">хобби</b></p>',
			[' {{name}}', ' {{hobby}}'],
		);

		expect(text).toBe('Меня зовут {{name}}, мне нравится {{hobby}}');
	});

	it('keeps whitespace that the translator preserved', () => {
		const text = decodeHtmlPlaceholders(
			'<p>Меня зовут <b source=" {{name}}">имя</b>, мне нравится <b source=" {{hobby}}">хобби</b></p>',
			[' {{name}}', ' {{hobby}}'],
		);

		expect(text).toBe('Меня зовут {{name}}, мне нравится {{hobby}}');
	});

	it('restores whitespace after a placeholder', () => {
		const text = decodeHtmlPlaceholders(
			'<p>висит<b source=" {{hangTime}} ">hangTime</b>минут</p>',
			[' {{hangTime}} '],
		);

		expect(text).toBe('висит {{hangTime}} минут');
	});

	it('restores markup characters of the translated text', () => {
		const text = decodeHtmlPlaceholders('<p>Fish &amp; chips &lt;3</p>', []);

		expect(text).toBe('Fish & chips <3');
	});

	it('round-trips markup characters and placeholders', () => {
		const source = 'Fish & chips <3 cost {{price}} and $fees';
		const { html, placeholders } = encodeHtmlPlaceholders(source);

		expect(decodeHtmlPlaceholders(html, placeholders)).toBe(source);
	});

	it('throws when a placeholder is lost', () => {
		const decode = () => decodeHtmlPlaceholders('<p>{имя}}</p>', ['{{name}}']);

		expect(decode).toThrow(/Placeholders changed during translation/);
	});

	it('throws when a placeholder source is changed', () => {
		const decode = () =>
			decodeHtmlPlaceholders('<p><b source="{имя}}">имя</b></p>', ['{{name}}']);

		expect(decode).toThrow(/Placeholders changed during translation/);
	});

	it('throws when the translator duplicates a placeholder element', () => {
		const html = '<p><b source="{{n}}"></b>{<b source="{{n}}">n</b>}</p>';
		const decode = () => decodeHtmlPlaceholders(html, ['{{n}}']);

		expect(decode).toThrow(/Placeholders changed during translation/);
	});

	it('throws when translation is not wrapped into the root element', () => {
		const decode = () => decodeHtmlPlaceholders('Привет {{name}}', ['{{name}}']);

		expect(decode).toThrow(/not wrapped in <p> element/);
	});

	it('throws when translation has unexpected markup', () => {
		const decode = () => decodeHtmlPlaceholders('<p>Привет, <i>мир</i></p>', []);

		expect(decode).toThrow(/unexpected markup "<i>"/);
	});
});
