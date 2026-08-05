# Architecture

## Scene Flow

```
BootstrapScene -> PreloadScene -> MainMenuScene -> GameplayScene -> ResultScene
                                       ^                              |
                                       |______________________________|
```

## Scenes

### BootstrapScene

- Initializes game configuration.
- Transitions immediately to PreloadScene.

### PreloadScene

- Loads assets (sprites, audio, UI).
- Shows loading progress.
- Handles missing optional placeholder assets gracefully.
- Transitions to MainMenuScene when complete.

### MainMenuScene

- Displays game title, Play button, How to Play, Settings.
- Enter activates primary action.
- Transitions to GameplayScene on Play.

### GameplayScene

- Renders the maze, fish, cat, and UI overlay.
- Manages the game state machine.
- Handles input for movement and tile rotation.
- Manages countdown, cat spawn, chase, and catch.
- Escape returns to MainMenuScene (or pauses).

### ResultScene

- Shows outcome (win/loss) with animation.
- Restart button returns to GameplayScene.
- Main Menu button returns to MainMenuScene.

## Core Systems (Pure TypeScript — No Phaser Dependency)

### GameStateMachine

States: `IDLE` | `COUNTDOWN` | `PLAYING` | `CAT_ACTIVE` | `RESOLVED` | `PAUSED`

Transitions:

- IDLE -> COUNTDOWN (play starts)
- COUNTDOWN -> PLAYING (countdown ends)
- PLAYING -> CAT_ACTIVE (10s timer fires)
- PLAYING | CAT_ACTIVE -> RESOLVED (exit reached or caught)
- any -> PAUSED (escape pressed)
- PAUSED -> previous state (resume)

### MazeGraph

- Grid of `MazeCell` objects.
- Each cell stores open edges (N, E, S, W) and whether it is rotatable.
- Provides neighbor lookup respecting reciprocal openings.
- Graph version increments on any topology change.

### MazeCell

- Position (row, col).
- Openings: bitmask (`OpeningsMask`) for N, E, S, W.
- `rotatable: boolean`.
- `occupant: 'fish' | 'cat' | null`.
- `rotate90CW()` shifts openings clockwise.

### RotatableTile (Phaser layer)

- Visual representation of a MazeCell.
- Animates 90° clockwise rotation.
- Fires event when animation completes -> MazeGraph updates connectivity.
- Rejects rotation if cell is occupied by fish or cat.

### FishController

- Reads input direction.
- Validates movement against MazeGraph openings.
- Animates fish between tile centers.
- Updates MazeCell occupancy.

### AStarPathfinder (Phase 04)

- Pure TypeScript A* implementation in `src/game/ai/pathfinding/`.
- Operates on MazeGraph using `getConnectedNeighbors()`.
- Manhattan heuristic with deterministic tie-breaking (lower h, then row, then col).
- Returns `PathResult` with `PathStatus`: Found, NoPath, InvalidStart, InvalidTarget, StartEqualsTarget.
- Path includes both start and target nodes.
- Never mutates MazeGraph data.
- Does not use Phaser imports.

### CountdownController (Phase 04)

- Pure TypeScript timer in `src/game/entities/cat/`.
- Manages the 10-second head start before cat activation.
- Uses explicit delta advancement (no `setTimeout`).
- States: waiting -> counting -> activated -> disabled.
- `update(deltaMs)` returns true exactly once when activation occurs.
- Frame overshoot does not duplicate activation.
- `reset()` restores full countdown for restart.

### CatChaseController (Phase 04)

- Pure TypeScript logic in `src/game/entities/cat/`.
- Manages cat state machine: Dormant -> Spawning -> Chasing/Blocked -> Catching -> Disabled.
- `spawn(fishCell)` activates the cat and requests initial A* path.
- `update(deltaMs, fishCell, fishPixelX, fishPixelY)` handles movement and catch detection.
- Grid-aware continuous movement: interpolates between cell centers using delta time.
- Replanning triggers:
  1. Graph version changes (tile rotation committed).
  2. Fish moves to a different cell.
  3. Current path exhausted.
  4. Next edge becomes invalid.
  5. Fallback interval (500ms) expires.
  6. Blocked retry interval (400ms) expires.
- Blocked state: no path available. Cat shows confusion indicator and retries.
- Catch detection: pixel distance within configured radius (18px).
- Catch fires exactly once. Run resolution is idempotent.

### CatStateMachine (Phase 04)

- Pure TypeScript state machine for cat lifecycle.
- States: Dormant, Spawning, Chasing, Blocked, Catching, Disabled.
- Enforces valid transitions.
- `reset()` returns to Dormant.

### Combined Actor Occupancy (Phase 04)

- `OccupancyQuery` interface decouples rotation from actor controllers.
- Both fish and cat contribute to occupancy checks.
- `isCellOccupiedOrTargeted(row, col)` checks current cell and target cell.
- `isEdgeTraversalConflict(row, col)` checks traversed edge endpoints.
- Rotation of cat-occupied/targeted tiles is rejected.
- Actor removal clears occupancy.
- Restart clears all stale occupancy.

### EndingRandomizer

- Shuffles three outcomes across three exit positions.
- Guarantees exactly one of each outcome per run.
- Pure function, easily tested.

### InputController (Phaser layer)

- Maps keyboard events to game actions.
- Prevents browser scrolling on arrow keys while canvas is focused.

### AudioManager (Phaser layer)

- Placeholder for future sound effects and music.
- Gracefully handles missing audio assets.

### UI / HUD (Phaser layer)

- Timer display.
- Countdown display (Phase 04).
- Threat indicator (Phase 04).
- Catch result overlay (Phase 04).
- Pause overlay.
- In-game instructions.

## Directory Map

```
src/
  main.ts                     Entry point
  game/
    ai/pathfinding/           AStarPathfinder (Phase 04)
    config/                   Phaser game config, gameplay constants
    core/                     GameStateMachine, TestBridge, types
    scenes/                   Phaser scenes
    entities/fish/            FishController
    entities/cat/             CatChaseController, CountdownController (Phase 04)
    maze/domain/              MazeGraph, MazeCell, RotationCoordinator
    maze/rendering/           RotatableTile, maze renderer
    endings/                  Ending animation logic
    input/                    InputController, TilePointerController
    ui/                       HUD, menus, overlays
    audio/                    AudioManager
    assets/                   Asset key constants
```

## Maze Domain (Implemented Phase 02)

All maze logic is pure TypeScript with zero Phaser imports:

- **Direction** — enum with N/E/S/W, plus `oppositeDirection`, `rowDelta`, `colDelta` utilities.
- **MazeCell** — uses a bitmask (`OpeningsMask`) for open edges. `rotateOpenings90CW()` shifts N->E->S->W->N.
- **MazeGraph** — grid of cells with `canMove(pos, dir)` enforcing reciprocal openings. Exposes `getConnectedNeighbors`, `getValidDirections`, occupancy, rotation, and a version counter.
- **MazeValidator** — checks level definitions for duplicates, bounds, one-sided connections, missing start, missing exits.
- **Level definitions** — typed cell arrays (e.g., `levels/phase02.ts`) with start, exit anchors, and optional rotatable flags.

Separation: `maze/domain/` has no Phaser imports. `maze/rendering/MazeRenderer` reads from `MazeGraph` and draws with Phaser Graphics.

## Fish Movement (Implemented Phase 02)

- **FishController** — grid-based movement with smooth pixel interpolation.
- Movement validated against `MazeGraph.canMove()` (graph is source of truth, not physics).
- Frame-rate independent via delta time.
- Direction buffering: a direction pressed while moving is remembered and executed upon arrival at the next cell.
- Speed configured in `config/gameplay-config.ts` (`FISH_SPEED = 180 px/s`).
- Fish updates MazeGraph occupancy on cell entry/exit.

## Input (Implemented Phase 02)

- **InputController** — WASD + arrow keys mapped to Direction enum.
- Prevents browser scrolling on arrow keys.
- Cleans up all listeners on `destroy()` to avoid duplicates across scene restarts.

## Rotation System (Implemented Phase 03)

### RotationCoordinator (Pure TypeScript)

- Manages rotation lifecycle for all rotatable cells: Idle -> Rotating -> Cooldown -> Idle.
- Validates rotation requests against: occupancy, in-transit conflicts, rotation state, cooldown, game state.
- Returns typed `RotationResult` with specific `RotationRejection` reasons (not error strings).
- Animation does NOT commit openings — graph uses old openings until animation completes.
- On completion, atomically commits new openings via `MazeGraph.commitRotatedOpenings()`.
- Graph version increments exactly once per committed rotation.
- Provides `getVisualAngleDegrees()` for rendering the animated rotation.
- `reset()` restores all tiles to initial orientations and Idle state.

### OccupancyQuery Interface

- Decouples rotation coordinator from fish/cat implementation details.
- `isCellOccupiedOrTargeted(row, col)` — checks if actor is on or moving to this cell.
- `isEdgeTraversalConflict(row, col)` — checks if actor is traversing an edge connected to this cell.
- Conservative rule: if in doubt, reject the rotation.
- Phase 04: includes both fish and cat in occupancy checks.

### Graph Version Lifecycle

- Initial graph version = 0.
- Rejected rotations do not change version.
- Animation start does not change version.
- Committed rotation increments version exactly once.
- Cat path invalidation triggers on version change.
- Scene restart restores initial version behavior (new graph instance).

### Separation: Pending vs Committed

- During animation: visual shows interpolated rotation, but graph still uses old openings.
- At animation completion: new openings committed atomically, version incremented.
- `RotatableTileView` reads `getVisualAngleDegrees()` for smooth animation.
- `MazeGraph.canMove()` always uses committed openings only.

## Catch Detection (Phase 04.1)

- Uses interpolated visual positions for both fish and cat (not cell centers).
- Fish exposes `visualX`/`visualY` read-only properties reflecting its current interpolated pixel position.
- Cat's `positionInfo.pixelX`/`pixelY` are already interpolated during transit.
- Catch triggers when Euclidean pixel distance <= configured `CATCH_RADIUS_PIXELS` (18px).
- Frame-rate independent: checked every update, but catch resolves exactly once.

## Blocked Indicator Lifecycle (Phase 04.1)

- A single reusable `Phaser.GameObjects.Text` ("?") is created once in `GameplayScene.create()`.
- Visibility toggled in `drawCat()`: shown when cat state is Blocked, hidden otherwise.
- Position updates to follow the cat when visible.
- Hidden on restart, destroyed on scene shutdown.
- No ephemeral text objects created per frame.

## Test Instrumentation Boundary (Phase 04.2)

- `__ENABLE_TEST_BRIDGE__` is a compile-time constant set by Vite's mode.
- `vite --mode e2e` / `vite build --mode e2e`: `__ENABLE_TEST_BRIDGE__ = true`.
- `vite` / `vite build` (default): `__ENABLE_TEST_BRIDGE__ = false`.
- When false, `initTestBridge()` is not called and all `updateTestBridge*()` functions early-return. Vite/Rollup dead-code-eliminates all test bridge code from the bundle.
- Production build (`npm run build`) has zero `__FISH_ESCAPE_TEST__`, zero `advanceTime`, zero `updateTestBridge` in the output.
- No manual environment variable is required for production safety.
- E2E build (`npm run build:e2e`) includes the full test bridge for Playwright.
- No visible cheat controls are rendered in any build.

## Testing Strategy

- **Unit tests (Vitest):** Direction, MazeCell, MazeGraph, MazeValidator, FishMovement, GameStateMachine, RotationCoordinator, AStarPathfinder, CatStateMachine, CatChaseController, CountdownController, CatOccupancy.
- **Browser tests (Playwright):** Scene transitions, maze readiness, fish position, movement validity, wall blocking, restart cleanup, tile rotation, graph version, cooldown, occupancy rejection, scene re-entry, cat countdown, cat spawn, cat movement, cat replanning, cat occupancy, catch detection, restart lifecycle, screenshot evidence.
- **Shared helpers** (`tests/browser/helpers.ts`): `goToGameplay`, `pressEscape`, `advanceTime`, `getMazeClickCoords` — eliminate flaky keyboard/timing patterns.
- `pressEscape` uses `keyboard.down` + 100ms hold + `keyboard.up` to ensure Phaser's `JustDown` detects the key reliably under load.
- Pure domain logic has zero Phaser imports and is fully unit-testable.
