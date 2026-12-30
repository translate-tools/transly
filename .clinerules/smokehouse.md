---
paths:
  - packages/transly/smoke*.config.ts
  - packages/transly/smoke*.config.yml
  - packages/transly/examples/**
---

# Smokehouse

[smokehouse](https://github.com/primebitsorg/smokehouse) installs the packed
tarball (`transly.tgz`) into a fresh copy of a task's `dir` and runs shell
steps there, so every task is an end-to-end test of the artifact users install.

## Layout

- `packages/transly/smoke.config.ts` — offline suite, `npm run e2e`.
- `packages/transly/smoke.llm.config.yml` — opt-in suite needing
  `OPENAI_API_KEY`, `npm run e2e:llm` (run explicitly with
  `smokehouse --config smoke.llm.config.yml`).
- `packages/transly/examples/<name>/` — example projects (fixtures and usage
  docs at once), each self-contained: `package.json`, `.gitignore` for
  generated output, README with how to run it.

## Config style

- Declarative data only. No helper functions, loops, `.map`, spreads or
  computed task lists in the config — write repeated literals instead.
- Separate tasks that show the CLI surface (`--help`, subcommand help) from
  tasks that do real work.
- A few meaningful `contains` assertions per behavior beat exhaustive
  `all`/`matches` matrices — humans read these files as examples.
- Never clean up with `rm -rf` or pre-check missing files: each task already
  starts in a fresh workspace. Do the work and assert its result.
- No inline JS in the smoke config. If a scenario must edit fixtures (change
  a source string, add a key), put a script in the example directory
  (`examples/e2e/scripts/set-locale-string.js`) and invoke it with plain
  arguments from `run:`.
- Prefer a YAML manifest (`smoke*.config.yml`) over a TS config: `.yml` is the
  only YAML extension smokehouse accepts (`--config` rejects `.yaml`). For
  opt-in suites (credentials, network) forward env with `env:` and read
  credentials through `${{ vars.NAME }}` — manifest-visible names come from the
  optional auto `.env` in `--src`, `envFile:` and ambient env, while auto
  `.env` keys reach `vars` only and never enter the run env. An unknown
  `vars`/`env` name is a config error, so a missing credential fails at config
  load.
- Keep task names short, lowercase and slug-friendly (`smoke cache hydrate`).

## Steps and assertions

- `run:` entries are `bash -c` lines or `{ command, expect? }` objects, in
  order; `scripts:` are `npm run <name>` steps.
- Per-command env uses the shell prefix: `LLM_CONTEXT="${{ matrix.context }}"
  npx transly translate` — quote values that contain spaces; the same line can
  be written `"VAR=${{ matrix.x }} cmd"`.
- `expect:` leaves: `contains`, `notContains`, `matches` (`{ pattern, flags }`,
  flags `i m s u v`), `notMatches`, step-only `exitCode` (`0` or `nonZero`);
  groups `all`, `anyOf`, `not`; leaf modifier `stream: stdout|stderr|combined`.
  A step without `exitCode` must exit `0`.
- Assert observable outcomes: CLI progress lines (`[done]  [de] common: 4 key`,
  `[skip]  [fr] common: no changes`) and generated files (`cat
  locales/ru/ui.json` with `contains`/`notContains` to prove translation, not
  copying).
- Prefer `contains` with exact user-visible fragments over regexes.

## Matrix and env

- Use `matrix: { context: [...] }` for genuine parameterization (e.g. LLM
  contexts); each value renders as `${{ matrix.<name> }}` in `run`/`scripts`
  and is exported as `SMOKE_MATRIX_<name>`. Do not duplicate tasks per value.
- `env:` forwards literals into runs; task-level `env:` overrides global by
  name; `null` unsets a variable; `envFile:` loads dotenv files relative to the
  manifest.

## Examples as documentation

- Fixtures must look like a real product: realistic namespaces and copy,
  enough values (3–7 per file, 3+ files) to judge quality — including
  ambiguous words and idioms for LLM context tests, placeholders (`{{name}}`),
  nested objects, arrays, and generated-file gitignores.
- No dead options or leftovers: every config value shown in an example must
  be meaningful for it; drop unused flags (`debug: true` does nothing for
  non-LLM translators).
- Keep example READMEs short and runnable: what the example demonstrates, the
  command to run, required/optional env vars, and how the smoke suite covers
  it.

## Debugging

- Failed runs keep the full transcript at
  `.smokehouse/out/<run>/smokehouse.log`; workspaces live in
  `<tmpdir>/smokehouse` (`--keep` keeps them, `--debug` logs phases).
- `timeoutMs` is a per-command cap (default 120000); set it on the task for
  slow LLM or model-download scenarios instead of adding sleeps.
