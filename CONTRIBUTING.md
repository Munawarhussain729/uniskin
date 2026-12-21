# Contributing to Uniskin

Thanks for helping. This guide covers setup, the checks CI runs,
changesets, and the conventions PRs are expected to follow.

## Prerequisites

- **Node 22 or 24** (both run in CI; publishable packages declare `engines.node: ">=22"`).
- **pnpm 11.13.1** — pinned via `packageManager`; run `corepack enable`
  or let pnpm bootstrap it on first use. `devEngines.onFail` is
  `"download"`: a missing pinned pnpm is fetched automatically rather
  than failing closed — convenient locally; CI asserts the exact pin
  itself.
- **Network + time on the first e2e run.** `apps/site` and
  `apps/playground` test scripts auto-download Playwright's Chromium.
  On Linux, CI also installs OS packages (`playwright install
  --with-deps`); do the same locally or the browser launch fails.
- **Builds feed tests.** Both apps have a `pretest` that builds `uniskin`
  and all five adapters. Running `vitest` or `test:unit` directly skips
  that hook, so you can silently test a stale `dist/` — always
  `pnpm -r build` after editing a package.
- **Offline / unit-only path.** `pnpm -r build && pnpm --filter uniskin
  test` runs the core suite with no browser downloads.

## Setup

```sh
git clone https://github.com/Munawarhussain729/uniskin.git
cd uniskin
pnpm install --frozen-lockfile
```

## Verify your change

Run the same checks CI runs, in this order:

```sh
pnpm lint          # eslint over the whole repo
pnpm -r build      # build every package and app
pnpm -r typecheck  # typecheck — see the gotcha below
pnpm test          # unit tests + Playwright e2e (apps/playground, apps/site)
```

**Build before typecheck.** Package typechecks resolve cross-package
imports (`uniskin/adapter`, `@uniskin/shadcn`, …) against each package's
built `dist/` output, not its source. Typechecking a clean checkout — or
after editing a package another package depends on — produces stale or
missing-module errors. Always `pnpm -r build` first, then
`pnpm -r typecheck`.

## Playground e2e

```sh
pnpm --filter playground test
```

This runs the Vitest unit tests, installs Playwright's Chromium if
needed, then runs the Playwright suite (compiled-CSS assertions and axe
accessibility checks) against a Vite build of the demo. For manual
poking, `pnpm --filter playground dev` serves the same demo.
`pnpm --filter site test` is the equivalent for the docs site (unit
tests plus the builder and home e2e). To run all three browser engines
locally (Chromium, Firefox and WebKit), run `pnpm --filter site
test:browsers` or `pnpm --filter playground test:browsers`.

## Changesets (versions and changelogs)

This repo uses [changesets](https://github.com/changesets/changesets) —
see [docs/releasing.md](docs/releasing.md) for the full flow. Add a
changeset whenever a PR changes published behaviour:

```sh
pnpm changeset
```

Semver rules (from 1.0.0; the stable surface is in
[docs/stability.md](docs/stability.md)):

- **major** for a breaking change to the stable surface
- **minor** for features (new components, modifiers, hooks, options)
- **patch** for fixes
- chores that touch nothing published (CI, repo docs, the private apps)
  need no changeset
- **never hand-edit** a `version` field or a `CHANGELOG.md` — the
  automated Version Packages PR rewrites them mechanically on merge to
  `main`

The private apps (`playground`, `site`) are ignored by changesets and
are never published. Publishing itself is manual and owner-only — never
run `npm publish` or `pnpm publish` from a contribution branch.

## Branches, commits, PRs

- Branch from `origin/main`. One change per branch, one PR per branch.
- Use [Conventional Commits](https://www.conventionalcommits.org):
  `feat:`, `fix:`, `docs:`, `chore:`, `test:` — scope optional, e.g.
  `feat(site):`.
- Keep PRs focused; list anything you deliberately skipped under
  **Follow-ups** in the PR body.
- For UI changes, check light **and** dark mode, keyboard focus and
  `prefers-reduced-motion`, and attach screenshots at 360/768/1280 px.
  Attach them to the PR; don't commit them. New images under `docs/qa/` and
  `docs/site-qa/` are ignored by git, and written QA notes still belong there.
- CI runs lint → build → typecheck → test on Node 22 and 24,
  Chromium/Firefox/WebKit browser jobs, an install-check, and a Tailwind
  compatibility matrix.
  Playwright QA screenshots are uploaded as CI artifacts; keep it green and
  routine PRs shouldn't add CI jobs.
- CI audits production dependencies with `pnpm audit --prod
  --audit-level=high` (blocking) and reports the full graph including
  devDependencies in the job summary (non-blocking). Triage dev-only
  findings like this: upgrade or pin via `pnpm.overrides` when the
  vulnerable path actually runs in our build (eslint, vite, playwright);
  otherwise note the advisory URL in your PR and leave it to upstream —
  don't let the non-blocking report rot into noise.
- Don't merge your own PR — a maintainer reviews and merges.

What is planned for each release up to 1.0.0 is in
[docs/roadmap.md](docs/roadmap.md).

## Writing an adapter

The fastest start is the CLI scaffold:

```sh
npx uniskin new-adapter <name>
```

Then read [docs/writing-adapters.md](docs/writing-adapters.md) for the
adapter interface, the `--ui-*` token model and the fallback rules.
`packages/adapter-shadcn`, `packages/adapter-daisyui`,
`packages/adapter-bootstrap`, `packages/adapter-flowbite` and
`packages/adapter-radix` are working examples. Markup and class names come from
[docs/vocabulary.md](docs/vocabulary.md).

## Repo layout

- `packages/uniskin` — core plugin, default theme, adapter interface, CLI
- `packages/adapter-shadcn`, `packages/adapter-daisyui`,
  `packages/adapter-bootstrap`, `packages/adapter-flowbite`,
  `packages/adapter-radix` — adapters
- `apps/playground` — e2e suite + manual demo
- `apps/site` — docs site + skin builder
- `docs/` — guides, QA notes and decisions (`docs/decisions/`)

## Questions

Usage questions go to
[GitHub Discussions](https://github.com/Munawarhussain729/uniskin/discussions);
documentation corrections get their own issue template. See
[SUPPORT.md](SUPPORT.md) for the full map. For security reports use the
private channel described in [SECURITY.md](SECURITY.md).

## Review ownership

`.github/CODEOWNERS` routes PRs for review automatically — today
everything lands with the repo owner, with the CLI and workflows called
out as always-owner-reviewed.
