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
- Openings: `{ north: boolean, east: boolean, south: boolean, west: boolean }`.
- `rotatable: boolean`.
- `occupant: 'fish' | 'cat' | null`.
- `rotate90CW()` shifts openings clockwise.

### RotatableTile (Phaser layer)
- Visual representation of a MazeCell.
- Animates 90° clockwise rotation.
- Fires event when animation completes -> MazeGraph updates connectivity.
- Rejects rotation if cell is occupied.

### FishController
- Reads input direction.
- Validates movement against MazeGraph openings.
- Animates fish between tile centers.
- Updates MazeCell occupancy.

### CatController
- Activates after 10-second delay.
- Uses AStarPathfinder to find path to fish.
- Replans on tile rotation or fish movement.
- Moves along path at configured speed.

### AStarPathfinder
- Pure TypeScript A* implementation.
- Operates on MazeGraph.
- Returns ordered list of cells or null if no path.
- Testable without Phaser.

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
- Pause overlay.
- In-game instructions.

## Directory Map

```
src/
  main.ts                     Entry point
  game/
    config/                   Phaser game config, constants
    core/                     GameStateMachine, types
    scenes/                   Phaser scenes
    entities/fish/            FishController
    entities/cat/             CatController
    maze/domain/              MazeGraph, MazeCell, AStarPathfinder, EndingRandomizer
    maze/rendering/           RotatableTile, maze renderer
    endings/                  Ending animation logic
    input/                    InputController
    ui/                       HUD, menus, overlays
    audio/                    AudioManager
    assets/                   Asset key constants
```

## Maze Domain (Implemented Phase 02)

All maze logic is pure TypeScript with zero Phaser imports:

- **Direction** — enum with N/E/S/W, plus `oppositeDirection`, `rowDelta`, `colDelta` utilities.
- **MazeCell** — uses a bitmask (`OpeningsMask`) for open edges. `rotateOpenings90CW()` shifts N→E→S→W→N.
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

### Graph Version Lifecycle
- Initial graph version = 0.
- Rejected rotations do not change version.
- Animation start does not change version.
- Committed rotation increments version exactly once.
- Scene restart restores initial version behavior (new graph instance).

### Separation: Pending vs Committed
- During animation: visual shows interpolated rotation, but graph still uses old openings.
- At animation completion: new openings committed atomically, version incremented.
- `RotatableTileView` reads `getVisualAngleDegrees()` for smooth animation.
- `MazeGraph.canMove()` always uses committed openings only.

### RotatableTileView (Phaser layer)
- Draws subtle border glow and rotation-arrow indicator on idle rotatable tiles.
- Hover state shows stronger outline.
- Rotating state shows orange highlight.
- Cooldown state shows dimmed indicator.
- Rejection flash shows brief red highlight (200ms).

### TilePointerController (Phaser layer)
- Converts pointer coordinates to grid positions.
- Left-click only. Right-click ignored.
- Cleans up listeners on destroy.
- Does not trigger on drag.

### FishController Extensions (Phase 03)
- Exposes read-only `targetCell` (cell being moved toward, or null).
- Exposes read-only `isInTransit` (whether currently interpolating between cells).
- These are used by `OccupancyQuery` to protect rotation safety.

## Testing Strategy

- **Unit tests (Vitest):** Direction, MazeCell, MazeGraph, MazeValidator, FishMovement, GameStateMachine, RotationCoordinator.
- **Browser tests (Playwright):** Scene transitions, maze readiness, fish position, movement validity, wall blocking, restart cleanup, tile rotation, graph version, cooldown, occupancy rejection, scene re-entry.
- Pure domain logic has zero Phaser imports and is fully unit-testable.
