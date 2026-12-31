# transly example project

A minimal app with JSON locales in `locales/en` (two namespaces: `common` and `errors`).

Pick the config that matches your setup:

- `transly.config.ts` — default [transly](https://www.npmjs.com/package/transly) setup, picked up automatically by `npx transly translate`; uses the built-in free translator, so no API key is needed.
- `transly.anylang.config.ts` — plugs a specific [anylang](https://www.npmjs.com/package/anylang) service: `npx transly translate -c transly.anylang.config.ts`.
- `transly.mock.config.ts` — offline `FakeTranslator` for demos and smoke tests: `npx transly translate -c transly.mock.config.ts`.

Translated locales and the `.transly` cache are generated next to `locales/en`; delete them to start over.

## Cache

transly keeps a content-hash cache per namespace and language, so a run only translates strings that are new or changed.

- **Incremental translation**: run `npx transly translate -c transly.mock.config.ts`, change one source string with `node scripts/set-locale-string.js locales/en/common.json hello "Hello, world"`, run it again — only that key is re-translated (`1 key(s) translated`), the rest is skipped.
- **Seed the cache from existing translations**: `existing-locales/` already has hand-written German translations. Run `npx transly cache hydrate -c transly.hydrate.config.ts` to fill the cache from them; the next `npx transly translate -c transly.hydrate.config.ts` skips everything and keeps the existing files, translating only keys added later to `existing-locales/en/common.json`.
- **Drop the cache**: `npx transly cache drop -c transly.mock.config.ts` deletes the cache, so the next run translates every string again.
