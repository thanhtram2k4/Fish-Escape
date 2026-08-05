# Quality Gates Skill

## When to Use
Before closing any phase or submitting work for review.

## Gates (run in order)

1. `npm run format:check` — Prettier formatting check.
2. `npm run lint` — ESLint.
3. `npm run typecheck` — TypeScript type checking.
4. `npm run test` — Vitest unit tests.
5. `npm run build` — Production build.
6. `npm run test:browser` — Playwright browser smoke tests.

## Shortcut
`npm run quality` runs gates 1-5. Run browser tests separately after build.

## On Failure
1. Read the error output carefully.
2. Fix the issue if it is within current phase scope.
3. Re-run the failing gate.
4. If the issue is outside scope, document it as a known issue.
5. Do NOT skip gates or suppress errors.

## Evidence
Record all gate results (pass/fail with output) in the phase closure document.
