# Contributing to l8c-ui

Thanks for your interest in contributing. This document explains how to get set up, how we work, and what we expect from a pull request.

## Getting started

Requirements: Node.js 22 or newer and npm 11.

```bash
git clone https://github.com/Layer8ConsultingGmbH/l8c-ui.git
cd l8c-ui/shared-components
npm install
npm run build
npm test
```

The Angular CLI workspace lives in `shared-components/`; the library source is in `shared-components/projects/l8c-ui`. The components lie in folders by purpose (`actions`, `forms`, `feedback`, `notifications`, `navigation`, `data`, `display`, `brand`), and every component folder is an entry point of its own (`@l8c/ui/actions/button`). `internal` holds helpers that are not public API.

## Reporting bugs and requesting features

Open an issue on GitHub using the matching template. For bugs, include the `@l8c/ui` and Angular versions, a minimal reproduction and the expected vs. actual behaviour.

Please do **not** report security vulnerabilities in public issues. See [SECURITY.md](SECURITY.md).

## Making changes

1. Fork the repository and create a branch from `main` (`feat/â€¦`, `fix/â€¦`, `docs/â€¦`).
2. Keep pull requests focused. One change per PR is much easier to review than several unrelated ones.
3. Add or update unit tests for behaviour you change. Every component has a `*.spec.ts` next to it.
4. Run `npm run build` and `npm test` in `shared-components/` before pushing. `npm run test:coverage` runs the suite once and writes a coverage summary to the terminal plus an HTML report to `shared-components/coverage/l8c-ui/index.html`.
5. Update `CHANGELOG.md` under **Unreleased** when the change is user-visible.
6. Open the pull request against `main` and fill in the template.

Besides lint, tests and the dependency scan, three checks guard every pull request, and all three must pass before it can be merged:

- **CI - Lint Workflows** (zizmor) checks the files under `.github/workflows/`. Pin every action to a full commit SHA and pass values into a `run` block through `env`, never as a `${{ … }}` expression.
- **CI - Secret Scan** (gitleaks) scans the full git history. Use only invented credentials in tests and examples. A false positive goes into `.gitleaks.toml` with a comment that explains it.
- **CI - SAST Scan** (semgrep, rule set `p/ci`) analyses the code and the workflows. Fix a finding; suppress it at the line only with a comment that says why it does not apply.

For larger changes or new components, open an issue first so we can agree on the API before you invest time.

## Coding conventions

- **Standalone components only.** No NgModules.
- **Signals API.** Use `input()`, `output()`, `model()` and `computed()` rather than decorators.
- **Selector prefix** is `l8c-`. Component files follow the Angular CLI layout (`name/name.component.{ts,html,scss,spec.ts}`).
- **Input validation.** Every `input()` gets a transform from `internal/input-validation.ts` (`numberInput`, `booleanInput`, `stringInput`, `oneOf`, `arrayInput`, `cssLengthInput`, `isoDateInput` and their `optional*` variants). The transform coerces what a template may hand in (numeric strings, the bare attribute for booleans), clamps numbers to a sensible range and falls back to the default for anything invalid, with a `console.warn` in dev mode. Components never throw on bad input. Type the write side explicitly (`input<number, NumberInput>(…)`) so template type checking stays strict. Each spec has an `input validation` block that covers the fallback and the warning. Components below `internal` are the exception: only the library itself fills their inputs, with values that are already validated, so they need neither the transform nor the block.
- **Public API.** Anything consumers should import must be exported from the `public-api.ts` of its component folder; the `public-api.ts` of the library folder re-exports every component, so the symbol is also available from `@l8c/ui`. Export supporting types with `export type`.
- **Entry points.** A component folder with an `ng-package.json` and a `public-api.ts` is an entry point; the group folder above it is not. A new component gets both files in its folder and one `export * from '@l8c/ui/<group>/<component>'` line in the `public-api.ts` of the library folder. Inside a component folder, import with relative paths. From another component, import through its package name (`@l8c/ui/display/icon`, `@l8c/ui/internal`), never with a relative path. Code that several components share and that is not public lies in `internal` as an entry point of its own (`@l8c/ui/internal/picker`). SCSS mixins that several components share lie in `styles/`, which is no entry point (`@use '../../styles/picker'`). `npm run lint:imports` fails on a relative path into another entry point, in TypeScript and in SCSS; CI runs it. The build fails on a circular dependency.
- **Names.** A dot suffix says what kind of file it is, a hyphen belongs to the name:
  - Angular parts: `<name>.component.ts`, `.directive.ts`, `.pipe.ts`, `.service.ts`, with `.html`, `.scss` and `.spec.ts` beside them.
  - Types: `<name>.model.ts`. The exported types and interfaces of a component lie there, with the value lists they are derived from (`BUTTON_SIZES`), not in the component file.
  - Functions and constants: `<short name of what they belong to>-<topic>.ts`, without a kind suffix (`timeline-bars.ts`, `duration-format.ts`, `picker-calendar.ts`). The prefix makes every file name unique in the library.
  - Shared SCSS mixins: `styles/_<topic>.scss`. A stylesheet that several components of one folder share has no `.component` in its name (`option-grid.scss`).
  - The entry file is always `public-api.ts`, directly in its folder; the one of `@l8c/ui` lies in the library folder.
  - Folders are kebab-case and named after the component or the topic; no `shared`, `common` or `utils`.
  - Groups: `actions` trigger something, `forms` take a value, `feedback` answers the user, `notifications`, `navigation`, `data` shows records (table, timeline), `display` shows content without data logic (card, carousel, icon), `brand`.
- **Styling.** Use CSS custom properties with a fallback (`var(--primary, #2a7ab8)`) so components work without a theme and pick up the host application's tokens when present. Avoid global styles.
- **Formatting.** Prettier is configured in `shared-components/package.json` (single quotes, 100 columns). Run `npx prettier --write "projects/**/*.{ts,html,scss}"` in `shared-components/` before committing; CI rejects unformatted code.
- **Comments.** Less is more: name variables, methods and tests so that they need no comment, and rename instead of commenting. Every component, directive, service and pipe gets one short comment in its TypeScript file that says what it does (at most four lines); keyboard tables and examples belong in the README. SCSS comments may describe the look. Templates get no comments. There are no comments on private or protected members, no section dividers and no comment that repeats a name. Two exceptions: a public input, output or exported function gets one line of JSDoc where name and type do not say it (format, unit, default, behaviour for an empty value), because consumers see it as a tooltip; and the reason for a workaround that the code alone does not explain (browser, jsdom or framework behaviour) may take one line.
- **Accessibility.** Interactive components need keyboard support and appropriate ARIA attributes.
- **No new runtime dependencies** without discussion. The library intentionally depends only on Angular.

## Tests

Every component, directive, service, pipe and file of pure functions has a `*.spec.ts` next to it. Vitest runs them with globals, so `describe`, `it` and `vi` need no import.

- **Tables for tests of the same shape.** Tests with the same steps and other values become one `it.each` with a name per row. A case that needs a field of its own stays a single test, and so does a test with its own sequence of events (focus, tooltip, overlay, observer).
- **Setup once.** Repeated setup becomes a helper or a builder in the spec.
- **Input validation.** The `input validation` block of a component checks that its inputs are wired to their transform (the fallback and the warning, one case per input) and what the component validates itself. What `internal/input-validation.spec.ts` covers is not tested again.
- **Warnings and cleanup.** The `console.warn` spy comes from `spyOnConsoleWarn()` in `testing/console-warn.ts`, called once in the `describe`. Fake timers, spies and patched globals are restored in `afterEach`, not with `try`/`finally`.
- **No case twice.** Tests that check the same case merge; a case that another spec of the library covers is not repeated.
- **Pure functions in their own spec.** A pure function is tested directly, not through a component. Logic that is only testable through the DOM moves into a pure function first.
- **No comments.** The test name says what is checked. The reason for a workaround (jsdom or browser quirk) may take one line.

## Commit messages

Use short, imperative subjects (`add tone input to button`, `fix table sort on nullable columns`). Reference issues where applicable (`fixes #12`).

## Releasing (maintainers)

1. Bump `version` in `shared-components/projects/l8c-ui/package.json` following [Semantic Versioning](https://semver.org/).
2. Move the **Unreleased** entries in `CHANGELOG.md` under the new version and date.
3. Merge the pull request into `main`.
4. Open the summary of the publish run and the staged version on npmjs.com. Compare the SHASUM npm shows for the staged version with the SHASUM in the summary. They must be equal, character for character.
5. Only then approve the staged version on npmjs.com or with `npm stage approve <stage-id>` (2FA required). If the two values differ, or the publish run failed after staging, reject the staged version and do not approve it.
6. Start the workflow **CD - Verify npm Package** by hand, or wait for its daily run, and check that it is green.

The publish workflow (`.github/workflows/cd-publish-npm.yml`) detects the new version, builds and tests the library, packs the tarball once and records its checksums, stages exactly this file on npm and creates the `vX.Y.Z` tag and the GitHub release with the tarball and its checksum file. It fails without tag and release when the checksums npm prints while staging differ from the recorded ones. The version only becomes installable after step 5.

The release run cannot download the staged package again, so the comparison in step 4 is the check before the approval. After it, the verify workflow (`.github/workflows/cd-verify-npm.yml`) proves that the version on npm is the tarball of the release: same digest, and a provenance attestation that names this repository, the publish workflow and the commit of the tag. A red run means the package on npm is not what the pipeline built; treat it as a security incident. [SECURITY.md](SECURITY.md) has the commands to repeat the check.

## License

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).