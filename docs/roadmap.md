# Roadmap and release plan

Status: the 1.x line is stable and **1.4.0** (vocabulary v1.41) is merged,
published and tagged `uniskin@1.4.0`. The `uniskin add` / `snippets` /
`check` CLI commands and the `@uniskin/react` publishing preparation have
landed on `main` since, awaiting the next release. The scope of each
release was a plan, not a promise; the numbers changed along the way, as
recorded below.

[ADR-006](decisions/006-after-components.md) Option B (Maintenance) shipped
in two focused PRs:

- CI browser matrix: Chromium, Firefox and WebKit run for `apps/site` and
  `apps/playground` e2e (more coverage than the ADR planned);
- `docs/qa/` and `docs/site-qa/` screenshot policy: new screenshots are no
  longer committed, historical files stay in-tree and new QA shots attach
  to PRs/CI artifacts.

`@uniskin/react` publishes independently as an experimental **0.x**
package: `publishConfig` is public and `0.2.0` is versioned, but it stays
outside the six-package `fixed` changeset group, the stability promise and
the release sequence — breaking changes may land in any 0.x release. Its
`peerDependencies.uniskin: "workspace:^"` rewrites to a real range on
publish — the install-check job packs `react` and asserts no `workspace:`
range survives. The first npm publish is the owner's manual step.

Still queued / rejected:

- Options A (adoption content) and C (release automation) in
  [ADR-006](decisions/006-after-components.md) — queued after Option B;
- automatic site deployment in any form — rejected by the owner; site
  deploys stay manual (see [releasing.md](releasing.md) step 6).

Latest published release: **1.4.0** (vocabulary v1.41), published for
`uniskin` and all five adapters. The original component order
comes from [ADR-003](decisions/003-vocabulary-expansion.md); the final
component designs are in [ADR-005](decisions/005-final-components.md); the
release mechanics are in [releasing.md](releasing.md).

## How releases work

- **Versioning.** Every package follows semver. A minor bump carries
  features, a patch bump carries fixes and a major bump carries breaking
  changes. `uniskin` and the five adapters (`@uniskin/shadcn`,
  `@uniskin/daisyui`, `@uniskin/bootstrap`, `@uniskin/flowbite` and
  `@uniskin/radix`) move together.
- **Vocabulary label.** The vocabulary has its own label (`v1.41` in the
  latest published release) that increases by one minor step whenever
  classes are added. It is not the package version.
- **One change per PR.** One component per branch, each with a
  changeset (minor), the per-component checklist from ADR-003 and
  screenshots at 360, 768 and 1280 px in light and dark.
- **Conventional Commits** for every commit and PR title (`feat:`,
  `fix:`, `docs:`, `test:`, `chore:`), branches named
  `feat/ui-<name>`, `fix/<topic>`, `docs/<topic>`.
- **Patch releases** increment the patch part of `x.y.z` and ship fixes
  between feature releases, as needed, through the same sequence.

### Release sequence (every version)

1. Every planned PR is merged and `main` is green.
2. The Version Packages PR is reviewed and merged (check the bumped
   versions and the changelog text).
3. Publish `uniskin`, then the five adapters
   ([releasing.md](releasing.md); needs the owner's 2FA).
4. `scripts/release-smoke.sh <version>` passes for the default skin and all
   five adapter skins (see [releasing.md](releasing.md)).
5. Push the tag `uniskin@<version>`; the GitHub Release is created from
   the changelog.
6. Redeploy the site and check `/`, `/builder/` and the adapter CSS.
7. Update this file: tick the release, re-confirm the next scope.

## Release log

A release is **versioned** when its Version Packages PR is merged, and
**published** when the owner runs the publish step. Because publishing
needs the owner's 2FA, the next release's features may already be on
`main` by then, so publish each version from its own version commit:

```sh
git checkout <version commit>
pnpm install --frozen-lockfile && pnpm -r build
pnpm --filter uniskin publish \
  && pnpm --filter @uniskin/shadcn publish \
  && pnpm --filter @uniskin/daisyui publish \
  && pnpm --filter @uniskin/bootstrap publish \
  && pnpm --filter @uniskin/flowbite publish \
  && pnpm --filter @uniskin/radix publish
git tag uniskin@<version> <version commit> && git push origin uniskin@<version>
```

For versions before 1.1.0, omit the adapters that did not exist yet; the
fixed six-package sequence applies from 1.1.0 onward.

| Version | Vocabulary | Version commit | State |
|---------|------------|----------------|-------|
| 0.4.0 | v1.4 | `c6f81a3` | published |
| 0.5.0 | v1.6 | `2399ba0` | published |
| 0.6.0 | v1.8 | `a137182` | published |
| 0.7.0 | v1.15 | `62e7d8c` | versioned, never published |
| 0.8.0 | v1.15 | `e6c3a1d` | versioned, never published (the release candidate) |
| 1.0.0 | v1.15 | `ce2191a` | published |
| 1.0.1 | v1.15 | `76f058c` | published |
| 1.1.0 | v1.15 | `3000a20` | published |
| 1.2.0 | v1.19 | `5059320` | published |
| 1.3.0 | v1.28 | `87fe468` | published |
| 1.4.0 | v1.41 | `4f75847` | published |

Merging a Version Packages PR only versions a release. A GitHub Release
appears when the tag is pushed, and the tag comes after the npm publish. To
publish an unreleased version, check out its version commit and follow the
manual sequence in [releasing.md](releasing.md), so the publish exactly
matches the code and lockfile that versioned it.

Everything between 0.4.0 and the current 1.x line is additive and none of it
is breaking, so publishing only the latest version in a line is also valid;
intermediate versions can remain versioned history that npm never sees. That
is what happened to 0.7.0 and 0.8.0. If an old version is ever published for
archival completeness, publish in order and run the smoke test with the
previous published version as `--upgrade-from`.

Run `scripts/release-smoke.sh <version>` after each publish. Pushing the
tags starts the GitHub Release workflow; it failed with a GitHub-side error
on its first run (0.4.0), so if it does not create the release, create it
from the changelog with `gh release create uniskin@<version>`.

## Releases

### 0.5.0: disclosure and feedback (versioned)

Components that are native HTML, need no JavaScript, and finish the
"common app UI" basics.

| Item | Notes |
|------|-------|
| `ui-accordion` | Native `<details>`/`<summary>`; style the marker, `[open]`, focus ring; height/opacity animation only with a reduced-motion override. |
| `ui-progress` | Native `<progress>`; intents and sizes; determinate and `:indeterminate`. |
| Intent pins adopted | `ui-badge`, `ui-alert` and `ui-card.ui-outline` read `--ui-c-border`. `--ui-c-soft-hover` stays button-only: none of the three hovers. |
| Housekeeping | Enable "Allow GitHub Actions to create and approve pull requests" so the Version Packages PR opens itself; confirm the tag-triggered release workflow runs; automatic site deploys — rejected by the owner, deploys stay manual. |

Exit: both components pass the per-component checklist; `vocabulary.md`
and the coverage matrix are updated; vocabulary label becomes v1.6 (the
accordion is v1.5, progress v1.6). Also shipped: a fix for an alert
cascade bug that adding rules exposed (see `docs/qa/accordion-2026-11.md`).

### 0.6.0: overlays (versioned)

| Item | Notes |
|------|-------|
| `ui-tooltip` | CSS hover/focus-within. Sets the `data-placement` and `@starting-style` conventions. Documents the WCAG 1.4.13 Escape limitation without JavaScript and the Popover API upgrade path (decision 11). |
| `ui-toast` + `ui-toast-region` | CSS for placement and look; the live region, timers and dismissal stay with the consumer and are documented. |

Exit: the placement convention is written in `writing-adapters.md`; both
components pass axe and the reduced-motion checks; label v1.8 (tooltip
v1.7, toast v1.8). Done. Also written down: the entering-elements
convention (`@starting-style`) and the rule that intents only set
variables. Recorded exceptions: the bubble and toast fills reuse each
skin's intent pairs, so a few upstream palette values appear (see
`docs/qa/tooltip-2026-11.md` and `docs/qa/toast-2026-11.md`); 0.9.0 revisits
every allow-listed entry.

### 0.7.0: menus and the small components (versioned)

| Item | Notes |
|------|-------|
| `ui-dropdown`, `ui-menu`, `ui-menu-item` | Largest accessibility surface. Needs a full keyboard contract in `vocabulary.md` (arrow keys, Home/End, Escape, focus return, typeahead expectations), and honours `data-highlighted`/`data-state` for the menu only (decision 7). |
| Decision | Whether to ship a small optional JavaScript helper or stay CSS-only and point to headless libraries. Decide before implementation; the 1.0 promise of "CSS only" must stay true for the core package. |

Exit: keyboard e2e (arrows, Home/End, Escape, focus return) in all six
skin and mode combinations; label v1.9. Done: the decision is **CSS only,
no helper**. The package ships no JavaScript, the keyboard contract is
documented as the consumer's (with headless recipes), and the playground
demo has a short working handler that the e2e drives. See
`docs/qa/menu-2026-11.md`.

### 0.8.0: the remaining small components (folded into 0.7.0)

Pulled from the deferred list in ADR-003, ordered by demand when the
release starts: `ui-avatar`, `ui-breadcrumb`, `ui-pagination`,
`ui-skeleton`, `ui-separator`, `ui-slider` (native `<input type=range>`),
and `ui-drawer` (evaluated first as a `ui-modal` placement).
`ui-combobox`/`ui-listbox` stay out of scope; the name `ui-listbox` stays
reserved (decision 9). If the list is too long, split it into 0.8.0 and
0.8.1. Done, and shipped in **0.7.0**: the menu and these components all
merged before the Version Packages PR was opened, so they are one release
and there is no 0.8.0.

Exit: each item passes the checklist or is explicitly dropped in this
file with a reason. Shipped: avatar, skeleton and separator (v1.12);
breadcrumb and pagination (v1.14); slider (v1.15). The drawer is a
`data-placement` on `ui-modal` (no new class, so no label step). QA notes
are in `docs/qa/small-2026-11.md`, `nav-2026-11.md`, `slider-2026-11.md` and
`drawer-2026-11.md`.

### 0.9.0: release candidate (shipped as 0.8.0)

No new vocabulary. Work is hardening and documentation.

- **Freeze review.** Walk every public surface (class names, modifier
  sets, plugin options, adapter interface, token names, CLI flags) and
  mark each one stable or remove it. Deprecations announced in 0.8 are
  resolved here.
- **Adapter contract.** Resolve the open adapter-contract items; ship a
  conformance helper (an adapter checked against the coverage matrix)
  and re-test the contract with a deliberately different third adapter.
- **Accessibility audit.** Full pass over every component in six skin
  and mode combinations; every allow-listed axe entry has a written
  reason or is removed.
- **Docs.** Getting started, vocabulary, writing adapters, the skin
  builder and migration notes are complete and checked against the code.
- **Upgrade path.** `release-smoke.sh` also installs the previous minor
  and upgrades, to catch peer-range and changeset problems.

Exit: no open issue labelled `needs decision` or `breaking`; a 0.9.x
patch line is used for any fixes found while the freeze settles.

Done, and shipped as **0.8.0** (the 0.8 component scope went out in 0.7.0,
so the candidate took the next number): the freeze review is
[stability.md](stability.md); `uniskin/conformance` (`checkAdapter`) is the
conformance helper, proven with a deliberately different third adapter in the
unit tests; `release-smoke.sh --upgrade-from` is the upgrade-path check; the
axe allow-list now fails an entry that matches nothing (two stale ones were
narrowed) and every entry has its reason; a unit test fails when the default
theme reads a hook no doc mentions; the three packages are versioned
together (`fixed` in the changeset config); the upgrade notes are
[migrating.md](migrating.md). The freeze review found one inconsistency, in
the coverage matrix (table row states are not slots), and fixed it.

### 1.0.0 (published)

Criteria, all required:

1. **Stable surface.** Everything from the 0.9.0 freeze review is
   documented as stable, with the rule that breaking it needs 2.0.
2. **Peer ranges.** Adapters declare `uniskin` as `^1.0.0` (the
   `onlyUpdatePeerDependentsWhenOutOfRange` setting stays); the Tailwind
   floor is re-confirmed by the compatibility matrix.
3. **Quality bar.** Lint, build, typecheck, unit and e2e tests, axe and
   contrast checks pass on Node 20 and 22 and on the Tailwind matrix.
4. **Docs and examples.** Every component documented with markup,
   modifiers, native equivalents and accessibility notes; the site's
   demo and builder match the published packages.
5. **Release hygiene.** The Release workflow opens the Version Packages
   PR unattended; the tag workflow creates the GitHub Release; the smoke
   test passes against the published packages.
6. **Support policy.** A short statement of supported Node and Tailwind
   versions, and of how deprecations are announced.

After 1.0.0, vocabulary additions are minor releases and fixes are
patches, per semver.

## After 1.0

### 1.2.0: spinner, popover, skeleton and kbd (published)

1.1.0 added the Bootstrap, Flowbite and Radix Themes adapters. 1.2.0 finishes
the components left in the "Deliberately deferred" list of ADR-003 and rounds
out their loading/inline companions. All four are additive minor changes;
nothing in the 1.0 surface changes. They are one release because the Version
Packages PR was merged only after all four component PRs were on `main`.

| Item | Notes |
|------|-------|
| `ui-spinner` | A CSS-only busy indicator for places where `ui-loading` on a control does not fit. Intents and sizes, `role="status"` guidance, and a static ring under reduced motion (the emitter stops the rotation). Defined in all six skins. Vocabulary v1.16. |
| `ui-popover` | A small anchored panel on the native Popover API (`popover` attribute), placed with `data-placement` like the tooltip and dropdown. It is the Escape-capable upgrade path that decision 11 promised. Defined in all six skins. Vocabulary v1.17. |
| `ui-skeleton`, `ui-skeleton-text`, `ui-skeleton-circle` | Rectangular, text-line and avatar-shaped placeholders with a muted surface, neutral border and gradient shimmer. Sizes use the existing slot (`ui-sm`, default medium, `ui-lg`); there are no intents. `--ui-skeleton-radius` joins the existing width, height and background hooks. Under reduced motion the shimmer stops and the static muted block remains. Defined in all six skins. Vocabulary v1.18. |
| `ui-kbd` | A monospace `<kbd>` key cap with a muted fill, small radius, tight padding, `nowrap` text and a slightly heavier bottom edge. Sizes use the existing slot; there are no intents, styles or states. `--ui-kbd-bg` and `--ui-kbd-radius` are the hooks. Defined in all six skins. Vocabulary v1.19. |

Exit (met): each component passed the per-component checklist from ADR-003
(axe, reduced motion, `prefix: "uk"` smoke test, screenshots at 360, 768 and
1280 px in light and dark); every adapter kept `checkAdapter` at full
coverage; the Version Packages PR was merged and 1.2.0 was published for all
six packages.

### 1.3.0: complete the CSS-only component set (published)

1.3.0 finishes the CSS-only component set. It is an additive minor release:
nothing in the stable surface changes. Component work ends here; later work
goes elsewhere. (Skeleton and kbd, once planned as 1.3.0 and 1.4.0, shipped
in 1.2.0.)

The design contract is [ADR-005](decisions/005-final-components.md). Work is
one component per PR, in this order, with vocabulary v1.20 through v1.28:

| Phase | Component group | Vocabulary |
|------:|-----------------|------------|
| 1 | `ui-link` (implemented) | v1.20 |
| 2 | `ui-file` (implemented) | v1.21 |
| 3 | `ui-button-group` (implemented) | v1.22 |
| 4 | `ui-input-group` + `ui-input-addon` (implemented) | v1.23 |
| 5 | `ui-list` + `ui-list-item` (implemented) | v1.24 |
| 6 | `ui-stat` + label/value/hint parts (implemented) | v1.25 |
| 7 | `ui-empty` + title/description/actions parts (implemented) | v1.26 |
| 8 | `ui-steps` + `ui-step` (implemented) | v1.27 |
| 9 | `ui-navbar` + layout/brand/navigation/link/action parts (implemented) | v1.28 |

Every component PR has the ADR-003 checklist, the default theme plus all five
adapters, full Bootstrap/Flowbite/Radix conformance, documentation in the
vocabulary reference and adapter guide, READMEs and counts, playground and site examples,
keyboard/axe/contrast/reduced-motion/RTL/prefix coverage, screenshots in light
and dark, one visual refinement pass, a QA note in the correct month and a
minor changeset. One PR is open at a time.

The final wrap-up PR updated the READMEs, site and this roadmap; updated
release tooling text that still named only the original three packages;
extended the release-smoke checks to the default skin and all five adapters;
and recorded a final accessibility and visual pass over the whole vocabulary.
It added no major changeset and changed no peer range.

Exit (met): all nine component groups and the wrap-up PR merged; the
Version Packages PR was merged, and 1.3.0 was published for all six
packages, tagged at `87fe468` and smoke-tested against the 1.2.0 upgrade
path.

### 1.4.0: the component wave after the "final" set (published)

1.3.0 called the CSS-only component set complete; demand said otherwise.
1.4.0 folds a series of additive PRs into one Version Packages merge,
taking the vocabulary from v1.28 to v1.41:

- disclosure and overlay surfaces: `ui-collapsible` + trigger/panel,
  `ui-hover-card`, `ui-toggle`/`ui-toggle-group`, `ui-command` and parts
  (v1.32);
- scrolling and shell pieces: `ui-scroll-area`, `ui-aspect-ratio`,
  `ui-carousel` + parts and `ui-menubar` (v1.29);
- form and shell additions: `ui-combobox` + parts, `ui-sidebar` + parts,
  `ui-input-otp`, `ui-tag` and `ui-resizable` + parts;
- data and date display: `ui-calendar`, `ui-rating`, `ui-tree`,
  `ui-timeline`, `ui-dropzone` (v1.33), `ui-time-picker` + parts, the
  `--ui-chart-*` palette with `ui-chart-legend`/`-swatch`/`-tooltip`, and
  `ui-editor`/`ui-prose`;
- `ui-info` and `ui-dark` intents plus the adapter `variants` slot;
- plugin options `primary` and `primary-foreground`, which re-colour the
  primary intent and pick a readable foreground by contrast.

Bootstrap, Flowbite and Radix Themes define every new component; shadcn
and daisyUI define them where they have a look and fall back to the
default style elsewhere. The Version Packages PR was merged and 1.4.0 was
published for all six packages, tagged `uniskin@1.4.0` at `4f75847`.

## Risks

- **Joined controls** (`ui-button-group`, `ui-input-group`) are the hardest
  CSS geometry: border collapse, focus-ring stacking, control variants and
  RTL all interact. They get the closest visual inspection.
- **Steps** depend on generated markers/connectors and a narrow new
  `data-state="completed"` hook. If owner approval does not accept that
  hook, the component stops rather than inventing a new modifier kind.
- **Navbar** is scope-sensitive: layout and look only. Any implementation
  that starts embedding responsive hiding or menu behaviour is out of scope
  and returns for a decision.
- **Release tooling** three-package remnants were release-blocking 1.3.0
  preparation work. The wrap-up resolved them: the smoke matrix and GitHub
  Release body cover all six packages.
