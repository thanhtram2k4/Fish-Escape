# Claude Code Project Contract

## Mandatory read order

README.md -> docs/GAME_DESIGN.md -> docs/ARCHITECTURE.md ->
docs/PHASE_PLAN.md -> current phase prompt -> relevant code/tests.

## Hard constraints

- Phaser 3, TypeScript, Vite, 2D, desktop Web first.
- Static frontend only — no backend, server, or database.
- No backend, accounts, multiplayer, analytics, ads, IAP, cloud save, or paid services in MVP.
- No dependency install without human approval (approved list in PHASE_PLAN.md).
- Keep pure maze/path logic testable outside Phaser (plain TypeScript, no Phaser imports).
- Loss animations remain playful and non-graphic.
- No Pac-Man visual or audio references.

## Gameplay invariants

- Cat delay defaults to exactly 10 seconds.
- Movement is allowed only through reciprocal maze openings.
- Rotation commits connectivity changes only when animation finishes.
- Occupied tiles cannot rotate.
- Rotation invalidates the cat path.
- Every run has exactly one water, one soda, and one pan outcome.
- Outcomes shuffle each run.
- A run resolves once.
- Restart resets timers, actors, rotations, endings, UI, and listeners.

## Phase-based workflow

1. Inspect and state scope.
2. List files expected to change and systems not changing.
3. Implement only the current phase.
4. Run quality gates: `npm run quality`.
5. Add/run unit tests (Vitest) and browser tests (Playwright).
6. Test manually in browser.
7. Show `git diff --stat` and `git diff --name-only`.
8. Run the phase gate.
9. Stop for human approval.

## Quality gates

- `npm run format:check` — Prettier
- `npm run lint` — ESLint
- `npm run typecheck` — tsc --noEmit
- `npm run test` — Vitest unit tests
- `npm run build` — production build
- `npm run test:browser` — Playwright smoke tests (after build)

## Human approval required before

- Starting the next phase
- Adding unapproved dependencies
- Paid or cloud services
- Production deployment (`vercel --prod`)
- Destructive Git operations (push, force push, reset --hard, clean -fd)
- Asset replacement
- DNS or domain changes
- Merging branches
- Requesting or storing secrets

## Command guard

A command guard script (`scripts/command-guard.js`) blocks dangerous commands.
It is configured via `.claude/settings.json` hooks.

Blocked commands:

- `vercel --prod`, `vercel deploy --prod`
- `git push`, `git push --force`
- `git reset --hard`, `git clean -fd`, `git clean -fdx`
- `git checkout -- .`, `git restore .`
- `rm -rf` on project root
- Commands that print secrets

Allowed commands:

- `npm install` (approved deps only), `npm run dev/build/lint/typecheck/test`
- `npx playwright test`
- `vercel --version`, `vercel dev`
- Non-production preview deployment (when phase-approved)

## Asset and copyright rules

- No Pac-Man maze layouts, silhouettes, pellets, ghosts, sounds, typography, UI, colors, or level layouts.
- Track all asset licenses in `docs/ASSET_LICENSES.md`.
- Original art only or properly licensed assets.

## Test instrumentation

- Test instrumentation is opt-in via Vite `e2e` mode (`--mode e2e`).
- `npm run build` (production) must never expose TestBridge, advanceTime, or any mutation helper.
- `npm run build:e2e` includes test bridge for Playwright.
- Do not add test bridge code without gating on `__ENABLE_TEST_BRIDGE__`.
- Do not accept browser test flakiness solved only by increasing retries.
- All browser tests must pass with `--retries=0` consistently.
- Use `pressEscape` helper (key hold pattern) for reliable Escape detection.

## Stop conditions

- Phase scope exceeded
- Unapproved dependency needed
- Paid service required
- Secret or credential needed
- Production deployment requested
- Destructive Git operation requested
