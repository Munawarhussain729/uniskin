# Releasing

Releases are two phases: an automated **Version Packages** PR, then a
**manual** publish by the owner. Nothing publishes to npm from CI — there
is no npm token in the workflows and no `publish` step.

## What the automation does

`.github/workflows/release.yml` runs `changesets/action` in version-PR
mode on every push to `main`:

- If pending changesets exist, it runs `pnpm changeset version` — bumps
  versions, rewrites changelogs, applies internal `workspace:^` bumps
  (`updateInternalDependencies: "patch"` in `.changeset/config.json`) —
  and opens or updates a PR titled **"Version Packages"**.
- If nothing is pending, the PR closes itself / stays absent.

Feature PRs should include a changeset (`pnpm changeset`) when they
change published behaviour.

A PR opened by the workflow's `GITHUB_TOKEN` does not trigger CI, because
GitHub suppresses recursive workflow events from that token. If checks must
run on the generated branch, open the Version Packages PR by hand instead;
that manual open event does trigger CI.

## Allowing the Version Packages PR

The workflow can only open that PR if **Settings → Actions → General →
"Allow GitHub Actions to create and approve pull requests"** is on. With it
off, the run fails after pushing `changeset-release/main`; open the PR from
that branch by hand.

## The short way (owner)

After merging the Version Packages PR:

```sh
git checkout main && git pull
scripts/release.sh            # checks only
scripts/release.sh --publish  # publish, tag and smoke-test
```

It stops before publishing if the tree is not a clean, current `main`, a
changeset is pending, versions differ, or the version is already on npm.
If a publish fails partway, finish the remaining packages with the manual
steps below. The site deploy stays manual (step 6).

## The manual sequence (owner)

1. **Review the "Version Packages" PR.** Check the bumped versions and
   changelogs. To change a bump, push a commit editing the pending
   `.changeset/*.md` files; the action regenerates the PR on the next
   push to `main`.
2. **Merge the PR.** Squash or merge normally.
3. **Check npm authentication, then publish locally with 2FA.** npm
   commands must run outside this repository because `devEngines` requires
   pnpm; run the login check from another directory. An expired login
   otherwise surfaces later as a misleading `E404` on the publish `PUT`:

   ```sh
   cd /tmp && npm whoami
   ```

   Publishing happens from the owner's machine, in dependency order —
   `uniskin` first, because every adapter declares `uniskin` as a peer
   dependency:

   ```sh
   git checkout main && git pull
   pnpm install --frozen-lockfile
   pnpm lint && pnpm -r build && pnpm -r test

   pnpm --filter uniskin publish           # 1st — core plugin
   pnpm --filter @uniskin/shadcn publish   # then the five adapters
   pnpm --filter @uniskin/daisyui publish
   pnpm --filter @uniskin/bootstrap publish
   pnpm --filter @uniskin/flowbite publish
   pnpm --filter @uniskin/radix publish
   ```

   Each `pnpm publish` prompts for the npm OTP. `pnpm -r publish` also
   works — it publishes workspace packages in topological order — but
   doing them one at a time makes the order and the OTP prompts explicit.
   The order among the five adapters does not matter; none depends on
   another adapter.

   `scripts/release.sh` adds `--provenance` automatically when it runs
   under GitHub Actions; local publishes skip it because attestations
   need OIDC. To make published tarballs carry provenance, enable
   **trusted publishing** for each package on npmjs.com (package
   settings → trusted publisher → this repo) and run the release from a
   workflow with `id-token: write` — until then the owner's account 2FA
   remains the publish control.
4. **Tag the release** — `git tag uniskin@x.y.z &&
   git push origin uniskin@x.y.z`. Push only the release tag, not
   `git push --tags`. Changesets does not create tags, so this is manual.
   Pushing the tag triggers `.github/workflows/github-release.yml`, which
   creates the GitHub Release from that version's
   `packages/uniskin/CHANGELOG.md` entry (it fails if there is none). It
   never publishes to npm.
5. **Smoke-test the published packages** with
   `scripts/release-smoke.sh <version>` — see
   [smoke-test.md](smoke-test.md). The release gate is the default skin
   plus all five adapter skins: shadcn, daisyUI, Bootstrap, Flowbite and
   Radix Themes.
6. **Deploy the site.** The Vercel project is `uniskin`
   (uniskin-css.vercel.app). It is not connected to this repository —
   Vercel does not build the site from `main`; deployments are manual
   pushes of the prebuilt `apps/site/dist`. Build the whole workspace
   first: the site compiles its CSS from the packages' `dist` output, so
   `pnpm --filter site build` alone can pick up stale adapter CSS:

   ```sh
   pnpm build
   VERCEL_ORG_ID=<org-id> VERCEL_PROJECT_ID=<project-id> \
     vercel deploy apps/site/dist --prod
   ```

   `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` must be set in the environment:
   the build recreates `apps/site/dist`, so there is no `vercel link`
   metadata inside it to resolve the project from.

## Versions move together

`.changeset/config.json` lists all six publishable packages under `fixed`:

- `uniskin`
- `@uniskin/shadcn`
- `@uniskin/daisyui`
- `@uniskin/bootstrap`
- `@uniskin/flowbite`
- `@uniskin/radix`

A changeset for any one of them versions all six to the same number. That
keeps `scripts/release-smoke.sh <version>` (which installs the same version
of each) meaningful, and means a release is one number, not six.

## Dependency order

```
uniskin ──┬─> @uniskin/shadcn    ──> (peer) uniskin
          ├─> @uniskin/daisyui   ──> (peer) uniskin, (optional peer) daisyui
          ├─> @uniskin/bootstrap ──> (peer) uniskin
          ├─> @uniskin/flowbite  ──> (peer) uniskin
          └─> @uniskin/radix     ──> (peer) uniskin
```

`uniskin` must reach the registry **before** the adapters so their
`"uniskin": "workspace:^"` peer ranges resolve against a published
version. Publishing an adapter first would succeed on npm's side (peers
aren't validated at publish time) but would leave a window where installing
it resolves an older — or no — compatible uniskin.
