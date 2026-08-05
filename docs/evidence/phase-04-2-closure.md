# Phase 04.2 Closure Evidence

## Baseline Commit

`5369768` (Phase 04.1 stabilization closure)

## Branch

`phase/04-2-production-test-boundary`

## Previous Production-Safety Problem

`npm run build` included test bridge symbols (advanceTime, `__FISH_ESCAPE_TEST__`).
Production safety depended on remembering `STRIP_TEST_HOOKS=true`.

## New Test-Mode Design

- Replaced `__STRIP_TEST_HOOKS__` (negative opt-out) with `__ENABLE_TEST_BRIDGE__` (positive opt-in)
- `__ENABLE_TEST_BRIDGE__` is `true` only when Vite mode is `e2e`
- Default value is `false` — no test bridge in normal dev or production
- Vite dead-code-eliminates all test bridge code when the flag is false

## Package Scripts

| Script               | Mode       | Test Bridge |
| -------------------- | ---------- | ----------- |
| `npm run dev`        | default    | No          |
| `npm run dev:e2e`    | e2e        | Yes         |
| `npm run build`      | default    | No          |
| `npm run build:e2e`  | e2e        | Yes         |
| `npm run test:browser` | e2e build | Yes         |

## Runtime Results

### Normal development (`npm run dev`)
- `window.__FISH_ESCAPE_TEST__`: undefined
- `advanceTime`: undefined
- No mutation helpers available

### E2E mode (`npm run dev:e2e`)
- `window.__FISH_ESCAPE_TEST__`: object with full diagnostics
- `advanceTime`: function (available in GameplayScene)
- All test bridge features available

### Production preview (`npm run build && npm run preview`)
- `window.__FISH_ESCAPE_TEST__`: undefined
- `advanceTime`: undefined
- Zero test symbols in built JavaScript

## Production Build Symbol Inspection

`npm run build` output `index-QRgil38Z.js` (46.51 kB):
- `__FISH_ESCAPE_TEST__`: 0 occurrences
- `advanceTime`: 0 occurrences
- `initTestBridge`: 0 occurrences
- `updateTestBridge`: 0 occurrences
- `forceCatSpawn`: 0 occurrences
- `forceCatch`: 0 occurrences

Verified by `node scripts/verify-production-build.js`: PASS

## Test Counts

- **Unit tests:** 189/189
- **Browser tests:** 52/52 (49 Phase 01-04.1 + 3 production boundary)

## Five-Run Stability Evidence

| Run | Tests | Duration | Retries |
| --- | ----- | -------- | ------- |
| 1   | 52/52 | 2.6m     | 0       |
| 2   | 52/52 | 2.5m     | 0       |
| 3   | 52/52 | 2.5m     | 0       |
| 4   | 52/52 | 2.6m     | 0       |
| 5   | 52/52 | 2.6m     | 0       |

## Files Changed

### New Files
- `tests/browser/production-boundary.spec.ts` — Production boundary verification
- `scripts/verify-production-build.js` — Build symbol inspection script
- `docs/evidence/phase-04-2-closure.md`

### Modified Files
- `vite.config.ts` — Replaced `__STRIP_TEST_HOOKS__` with mode-based `__ENABLE_TEST_BRIDGE__`
- `src/env.d.ts` — Updated type declaration
- `src/main.ts` — Gated `initTestBridge()` on `__ENABLE_TEST_BRIDGE__`
- `src/game/core/TestBridge.ts` — Added early-return guards to all update functions
- `src/game/scenes/GameplayScene.ts` — Replaced `__STRIP_TEST_HOOKS__` with `__ENABLE_TEST_BRIDGE__`
- `package.json` — Added dev:e2e, build:e2e, preview:e2e scripts; updated test:browser
- `playwright.config.ts` — Updated webServer command
- `tests/browser/cat.spec.ts` — Fixed tile selection for occupancy-aware rotation test
- `tests/browser/smoke.spec.ts` — Added canvas focus for re-entry keyboard test
- `CLAUDE.md` — Updated test instrumentation rules
- `README.md` — Documented E2E mode and production safety
- `docs/ARCHITECTURE.md` — Documented compile-time boundary
- `PROJECT_STATUS.md` — Updated to Phase 04.2

### Removed
- `__STRIP_TEST_HOOKS__` mechanism (replaced by `__ENABLE_TEST_BRIDGE__`)
- `STRIP_TEST_HOOKS` environment variable dependency

## Confirmation

- No dependency was added
- No Phase 05 ending code was added
- No UI redesign was performed
- No backend or cloud service was added
- `npm run build` is production-safe by default
- TestBridge is available only in explicit E2E mode
