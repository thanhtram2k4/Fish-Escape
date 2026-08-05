# Game Design Document

## Core Loop

1. Player starts at the maze entrance with a fish character.
2. Player navigates the fish using WASD or arrow keys.
3. Player clicks rotatable junction tiles to rotate them 90 degrees clockwise.
4. After exactly 10 seconds, a cat enters and chases the fish via A* pathfinding.
5. Player reaches one of three blind-box exits.
6. The chosen exit reveals the outcome — win or lose.
7. Player can restart for a new shuffled run.

## Controls

| Input         | Action                         |
| ------------- | ------------------------------ |
| WASD / Arrows | Move fish                      |
| Mouse click   | Rotate a rotatable tile 90° CW |
| Enter         | Activate primary menu action   |
| Escape        | Return to menu / pause         |

## Fish Movement

- Grid-based, tile-to-tile movement.
- The fish can only move through open edges shared between adjacent tiles.
- Movement is smooth-animated between tile centers.
- The fish cannot move through walls.
- Speed: 180 pixels/second.

## Maze Rules

- The maze is a grid of square tiles.
- Each tile has four edges (N, E, S, W) that are either open or walled.
- Two adjacent tiles connect only if both share an open edge on their shared side (reciprocal openings).
- Some tiles are marked as rotatable junction tiles.

## Tile Rotation Rules (Phase 03)

- Only designated junction tiles can rotate (12 tiles in the current maze).
- Rotation is always 90 degrees clockwise.
- Default animation duration: 180ms.
- Default cooldown after animation: 350ms.
- Rotation animates visually; connectivity updates only when animation completes.
- A tile occupied by the fish or cat (or targeted by in-progress movement) cannot be rotated.
- A tile already rotating or in cooldown rejects further rotation requests.
- Rejected rotations show a brief red flash (200ms).
- Rotating a tile invalidates the cat's current path (forces re-pathfinding).
- Occupancy rejection reasons: Occupied, InTransit, Rotating, Cooldown, NotRotatable, InvalidPosition, GameNotPlaying.

## Cat Chase Rules (Phase 04)

- The cat enters the maze exactly 10 seconds (10000ms) after gameplay starts.
- A visible countdown shows seconds remaining before the cat arrives.
- The cat spawns at position (0, 1) — top-left area of the maze.
- The cat uses deterministic A* pathfinding on the current maze graph.
- Cat speed: 150 pixels/second (slightly slower than the fish).
- The cat recalculates its path when:
  - A tile rotation commits (graph version changes).
  - The fish moves to a new tile.
  - The current path becomes invalid or exhausted.
  - A fallback interval (500ms) expires.
  - The cat was blocked and a retry interval (400ms) expires.
- If no path exists, the cat enters a Blocked state, shows a "?" indicator, and retries.
- The cat never crosses walls or invalid edges.
- Catch radius: 18 pixels — the cat catches the fish when pixel distance is within this radius.
- Catch occurs exactly once per run.
- After catch: fish movement stops, a loss result overlay appears.

## Cat State Machine

- **Dormant**: Before countdown completes. Cat is invisible, no occupancy.
- **Spawning**: Cat appears at spawn cell, requests initial path.
- **Chasing**: Cat follows A* path, interpolates between cell centers.
- **Blocked**: No path available. Cat waits and retries periodically.
- **Catching**: Cat reached the fish. Movement stops, catch result emitted.
- **Disabled**: After result, shutdown, or cleanup.

## Blind-Box Ending Rules

- Three exits at the far end of the maze.
- Each run randomly assigns exactly one outcome to each exit:
  1. **Clean Water** — fish survives, player wins.
  2. **Soda** — fish gets dizzy and faints, player loses.
  3. **Frying Pan** — harmless cartoon smoke-puff, player loses.
- Exits look visually identical before the fish enters one.
- Assignment shuffles every new run.
- A run resolves exactly once (first exit reached).

## Win/Loss Behavior

- **Win (Clean Water):** Celebration animation, win message, option to play again.
- **Loss (Soda):** Fish dizzy/faint animation, loss message, play again option.
- **Loss (Frying Pan):** Cartoon smoke-puff, loss message, play again option.
- **Caught by Cat:** Cat catches fish, loss message, play again option.
- All loss animations are playful and non-graphic. No blood, injury detail, or violence.

## Accessibility Principles

- All interactive elements reachable by keyboard.
- Sufficient color contrast for text and UI.
- No reliance on color alone for critical information.
- Clear visual feedback for tile rotation and movement.
- Readable font sizes.
- No flashing or strobing effects.

## Non-Goals (MVP)

- Mobile touch controls
- Multiple maze layouts / level editor
- Difficulty settings beyond MVP tuning
- Multiplayer
- Leaderboards / online scores
- Sound design (placeholder only in MVP)
- Achievements
- Save/load game state
- Tutorials beyond basic instructions
