/**
 * Fish controller — handles grid-based movement with smooth interpolation.
 * Movement decisions are validated against MazeGraph (graph is source of truth).
 */

import Phaser from "phaser";
import { type CellPosition, type MazeGraph, Direction } from "../../maze/domain";
import { type MazeRenderer } from "../../maze/rendering/MazeRenderer";
import { FISH_SPEED, DIRECTION_BUFFER_MS } from "../../config/gameplay-config";

export type FishMovementState = "idle" | "moving";

/** Minimal pure-logic interface for unit testing fish decisions. */
export interface FishMoveDecision {
  canMove: boolean;
  targetPosition: CellPosition | null;
}

/** Validate a fish movement decision against the graph. */
export function decideFishMove(
  graph: MazeGraph,
  currentPos: CellPosition,
  direction: Direction,
): FishMoveDecision {
  if (!graph.canMove(currentPos, direction)) {
    return { canMove: false, targetPosition: null };
  }
  const targetPos = graph.getNeighborPosition(currentPos, direction);
  return { canMove: true, targetPosition: targetPos };
}

export class FishController {
  private scene: Phaser.Scene;
  private graph: MazeGraph;
  private renderer: MazeRenderer;
  private fishGraphics: Phaser.GameObjects.Graphics;

  private _gridPosition: CellPosition;
  private _movementState: FishMovementState = "idle";
  private _currentDirection: Direction = Direction.EAST;

  // Interpolation state
  private startPixelX: number = 0;
  private startPixelY: number = 0;
  private targetPixelX: number = 0;
  private targetPixelY: number = 0;
  private moveProgress: number = 0;
  private targetGridPos: CellPosition | null = null;

  // Direction buffering
  private bufferedDirection: Direction | null = null;
  private bufferTimestamp: number = 0;

  // Pixel position
  private pixelX: number = 0;
  private pixelY: number = 0;

  // Movement enabled flag
  private _enabled: boolean = true;

  constructor(scene: Phaser.Scene, graph: MazeGraph, renderer: MazeRenderer) {
    this.scene = scene;
    this.graph = graph;
    this.renderer = renderer;
    this._gridPosition = { ...graph.startPosition };

    // Set initial pixel position
    const center = renderer.cellCenter(this._gridPosition);
    this.pixelX = center.x;
    this.pixelY = center.y;

    // Set occupant
    this.graph.setOccupant(this._gridPosition, "fish");

    // Create fish graphics
    this.fishGraphics = scene.add.graphics();
    this.drawFish();
  }

  get gridPosition(): CellPosition {
    return { ...this._gridPosition };
  }

  get movementState(): FishMovementState {
    return this._movementState;
  }

  get facingDirection(): Direction {
    return this._currentDirection;
  }

  /** The cell the fish is currently moving toward, or null if idle. */
  get targetCell(): CellPosition | null {
    return this.targetGridPos ? { ...this.targetGridPos } : null;
  }

  /** Whether the fish is currently in transit between cells. */
  get isInTransit(): boolean {
    return this._movementState === "moving" && this.targetGridPos !== null;
  }

  /** Current interpolated visual X position in pixels. */
  get visualX(): number {
    return this.pixelX;
  }

  /** Current interpolated visual Y position in pixels. */
  get visualY(): number {
    return this.pixelY;
  }

  get enabled(): boolean {
    return this._enabled;
  }

  set enabled(value: boolean) {
    this._enabled = value;
  }

  /** Buffer a direction for execution when reaching next intersection. */
  bufferDirection(dir: Direction): void {
    this.bufferedDirection = dir;
    this.bufferTimestamp = Date.now();
  }

  /** Request movement in a direction. */
  requestMove(direction: Direction): void {
    if (!this._enabled) return;

    if (this._movementState === "moving") {
      // Buffer the direction for when we arrive
      this.bufferDirection(direction);
      return;
    }

    this.tryStartMove(direction);
  }

  private tryStartMove(direction: Direction): boolean {
    const decision = decideFishMove(this.graph, this._gridPosition, direction);

    if (!decision.canMove || !decision.targetPosition) {
      return false;
    }

    // Start movement
    this._currentDirection = direction;
    this._movementState = "moving";
    this.targetGridPos = decision.targetPosition;
    this.moveProgress = 0;

    const start = this.renderer.cellCenter(this._gridPosition);
    const end = this.renderer.cellCenter(decision.targetPosition);
    this.startPixelX = start.x;
    this.startPixelY = start.y;
    this.targetPixelX = end.x;
    this.targetPixelY = end.y;

    return true;
  }

  /** Update fish position. Call every frame with delta time in ms. */
  update(deltaMs: number): void {
    if (!this._enabled) return;

    if (this._movementState === "moving" && this.targetGridPos) {
      // Calculate movement progress
      const cellSize = this.renderer.cellSize;
      const distancePerMs = FISH_SPEED / 1000;
      this.moveProgress += (deltaMs * distancePerMs) / cellSize;

      if (this.moveProgress >= 1) {
        // Arrived at target
        this.completeMove();
      } else {
        // Interpolate position
        this.pixelX = this.startPixelX + (this.targetPixelX - this.startPixelX) * this.moveProgress;
        this.pixelY = this.startPixelY + (this.targetPixelY - this.startPixelY) * this.moveProgress;
      }
    }

    this.drawFish();
  }

  private completeMove(): void {
    if (!this.targetGridPos) return;

    // Update grid state
    this.graph.setOccupant(this._gridPosition, null);
    this._gridPosition = this.targetGridPos;
    this.graph.setOccupant(this._gridPosition, "fish");
    this.targetGridPos = null;
    this._movementState = "idle";

    // Snap to cell center
    const center = this.renderer.cellCenter(this._gridPosition);
    this.pixelX = center.x;
    this.pixelY = center.y;

    // Try buffered direction first
    if (this.bufferedDirection !== null) {
      const bufferAge = Date.now() - this.bufferTimestamp;
      if (bufferAge <= DIRECTION_BUFFER_MS) {
        const dir = this.bufferedDirection;
        this.bufferedDirection = null;
        if (this.tryStartMove(dir)) return;
      }
      this.bufferedDirection = null;
    }
  }

  private drawFish(): void {
    const g = this.fishGraphics;
    g.clear();

    // Fish body — draw at current pixel position
    const x = this.pixelX;
    const y = this.pixelY;
    const size = this.renderer.cellSize * 0.35;

    g.save();

    // Rotation based on facing direction
    let rotation = 0;
    switch (this._currentDirection) {
      case Direction.EAST:
        rotation = 0;
        break;
      case Direction.SOUTH:
        rotation = Math.PI / 2;
        break;
      case Direction.WEST:
        rotation = Math.PI;
        break;
      case Direction.NORTH:
        rotation = -Math.PI / 2;
        break;
    }

    // Subtle swim animation
    const time = this.scene.time.now;
    const swimOffset = Math.sin(time * 0.005) * 2;

    // Fish body (oval)
    g.fillStyle(0xff9800);
    g.fillEllipse(
      x + Math.cos(rotation) * swimOffset,
      y + Math.sin(rotation) * swimOffset,
      size * 2,
      size * 1.2,
    );

    // Tail
    const tailX = x - Math.cos(rotation) * size * 0.9 + Math.cos(rotation) * swimOffset;
    const tailY = y - Math.sin(rotation) * size * 0.9 + Math.sin(rotation) * swimOffset;
    g.fillStyle(0xf57c00);
    g.fillTriangle(
      tailX,
      tailY,
      tailX - Math.cos(rotation) * size * 0.5 + Math.cos(rotation + Math.PI / 2) * size * 0.4,
      tailY - Math.sin(rotation) * size * 0.5 + Math.sin(rotation + Math.PI / 2) * size * 0.4,
      tailX - Math.cos(rotation) * size * 0.5 - Math.cos(rotation + Math.PI / 2) * size * 0.4,
      tailY - Math.sin(rotation) * size * 0.5 - Math.sin(rotation + Math.PI / 2) * size * 0.4,
    );

    // Eye
    const eyeOffsetForward = size * 0.4;
    const eyeOffsetSide = size * 0.15;
    const eyeX =
      x +
      Math.cos(rotation) * eyeOffsetForward -
      Math.sin(rotation) * eyeOffsetSide +
      Math.cos(rotation) * swimOffset;
    const eyeY =
      y +
      Math.sin(rotation) * eyeOffsetForward +
      Math.cos(rotation) * eyeOffsetSide +
      Math.sin(rotation) * swimOffset;
    g.fillStyle(0xffffff);
    g.fillCircle(eyeX, eyeY, size * 0.18);
    g.fillStyle(0x000000);
    g.fillCircle(
      eyeX + Math.cos(rotation) * size * 0.05,
      eyeY + Math.sin(rotation) * size * 0.05,
      size * 0.09,
    );

    g.restore();
  }

  /** Get the current valid directions (for test bridge). */
  getValidDirections(): Direction[] {
    return this.graph.getValidDirections(this._gridPosition);
  }

  /** Reset fish to start position. */
  reset(): void {
    this.graph.setOccupant(this._gridPosition, null);
    this._gridPosition = { ...this.graph.startPosition };
    this.graph.setOccupant(this._gridPosition, "fish");

    const center = this.renderer.cellCenter(this._gridPosition);
    this.pixelX = center.x;
    this.pixelY = center.y;

    this._movementState = "idle";
    this._currentDirection = Direction.EAST;
    this.targetGridPos = null;
    this.bufferedDirection = null;
    this.moveProgress = 0;
    this._enabled = true;

    this.drawFish();
  }

  destroy(): void {
    this.fishGraphics.destroy();
  }
}
