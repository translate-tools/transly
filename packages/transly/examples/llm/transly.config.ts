import 'dotenv/config';

import { defineConfig } from 'transly';

/**
 * LLM translation whose wording depends on the app context taken from the
 * environment — the same English strings are translated for a banking app, a
 * fishing planner or a recipe manager.
 *
 * Required environment:
 * - `OPENAI_API_KEY` — key for any OpenAI-compatible API
 * - `LLM_CONTEXT` — description of the app the strings are translated for
 *
 * Optional: `OPENAI_MODEL` (default `deepseek/deepseek-v4.1-flash-1214`),
 * `OPENAI_BASE_URL` (default `https://openrouter.ai/api/v1`).
 */
const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
	throw new Error('OPENAI_API_KEY environment variable is required');
}

export default defineConfig({
	sourceLang: 'en',
	targetLangs: ['ru', 'fr'],
	localesDir: './locales',
	llm: {
		model: process.env.OPENAI_MODEL ?? 'deepseek/deepseek-v4.1-flash-1214',
		apiKey,
		baseUrl: process.env.OPENAI_BASE_URL ?? 'https://openrouter.ai/api/v1',
		contextPrompt: process.env.LLM_CONTEXT,
	},
});
