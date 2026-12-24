import fs from 'fs';
import path from 'path';

type ESLintMessage = {
	ruleId: string | null;
	message: string;
};

type ESLintResult = {
	messages?: ESLintMessage[];
	suppressedMessages?: ESLintMessage[];
};

/** cspell reports the unknown word in double quotes, e.g. `Unknown word: "word"` */
const QUOTED_WORD = /"([^"]+)"/;

/** Dictionary entries accept any letters or digits, plus hyphens and apostrophes */
const WORD = /^[\p{L}\p{N}'-]+$/u;

/** cspell ignores shorter words, so there is no point to add them */
const MIN_WORD_LENGTH = 4;

/** tsx compiles this script to CJS, where `import.meta` is empty */
const scriptsDir = import.meta.dirname ?? __dirname;

const wordsFile = path.join(scriptsDir, '..', 'words.txt');

const existingLines = fs
	.readFileSync(wordsFile, 'utf8')
	.split('\n')
	.map((line) => line.trim())
	.filter(Boolean);

const existingWords = new Set(existingLines.map((word) => word.toLowerCase()));

const extractWords = (message: string): string[] => {
	const word = QUOTED_WORD.exec(message)?.[1];

	if (word) {
		return [word];
	}

	return message.match(/[\p{L}\p{N}'-]+/gu) ?? [];
};

const isDictionaryWord = (word: string): boolean =>
	word.length >= MIN_WORD_LENGTH && WORD.test(word);

let input = '';

process.stdin.setEncoding('utf8');

process.stdin.on('data', (chunk) => {
	input += chunk as string;
});

process.stdin.on('end', () => {
	const report = JSON.parse(input) as ESLintResult[];

	const newWords = new Set<string>();

	for (const result of report) {
		const messages = [
			...(result.messages ?? []),
			...(result.suppressedMessages ?? []),
		];

		for (const message of messages) {
			if (message.ruleId !== '@cspell/spellchecker') continue;

			for (const word of extractWords(message.message)) {
				const normalized = word.toLowerCase();

				if (!isDictionaryWord(normalized)) continue;
				if (existingWords.has(normalized)) continue;

				newWords.add(normalized);
			}
		}
	}

	const words = [...new Set([...existingLines, ...newWords])].sort();

	fs.writeFileSync(wordsFile, `${words.join('\n')}\n`);

	console.log(`Added ${newWords.size} words`);
});
