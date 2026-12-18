#!/bin/sh
# Owner's release step, run after the "Version Packages" PR is merged.
#
#   scripts/release.sh             checks only; changes nothing
#   scripts/release.sh --publish   checks, then publishes to npm (asks for the
#                                  2FA code), tags and smoke-tests
set -eu

cd "$(dirname "$0")/.."
PACKAGES="uniskin shadcn daisyui bootstrap flowbite radix" # core first

PUBLISH=0
case "${1:-}" in
  "") ;;
  --publish) PUBLISH=1 ;;
  *) echo "usage: scripts/release.sh [--publish]" >&2; exit 2 ;;
esac

FAILED=0
fail() { echo "FAIL  $1"; FAILED=1; }
ok() { echo "ok    $1"; }
dir_of() { [ "$1" = uniskin ] && echo packages/uniskin || echo "packages/adapter-$1"; }
name_of() { [ "$1" = uniskin ] && echo uniskin || echo "@uniskin/$1"; }
version_of() { node -p "require('./$(dir_of "$1")/package.json').version"; }

VERSION=$(version_of uniskin)
echo "Release $VERSION"

[ "$(git rev-parse --abbrev-ref HEAD)" = main ] && ok "on main" || fail "not on main"
[ -z "$(git status --porcelain)" ] && ok "working tree clean" || fail "uncommitted changes"
git fetch -q origin main
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] && ok "matches origin/main" || fail "differs from origin/main"

PENDING=$(find .changeset -name '*.md' ! -name README.md)
[ -z "$PENDING" ] && ok "no pending changesets" || fail "pending changesets: merge the Version Packages PR first"

grep -qx "## $VERSION" packages/uniskin/CHANGELOG.md && ok "changelog entry" || fail "no changelog entry for $VERSION"
git rev-parse -q --verify "refs/tags/uniskin@$VERSION" >/dev/null && fail "tag uniskin@$VERSION exists" || ok "tag is free"

for p in $PACKAGES; do
  [ "$(version_of "$p")" = "$VERSION" ] || fail "$(name_of "$p") is $(version_of "$p"), not $VERSION"
  # npm refuses to run inside this repository (devEngines), so ask from outside
  if [ -n "$(cd /tmp && npm view "$(name_of "$p")@$VERSION" version 2>/dev/null)" ]; then
    fail "$(name_of "$p")@$VERSION is already on npm"
  fi
done

[ "$FAILED" = 0 ] || { echo "Not ready to release."; exit 1; }

if [ "$PUBLISH" = 0 ]; then
  echo "Ready. Run with --publish to release $VERSION."
  exit 0
fi

(cd /tmp && npm whoami >/dev/null) || { echo "Not logged in to npm." >&2; exit 1; }
pnpm install --frozen-lockfile
pnpm lint
pnpm -r build
pnpm -r test
# Provenance attestations require a CI/OIDC environment (npm trusted
# publishing); local publishes still depend on the owner account's 2FA.
PROVENANCE=""
[ "${GITHUB_ACTIONS:-}" = "true" ] && PROVENANCE="--provenance"
for p in $PACKAGES; do
  pnpm --filter "$(name_of "$p")" publish $PROVENANCE
done
git tag "uniskin@$VERSION"
git push origin "uniskin@$VERSION"
scripts/release-smoke.sh "$VERSION"
echo "Released $VERSION. Deploy the site next (docs/releasing.md)."
