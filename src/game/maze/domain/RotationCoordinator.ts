/**
 * Rotation coordinator — manages tile rotation state, validation, and graph commits.
 * Pure TypeScript — no Phaser dependency.
 */

import { type CellPosition, type OpeningsMask, rotateOpenings90CW } from "./MazeCell";
import { type MazeGraph } from "./MazeGraph";
import { ROTATION_DURATION_MS, ROTATION_COOLDOWN_MS } from "../../config/gameplay-config";

/** Rotation lifecycle states. */
export enum TileRotationState {
  Idle = "Idle",
  Rotating = "Rotating",
  Cooldown = "Cooldown",
}

/** Reasons a rotation request may be rejected. */
export enum RotationRejection {
  NotRotatable = "NotRotatable",
  Occupied = "Occupied",
  InTransit = "InTransit",
  Rotating = "Rotating",
  Cooldown = "Cooldown",
  InvalidPosition = "InvalidPosition",
  GameNotPlaying = "GameNotPlaying",
}

/** Result of a rotation request. */
export type RotationResult =
  { accepted: true; row: number; col: number } | { accepted: false; reason: RotationRejection };

/** State for a single rotatable cell. */
export interface RotatableCellState {
  readonly row: number;
  readonly col: number;
  state: TileRotationState;
  /** Elapsed time in current state (ms). */
  elapsed: number;
  /** The initial openings at level start (for reset). */
  readonly initialOpenings: OpeningsMask;
  /** The openings that will be committed when animation finishes. */
  pendingOpenings: OpeningsMask | null;
}

/** Occupancy query interface — implemented by the scene to provide fish/cat position data. */
export interface OccupancyQuery {
  /** Whether the given cell is occupied by an actor or is the target of an in-progress move. */
  isCellOccupiedOrTargeted(row: number, col: number): boolean;
  /** Whether an actor is traversing an edge connected to this cell. */
  isEdgeTraversalConflict(row: number, col: number): boolean;
}

export class RotationCoordinator {
  private readonly graph: MazeGraph;
  private readonly cellStates: Map<string, RotatableCellState> = new Map();
  private readonly rotationDuration: number;
  private readonly cooldownDuration: number;
  private occupancyQuery: OccupancyQuery | null = null;
  private gamePlayingCheck: (() => boolean) | null = null;

  constructor(
    graph: MazeGraph,
    options?: {
      rotationDurationMs?: number;
      cooldownDurationMs?: number;
    },
  ) {
    this.graph = graph;
    this.rotationDuration = options?.rotationDurationMs ?? ROTATION_DURATION_MS;
    this.cooldownDuration = options?.cooldownDurationMs ?? ROTATION_COOLDOWN_MS;

    // Initialize state for all rotatable cells
    const cells = graph.allCells();
    for (const cell of cells) {
      if (cell.rotatable) {
        const key = `${cell.position.row},${cell.position.col}`;
        this.cellStates.set(key, {
          row: cell.position.row,
          col: cell.position.col,
          state: TileRotationState.Idle,
          elapsed: 0,
          initialOpenings: cell.openings,
          pendingOpenings: null,
        });
      }
    }
  }

  setOccupancyQuery(query: OccupancyQuery): void {
    this.occupancyQuery = query;
  }

  setGamePlayingCheck(check: () => boolean): void {
    this.gamePlayingCheck = check;
  }

  /** Get all rotatable cell positions. */
  getRotatableCells(): ReadonlyArray<{ row: number; col: number }> {
    return Array.from(this.cellStates.values()).map((s) => ({ row: s.row, col: s.col }));
  }

  /** Get the rotation state for a cell. */
  getCellState(row: number, col: number): RotatableCellState | null {
    return this.cellStates.get(`${row},${col}`) ?? null;
  }

  /** Whether a cell is currently blocking entry (rotating or cooldown). */
  isCellBlocking(row: number, col: number): boolean {
    const state = this.cellStates.get(`${row},${col}`);
    if (!state) return false;
    return state.state === TileRotationState.Rotating;
  }

  /** Request a clockwise rotation on a cell. */
  requestRotation(pos: CellPosition): RotationResult {
    // Check game state
    if (this.gamePlayingCheck && !this.gamePlayingCheck()) {
      return { accepted: false, reason: RotationRejection.GameNotPlaying };
    }

    const key = `${pos.row},${pos.col}`;
    const cellState = this.cellStates.get(key);

    // Not rotatable
    if (!cellState) {
      const cell = this.graph.getCell(pos);
      if (!cell) return { accepted: false, reason: RotationRejection.InvalidPosition };
      return { accepted: false, reason: RotationRejection.NotRotatable };
    }

    // Already rotating
    if (cellState.state === TileRotationState.Rotating) {
      return { accepted: false, reason: RotationRejection.Rotating };
    }

    // In cooldown
    if (cellState.state === TileRotationState.Cooldown) {
      return { accepted: false, reason: RotationRejection.Cooldown };
    }

    // Check occupancy
    if (this.occupancyQuery) {
      if (this.occupancyQuery.isCellOccupiedOrTargeted(pos.row, pos.col)) {
        return { accepted: false, reason: RotationRejection.Occupied };
      }
      if (this.occupancyQuery.isEdgeTraversalConflict(pos.row, pos.col)) {
        return { accepted: false, reason: RotationRejection.InTransit };
      }
    } else {
      // Fallback: check graph occupant directly
      const occupant = this.graph.getOccupant(pos);
      if (occupant !== null) {
        return { accepted: false, reason: RotationRejection.Occupied };
      }
    }

    // Start rotation
    const currentCell = this.graph.getCell(pos);
    if (!currentCell) {
      return { accepted: false, reason: RotationRejection.InvalidPosition };
    }

    cellState.state = TileRotationState.Rotating;
    cellState.elapsed = 0;
    cellState.pendingOpenings = rotateOpenings90CW(currentCell.openings);

    return { accepted: true, row: pos.row, col: pos.col };
  }

  /** Advance time for all rotating/cooldown tiles. Returns cells that completed rotation. */
  update(deltaMs: number): CellPosition[] {
    const completed: CellPosition[] = [];

    for (const cellState of this.cellStates.values()) {
      if (cellState.state === TileRotationState.Rotating) {
        cellState.elapsed += deltaMs;
        if (cellState.elapsed >= this.rotationDuration) {
          // Commit rotation to graph
          this.commitRotation(cellState);
          cellState.state = TileRotationState.Cooldown;
          cellState.elapsed = 0;
          completed.push({ row: cellState.row, col: cellState.col });
        }
      } else if (cellState.state === TileRotationState.Cooldown) {
        cellState.elapsed += deltaMs;
        if (cellState.elapsed >= this.cooldownDuration) {
          cellState.state = TileRotationState.Idle;
          cellState.elapsed = 0;
        }
      }
    }

    return completed;
  }

  private commitRotation(cellState: RotatableCellState): void {
    if (cellState.pendingOpenings === null) return;

    const pos = { row: cellState.row, col: cellState.col };
    // Use graph's internal rotation which increments version
    this.graph.commitRotatedOpenings(pos, cellState.pendingOpenings);
    cellState.pendingOpenings = null;
  }

  /** Get the visual rotation progress (0-1) for a cell. */
  getRotationProgress(row: number, col: number): number {
    const state = this.cellStates.get(`${row},${col}`);
    if (!state || state.state !== TileRotationState.Rotating) return 0;
    return Math.min(state.elapsed / this.rotationDuration, 1);
  }

  /** Get the total visual angle offset for a cell (in 90-degree increments + animation). */
  getVisualAngleDegrees(row: number, col: number): number {
    const state = this.cellStates.get(`${row},${col}`);
    if (!state) return 0;

    // Count how many 90-degree rotations have been committed from initial
    const cell = this.graph.getCell({ row, col });
    if (!cell) return 0;

    // Calculate base rotation count from initial
    let baseAngle = this.countRotationsFromInitial(state, cell.openings);

    // Add animation in-progress offset
    if (state.state === TileRotationState.Rotating) {
      const progress = Math.min(state.elapsed / this.rotationDuration, 1);
      baseAngle += progress * 90;
    }

    return baseAngle;
  }

  private countRotationsFromInitial(
    state: RotatableCellState,
    currentOpenings: OpeningsMask,
  ): number {
    let mask = state.initialOpenings;
    for (let i = 0; i < 4; i++) {
      if (mask === currentOpenings) return i * 90;
      mask = rotateOpenings90CW(mask);
    }
    return 0;
  }

  /** Reset all rotatable cells to their initial orientation. */
  reset(): void {
    for (const cellState of this.cellStates.values()) {
      cellState.state = TileRotationState.Idle;
      cellState.elapsed = 0;
      cellState.pendingOpenings = null;
      // Restore initial openings via graph
      this.graph.commitRotatedOpenings(
        { row: cellState.row, col: cellState.col },
        cellState.initialOpenings,
      );
    }
  }

  get rotationDurationMs(): number {
    return this.rotationDuration;
  }

  get cooldownDurationMs(): number {
    return this.cooldownDuration;
  }
}
