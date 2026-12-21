# AGENTS.md — guidance for coding assistants working in this repo

Uniskin is a pnpm monorepo: a Tailwind CSS v4 plugin (`uniskin`) that emits
a fixed `ui-*` class vocabulary, plus published skin adapters. Stable 1.x —
the class vocabulary, plugin options, adapter interface and CLI are semver-
frozen; breaking them needs 2.0 (`docs/stability.md`).

## Layout

- `packages/uniskin` — core plugin, default theme, adapter interface, CLI
- `packages/adapter-{shadcn,daisyui,bootstrap,flowbite,radix}` — the five
  published adapters, released as a fixed group
- `packages/react` — experimental wrappers, published as 0.x (outside the
  1.x stability promise)
- `apps/playground` — Vitest + Playwright e2e suite and manual demo
- `apps/site` — docs site + skin builder
- `docs/` — guides, decisions (`docs/decisions/`), QA notes

## Sources of truth — do not duplicate

- Vocabulary class list: `packages/uniskin/src/types.ts` (`VOCABULARY`,
  `INTENTS`, `STYLES`, `SIZES`, `STATES`).
- Modifier coverage per component: `packages/uniskin/src/coverage.ts`
  (`COVERAGE`).
- Human doc: `docs/vocabulary.md`.
- Machine-readable summary: `llms.txt` — **generated**, edit
  `apps/site/src/llms.ts` then run `pnpm generate:llms`; never hand-edit.
- When adding a component you must update all of: `types.ts`,
  `coverage.ts`, `docs/vocabulary.md`, `apps/playground/tests/skin-helpers.ts`,
  the five adapters' `components` blocks, and regenerate `llms.txt`
  (`pnpm generate:llms`) plus the CLI snippet table (`pnpm generate:snippets`
  → `packages/uniskin/src/cli/snippets.generated.ts`, generated — never
  hand-edit).
  Tests in `packages/uniskin/test/` and `apps/site/tests/` fail on drift.

## Build and test order matters

```sh
pnpm install --frozen-lockfile
pnpm -r build        # packages compile into dist/; other packages' typechecks
                     # and tests resolve imports against dist/, NOT source
pnpm -r typecheck    # run after build — clean checkouts fail otherwise
pnpm test            # unit + Playwright e2e (auto-downloads Chromium)
```

- Offline / unit-only: `pnpm -r build && pnpm --filter uniskin test`.
- `apps/*` `pretest` hooks build core + all five adapters; running `vitest`
  directly can silently test a stale `dist/`.
- Lint: `pnpm lint` (eslint at repo root).

## Conventions

- Conventional Commits, one concern per PR. Publishing is manual/owner-only;
  add a `pnpm changeset` for any published-behaviour change; never hand-edit
  `version` or `CHANGELOG.md` files.
- Component modifiers emit as compound selectors (`.ui-button.ui-primary`),
  never global modifier classes. New classes must be additive — no renames
  or removals in 1.x.
- Emit pipeline is Tailwind `addComponents` under a nested `@layer uniskin`
  sublayer; consumer utilities must always beat `ui-*` rules — do not move
  rules back into the unlayered utilities bucket.

## Adapters and the trust boundary

- Adapters are plain objects from `defineAdapter({ name, tokens, components })`,
  merged over the default theme by `mergeAdapter` — `checkAdapter` reports
  coverage against the documented matrix.
- Plugin `adapter:` options can name a package OR a relative path like
  `./my-adapter.js` — loading a path adapter executes arbitrary JS at build
  time. Treat adapter files like config code: review them, don't load
  untrusted paths. See `docs/writing-adapters.md` and `SECURITY.md`.
- The CLI (`packages/uniskin/src/cli`) spawns the package manager and
  resolves adapter paths — keep it free of `shell: true` and unvalidated
  user paths.
