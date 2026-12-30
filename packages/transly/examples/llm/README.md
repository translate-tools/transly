# transly LLM example

Translates the same English strings for different app contexts, so the LLM picks
context-appropriate wording: Russian `Bank` is `банк` in banking and `берег` on a
river, `Draft` is `черновик`, `сквозняк` or `проект`, `Stock` is `акции` or
`бульон`, and idioms like `Hook, line, and sinker` are localized instead of
translated word by word.

Set the environment and run:

```sh
OPENAI_API_KEY=sk-... \
LLM_CONTEXT='A fishing trip planner: rivers, banks, rods and seasons.' \
npx transly translate
```

- `OPENAI_API_KEY` — required, key for any OpenAI-compatible API
- `LLM_CONTEXT` — required, app description that sets the translation context
- `OPENAI_MODEL` — optional, default `deepseek/deepseek-v4.1-flash-1214`
- `OPENAI_BASE_URL` — optional, default `https://openrouter.ai/api/v1`

`npm run e2e:llm` in `packages/transly` runs this project through smokehouse for
the contexts listed in its matrix (it requires `OPENAI_API_KEY` and is not part
of `npm run e2e`).
