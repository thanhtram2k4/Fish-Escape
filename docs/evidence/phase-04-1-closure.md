# Phase 04.1 Stabilization Closure Evidence

## Baseline Commit

`98ee762` (Phase 04 closure)

## Stabilization Branch

`phase/04-1-stabilization`

## Root Causes Found

### 1. TestBridge Production Safety

**Problem:** `advanceTime` mutation helper was available in all builds including production.
**Root cause:** No build-time gating mechanism existed.
**Fix:** Added `__STRIP_TEST_HOOKS__` Vite define flag, gated on `STRIP_TEST_HOOKS` env var. Default builds include helpers (needed for Playwright tests). Production deploys use `STRIP_TEST_HOOKS=true npm run build` to strip them via dead-code elimination.

### 2. Browser Test Flakiness

**Problem:** Tests using `page.keyboard.press("Escape")` failed intermittently under parallel workers.
**Root cause:** Phaser's `JustDown` key detection requires the key to be held for at least one game frame (~16ms). Playwright's `keyboard.press` sends keydown+keyup in the same tick, which can be missed if the game loop doesn't run between them. Additionally, canvas focus could be lost between test steps.
**Fix:** Created `pressEscape` helper that uses `keyboard.down` + 100ms hold + `keyboard.up`, preceded by `canvas.focus()`. All test files refactored to use shared helpers from `tests/browser/helpers.ts`.

### 3. Blocked Indicator Lifecycle

**Problem:** The blocked-cat "?" indicator created a new `Phaser.GameObjects.Text` every frame and destroyed it 50ms later via `delayedCall`.
**Root cause:** Original implementation used ephemeral text objects instead of a reusable one.
**Fix:** Created a single persistent `blockedIndicator` Text object in `create()`. Toggled visibility in `drawCat()` based on cat state. Hidden on restart, destroyed on shutdown. No ephemeral objects created.

### 4. Catch Detection Fairness

**Problem:** Catch used fish cell center rather than interpolated visual position.
**Root cause:** `FishController.pixelX/Y` were private with no public accessor.
**Fix:** Added `visualX`/`visualY` read-only getters to `FishController`. Updated `GameplayScene` to pass `fishController.visualX/Y` to catch detection instead of cell center coordinates.

## Production Build Verification

Normal build (`npm run build`):
- `advanceTime` present: 1 occurrence (assignment in GameplayScene)
- Test bridge `__FISH_ESCAPE_TEST__` present: diagnostics available

Stripped build (`STRIP_TEST_HOOKS=true npm run build`):
- `advanceTime` present: 0 occurrences (dead-code eliminated)
- Test bridge `__FISH_ESCAPE_TEST__` present: read-only diagnostics only

## No-Retry Browser Results

All 5 consecutive stability runs passed with `--retries=0`:

| Run | Tests | Duration | Retries |
| --- | ----- | -------- | ------- |
| 1   | 49/49 | 2.7m     | 0       |
| 2   | 49/49 | 2.5m     | 0       |
| 3   | 49/49 | 2.5m     | 0       |
| 4   | 49/49 | 2.5m     | 0       |
| 5   | 49/49 | 2.5m     | 0       |

No page errors in any run.

## Exact Test Counts

- **Unit tests:** 189/189 passed
- **Browser tests:** 49/49 passed (24 Phase 01-03 + 18 Phase 04 + 7 screenshot evidence)

## Screenshot Paths

All captured under `docs/evidence/phase-04-1-screenshots/`:

- `01-main-menu.png` — Main menu screen
- `02-countdown-10s.png` — Countdown at 10 seconds
- `03-cat-chasing.png` — Active cat chase
- `04-catch-result.png` — Cat-catch result overlay
- `05-restarted-run.png` — Restarted run with countdown restored
- `06-viewport-1280x720.png` — 1280x720 gameplay
- `07-viewport-1024x600.png` — Smaller desktop viewport

## Files Changed

### New Files

- `src/env.d.ts` — TypeScript declaration for `__STRIP_TEST_HOOKS__`
- `tests/browser/helpers.ts` — Shared browser test helpers
- `tests/browser/screenshots.spec.ts` — Screenshot evidence tests
- `scripts/test-browser-stable.js` — 5-run stability verification script
- `docs/evidence/phase-04-1-closure.md`
- `docs/evidence/phase-04-1-screenshots/` — 7 screenshot images

### Modified Files

- `src/main.ts` — Added documentation comment about test bridge
- `src/game/scenes/GameplayScene.ts` — Gated advanceTime on `__STRIP_TEST_HOOKS__`, replaced ephemeral blocked indicator with reusable object, used fish visual position for catch
- `src/game/entities/fish/FishController.ts` — Added `visualX`/`visualY` getters
- `vite.config.ts` — Added `__STRIP_TEST_HOOKS__` define
- `package.json` — Added `test:browser:stable` script
- `tests/browser/smoke.spec.ts` — Refactored to use shared helpers
- `tests/browser/rotation.spec.ts` — Refactored to use shared helpers
- `tests/browser/cat.spec.ts` — Refactored to use shared helpers
- `CLAUDE.md` — Added test instrumentation rules
- `docs/ARCHITECTURE.md` — Documented catch, blocked indicator, test boundary
- `PROJECT_STATUS.md` — Updated to Phase 04.1

## Known Limitations

- Read-only test bridge diagnostics remain in all builds (intentional for monitoring)
- Production stripping requires explicit `STRIP_TEST_HOOKS=true` env var
- The 100ms Escape key hold in `pressEscape` is a pragmatic workaround for Phaser's key detection model

## Confirmation

- No dependency was added
- No Phase 05 ending code was added
- No UI redesign was performed
- No backend or cloud service was added
- Phase 05 was not started
