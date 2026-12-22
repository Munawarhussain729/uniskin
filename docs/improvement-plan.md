# Uniskin Improvement & Extension Plan

> **Scope:** Actionable roadmap for improving maintainability, developer experience, tooling, documentation, and additive capabilities across the Uniskin monorepo while staying strictly inside the **1.x stability contract**.
>
> **Prepared against:** branch `feat/cli-dx-tooling` (`eee82f9`), `uniskin` `1.4.0`, vocabulary `v1.41` (174 classes in `VOCABULARY`, 64 component snippets in `snippets.generated.ts`, 5 published adapters, experimental `@uniskin/react` `0.2.0`).

---

## 1. Guiding Constraints (Non-Negotiable in 1.x)

From [AGENTS.md](../AGENTS.md), [docs/stability.md](stability.md), and [docs/decisions/006-after-components.md](decisions/006-after-components.md):

1. **Semver-frozen public surface.** Class names, modifier sets, plugin options, adapter interface, documented tokens/hooks, and stable CLI commands cannot be renamed or removed until `2.0`. Everything in P0–P3 must be additive or internal.
2. **CSS-only core, zero runtime dependencies.** `uniskin` emits CSS through Tailwind v4 `addComponents` under a nested `@layer uniskin` sublayer and ships no runtime JS. The CLI stays dependency-free (Node built-ins only, no `shell: true`).
3. **Compound selectors.** Modifiers emit as `.ui-button.ui-primary`, never global utility classes.
4. **Trust boundary.** Path adapters execute arbitrary JS at build time ([SECURITY.md](../SECURITY.md)). Never loosen validation or add silent remote loading.
5. **Release model.** Publishing to npm (`uniskin` + the 5 adapters as a fixed group) and site deployment remain manual/owner-controlled.
6. **Workflow discipline.** One concern per PR, Conventional Commits, changesets for published behavior changes, and verify via `pnpm -r build && pnpm -r typecheck && pnpm lint && pnpm test`.

---

## 2. Current State Snapshot

| Area | Current State | Key Gap / Friction |
|---|---|---|
| Core plugin (`packages/uniskin`) | `1.4.0`, 174 `VOCABULARY` entries, Tailwind `>= 4.3.3` | `default-theme.ts` is **5,959 lines**; `warnUnsupported` miscounts missing whole components |
| Adapters (`packages/adapter-*`) | 5 adapters (`shadcn`, `daisyui`, `bootstrap`, `flowbite`, `radix`), `788/788` coverage | Each adapter is a single **1,383–1,604 line** `src/index.ts`; no JSON/CSS-only declarative adapter option |
| CLI (`packages/uniskin/src/cli`) | `init`, `new-adapter`, `add`, `snippets`, `check` | `check` misses `.php`, Vue `:class`, Svelte `class:`, `cn`/`clsx`, typo suggestions, and JSON/SARIF output; `add`/`snippets` lack `--vue`/`--svelte`/`--prefix` and recipes |
| `@uniskin/react` (`packages/react`) | `0.2.0`, `publishConfig.access: "public"`, `peerDependencies.uniskin: "workspace:^"` | Contradictory status across `README.md`, `docs/roadmap.md`, `docs/stability.md`, and recent commit `325c2f7` |
| Docs site & builder (`apps/site`) | Demo, 6 skin previews, recipes, skin builder, `llms.txt` | No client-side search; builder only covers 5 of 7 intents (`info`, `dark` missing); CSS export lacks border-width/density vars |
| Docs & CI metadata | Strong CI (Node 22/24, Windows, Firefox/WebKit, Tailwind compat, `install-check`) | Several docs lag behind code (Node 20/22 refs, `1.3.0`/`v1.28`, missing CLI docs) |
| Repo assets | `docs/qa/` **47 MB**, `docs/site-qa/` **23 MB** (**70 MB total**) | Policy stops new commits, but existing weight stays in clones |

---

## 3. Priority Summary

| Tier | Theme | Impact | Effort | Risk |
|---|---|---|---|---|
| **P0** | Immediate consistency fixes & small bugs | High (trust & correctness) | Low | Low |
| **P1** | Developer experience, CLI upgrades & docs site adoption | Very High (user growth) | Medium | Low |
| **P2** | Additive core, builder, tooling & ecosystem extensions | High (reach & power) | Medium–High | Low–Medium |
| **P3** | Architecture modularization, automated QA & release hygiene | Medium–High (velocity) | Medium | Low |
| **P4** | Long-horizon / 2.0 candidates | Strategic | High | High |

---

## 4. P0 — Immediate Fixes & Consistency Alignment

Clean up real bugs and documentation drift before starting new features.

### 4.1 Reconcile Documentation Drift
- **`docs/roadmap.md`** — Still states latest release is `1.3.0` (`v1.28`) and `@uniskin/react` is private/unpublished, while `packages/uniskin/package.json` is `1.4.0`, `README.md` lists vocabulary `v1.41`, and commit `325c2f7` prepared `@uniskin/react` for publishing. Update the version log, vocabulary label, and current-branch plan.
- **`docs/cli.md`** — The top usage block only lists `init`, `new-adapter`, and `add` (omits `snippets` and `check`). Also document `--primary` and `--primary-foreground` flags on `uniskin init` (implemented in `packages/uniskin/src/cli/init.ts`).
- **`docs/stability.md`** — Add `primary` and `primary-foreground` to the plugin options row, and explicitly classify `uniskin add`, `uniskin snippets`, and `uniskin check` as stable or experimental.
- **`docs/branch-protection.md`** — Currently recommends requiring `test (20)` and `test (22)`. Update to match `.github/workflows/ci.yml`: `test (22)`, `test (24)`, `windows`, `browser-matrix (firefox)`, `browser-matrix (webkit)`, `install-check`, `tailwind-compat (4.3.3)`.
- **`docs/writing-adapters.md`** — Runtime notes (around line 239) still cite the old CI Node matrix (20 and 22) instead of Node 22 and 24 (`engines.node: ">=22"`).
- **`README.md`** — Reconcile the `@uniskin/react` description ("private, unpublished") with the actual `packages/react/package.json` decision (see §4.3).

### 4.2 Fix `warnUnsupported` Fallback Count Bug
- **File:** `packages/uniskin/src/merge.ts` (lines 266–281).
- **Issue:** When an adapter omits an entire component (`m.whole === true`), `warnUnsupported` counts it as `1` instead of `1 + intents + styles + sizes + states` (which `checkAdapter` in `packages/uniskin/src/conformance.ts` calculates accurately). A missing component can make the dev warning severely underreport fallback combinations.
- **Fix:** Reuse the same counting logic from `conformance.ts` (extract a small shared helper) and add a regression test in `packages/uniskin/test/warnings.test.ts`.
- **Changeset:** `patch` for `uniskin`.

### 4.3 Separate Pending Working-Tree Change
- `packages/uniskin/test/merge.test.ts` has an uncommitted Windows cross-drive path fix (`path.isAbsolute(rel)` handling). Commit it cleanly in its own focused commit/PR (`test(uniskin): handle cross-drive temp paths in resolveAdapter test`) instead of mixing it into unrelated feature work.

### 4.4 Make a Final Decision on `@uniskin/react`
Currently `packages/react/package.json` sits in an awkward middle state:
- Has `publishConfig: { "access": "public" }` and `version: "0.2.0"`.
- Still uses `"uniskin": "workspace:^"` in `peerDependencies`.
- Is excluded from `.changeset/config.json` `fixed` group and `.github/workflows/ci.yml` `install-check`.
- Docs contradict each other on whether it is private or published as `0.x`.

**Pick one path explicitly and document it in `docs/roadmap.md`, `docs/stability.md`, and `README.md`:**
- **Path A (Recommended for now):** Mark `"private": true` until ready to ship independently; keep as an internal MUI-migration workspace package.
- **Path B (Publish as experimental 0.x):** Add a dedicated CI pack/install check (verifying `pnpm pack` rewrites `workspace:^` cleanly), keep it outside the 1.x `fixed` group, and document the install + migration contract in `packages/react/README.md`.

---

## 5. P1 — High-Impact DX & Adoption

Finishes the queued adoption work from [ADR-006](decisions/006-after-components.md) (Option A) and turns the new CLI commands into everyday tools.

### 5.1 Upgrade `uniskin check` (`packages/uniskin/src/cli/check.ts`)
1. **Expand scanned file types:** Add `.php` (README highlights PHP and `apps/playground/fixtures/page.php` exists) and consider `.blade.php`, `.erb`, `.twig`, `.njk`, `.hbs`.
2. **Support framework class bindings & helpers (zero-dep):**
   - Vue `:class` / `v-bind:class` string literals & object keys.
   - Svelte `class:ui-*` directives.
   - Common utility calls: `cn(...)`, `clsx(...)`, `cx(...)`, `twMerge(...)`, `classNames(...)`.
3. **Actionable typo suggestions:** Compute bounded Levenshtein distance against `VOCABULARY` + modifiers so `ui-primmary` reports `unknown class "ui-primmary" — did you mean "ui-primary"?`.
4. **Validate documented data attributes (warning mode):** Flag invalid `data-placement` values, unsupported `data-orientation`, and `data-state="completed"` outside `ui-step`.
5. **CI-friendly output & config:**
   - `--format text|json|sarif` (enables GitHub Code Scanning annotations).
   - `--ignore <glob>` / respect `.gitignore` patterns.
   - Support reading defaults (`prefix`, `allow`, `ignore`) from `package.json#uniskin` so teams don't repeat flags in scripts.
6. **Optional safe `--fix`:** Autofix only unambiguous single-edit typos behind an explicit flag (dry-run compatible).

### 5.2 Upgrade `uniskin add` and `uniskin snippets`
- **Multi-framework output for `uniskin add`:** Add `--vue`, `--svelte`, and `--prefix <p>` alongside `--jsx` (and note `--jsx` should handle `class=` at start of attribute/string safely, not only after whitespace).
- **Composite recipes in CLI:** Pull canonical patterns from `docs/recipes/composite-patterns.md` and `apps/site/recipes/snippets/` via `uniskin add recipe/<name>` and `uniskin add --list --recipes`.
- **Richer VS Code snippets:** Add optional `scope` filtering and tabstops (`$1`, `$0`) for labels/IDs/placeholders so expanded snippets are immediately editable.
- **Custom prefix support:** `uniskin snippets --prefix uk` so non-default prefixes get matching completions.
- **New diagnostic commands:**
  - `uniskin doctor` — One-shot project audit: Node version (`>= 22`), Tailwind version (`>= 4.3.3`), CSS entry detection, `@plugin "uniskin"` validity, `@source` hint for unusual template extensions (like `.php`), adapter resolution & `checkAdapter` summary.
  - `uniskin inspect` — Print resolved adapter name, dark strategy, coverage score (`covered/total`), overridden tokens, and optional estimated CSS output size for the current project.

### 5.3 Upgrade the Docs Site (`apps/site/`)
1. **Client-side search:** Build a lightweight static search index at build time over `docs/vocabulary.md`, `docs/cli.md`, `docs/recipes/`, and per-component hooks (`/` shortcut to focus). Zero external SaaS dependency.
2. **Per-component DX actions in `apps/site/src/main.ts`:**
   - One-click Copy for **HTML**, **JSX**, **Vue**, and **Svelte**.
   - Copy **CLI command** (`npx uniskin add <id>`).
   - Link directly to the component's section in `docs/vocabulary.md` / accessibility contract.
3. **Interactive component workbench:** Small modifier toggles (intent, style, size, state, RTL `dir="rtl"`, dark mode) on example frames so evaluators can verify behavior across all 6 skins without editing DevTools.
4. **Live `uniskin check` note & recipe discovery:** Cross-link `/recipes/` and the CLI snippet commands from component entries.

### 5.4 Upgrade AI / Coding Assistant Reference (`llms.txt`)
In `apps/site/src/llms.ts`:
- Add a generated **`llms-full.txt`** alongside the compact `llms.txt` containing:
  - Per-component valid modifier matrix (from `COVERAGE`) — prevents assistants from hallucinating invalid modifiers like `ui-lg` on `ui-field`.
  - Documented `data-*` hooks (`data-placement`, `data-orientation`, `data-state="completed"`) and `STATE_NATIVES`.
  - Core design tokens (`--ui-*`) and top composite patterns.
- Keep `llms.txt` compact and fast to load; add a drift test matching `apps/site/tests/llms.test.ts`.

---

## 6. P2 — Additive Extensions & Ecosystem Growth

### 6.1 Declarative JSON Theme Format (Security-First Extension)
Today, path adapters (`adapter: "./my-adapter.js"`) execute arbitrary JavaScript at build time ([SECURITY.md](../SECURITY.md)). Adding support for **`adapter: "./my-theme.json"`** (strictly parsed with `JSON.parse` and validated against the `Adapter` schema, zero code execution):
- Closes the biggest adoption/trust friction for teams pasting Skin Builder output or accepting community themes.
- Enables safe sharing of themes without auditing JS build scripts.
- Lets the Skin Builder export a pure `.json` theme file alongside `.mjs` / `.ts` / CSS variables.
- Ships with a published JSON Schema (`uniskin/adapter.schema.json`) for editor autocompletion and validation.

### 6.2 Complete CSS-Variable Customization & Skin Builder Parity
- **Address Skin Builder gap (`apps/site/src/builder/export.ts:221`):** Currently comments: `Border width and density have no CSS variable yet — export the adapter file to apply them.`
  - Introduce additive documented global tokens (e.g., `--ui-border-width` with fallback `1px`, and `--ui-density` or padding-scale multiplier) in `default-theme.ts`. This unlocks 100% pure-CSS exports from the Skin Builder and simplifies runtime theme tweaking.
- **Full 7-intent support in Skin Builder (`apps/site/src/builder/model.ts`):** `INTENT_KEYS` currently only includes 5 intents (`primary`, `secondary`, `success`, `warning`, `danger`), omitting `info` and `dark`. Add both with full WCAG contrast auditing.
- **More builder import/export options:**
  - Import from raw CSS custom properties (not only exported adapter files).
  - Export Tailwind v4 `@theme` bridge snippet and `.json` declarative theme (from §6.1).
  - Preview composite recipes (`settings`, `invoices`, `navbar`, `empty`) live inside the builder preview frame.
  - Persist/export contrast audit report as Markdown or JSON.
- **Extend plugin-level brand customization (`packages/uniskin/src/primary.ts`):**
  - Consider additive options (only after checking Tailwind `@plugin` string ergonomics) or helper export `withTokens` / `withBrand` in `uniskin/adapter` so custom adapters can recolor `primary`, `secondary`, `radius`, and `font` without reimplementing `withPrimary`.

### 6.3 Adapter Authoring & Conformance Tooling
- **Export metadata from `uniskin/conformance` (or `uniskin/adapter`):** Export `VOCABULARY`, `COVERAGE`, `INTENTS`, `STYLES`, `SIZES`, `STATES`, and `isVariantName` cleanly so external tooling (linters, VS Code extensions, theme generators) never scrapes markdown docs.
- **New CLI command: `uniskin check-adapter <path|pkg>`:**
  - Runs `checkAdapter` (coverage + `unknownSlots`).
  - Validates shape errors clearly.
  - Optionally runs a **WCAG contrast check** on resolved light/dark token pairs using existing helpers in `packages/uniskin/src/color.ts` (`contrastOn`, `readableOn`).
  - Optionally verifies compilation against Tailwind v4 and reports CSS byte size.
- **Upgrade `uniskin new-adapter`:**
  - `--ts` flag to scaffold a TypeScript adapter with `defineAdapter`, `tsconfig.json`, and `typecheck` script.
  - `--test` flag to include a ready-to-run Vitest conformance test (`expect(checkAdapter(adapter).complete).toBe(true)`).
  - `--json` flag if declarative JSON themes (§6.1) ship.
  - `--from <adapter>` to start from tokens of an existing skin.

### 6.4 Separate Optional Ecosystem Packages (Keep Core Clean)
Do **not** expand core dependencies or the 6-package fixed release group unnecessarily; ship these as independent packages if demand justifies maintenance:
1. **`eslint-plugin-uniskin`** — Real AST linting for JSX/TSX/Vue/Svelte with `cn`/`clsx`/`cva` tracking, modifier coverage checks, accessibility pairing rules (e.g., `ui-input` missing accessible name/field hint, `ui-step` with `data-state="completed"` missing `sr-only` text), and safe auto-fix.
2. **VS Code Extension (`uniskin-vscode`)** — Autocomplete for all 174 classes & valid modifiers, inline diagnostics (reusing `check` logic), hover docs with accessibility notes and hooks, and color swatches for `--ui-*` tokens.
3. **Additional Skin Adapters** — High-demand aesthetics as separate community/optional packages (e.g., `@uniskin/material` (M3), `@uniskin/mantine`, `@uniskin/ant`, `@uniskin/brutalist`), keeping the core 6-package release cycle fast.
4. **Runnable Starter Templates** — Copyable or repo-hosted templates for:
   - Vite + React + TypeScript
   - Next.js (App Router)
   - Astro
   - Vue 3 / Nuxt
   - SvelteKit
   - PHP / Laravel Blade
   - Headless pairings: Radix UI, Ark UI, React Aria, Alpine.js, HTMX

### 6.5 Accessibility & CSS Feature Completeness
- **Forced-Colors (`@media (forced-colors: active)`) audit** across all 174 classes and 6 skins — specifically `ui-rating` (`background-clip: text` gradient), `ui-switch`, `ui-slider`, `ui-checkbox`, `ui-radio`, `ui-steps`, and `ui-dropzone`.
- **RTL (`:dir(rtl)`) parity audit** on newer components added after 1.3.0 (`sidebar`, `combobox`, `navigation-menu`, `input-otp`, `tag`, `menubar`, `carousel`, `resizable`, `time-picker`).
- **Component CSS size benchmark:** Measure emitted CSS (raw & gzipped) per skin and for a typical app subset to ensure Tailwind v4 on-demand scanning stays lean as the vocabulary sits at 174 classes.
- **Evaluate `@property` registrations** as progressive enhancement for animatable custom properties where supported.

---

## 7. P3 — Architecture, Maintainability & Release Hygiene

### 7.1 Modularize Monolithic Source Files (Zero Behavior Change)
Current single-file hotspots:
- `packages/uniskin/src/default-theme.ts` — **5,959 lines**
- `packages/adapter-shadcn/src/index.ts` — **1,604 lines**
- `packages/adapter-daisyui/src/index.ts` — **1,495 lines**
- `packages/adapter-bootstrap/src/index.ts` — **1,481 lines**
- `packages/adapter-radix/src/index.ts` — **1,429 lines**
- `packages/adapter-flowbite/src/index.ts` — **1,383 lines**
- `apps/site/src/builder/main.ts` — **~27 KB**

**Proposed refactor:**
- Split `default-theme.ts` into:
  - `src/default-theme/tokens.ts`
  - `src/default-theme/keyframes.ts`
  - `src/default-theme/components/{forms,actions,overlays,navigation,data-display,layout,feedback}.ts`
  - `src/default-theme/index.ts` (re-exporting `defaultAdapter` and `defaultKeyframes`)
- Follow the same category split incrementally for each adapter when next edited.
- Split `apps/site/src/builder/main.ts` into state/events, preview renderer, audit panel, and export panel modules.
- Guard every refactor PR with identical compiled CSS snapshot diffs (byte-for-byte identical output).

### 7.2 Deduplicate Vocabulary Markdown Parsing
`packages/uniskin/src/snippets-source.ts` and `apps/site/src/examples.ts` both independently parse `docs/vocabulary.md` with near-identical regexes (`HEADING_RE`, `FENCE_RE`, `blurbOf`, CRLF normalization).
- Move the base extractor into a single shared helper (keeping `MARKUP_OVERRIDES` strictly inside `apps/site/src/examples.ts`) so format updates to `docs/vocabulary.md` only need to be changed in one place.

### 7.3 Strengthen Automated Quality Gates in CI
- **CSS size budget & diff:** Extend `install-check` in `.github/workflows/ci.yml` to record emitted CSS sizes (raw + gzipped) for all 6 skins and fail on unexpected jumps (e.g., >10% unplanned growth).
- **Skin Builder export conformance test:** Test that every preset exported by `apps/site/src/builder/export.ts` passes `adapterShapeError` / `checkAdapter` and compiles cleanly in Tailwind v4.
- **Forced-colors & RTL Playwright checks:** Add targeted e2e sweeps under `emulateMedia({ forcedColors: "active" })` and `dir="rtl"` in `apps/playground/e2e/`.
- **Keep `docs/qa/` & `docs/site-qa/` lean:** Maintain ADR-006's no-new-committed-screenshots rule. Long term, evaluate archiving historical PNGs (~70 MB across `docs/qa/` and `docs/site-qa/`) into a GitHub Release attachment if clone speed becomes a complaint (only with explicit owner approval before rewriting history).

### 7.4 Release Hygiene (Conservative ADR-006 Option C)
Keeping publishing and site deploys manual:
- Add **`scripts/release-preflight.sh`**: checks clean git tree, synced `main`, pending changesets, doc version/vocabulary drift, runs `pnpm lint`, `pnpm -r build`, `pnpm -r typecheck`, `pnpm test`, and invokes `scripts/release-smoke.sh --from-tarballs`.
- Document the `GITHUB_TOKEN` quirk (bot-authored Version Packages PRs do not automatically trigger CI) and recovery command in `docs/releasing.md`.
- Add a verification checklist item confirming `@uniskin/react` status (if published) does not accidentally leak into the 6-package `fixed` group.

---

## 8. P4 — Long-Horizon & Potential 2.0 Bets

Items to defer until real user feedback justifies them (or until a `2.0` major release):

1. **DTCG / Design Token JSON export (`@uniskin/tokens`):** Export Uniskin tokens in W3C Design Tokens format for Style Dictionary pipelines (iOS, Android, React Native, email templates).
2. **Figma / Penpot variable sync:** Two-way preset mapping between Figma variables and `--ui-*` tokens / Skin Builder JSON themes.
3. **Community Theme Gallery:** Static directory page on `apps/site` built from a curated list of verified JSON/npm adapters, showing automated `checkAdapter` badges, contrast scores, and live preview frames.
4. **2.0 Breaking-Change Candidates (do not attempt in 1.x):**
   - Making `--ui-border-width`, `--ui-density`, and full semantic color derivation mandatory across the adapter contract.
   - Revisiting default `dark` mode strategy (`"media"` vs `"class"`) based on adoption feedback.
   - Promoting declarative JSON themes as the primary format for non-code theme distribution.
   - Simplifying legacy hook names or consolidating overlapping parts only if real consumer confusion warrants a major bump.

---

## 9. Recommended Execution Sequence (Phased PR Plan)

Each row is intended to be **one focused PR** with its own tests and changeset (where published behavior changes).

| Phase | PR | Focus | Target Package(s) | Changeset |
|---|---|---|---|---|
| **1 — Stabilize** | 1.1 | Commit pending Windows cross-drive path fix in `merge.test.ts` | `uniskin` (tests) | none |
| | 1.2 | Fix `warnUnsupported` whole-component count bug (reuse `conformance` helper) | `uniskin` | `patch` |
| | 1.3 | Reconcile docs drift (`roadmap.md`, `cli.md`, `stability.md`, `branch-protection.md`, `writing-adapters.md`, `README.md`) & finalize `@uniskin/react` policy | docs (+ `packages/react` if Path A/B chosen) | none / `patch` |
| **2 — DX & Adoption** | 2.1 | `uniskin check`: `.php`, Vue/Svelte/`cn`/`clsx`, typo suggestions, `--format json`, `package.json#uniskin` config | `uniskin` | `minor` |
| | 2.2 | `uniskin add` & `snippets`: `--vue`, `--svelte`, `--prefix`, recipes, VS Code tabstops | `uniskin` | `minor` |
| | 2.3 | `uniskin doctor` & `uniskin check-adapter` (with contrast audit) | `uniskin` | `minor` |
| | 2.4 | Export vocabulary/coverage constants from `uniskin/conformance` (or `uniskin/adapter`) | `uniskin` | `minor` |
| | 2.5 | Docs site client-side search + Copy HTML/JSX/Vue/Svelte/CLI actions | `apps/site` | none |
| | 2.6 | Generate `llms-full.txt` with coverage matrix, hooks & `data-*` attributes | `apps/site` + root `llms-full.txt` | none |
| **3 — Extend** | 3.1 | Declarative JSON adapter loader (`adapter: "./theme.json"`) + JSON Schema | `uniskin` | `minor` |
| | 3.2 | Global `--ui-border-width` & `--ui-density` hooks (default theme + docs) | `uniskin` + adapters | `minor` |
| | 3.3 | Skin Builder upgrades: add `info`/`dark` intents, JSON/CSS-var export, CSS-var import, recipe preview | `apps/site` | none |
| | 3.4 | `uniskin new-adapter --ts --test --json` | `uniskin` | `minor` |
| | 3.5 | Forced-colors + RTL parity audit & fixes across all 6 skins | `uniskin` + adapters + `apps/playground` | `patch` |
| **4 — Scale** | 4.1 | Deduplicate `docs/vocabulary.md` parser between `snippets-source.ts` and `examples.ts` | `uniskin` + `apps/site` | none |
| | 4.2 | Split `default-theme.ts` (5,959 lines) into category modules (byte-identical CSS snapshot check) | `uniskin` | none |
| | 4.3 | CI CSS size budget + Skin Builder export conformance test + `scripts/release-preflight.sh` | CI + scripts + `apps/site` | none |
| | 4.4 | Optional external repos/packages: `eslint-plugin-uniskin`, VS Code extension, starter templates | ecosystem | separate |

---

## 10. Owner Decisions (confirmed 2026-12-21)

1. **`@uniskin/react` fate:** ✅ **Path B** — publish independently as an
   experimental `0.x` package (already `0.2.0` with public
   `publishConfig`). CI pack/install check for the `workspace:^` peer
   rewrite added to `install-check`; docs updated to match.
2. **CLI stability boundary:** ✅ **Stay experimental one minor cycle** —
   `uniskin add`, `uniskin snippets`, and `uniskin check` are marked
   experimental in `docs/stability.md` while new flags settle; freeze
   them in the following minor.
3. **JSON themes (§6.1):** ✅ **Approved** — declarative `.json` adapter
   loading (`JSON.parse` + schema validation only, no code execution)
   ships as a 1.x minor feature.
4. **Global `--ui-border-width` / `--ui-density` (§6.2):** ✅ **Approved** —
   additive optional tokens in the default theme + adapters so Skin
   Builder CSS-variable exports reach parity with JS adapters.
5. **Historical QA screenshots (70 MB):** ✅ **Leave in-tree** — the
   ADR-006 no-new-screenshots rule stands; archival to a release
   attachment is deferred and needs no action now.
