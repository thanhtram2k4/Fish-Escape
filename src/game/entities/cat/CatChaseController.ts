/**
 * Cat chase controller — manages pathfinding, movement, replanning, and catch detection.
 * Pure TypeScript logic. Phaser rendering is handled separately by the scene.
 */

import { type CellPosition, type MazeGraph } from "../../maze/domain";
import { type IPathfinder, PathStatus, type PathResult } from "../../ai/pathfinding";
import { CatStateMachine, CatState } from "./CatStateMachine";

export interface CatChaseConfig {
  speedPixelsPerSecond: number;
  replanFallbackMs: number;
  catchRadiusPixels: number;
  blockedRetryMs: number;
  spawnPosition: CellPosition;
}

export interface CatPositionInfo {
  /** Current logical grid cell. */
  currentCell: CellPosition;
  /** Target cell when in transit, null if idle at a cell center. */
  targetCell: CellPosition | null;
  /** Whether cat is interpolating between cells. */
  isInTransit: boolean;
  /** Pixel position for rendering. */
  pixelX: number;
  pixelY: number;
}

export interface CellToPixelFn {
  (pos: CellPosition): { x: number; y: number };
  cellSize: number;
}

export class CatChaseController {
  private readonly config: CatChaseConfig;
  private readonly graph: MazeGraph;
  private readonly pathfinder: IPathfinder;
  private readonly stateMachine: CatStateMachine;
  private readonly cellToPixel: CellToPixelFn;

  // Position state
  private _currentCell: CellPosition;
  private _targetCell: CellPosition | null = null;
  private _isInTransit: boolean = false;

  // Pixel interpolation
  private _pixelX: number = 0;
  private _pixelY: number = 0;
  private startPixelX: number = 0;
  private startPixelY: number = 0;
  private targetPixelX: number = 0;
  private targetPixelY: number = 0;
  private moveProgress: number = 0;

  // Path state
  private currentPath: CellPosition[] = [];
  private currentPathIndex: number = 0;
  private plannedGraphVersion: number = -1;
  private plannedTargetCell: CellPosition | null = null;
  private _pathStatus: PathStatus | null = null;

  // Timing
  private lastReplanTime: number = 0;
  private timeSinceLastReplan: number = 0;
  private blockedTimer: number = 0;

  // Catch tracking
  private _catchTriggered: boolean = false;

  constructor(
    config: CatChaseConfig,
    graph: MazeGraph,
    pathfinder: IPathfinder,
    cellToPixel: CellToPixelFn,
  ) {
    this.config = config;
    this.graph = graph;
    this.pathfinder = pathfinder;
    this.stateMachine = new CatStateMachine();
    this.cellToPixel = cellToPixel;
    this._currentCell = { ...config.spawnPosition };
  }

  get state(): CatState {
    return this.stateMachine.state;
  }

  get currentCell(): CellPosition {
    return { ...this._currentCell };
  }

  get targetCell(): CellPosition | null {
    return this._targetCell ? { ...this._targetCell } : null;
  }

  get isInTransit(): boolean {
    return this._isInTransit;
  }

  get positionInfo(): CatPositionInfo {
    return {
      currentCell: this.currentCell,
      targetCell: this.targetCell,
      isInTransit: this._isInTransit,
      pixelX: this._pixelX,
      pixelY: this._pixelY,
    };
  }

  get pathStatus(): PathStatus | null {
    return this._pathStatus;
  }

  get path(): readonly CellPosition[] {
    return this.currentPath;
  }

  get catchTriggered(): boolean {
    return this._catchTriggered;
  }

  get currentGraphVersion(): number {
    return this.graph.version;
  }

  get plannedVersion(): number {
    return this.plannedGraphVersion;
  }

  /** Activate the cat — spawn at configured position and request initial path. */
  spawn(fishCell: CellPosition): void {
    if (this.stateMachine.state !== CatState.Dormant) return;

    this.stateMachine.transition(CatState.Spawning);
    this._currentCell = { ...this.config.spawnPosition };

    // Set pixel position at spawn
    const center = this.cellToPixel(this._currentCell);
    this._pixelX = center.x;
    this._pixelY = center.y;

    // Set occupant
    this.graph.setOccupant(this._currentCell, "cat");

    // Request initial path
    this.replan(fishCell);

    if (
      this._pathStatus === PathStatus.Found ||
      this._pathStatus === PathStatus.StartEqualsTarget
    ) {
      this.stateMachine.transition(CatState.Chasing);
    } else {
      this.stateMachine.transition(CatState.Blocked);
    }
  }

  /**
   * Update cat movement and replanning.
   * Returns true if catch should be triggered this frame.
   */
  update(deltaMs: number, fishCell: CellPosition, fishPixelX: number, fishPixelY: number): boolean {
    const catState = this.stateMachine.state;

    if (
      catState === CatState.Disabled ||
      catState === CatState.Dormant ||
      catState === CatState.Catching
    ) {
      return false;
    }

    // Check if replan is needed
    this.timeSinceLastReplan += deltaMs;
    const needsReplan = this.shouldReplan(fishCell);

    if (needsReplan && !this._isInTransit) {
      this.replan(fishCell);
      if (
        this._pathStatus === PathStatus.Found ||
        this._pathStatus === PathStatus.StartEqualsTarget
      ) {
        if (catState === CatState.Blocked) {
          this.stateMachine.transition(CatState.Chasing);
        }
      } else {
        if (catState === CatState.Chasing) {
          this.stateMachine.transition(CatState.Blocked);
        }
      }
    }

    // Handle blocked state
    if (this.stateMachine.state === CatState.Blocked) {
      this.blockedTimer += deltaMs;
      if (this.blockedTimer >= this.config.blockedRetryMs) {
        this.blockedTimer = 0;
        this.replan(fishCell);
        if (
          this._pathStatus === PathStatus.Found ||
          this._pathStatus === PathStatus.StartEqualsTarget
        ) {
          this.stateMachine.transition(CatState.Chasing);
        }
      }
      return false;
    }

    // Move along path
    if (this.stateMachine.state === CatState.Chasing) {
      this.moveAlongPath(deltaMs);

      // Check catch
      if (!this._catchTriggered) {
        const dx = this._pixelX - fishPixelX;
        const dy = this._pixelY - fishPixelY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= this.config.catchRadiusPixels) {
          this._catchTriggered = true;
          this.stateMachine.transition(CatState.Catching);
          return true;
        }
      }
    }

    return false;
  }

  private shouldReplan(fishCell: CellPosition): boolean {
    // Graph version changed
    if (this.graph.version !== this.plannedGraphVersion) return true;

    // Fish moved to different cell
    if (
      this.plannedTargetCell &&
      (fishCell.row !== this.plannedTargetCell.row || fishCell.col !== this.plannedTargetCell.col)
    ) {
      return true;
    }

    // Path exhausted
    if (
      this.currentPath.length > 0 &&
      this.currentPathIndex >= this.currentPath.length &&
      !this._isInTransit
    ) {
      return true;
    }

    // Fallback interval
    if (this.timeSinceLastReplan >= this.config.replanFallbackMs) return true;

    // Next edge invalid (check before starting traversal)
    if (!this._isInTransit && this.currentPathIndex < this.currentPath.length) {
      const nextCell = this.currentPath[this.currentPathIndex];
      const neighbors = this.graph.getConnectedNeighbors(this._currentCell);
      const isConnected = neighbors.some((n) => n.row === nextCell.row && n.col === nextCell.col);
      if (!isConnected) return true;
    }

    return false;
  }

  private replan(fishCell: CellPosition): void {
    const result: PathResult = this.pathfinder.findPath(this._currentCell, fishCell);
    this._pathStatus = result.status;
    this.plannedGraphVersion = this.graph.version;
    this.plannedTargetCell = { ...fishCell };
    this.timeSinceLastReplan = 0;
    this.lastReplanTime = 0;

    if (result.status === PathStatus.Found) {
      this.currentPath = [...result.path];
      // Skip the first node (current position) in the path
      this.currentPathIndex = 1;
    } else if (result.status === PathStatus.StartEqualsTarget) {
      this.currentPath = [...result.path];
      this.currentPathIndex = result.path.length; // Already at target
    } else {
      this.currentPath = [];
      this.currentPathIndex = 0;
    }
  }

  private moveAlongPath(deltaMs: number): void {
    if (this._isInTransit) {
      // Continue current movement
      const cellSize = this.cellToPixel.cellSize;
      const distancePerMs = this.config.speedPixelsPerSecond / 1000;
      this.moveProgress += (deltaMs * distancePerMs) / cellSize;

      if (this.moveProgress >= 1) {
        this.completeStep();
      } else {
        this._pixelX =
          this.startPixelX + (this.targetPixelX - this.startPixelX) * this.moveProgress;
        this._pixelY =
          this.startPixelY + (this.targetPixelY - this.startPixelY) * this.moveProgress;
      }
    } else {
      // Try to start next step
      this.tryStartNextStep();
    }
  }

  private tryStartNextStep(): void {
    if (this.currentPathIndex >= this.currentPath.length) return;

    const nextCell = this.currentPath[this.currentPathIndex];

    // Verify the edge is still valid
    const neighbors = this.graph.getConnectedNeighbors(this._currentCell);
    const isConnected = neighbors.some((n) => n.row === nextCell.row && n.col === nextCell.col);
    if (!isConnected) return; // Will be caught by shouldReplan

    // Start movement
    this._targetCell = { ...nextCell };
    this._isInTransit = true;
    this.moveProgress = 0;

    const start = this.cellToPixel(this._currentCell);
    const end = this.cellToPixel(nextCell);
    this.startPixelX = start.x;
    this.startPixelY = start.y;
    this.targetPixelX = end.x;
    this.targetPixelY = end.y;
  }

  private completeStep(): void {
    if (!this._targetCell) return;

    // Update occupancy
    this.graph.setOccupant(this._currentCell, null);
    this._currentCell = this._targetCell;
    this.graph.setOccupant(this._currentCell, "cat");
    this._targetCell = null;
    this._isInTransit = false;

    // Snap to cell center
    const center = this.cellToPixel(this._currentCell);
    this._pixelX = center.x;
    this._pixelY = center.y;

    this.currentPathIndex++;
  }

  /** Disable the cat (after result or shutdown). */
  disable(): void {
    if (this.stateMachine.state !== CatState.Disabled) {
      // Clear occupancy
      if (this.stateMachine.state !== CatState.Dormant) {
        this.graph.setOccupant(this._currentCell, null);
      }
      this.stateMachine.transition(CatState.Disabled);
    }
  }

  /** Reset to initial dormant state. */
  reset(): void {
    if (this.stateMachine.state !== CatState.Dormant) {
      this.graph.setOccupant(this._currentCell, null);
    }
    this.stateMachine.reset();
    this._currentCell = { ...this.config.spawnPosition };
    this._targetCell = null;
    this._isInTransit = false;
    this.currentPath = [];
    this.currentPathIndex = 0;
    this.plannedGraphVersion = -1;
    this.plannedTargetCell = null;
    this._pathStatus = null;
    this.timeSinceLastReplan = 0;
    this.lastReplanTime = 0;
    this.blockedTimer = 0;
    this._catchTriggered = false;
    this.moveProgress = 0;
  }
}
