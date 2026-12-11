#!/usr/bin/env bash
# Prints the checksums of a package tarball the way npm names them:
# integrity (sha512-<base64>, dist.integrity) and shasum (SHA-1, dist.shasum).
# Usage: scripts/tarball-checksums.sh <file>.tgz
set -euo pipefail

TARBALL="${1:-}"
if [ ! -f "$TARBALL" ]; then
  echo "usage: $0 <file>.tgz" >&2
  exit 2
fi

echo "integrity=sha512-$(openssl dgst -sha512 -binary "$TARBALL" | openssl base64 -A)"
echo "shasum=$(openssl dgst -sha1 -r "$TARBALL" | cut -d ' ' -f 1)"
