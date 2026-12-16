# AGENTS.md

Guidelines for AI coding agents working in `l8c-ui`, the Angular component library published as `@l8c/ui`. The Angular CLI workspace lives in `shared-components/`, the library source in `shared-components/projects/l8c-ui`. Setup, workflow and the coding conventions live in [CONTRIBUTING.md](CONTRIBUTING.md); follow them and do not repeat them here.

## Git & Commit Behaviour

- Always use the current branch.
- Never commit or push on your own.
- Suggest commit messages.

## Issues and pull requests

- No AI attribution: commits, pull request texts, comments, code and docs carry no co-author trailer naming an AI tool, no "Generated with" line, no link to an agent session and no note that an AI tool wrote or helped with them. Remove such lines when a tool adds them.
- A pull request names the issues it completes with `Closes owner/repo#n` and the issues it only advances with `Part of owner/repo#n`.
- A merged pull request does not by itself finish an issue. Before closing an issue, read its comments and its acceptance criteria; it stays open while its owner documents open points.
- Do not close, edit or move issues and pull requests of other people; write a comment instead.

## Library rules

- The library stays generic: a styling decision that belongs to one product goes into that application, not into a component.
- Component APIs follow the Layer8 Design System: keep its input names and scope, and do not replace them with a more generic variant.
- Do not write vendor-prefixed properties (`-moz-appearance`, `-webkit-appearance`, `-ms-`); prefixed pseudo-elements are fine.
- Update `CHANGELOG.md` under **Unreleased** and the component section in [README.md](README.md) when a change is visible to consumers.

## Tests

- Every component has a `*.spec.ts` next to it; add or update it with every change in behaviour.
- Run `npm run build` and `npm run test:ci` in `shared-components/` before you report a change as done.

## Logs, messages, comments

- Use always English in code, logs, messages and comments.
- Do not use symbols in logs, messages, code and comments.
- Less is more: name variables, methods and tests so that they need no comment; rename instead of commenting.
- Give each component one short comment in its TypeScript file that says what it does.
- A public input or output gets one line of JSDoc where name and type do not say it (format, unit, default, behaviour for an empty value); consumers see it as a tooltip.
- SCSS comments may describe the look.
- No comments in templates.
- No comments on private members, no section dividers, no comment that repeats a name.
- A reason for a workaround that the code alone does not explain (browser or jsdom quirk) may take one line.
- Tests follow the same rules: the test name says what is checked, no comment that labels a step (arrange, act, assert) or repeats an assertion.
