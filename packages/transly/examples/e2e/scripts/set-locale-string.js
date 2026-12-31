// Patch a single string in a locale file. Handy for trying incremental
// translation: change one source string, then run `npx transly translate`
// again and only that key is re-translated.
//
// Usage: node scripts/set-locale-string.js <file> <key> <value>
import { readFileSync, writeFileSync } from 'node:fs';

const [file, key, value] = process.argv.slice(2);

if (!file || !key || value === undefined) {
	console.error('Usage: node scripts/set-locale-string.js <file> <key> <value>');
	process.exit(1);
}

const locale = JSON.parse(readFileSync(file, 'utf8'));
locale[key] = value;
writeFileSync(file, `${JSON.stringify(locale, null, '\t')}\n`);
