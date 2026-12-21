# 006 — After the component program: adoption, maintenance or release automation

Status: accepted (Option B — Maintenance) on 2026-12-09 — Options A and C
remain queued after Option B. The owner rejected automatic site deployment in
any form; site deploys stay manual (see [docs/releasing.md](../releasing.md)
step 6).
Date: 2026-12-04

1.3.0 is published and the vocabulary is complete at v1.28. Component work
is done; nothing here adds classes, tokens or runtime JS. This document
compares the three candidate directions for what comes next and recommends
one. Implementation waits for owner approval.

## Option A — Adoption

Make the finished vocabulary easier to actually use.

- Framework examples: the same markup in React, Vue, Svelte and plain HTML,
  showing where the `ui-*` classes sit and where the consumer's JS attaches.
- Docs search: client-side index over `docs/vocabulary.md` and the site.
- Copy-paste recipes: complete, accessible snippets (settings page, invoice
  list, empty state, navbar) ready to drop into a project.

**Effort: medium–high.** Several frameworks × recipes, plus a small search
index; content rots and needs upkeep.
**Benefit: high.** A complete vocabulary nobody can find or paste earns no
users; this is the only option that directly grows usage.
**Risk: medium.** Recipe drift — examples age against the vocabulary;
search scope creeps (docs site vs README vs app). Mitigated by generating
recipes from the same `docs/vocabulary.md` source the site already parses,
so one source keeps them in sync.

## Option B — Maintenance

Keep what exists healthy.

- Browser coverage in CI: the e2e configs define no Playwright `projects`,
  so every browser test runs Chromium only. The post-1.3.0 live audit
  found a header overflow that only WebKit rendered — invisible to CI
  today. Adding Firefox/WebKit legs to `apps/site` and `apps/playground`
  e2e catches engine-specific layout bugs before release.
- Repo size: `docs/qa/` holds ~47 MB across 836 files (770 PNG, 36 JPG,
  29 notes), permanently in git history; each component pass added
  ~2.5–3.4 MB and the final whole-vocabulary pass alone is 12 MB.
  Options: stop committing screenshots (keep CI artifacts instead),
  compress or strip old QA dirs, or move the archive to a release
  attachment.

**Effort: low–medium.** A CI matrix line plus one housekeeping decision.
**Benefit: medium.** Doesn't add users, but prevents regressions and keeps
clone/install cost sane — both compound over every future release.
**Risk: low.** No public surface changes; the only judgement call is how
much QA history to keep in-tree.

## Option C — Release automation

Reduce the friction observed during 1.3.0.

- The `GITHUB_TOKEN`-created Version Packages PR does not trigger CI; the
  repo setting must allow Actions to open PRs, and the manual fallback
  (open the branch's PR by hand) is undocumented friction. Could add a
  workflow that opens the PR with a PAT, or a check-listing job.
- Publish order, tag push and smoke test are fully manual; could become a
  single `release:publish` script with guardrails.

**Effort: medium.** Workflow and scripting work, plus PAT/permission setup.
**Benefit: medium.** Releases are infrequent; saves hours per release and
removes a silent no-CI foot-gun.
**Risk: medium.** A PAT in CI widens the token's blast radius; automation
that can push tags or publish must be designed conservatively.

## Recommendation

**Option B — maintenance first.**

1. It is the only option whose absence already produced real defects: the
   WebKit-only header overflow found in the post-release audit would have
   been caught by a CI browser matrix.
2. It is cheap and finishes quickly, unlike adoption work which is
   open-ended.
3. Everything else benefits: adoption content (Option A) will be
   screenshot- and recipe-driven — exactly what a browser matrix and a sane
   `docs/qa/` policy protect.

Suggested order: B (browser CI matrix + QA-archive policy), then A
(recipes generated from `docs/vocabulary.md`), then C once the next release
is being planned so its GITHUB_TOKEN workaround is designed, not patched.

## Decision

Approved **Option B — Maintenance** on 2026-12-09, split into two focused PRs:

1. **CI browser matrix** (done): `chromium`, `firefox` and `webkit`
   Playwright projects in `apps/site` and `apps/playground`; Chromium runs in
   the main `test` job and a `browser-matrix` job covers Firefox and WebKit —
   more coverage than the ADR planned.
2. **QA screenshot policy** (next PR): stop committing new screenshots to
   `docs/qa/` and `docs/site-qa/`, keep existing historical notes and images
   in-tree without rewriting git history, and attach new visual-QA captures to
   PRs or CI artifacts instead.

Options A (adoption) and C (release automation) remain queued after Option B.
Automatic site deployment remains rejected.
