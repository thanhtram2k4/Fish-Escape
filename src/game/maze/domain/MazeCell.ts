/**
 * A single cell in the maze grid.
 * Pure TypeScript — no Phaser dependency.
 */

import { Direction, ALL_DIRECTIONS, oppositeDirection } from "./Direction";

export interface CellPosition {
  readonly row: number;
  readonly col: number;
}

/**
 * Compact bitmask representation of open edges.
 * Bit 0 = NORTH, Bit 1 = EAST, Bit 2 = SOUTH, Bit 3 = WEST.
 */
export type OpeningsMask = number;

export const OPENING_BITS: Record<Direction, number> = {
  [Direction.NORTH]: 1 << 0,
  [Direction.EAST]: 1 << 1,
  [Direction.SOUTH]: 1 << 2,
  [Direction.WEST]: 1 << 3,
};

export function hasOpening(mask: OpeningsMask, dir: Direction): boolean {
  return (mask & OPENING_BITS[dir]) !== 0;
}

export function setOpening(mask: OpeningsMask, dir: Direction, open: boolean): OpeningsMask {
  if (open) {
    return mask | OPENING_BITS[dir];
  }
  return mask & ~OPENING_BITS[dir];
}

/** Rotate a bitmask 90° clockwise: N->E, E->S, S->W, W->N. */
export function rotateOpenings90CW(mask: OpeningsMask): OpeningsMask {
  let result = 0;
  for (const dir of ALL_DIRECTIONS) {
    if (hasOpening(mask, dir)) {
      // CW rotation: NORTH(0)->EAST(1), EAST(1)->SOUTH(2), SOUTH(2)->WEST(3), WEST(3)->NORTH(0)
      const rotated = ((dir + 1) % 4) as Direction;
      result = setOpening(result, rotated, true);
    }
  }
  return result;
}

/** Create an openings mask from a list of open directions. */
export function openingsFromDirections(...dirs: Direction[]): OpeningsMask {
  let mask = 0;
  for (const dir of dirs) {
    mask = setOpening(mask, dir, true);
  }
  return mask;
}

/** Get all open directions from a mask. */
export function getOpenDirections(mask: OpeningsMask): Direction[] {
  return ALL_DIRECTIONS.filter((dir) => hasOpening(mask, dir));
}

export type CellOccupant = "fish" | "cat" | null;

export interface MazeCellData {
  readonly position: CellPosition;
  openings: OpeningsMask;
  rotatable: boolean;
  occupant: CellOccupant;
  /** True for cells that serve as exit anchor points. */
  isExitAnchor: boolean;
  /** True for the start cell. */
  isStart: boolean;
}

export function createCell(
  row: number,
  col: number,
  openings: OpeningsMask,
  options?: {
    rotatable?: boolean;
    isExitAnchor?: boolean;
    isStart?: boolean;
  },
): MazeCellData {
  return {
    position: { row, col },
    openings,
    rotatable: options?.rotatable ?? false,
    occupant: null,
    isExitAnchor: options?.isExitAnchor ?? false,
    isStart: options?.isStart ?? false,
  };
}

/** Check if the cell opens toward a direction, respecting the reciprocal rule. */
export function cellOpensToward(cell: MazeCellData, dir: Direction): boolean {
  return hasOpening(cell.openings, dir);
}

/** Check if both cells mutually connect (reciprocal openings). */
export function areMutuallyConnected(
  cellA: MazeCellData,
  dirFromAToB: Direction,
  cellB: MazeCellData,
): boolean {
  return (
    cellOpensToward(cellA, dirFromAToB) && cellOpensToward(cellB, oppositeDirection(dirFromAToB))
  );
}
