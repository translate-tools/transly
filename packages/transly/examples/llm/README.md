# transly LLM example

The same English copy translated for different voices. `LLM_CONTEXT` carries
the app description *and* the tone of voice, so running the project twice with
two contexts and diffing the output shows the tone change key by key.

The fixture is a fishing-log app ("Tidewater") whose strings are written to
leave room for a voice: greetings, apologies, long marketing paragraphs, legal
boilerplate, idioms (`a piece of cake`, `no hoops to jump through`) and
placeholders (`{{name}}`, `{{count}}`, `{{amount}}`, `{{last4}}`).

- `ui.json` — nested navigation, empty states, toasts, destructive confirmation
- `emails.json` — welcome, receipt and season emails
- `chat.json` — support chat replies and a `quickReplies` array
- `marketing.json` — landing page copy, testimonial and FAQ
- `legal.json` — terms of service boilerplate

Set the environment and run:

```sh
OPENAI_API_KEY=sk-... \
LLM_CONTEXT='A British fishing app. Long, chatty sentences and British spelling.' \
npx transly translate
```

Then try an opposing voice and compare the generated files:

- `Rude tone. You hate the reader and want them to close the app.`
- `Leet speak (1337). Replace letters with digits, keep placeholders intact.`
- `Extremely formal legal register. Third person, no contractions.`
- `Hype-driven startup landing page: superlatives, emoji, short punchy lines.`

Environment:

- `OPENAI_API_KEY` — required, key for any OpenAI-compatible API
- `LLM_CONTEXT` — required, app description and tone of voice for the LLM
- `OPENAI_MODEL` — optional, default `deepseek/deepseek-v4.1-flash-1214`
- `OPENAI_BASE_URL` — optional, default `https://openrouter.ai/api/v1`

`npm run e2e:llm` in `packages/transly` runs this project through smokehouse for
the voices listed in its matrix (it requires `OPENAI_API_KEY` and is not part of
`npm run e2e`).
