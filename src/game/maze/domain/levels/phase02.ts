/**
 * Phase 02 fixed gray-box maze level.
 * 15 columns × 11 rows.
 *
 * Legend for the ASCII map (visual aid only — actual data is in cellDefs):
 *   S = start cell
 *   E = exit anchor
 *   . = normal path cell
 *   # = wall (no cell)
 *
 * The maze has:
 *   - Start near left side (row 5, col 1)
 *   - Multiple intersections (4-way and 3-way)
 *   - Two loops (central loop, lower loop)
 *   - Multiple dead ends
 *   - Three exit anchors on the right side
 *   - Three distinct approach routes toward exits
 *
 * ASCII overview (rows 0-10, cols 0-14):
 *
 *     0 1 2 3 4 5 6 7 8 9 0 1 2 3 4
 *  0  # . ─ . # # . ─ ─ . # # . ─ #
 *  1  # . # . ─ . . # # . ─ . . # #
 *  2  # . ─ . ─ . # # . ─ . ─ . ─ E
 *  3  # # # . # . ─ . . # . # # # #
 *  4  # . ─ . # . # . ─ . ─ . ─ ─ E
 *  5  S ─ . ─ . ─ . ─ . # . # # # #
 *  6  # . ─ . # . # . ─ . ─ . ─ ─ E
 *  7  # # # . # . ─ . . # . # # # #
 *  8  # . ─ . ─ . # # . ─ . ─ . ─ #
 *  9  # . # . ─ . . # # . ─ . . # #
 * 10  # . ─ . # # . ─ ─ . # # . ─ #
 *
 * Pure TypeScript — no Phaser dependency.
 */

import { Direction } from "../Direction";
import { type MazeCellData, openingsFromDirections, createCell } from "../MazeCell";

const N = Direction.NORTH;
const E = Direction.EAST;
const S = Direction.SOUTH;
const W = Direction.WEST;

/** Helper: create a cell at (row, col) with given open directions. */
function c(
  row: number,
  col: number,
  openings: Direction[],
  opts?: { start?: boolean; exit?: boolean; rotatable?: boolean },
): MazeCellData {
  return createCell(row, col, openingsFromDirections(...openings), {
    isStart: opts?.start,
    isExitAnchor: opts?.exit,
    rotatable: opts?.rotatable,
  });
}

export const PHASE_02_ROWS = 11;
export const PHASE_02_COLS = 15;

/**
 * Rotatable tiles (Phase 03):
 *
 * 12 tiles are marked rotatable. Selection criteria:
 * - Mix of straights, corners, and T-junctions
 * - Can open alternate routes or block cat paths
 * - Not the start cell (5,0)
 * - Not exit anchors (2,14), (4,14), (6,14)
 * - Spread across the maze for strategic variety
 *
 * Rotatable positions:
 *   (0,2)  - straight E-W         row 0
 *   (1,4)  - straight E-W         row 1
 *   (2,4)  - straight E-W         row 2
 *   (3,6)  - straight E-W         row 3
 *   (3,5)  - T-junction N-E-S     row 3
 *   (5,2)  - straight E-W         row 5
 *   (5,6)  - straight E-W         row 5
 *   (4,8)  - straight E-W         row 4
 *   (7,6)  - straight E-W         row 7
 *   (8,4)  - straight E-W         row 8
 *   (9,6)  - corner W-S           row 9
 *   (8,8)  - corner N-E           row 8
 */
export function createPhase02Level(): MazeCellData[] {
  return [
    // Row 0
    c(0, 1, [E, S]),
    c(0, 2, [W, E], { rotatable: true }),
    c(0, 3, [W, S]),
    c(0, 6, [E, S]),
    c(0, 7, [W, E]),
    c(0, 8, [W, E]),
    c(0, 9, [W, S]),
    c(0, 12, [E, S]),
    c(0, 13, [W]),

    // Row 1
    c(1, 1, [N, S]),
    c(1, 3, [N, E, S]),
    c(1, 4, [W, E], { rotatable: true }),
    c(1, 5, [W, S, E]),
    c(1, 6, [W, N]),
    c(1, 9, [N, E, S]),
    c(1, 10, [W, E]),
    c(1, 11, [W, E, S]),
    c(1, 12, [W, N]),

    // Row 2
    c(2, 1, [N, E]),
    c(2, 2, [W, E]),
    c(2, 3, [W, E, N, S]),
    c(2, 4, [W, E], { rotatable: true }),
    c(2, 5, [W, N, S]),
    c(2, 8, [E, S]),
    c(2, 9, [W, E, N]),
    c(2, 10, [W, E]),
    c(2, 11, [W, E, N]),
    c(2, 12, [W, E]),
    c(2, 13, [W, E]),
    c(2, 14, [W], { exit: true }),

    // Row 3
    c(3, 3, [N, S]),
    c(3, 5, [N, E, S], { rotatable: true }),
    c(3, 6, [W, E], { rotatable: true }),
    c(3, 7, [W, E, S]),
    c(3, 8, [W, N]),
    c(3, 10, [S]),

    // Row 4
    c(4, 1, [E, S]),
    c(4, 2, [W, E]),
    c(4, 3, [W, N, S]),
    c(4, 5, [N, S]),
    c(4, 7, [N, E, S]),
    c(4, 8, [W, E], { rotatable: true }),
    c(4, 9, [W, E]),
    c(4, 10, [W, E, N]),
    c(4, 11, [W, E]),
    c(4, 12, [W, E]),
    c(4, 13, [W, E]),
    c(4, 14, [W], { exit: true }),

    // Row 5 (start row)
    c(5, 0, [E], { start: true }),
    c(5, 1, [W, E, N]),
    c(5, 2, [W, E], { rotatable: true }),
    c(5, 3, [W, E, N, S]),
    c(5, 4, [W, E]),
    c(5, 5, [W, E, N, S]),
    c(5, 6, [W, E], { rotatable: true }),
    c(5, 7, [W, E, N, S]),
    c(5, 8, [W]),
    c(5, 10, [E, S]),
    c(5, 11, [W]),

    // Row 6
    c(6, 1, [E, S]),
    c(6, 2, [W, E]),
    c(6, 3, [W, N, S]),
    c(6, 5, [N, S]),
    c(6, 7, [N, E, S]),
    c(6, 8, [W, E]),
    c(6, 9, [W, E]),
    c(6, 10, [W, E, N]),
    c(6, 11, [W, E]),
    c(6, 12, [W, E]),
    c(6, 13, [W, E]),
    c(6, 14, [W], { exit: true }),

    // Row 7
    c(7, 1, [N, S]),
    c(7, 3, [N, S]),
    c(7, 5, [N, E, S]),
    c(7, 6, [W, E], { rotatable: true }),
    c(7, 7, [W, E, N]),
    c(7, 8, [W, S]),
    c(7, 10, [S]),

    // Row 8
    c(8, 1, [N, E, S]),
    c(8, 2, [W, E]),
    c(8, 3, [W, E, N, S]),
    c(8, 4, [W, E], { rotatable: true }),
    c(8, 5, [W, N, S]),
    c(8, 8, [N, E], { rotatable: true }),
    c(8, 9, [W, E, S]),
    c(8, 10, [W, E, N]),
    c(8, 11, [W, E, S]),
    c(8, 12, [W, E]),
    c(8, 13, [W]),

    // Row 9
    c(9, 1, [N, S]),
    c(9, 3, [N, E, S]),
    c(9, 4, [W, E]),
    c(9, 5, [W, E, N]),
    c(9, 6, [W, S], { rotatable: true }),
    c(9, 9, [N, E, S]),
    c(9, 10, [W, E]),
    c(9, 11, [W, E, N]),
    c(9, 12, [W, S]),

    // Row 10
    c(10, 1, [N, E]),
    c(10, 2, [W, E]),
    c(10, 3, [W, N]),
    c(10, 6, [N, E]),
    c(10, 7, [W, E]),
    c(10, 8, [W, E]),
    c(10, 9, [W, N]),
    c(10, 12, [N, E]),
    c(10, 13, [W]),
  ];
}
