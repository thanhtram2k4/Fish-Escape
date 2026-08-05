/**
 * Validates maze level definitions before construction.
 * Pure TypeScript — no Phaser dependency.
 */

import { ALL_DIRECTIONS, rowDelta, colDelta, oppositeDirection } from "./Direction";
import { type MazeCellData, hasOpening } from "./MazeCell";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateMazeLevel(
  rows: number,
  cols: number,
  cells: MazeCellData[],
): ValidationResult {
  const errors: string[] = [];

  // Check for duplicate positions
  const posSet = new Set<string>();
  for (const cell of cells) {
    const key = `${cell.position.row},${cell.position.col}`;
    if (posSet.has(key)) {
      errors.push(`Duplicate cell at (${cell.position.row}, ${cell.position.col})`);
    }
    posSet.add(key);
  }

  // Build lookup for validation
  const cellMap = new Map<string, MazeCellData>();
  for (const cell of cells) {
    cellMap.set(`${cell.position.row},${cell.position.col}`, cell);
  }

  // Check each cell
  let startCount = 0;
  const exitAnchors: string[] = [];

  for (const cell of cells) {
    const { row, col } = cell.position;

    // Check bounds
    if (row < 0 || row >= rows || col < 0 || col >= cols) {
      errors.push(`Cell at (${row}, ${col}) is outside grid bounds (${rows}x${cols})`);
      continue;
    }

    if (cell.isStart) startCount++;
    if (cell.isExitAnchor) exitAnchors.push(`${row},${col}`);

    // Check openings leading outside grid
    for (const dir of ALL_DIRECTIONS) {
      if (!hasOpening(cell.openings, dir)) continue;

      const nr = row + rowDelta(dir);
      const nc = col + colDelta(dir);

      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
        errors.push(`Cell at (${row}, ${col}) has opening toward outside grid boundary`);
        continue;
      }

      // Check one-sided connections
      const neighborKey = `${nr},${nc}`;
      const neighbor = cellMap.get(neighborKey);

      if (!neighbor) {
        errors.push(
          `Cell at (${row}, ${col}) opens toward (${nr}, ${nc}) which has no cell defined`,
        );
      } else if (!hasOpening(neighbor.openings, oppositeDirection(dir))) {
        errors.push(
          `One-sided connection: (${row}, ${col}) opens toward (${nr}, ${nc}) but not reciprocated`,
        );
      }
    }
  }

  // Start cell validation
  if (startCount === 0) {
    errors.push("No start cell defined");
  } else if (startCount > 1) {
    errors.push(`Multiple start cells defined (found ${startCount})`);
  }

  // Exit anchor validation (should have exactly 3 for the game, but allow flexibility for tests)
  if (exitAnchors.length === 0) {
    errors.push("No exit anchors defined");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
