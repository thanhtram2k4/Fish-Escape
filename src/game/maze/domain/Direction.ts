/**
 * Cardinal directions for maze connectivity.
 * Pure TypeScript — no Phaser dependency.
 */

export enum Direction {
  NORTH = 0,
  EAST = 1,
  SOUTH = 2,
  WEST = 3,
}

/** All four directions in deterministic order. */
export const ALL_DIRECTIONS: readonly Direction[] = [
  Direction.NORTH,
  Direction.EAST,
  Direction.SOUTH,
  Direction.WEST,
] as const;

/** Returns the opposite direction. */
export function oppositeDirection(dir: Direction): Direction {
  switch (dir) {
    case Direction.NORTH:
      return Direction.SOUTH;
    case Direction.SOUTH:
      return Direction.NORTH;
    case Direction.EAST:
      return Direction.WEST;
    case Direction.WEST:
      return Direction.EAST;
  }
}

/** Row delta for moving in a direction (positive = down). */
export function rowDelta(dir: Direction): number {
  switch (dir) {
    case Direction.NORTH:
      return -1;
    case Direction.SOUTH:
      return 1;
    case Direction.EAST:
    case Direction.WEST:
      return 0;
  }
}

/** Column delta for moving in a direction (positive = right). */
export function colDelta(dir: Direction): number {
  switch (dir) {
    case Direction.EAST:
      return 1;
    case Direction.WEST:
      return -1;
    case Direction.NORTH:
    case Direction.SOUTH:
      return 0;
  }
}

/** Human-readable name for a direction. */
export function directionName(dir: Direction): string {
  switch (dir) {
    case Direction.NORTH:
      return "NORTH";
    case Direction.EAST:
      return "EAST";
    case Direction.SOUTH:
      return "SOUTH";
    case Direction.WEST:
      return "WEST";
  }
}
