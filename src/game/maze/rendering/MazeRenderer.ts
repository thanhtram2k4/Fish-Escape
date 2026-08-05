/**
 * Renders the maze using Phaser Graphics.
 * Derives visuals entirely from MazeGraph — no separate visual maze.
 */

import Phaser from "phaser";
import { type MazeGraph, type CellPosition, Direction, hasOpening } from "../domain";

export interface MazeRenderConfig {
  /** Top-left X of the maze area in game coordinates. */
  originX: number;
  /** Top-left Y of the maze area in game coordinates. */
  originY: number;
  /** Size of each cell in pixels. */
  cellSize: number;
  /** Wall thickness in pixels. */
  wallThickness: number;
  /** Path color. */
  pathColor: number;
  /** Wall color. */
  wallColor: number;
  /** Start cell highlight color. */
  startColor: number;
  /** Exit anchor highlight color. */
  exitColor: number;
  /** Background color behind the maze. */
  bgColor: number;
}

export const DEFAULT_RENDER_CONFIG: MazeRenderConfig = {
  originX: 40,
  originY: 20,
  cellSize: 56,
  wallThickness: 4,
  pathColor: 0x1a3a5c,
  wallColor: 0x0a1628,
  startColor: 0x2e7d32,
  exitColor: 0xf9a825,
  bgColor: 0x0d1b2a,
};

export class MazeRenderer {
  private graphics: Phaser.GameObjects.Graphics;
  private config: MazeRenderConfig;
  private graph: MazeGraph;

  constructor(scene: Phaser.Scene, graph: MazeGraph, config?: Partial<MazeRenderConfig>) {
    this.config = { ...DEFAULT_RENDER_CONFIG, ...config };
    this.graph = graph;
    this.graphics = scene.add.graphics();
    this.render();
  }

  /** Convert grid position to pixel center. */
  cellCenter(pos: CellPosition): { x: number; y: number } {
    return {
      x: this.config.originX + pos.col * this.config.cellSize + this.config.cellSize / 2,
      y: this.config.originY + pos.row * this.config.cellSize + this.config.cellSize / 2,
    };
  }

  /** Convert grid position to pixel top-left. */
  cellTopLeft(pos: CellPosition): { x: number; y: number } {
    return {
      x: this.config.originX + pos.col * this.config.cellSize,
      y: this.config.originY + pos.row * this.config.cellSize,
    };
  }

  get cellSize(): number {
    return this.config.cellSize;
  }

  get originX(): number {
    return this.config.originX;
  }

  get originY(): number {
    return this.config.originY;
  }

  render(): void {
    const g = this.graphics;
    const { cellSize, wallThickness, pathColor, wallColor, startColor, exitColor, bgColor } =
      this.config;
    const half = cellSize / 2;
    const wallHalf = wallThickness / 2;

    g.clear();

    // Draw maze background
    g.fillStyle(bgColor);
    g.fillRect(
      this.config.originX,
      this.config.originY,
      this.graph.cols * cellSize,
      this.graph.rows * cellSize,
    );

    // Draw each cell
    const cells = this.graph.allCells();
    for (const cell of cells) {
      const tl = this.cellTopLeft(cell.position);

      // Determine cell fill
      let fillColor = pathColor;
      if (cell.isStart) fillColor = startColor;
      else if (cell.isExitAnchor) fillColor = exitColor;

      // Fill the cell area
      g.fillStyle(fillColor);
      g.fillRect(tl.x, tl.y, cellSize, cellSize);

      // Draw walls where there's no opening
      g.fillStyle(wallColor);

      // North wall
      if (!hasOpening(cell.openings, Direction.NORTH)) {
        g.fillRect(tl.x, tl.y - wallHalf, cellSize, wallThickness);
      }
      // South wall
      if (!hasOpening(cell.openings, Direction.SOUTH)) {
        g.fillRect(tl.x, tl.y + cellSize - wallHalf, cellSize, wallThickness);
      }
      // West wall
      if (!hasOpening(cell.openings, Direction.WEST)) {
        g.fillRect(tl.x - wallHalf, tl.y, wallThickness, cellSize);
      }
      // East wall
      if (!hasOpening(cell.openings, Direction.EAST)) {
        g.fillRect(tl.x + cellSize - wallHalf, tl.y, wallThickness, cellSize);
      }

      // Draw corner posts (fill gaps at cell corners)
      g.fillRect(tl.x - wallHalf, tl.y - wallHalf, wallThickness, wallThickness);
      g.fillRect(tl.x + cellSize - wallHalf, tl.y - wallHalf, wallThickness, wallThickness);
      g.fillRect(tl.x - wallHalf, tl.y + cellSize - wallHalf, wallThickness, wallThickness);
      g.fillRect(
        tl.x + cellSize - wallHalf,
        tl.y + cellSize - wallHalf,
        wallThickness,
        wallThickness,
      );
    }

    // Draw subtle grid lines between connected cells (open passages)
    g.lineStyle(1, 0x1e4d6e, 0.3);
    for (const cell of cells) {
      const center = this.cellCenter(cell.position);

      if (hasOpening(cell.openings, Direction.EAST)) {
        g.lineBetween(
          center.x + half,
          center.y - half * 0.6,
          center.x + half,
          center.y + half * 0.6,
        );
      }
      if (hasOpening(cell.openings, Direction.SOUTH)) {
        g.lineBetween(
          center.x - half * 0.6,
          center.y + half,
          center.x + half * 0.6,
          center.y + half,
        );
      }
    }

    // Draw start marker
    const startCenter = this.cellCenter(this.graph.startPosition);
    g.fillStyle(0x66bb6a, 0.5);
    g.fillCircle(startCenter.x, startCenter.y, cellSize * 0.3);

    // Draw exit anchor markers
    for (const exitPos of this.graph.exitAnchors) {
      const ec = this.cellCenter(exitPos);
      g.fillStyle(0xfdd835, 0.4);
      g.fillCircle(ec.x, ec.y, cellSize * 0.25);
      // Question mark hint
      g.fillStyle(0xffffff, 0.6);
      g.fillCircle(ec.x, ec.y, cellSize * 0.08);
    }
  }

  /** Re-render the maze (call after rotation commits). */
  refresh(): void {
    this.render();
  }

  destroy(): void {
    this.graphics.destroy();
  }
}
