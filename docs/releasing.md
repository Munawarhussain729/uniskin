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

## The manual sequence (owner)

1. **Review the "Version Packages" PR.** Check the bumped versions and
   changelogs. To change a bump, push a commit editing the pending
   `.changeset/*.md` files; the action regenerates the PR on the next
   push to `main`.
2. **Merge the PR.** Squash or merge normally.
3. **Publish locally with 2FA.** Publishing happens from the owner's
   machine, in dependency order — `uniskin` first, because every adapter
   declares `uniskin` as a peer dependency:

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
4. **Tag the release** — `git tag uniskin@x.y.z && git push --tags`.
   Changesets does not create tags, so this is manual. Pushing the tag
   triggers `.github/workflows/github-release.yml`, which creates the
   GitHub Release from that version's `packages/uniskin/CHANGELOG.md`
   entry (it fails if there is none). It never publishes to npm. The
   workflow's release body currently names only `uniskin`, `@uniskin/shadcn`
   and `@uniskin/daisyui`; updating that text to all six packages is
   release-preparation work for 1.3.0.
5. **Smoke-test the published packages** with
   `scripts/release-smoke.sh <version>` — see
   [smoke-test.md](smoke-test.md). The release gate is the default skin
   plus all five adapter skins: shadcn, daisyUI, Bootstrap, Flowbite and
   Radix Themes. The script currently loops only `default`, `shadcn` and
   `daisyui`; extending it to the other three adapters is release-blocking
   release-preparation work for 1.3.0. Until then, a release using the
   current script must be supplemented with equivalent checks for the
   missing adapters.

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
