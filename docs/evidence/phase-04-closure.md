# Phase 04 Closure Evidence

## Source Branch

`phase/04-cat-ai`

## Baseline Commit

`c459198` (Phase 03 closure)

## Phase Objective

Implement a cat that enters the maze after a 10-second head start, finds valid
paths through the current MazeGraph using A*, chases the fish, replans after
rotations, and resolves a catch safely.

## Cat Architecture

- **AStarPathfinder** — pure TypeScript A* in `src/game/ai/pathfinding/`. Uses MazeGraph.getConnectedNeighbors(). Manhattan heuristic. Deterministic tie-breaking.
- **CountdownController** — pure TypeScript timer. Delta-based advancement. States: waiting/counting/activated/disabled.
- **CatStateMachine** — pure TypeScript state machine. States: Dormant/Spawning/Chasing/Blocked/Catching/Disabled.
- **CatChaseController** — pure TypeScript chase logic. Grid-aware movement with pixel interpolation. Replanning on graph version change, fish cell change, fallback interval, blocked retry.

## Configuration

| Parameter             | Value  |
| --------------------- | ------ |
| Countdown duration    | 10000ms |
| Cat speed             | 150 px/s |
| Fish speed            | 180 px/s |
| Replan fallback       | 500ms  |
| Catch radius          | 18 px  |
| Blocked retry         | 400ms  |
| Cat spawn position    | (0, 1) |

## Replan Triggers

1. Graph version changes (tile rotation committed)
2. Fish moves to a different cell
3. Current path exhausted
4. Next edge becomes invalid
5. Fallback interval (500ms) expires
6. Blocked retry interval (400ms) expires

## Blocked Behavior

- Cat enters Blocked state when A* returns NoPath
- Shows "?" confusion indicator near the cat
- Retries pathfinding every 400ms
- Transitions to Chasing when a path becomes available
- Never crosses invalid edges to recover

## A* Path Contract

- Pure TypeScript, no Phaser imports
- Uses MazeGraph.getConnectedNeighbors() — reciprocal openings enforced
- Manhattan heuristic with deterministic tie-breaking
- Path includes both start and target (inclusive)
- Returns PathStatus: Found, NoPath, InvalidStart, InvalidTarget, StartEqualsTarget
- Does not mutate MazeGraph
- Deterministic neighbor ordering (N, E, S, W)

## Occupancy Integration

- OccupancyQuery interface extended to include both fish and cat
- RotationCoordinator checks combined occupancy
- Cat current cell, target cell, and traversed edge endpoints block rotation
- Fish occupancy unchanged from Phase 03
- Actor removal clears occupancy
- Restart clears all stale occupancy

## Catch Behavior

- Pixel distance check within 18px radius
- Only during active chase (Chasing state)
- Fires exactly once per run
- Stops fish input
- Transitions game to RESOLVED with "caught" outcome
- Shows in-scene result overlay with Restart and Main Menu
- Generic resolution contract: resolveRun via GameStateMachine.resolve("caught")

## Files Changed

### New Files

- `src/game/ai/pathfinding/AStarPathfinder.ts`
- `src/game/ai/pathfinding/index.ts`
- `src/game/entities/cat/CatChaseController.ts`
- `src/game/entities/cat/CatStateMachine.ts`
- `src/game/entities/cat/CountdownController.ts`
- `src/game/entities/cat/index.ts`
- `tests/unit/AStarPathfinder.test.ts`
- `tests/unit/CatChaseController.test.ts`
- `tests/unit/CatStateMachine.test.ts`
- `tests/unit/CatOccupancy.test.ts`
- `tests/unit/CountdownController.test.ts`
- `tests/browser/cat.spec.ts`
- `docs/evidence/phase-04-closure.md`

### Modified Files

- `src/game/config/gameplay-config.ts` — added cat config constants
- `src/game/core/TestBridge.ts` — extended with cat, countdown, game state, result, catch count
- `src/game/scenes/GameplayScene.ts` — integrated cat, countdown, catch, combined occupancy, restart
- `tests/browser/rotation.spec.ts` — increased timeout values for reliability
- `README.md` — updated to Phase 04 state
- `docs/GAME_DESIGN.md` — added Phase 04 chase rules
- `docs/ARCHITECTURE.md` — documented all Phase 04 systems
- `PROJECT_STATUS.md` — updated to Phase 04

## Agents Invoked

No subagents were invoked. All work was completed in the main session. The agent
definitions in `.claude/agents/` were read for context but not spawned as
separate processes.

## Quality Gate Results

| Gate         | Status | Details              |
| ------------ | ------ | -------------------- |
| format:check | PASS   | All files formatted  |
| lint         | PASS   | No errors            |
| typecheck    | PASS   | No errors            |
| test (unit)  | PASS   | 189/189 tests passed |
| build        | PASS   | dist/ generated      |
| test:browser | PASS   | 42/42 tests passed   |

## Test Counts

- **Unit tests:** 189 total (130 Phase 01-03 + 59 new Phase 04)
  - AStarPathfinder: 17 tests
  - CatStateMachine: 12 tests
  - CatChaseController: 15 tests
  - CountdownController: 9 tests
  - CatOccupancy: 6 tests
- **Browser tests:** 42 total (24 Phase 01-03 + 18 new Phase 04)

## Phase 04 Unit Test Coverage

- A*: start=target, one-edge, multi-step, deterministic, tie-breaking, loops, dead ends, no-path, invalid start/target, one-sided opening, graph state, no mutation, rotation changes path
- Countdown: duration, no early activation, exact activation, overshoot, inactive, restart, shutdown, rounding, double start
- Cat state: all transitions, invalid transitions, reset, any state to Disabled
- Cat chase: dormant start, single spawn, initial path, chasing/blocked states, graph version invalidation, fish cell change, blocked retry, movement, center snap, path advance, catch, disabled, reset, occupancy clear
- Occupancy: cat current/target/traversal blocks rotation, unrelated tile allowed, combined fish+cat, actor removal

## Screenshot Paths

Screenshots captured in Phase 04.1 stabilization. See `phase-04-1-closure.md`.

## Phase 04.1 Stabilization

See `phase-04-1-closure.md` for corrections to:
- TestBridge production safety
- Browser test flakiness (Escape key detection)
- Blocked indicator lifecycle (ephemeral object leak)
- Catch fairness (interpolated fish position)

## Known Limitations

- Cat visual is a code-rendered placeholder (geometric cat shape with ears, eyes, nose)
- Blocked state "?" indicator creates and destroys text objects on short timers (acceptable for Phase 04)
- Catch detection uses fish cell center pixel position rather than exact interpolated fish pixel position
- Some pre-existing Phase 03 browser tests have timing flakiness (pass on retry)
- advanceTime test bridge helper is available in all builds (not production-stripped)

## Explicitly Deferred Phase 05 Work

- Clean Water, Soda, Frying Pan blind-box outcomes
- Exit reveal animations
- EndingRandomizer implementation
- Exit portal UI
- Final ending result screen differentiation
- Blind-box assignment shuffle
