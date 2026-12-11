# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.x | Yes |
| < 1.0 | No |

Security fixes are released as patch versions of the latest minor release.

## Reporting a vulnerability

Please do **not** open a public GitHub issue for security vulnerabilities.

Report them privately via [GitHub Security Advisories](https://github.com/Layer8ConsultingGmbH/l8c-ui/security/advisories/new).

Please include:

- a description of the issue and its impact,
- the affected `@l8c/ui` version(s),
- steps or a minimal example to reproduce it.

## Verifying a release

Every release is built once by the [publish workflow](.github/workflows/cd-publish-npm.yml). The GitHub release `v<version>` carries that tarball (`l8c-ui-<version>.tgz`) and a checksum file (`l8c-ui-<version>.checksums.txt`) with its `integrity` (SHA-512, the format of `dist.integrity` on npm) and its `shasum` (SHA-1). Releases up to 2.0.0 have no such assets and cannot be verified this way.

Compare the installed version with the release. The three values must be equal:

```bash
VERSION=$(node -p "require('@l8c/ui/package.json').version")

# what your lockfile pinned and npm checked at install time
node -p "require('./package-lock.json').packages['node_modules/@l8c/ui'].integrity"

# what npm serves
npm view @l8c/ui@$VERSION dist.integrity

# what the pipeline built
gh release download v$VERSION --repo Layer8ConsultingGmbH/l8c-ui \
  --pattern "l8c-ui-$VERSION.checksums.txt" --output -
```

Check the provenance of the installed packages, which npm verifies against the public transparency log:

```bash
npm audit signatures
```

The full check, digest and provenance (repository, publish workflow and commit of the tag `v<version>`), is a script in this repository. It reads public data only and needs npm, openssl and a logged-in [GitHub CLI](https://cli.github.com):

```bash
git clone https://github.com/Layer8ConsultingGmbH/l8c-ui.git
bash l8c-ui/scripts/verify-published-version.sh <version>
```

The workflow [CD - Verify npm Package](.github/workflows/cd-verify-npm.yml) runs the same script every day for the latest release. If a check fails for you, report it as described above.

## Scope

`@l8c/ui` is a client-side component library. Issues that are typically in scope include cross-site scripting through component inputs, unsafe handling of user-supplied HTML, and dependency vulnerabilities in the published package. Issues in applications that merely consume the library are out of scope unless caused by the library itself.
