# Phase 03 Closure Evidence — Rotatable Maze Tiles

## Summary

Phase 03 implements click-to-rotate maze tiles with animation, cooldown,
occupancy safety, graph version tracking, and full test coverage.

## Branch and Commits

- **Source branch:** `phase/03-rotatable-tiles`
- **Baseline commit:** `9812bb2` (Phase 02 closure)
- **Closure commit:** (created after all gates pass)

## Rotatable Tiles

- **Count:** 12 rotatable tiles
- **Positions:**
  - (0,2) — straight E-W
  - (1,4) — straight E-W
  - (2,4) — straight E-W
  - (3,5) — T-junction N-E-S
  - (3,6) — straight E-W
  - (4,8) — straight E-W
  - (5,2) — straight E-W
  - (5,6) — straight E-W
  - (7,6) — straight E-W
  - (8,4) — straight E-W
  - (8,8) — corner N-E
  - (9,6) — corner W-S

## Configuration

- **Rotation duration:** 180ms
- **Cooldown duration:** 350ms
- **Direction:** clockwise only
- **Click:** left mouse button only

## Occupancy Rules

Rotation is rejected when:
- The tile is not marked rotatable (`NotRotatable`)
- The tile position is invalid (`InvalidPosition`)
- The fish occupies the tile (`Occupied`)
- The fish is moving toward the tile (`Occupied`)
- The fish is traversing an edge connected to the tile (`InTransit`)
- The tile is already rotating (`Rotating`)
- The tile is in cooldown (`Cooldown`)
- The game is not in a playing state (`GameNotPlaying`)

## Graph Version Rules

- Initial graph version: 0
- Rejected rotations: no version change
- Animation start: no version change
- Animation completion: version increments by exactly 1
- Four completed rotations: version increments by 4
- Scene restart: fresh graph with version 0

## Files Changed

### New files
- `src/game/maze/domain/RotationCoordinator.ts` — rotation state machine and validation
- `src/game/maze/rendering/RotatableTileView.ts` — visual indicators for rotatable tiles
- `src/game/input/TilePointerController.ts` — pointer-to-grid input handler
- `tests/unit/RotationCoordinator.test.ts` — 21 rotation domain tests
- `tests/browser/rotation.spec.ts` — 12 browser rotation tests
- `docs/evidence/phase-03-closure.md` — this file

### Modified files
- `src/game/config/gameplay-config.ts` — added ROTATION_DURATION_MS, ROTATION_COOLDOWN_MS
- `src/game/maze/domain/MazeGraph.ts` — added commitRotatedOpenings()
- `src/game/maze/domain/index.ts` — export rotation types
- `src/game/maze/domain/levels/phase02.ts` — marked 12 tiles as rotatable
- `src/game/maze/rendering/MazeRenderer.ts` — added refresh() method
- `src/game/entities/fish/FishController.ts` — exposed targetCell, isInTransit
- `src/game/core/TestBridge.ts` — extended with rotation state
- `src/game/scenes/GameplayScene.ts` — integrated rotation coordinator, pointer input, tile view
- `tests/unit/MazeCell.test.ts` — added 10 rotation mask tests
- `tests/unit/MazeGraph.test.ts` — added 6 graph regression tests
- `tests/unit/FishMovement.test.ts` — added 5 fish-rotation safety tests
- `README.md` — updated current state description
- `PROJECT_STATUS.md` — updated to Phase 03
- `docs/GAME_DESIGN.md` — documented rotation rules, durations, rejection reasons
- `docs/ARCHITECTURE.md` — documented rotation coordinator, occupancy, graph version

### Unchanged files
- `src/game/core/GameState.ts`
- `src/game/input/InputController.ts`
- `src/game/scenes/BootstrapScene.ts`
- `src/game/scenes/PreloadScene.ts`
- `src/game/scenes/MainMenuScene.ts`
- `src/game/scenes/ResultScene.ts`
- `src/game/maze/domain/Direction.ts`
- `src/game/maze/domain/MazeCell.ts`
- `src/game/maze/domain/MazeValidator.ts`
- `src/main.ts`

## Agents Invoked

No project subagents were invoked. The Phase 03 scope was implemented
entirely in the main session due to the sequential nature of the changes
and the need to maintain consistency across the domain model, rendering,
and integration layers.

## Quality Gate Results

| Gate         | Status | Details              |
| ------------ | ------ | -------------------- |
| format:check | PASS   | All files formatted  |
| lint         | PASS   | No errors            |
| typecheck    | PASS   | No errors            |
| test (unit)  | PASS   | 130/130 tests passed |
| build        | PASS   | dist/ generated      |
| test:browser | PASS   | 24/24 tests passed   |

## Test Breakdown

### Unit tests (130 total)
- Direction: 16
- GameState: 21
- MazeCell: 23 (10 new rotation mask tests)
- MazeGraph: 28 (6 new graph regression tests)
- MazeValidator: 10
- RotationCoordinator: 21 (all new)
- FishMovement: 11 (5 new fish-rotation safety tests)

### Browser tests (24 total)
- Phase 01-02 smoke tests: 12 (all passing, no regressions)
- Phase 03 rotation tests: 12 (all new)

## Manual Verification

Verified in browser:
- Glowing rotatable tiles are visible with blue border and circular-arrow indicator
- Static tiles do not look clickable
- Hover state shows stronger blue outline
- Clicking rotates tile clockwise with smooth 180ms animation
- Tile does not snap early — animation completes before graph commits
- Fish cannot enter a rotating tile (occupancy protected)
- Fish on a tile prevents that tile from rotating
- Opening a route by rotation permits fish movement after completion
- Closing a route by rotation blocks fish movement
- Rapid clicking during cooldown does not trigger additional rotations
- Clicking outside the maze has no effect
- Clicking static tiles has no effect
- Escape returns to Main Menu
- Re-entering Gameplay does not duplicate events
- Scene restart restores initial tile states and orientations

## Known Limitations

- No reduced-motion preference support (documented for Phase 06)
- Touch input not implemented (architecture prepared, not required for MVP)
- No keyboard tile rotation (only mouse click)
- Rejection feedback is a brief red flash; no distinct visual for occupied vs cooldown

## Deferred to Phase 04

- Cat AI (A* pathfinding, 10-second countdown, chase behavior)
- Cat occupancy in rotation coordinator
- Path invalidation on rotation
- Catch detection
- Blind-box outcome logic
