/**
 * The maze graph — manages cells and connectivity queries.
 * Pure TypeScript — no Phaser dependency.
 */

import { Direction, ALL_DIRECTIONS, rowDelta, colDelta, oppositeDirection } from "./Direction";
import {
  type CellPosition,
  type OpeningsMask,
  type MazeCellData,
  type CellOccupant,
  cellOpensToward,
  hasOpening,
  rotateOpenings90CW,
} from "./MazeCell";

export interface MazeGraphConfig {
  rows: number;
  cols: number;
  cells: MazeCellData[];
}

export class MazeGraph {
  readonly rows: number;
  readonly cols: number;
  private readonly grid: (MazeCellData | null)[][];
  private _version: number = 0;
  private _startPosition: CellPosition;
  private _exitAnchors: CellPosition[];

  constructor(config: MazeGraphConfig) {
    this.rows = config.rows;
    this.cols = config.cols;

    // Initialize grid
    this.grid = [];
    for (let r = 0; r < this.rows; r++) {
      this.grid[r] = new Array<MazeCellData | null>(this.cols).fill(null);
    }

    // Place cells
    let startPos: CellPosition | null = null;
    const exitAnchors: CellPosition[] = [];

    for (const cell of config.cells) {
      const { row, col } = cell.position;
      this.grid[row][col] = cell;
      if (cell.isStart) {
        startPos = cell.position;
      }
      if (cell.isExitAnchor) {
        exitAnchors.push(cell.position);
      }
    }

    if (!startPos) {
      throw new Error("Maze must have exactly one start cell");
    }
    this._startPosition = startPos;
    this._exitAnchors = exitAnchors;
  }

  get version(): number {
    return this._version;
  }

  get startPosition(): CellPosition {
    return this._startPosition;
  }

  get exitAnchors(): readonly CellPosition[] {
    return this._exitAnchors;
  }

  /** Returns a copy of the cell data, or null if no cell exists at position. */
  getCell(pos: CellPosition): MazeCellData | null {
    if (!this.contains(pos)) return null;
    const cell = this.grid[pos.row][pos.col];
    return cell ? { ...cell, position: { ...cell.position } } : null;
  }

  /** Internal access without copy, for performance in tight loops. */
  private getCellDirect(pos: CellPosition): MazeCellData | null {
    if (!this.contains(pos)) return null;
    return this.grid[pos.row][pos.col];
  }

  /** Check if a position is within grid bounds. */
  contains(pos: CellPosition): boolean {
    return pos.row >= 0 && pos.row < this.rows && pos.col >= 0 && pos.col < this.cols;
  }

  /** Validate that a position has a cell. */
  validatePosition(pos: CellPosition): boolean {
    return this.contains(pos) && this.grid[pos.row][pos.col] !== null;
  }

  /** Get the neighbor position in the given direction, or null if out of bounds. */
  getNeighborPosition(from: CellPosition, dir: Direction): CellPosition | null {
    const neighbor: CellPosition = {
      row: from.row + rowDelta(dir),
      col: from.col + colDelta(dir),
    };
    if (!this.contains(neighbor)) return null;
    return neighbor;
  }

  /**
   * Check if movement from one cell to a direction is possible.
   * Requires reciprocal openings — both cells must open toward each other.
   */
  canMove(from: CellPosition, dir: Direction): boolean {
    const sourceCell = this.getCellDirect(from);
    if (!sourceCell) return false;

    if (!cellOpensToward(sourceCell, dir)) return false;

    const neighborPos = this.getNeighborPosition(from, dir);
    if (!neighborPos) return false;

    const neighborCell = this.getCellDirect(neighborPos);
    if (!neighborCell) return false;

    return hasOpening(neighborCell.openings, oppositeDirection(dir));
  }

  /** Get all connected neighbors (positions reachable via reciprocal openings). */
  getConnectedNeighbors(pos: CellPosition): CellPosition[] {
    const neighbors: CellPosition[] = [];
    for (const dir of ALL_DIRECTIONS) {
      if (this.canMove(pos, dir)) {
        const np = this.getNeighborPosition(pos, dir);
        if (np) neighbors.push(np);
      }
    }
    return neighbors;
  }

  /** Get all valid directions from a position. */
  getValidDirections(pos: CellPosition): Direction[] {
    return ALL_DIRECTIONS.filter((dir) => this.canMove(pos, dir));
  }

  /** Set the occupant of a cell. */
  setOccupant(pos: CellPosition, occupant: CellOccupant): void {
    const cell = this.getCellDirect(pos);
    if (cell) {
      cell.occupant = occupant;
    }
  }

  /** Get the occupant of a cell. */
  getOccupant(pos: CellPosition): CellOccupant {
    const cell = this.getCellDirect(pos);
    return cell?.occupant ?? null;
  }

  /** Rotate a cell 90° CW. Returns false if cell is occupied or not rotatable. */
  rotateCell(pos: CellPosition): boolean {
    const cell = this.getCellDirect(pos);
    if (!cell) return false;
    if (!cell.rotatable) return false;
    if (cell.occupant !== null) return false;

    cell.openings = rotateOpenings90CW(cell.openings);
    this._version++;
    return true;
  }

  /** Commit a pre-computed rotated openings mask. Used by RotationCoordinator. */
  commitRotatedOpenings(pos: CellPosition, newOpenings: OpeningsMask): void {
    const cell = this.getCellDirect(pos);
    if (!cell) return;
    const changed = cell.openings !== newOpenings;
    cell.openings = newOpenings;
    if (changed) this._version++;
  }

  /** Clear all occupants (for restart). */
  clearOccupants(): void {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (cell) cell.occupant = null;
      }
    }
  }

  /** Iterate over all cells (read-only copies). */
  allCells(): MazeCellData[] {
    const cells: MazeCellData[] = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (cell) cells.push({ ...cell, position: { ...cell.position } });
      }
    }
    return cells;
  }
}
