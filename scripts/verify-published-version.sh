#!/usr/bin/env bash
# Proves that a version of @l8c/ui on npm is the tarball the publish workflow
# built: its digest equals the checksum in the GitHub release of the version,
# and its provenance names this repository, the publish workflow and the
# commit of the release tag.
# Usage: scripts/verify-published-version.sh [version]   default: latest release
# Requires npm, node, openssl and a logged-in gh. Reads public data only.
set -euo pipefail

PACKAGE="@l8c/ui"
REPOSITORY="Layer8ConsultingGmbH/l8c-ui"
PUBLISH_WORKFLOW="$REPOSITORY/.github/workflows/cd-publish-npm.yml"
PROVENANCE_TYPE="https://slsa.dev/provenance/v1"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

report() {
  echo "$1"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    echo "$1" >> "$GITHUB_STEP_SUMMARY"
  fi
}

fail() {
  report "FAILED $PACKAGE@$VERSION, check \"$1\": $2"
  exit 1
}

VERSION="${1:-}"
if [ -z "$VERSION" ]; then
  TAG=$(gh release view --repo "$REPOSITORY" --json tagName --jq .tagName) || {
    echo "No release found in $REPOSITORY." >&2
    exit 1
  }
  VERSION="${TAG#v}"
fi
if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]]; then
  echo "Not a version: $VERSION" >&2
  exit 2
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
TARBALL="l8c-ui-$VERSION.tgz"
CHECKSUMS="l8c-ui-$VERSION.checksums.txt"

if ! NPM_INTEGRITY=$(npm view "$PACKAGE@$VERSION" dist.integrity 2> "$WORK/npm-view.log"); then
  if grep -q E404 "$WORK/npm-view.log"; then
    report "$PACKAGE@$VERSION is not published yet, nothing to verify."
    exit 0
  fi
  cat "$WORK/npm-view.log" >&2
  fail "registry lookup" "npm view failed"
fi

ASSETS=$(gh release view "v$VERSION" --repo "$REPOSITORY" --json assets --jq '.assets[].name' 2> /dev/null) ||
  fail "release" "release v$VERSION does not exist"
for ASSET in "$TARBALL" "$CHECKSUMS"; do
  grep -qxF "$ASSET" <<< "$ASSETS" || fail "release" "release v$VERSION has no asset $ASSET"
done
gh release download "v$VERSION" --repo "$REPOSITORY" --dir "$WORK" \
  --pattern "$TARBALL" --pattern "$CHECKSUMS"

bash "$SCRIPT_DIR/tarball-checksums.sh" "$WORK/$TARBALL" > "$WORK/computed.txt"
diff "$WORK/computed.txt" "$WORK/$CHECKSUMS" > /dev/null ||
  fail "release" "the tarball of release v$VERSION does not match its checksum file"

RELEASE_INTEGRITY=$(sed -n 's/^integrity=//p' "$WORK/$CHECKSUMS")
if [ "$NPM_INTEGRITY" != "$RELEASE_INTEGRITY" ]; then
  fail "digest" "npm has $NPM_INTEGRITY, release v$VERSION has $RELEASE_INTEGRITY"
fi

ATTESTATIONS_URL=$(npm view "$PACKAGE@$VERSION" dist.attestations.url)
if [ -z "$ATTESTATIONS_URL" ]; then
  fail "provenance" "the version has no provenance attestation on npm"
fi
node -e '
  const [url, predicateType, file] = process.argv.slice(1);
  fetch(url)
    .then((response) => response.json())
    .then((body) => {
      const provenance = body.attestations.find((a) => a.predicateType === predicateType);
      require("node:fs").writeFileSync(file, JSON.stringify(provenance.bundle));
    })
    .catch(() => process.exit(1));
' "$ATTESTATIONS_URL" "$PROVENANCE_TYPE" "$WORK/provenance.sigstore.json" ||
  fail "provenance" "no provenance attestation could be read from $ATTESTATIONS_URL"

TAG_COMMIT=$(gh api "repos/$REPOSITORY/commits/refs/tags/v$VERSION" --jq .sha 2> /dev/null) ||
  fail "provenance" "tag v$VERSION does not exist"
gh attestation verify "$WORK/$TARBALL" \
  --digest-alg sha512 \
  --bundle "$WORK/provenance.sigstore.json" \
  --predicate-type "$PROVENANCE_TYPE" \
  --repo "$REPOSITORY" \
  --signer-workflow "$PUBLISH_WORKFLOW" \
  --source-digest "$TAG_COMMIT" ||
  fail "provenance" "the attestation does not name $REPOSITORY, the publish workflow and commit $TAG_COMMIT of tag v$VERSION"

report "OK $PACKAGE@$VERSION: npm serves the tarball of release v$VERSION ($NPM_INTEGRITY), built by the publish workflow from commit $TAG_COMMIT."
