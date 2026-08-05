/**
 * Renders visual indicators for rotatable tiles: idle glow, hover, rotation animation,
 * cooldown, and rejection feedback.
 */

import Phaser from "phaser";
import {
  type RotationCoordinator,
  TileRotationState,
  type RotationRejection,
} from "../domain/RotationCoordinator";
import { type MazeRenderer } from "./MazeRenderer";

interface TileViewEntry {
  row: number;
  col: number;
  graphics: Phaser.GameObjects.Graphics;
  hovered: boolean;
  rejectFlashTimer: number;
}

export class RotatableTileView {
  private scene: Phaser.Scene;
  private renderer: MazeRenderer;
  private coordinator: RotationCoordinator;
  private tiles: TileViewEntry[] = [];
  private hoveredTile: TileViewEntry | null = null;

  // Colors
  private static readonly IDLE_COLOR = 0x4fc3f7;
  private static readonly IDLE_ALPHA = 0.25;
  private static readonly HOVER_COLOR = 0x4fc3f7;
  private static readonly HOVER_ALPHA = 0.5;
  private static readonly ROTATING_COLOR = 0xffa726;
  private static readonly ROTATING_ALPHA = 0.4;
  private static readonly COOLDOWN_COLOR = 0x4fc3f7;
  private static readonly COOLDOWN_ALPHA = 0.12;
  private static readonly REJECT_COLOR = 0xef5350;
  private static readonly REJECT_ALPHA = 0.5;
  private static readonly REJECT_DURATION_MS = 200;

  constructor(scene: Phaser.Scene, renderer: MazeRenderer, coordinator: RotationCoordinator) {
    this.scene = scene;
    this.renderer = renderer;
    this.coordinator = coordinator;

    const rotatableCells = coordinator.getRotatableCells();
    for (const cell of rotatableCells) {
      const graphics = scene.add.graphics();
      this.tiles.push({
        row: cell.row,
        col: cell.col,
        graphics,
        hovered: false,
        rejectFlashTimer: 0,
      });
    }

    this.drawAll();
  }

  /** Update visuals each frame. */
  update(deltaMs: number): void {
    for (const tile of this.tiles) {
      if (tile.rejectFlashTimer > 0) {
        tile.rejectFlashTimer = Math.max(0, tile.rejectFlashTimer - deltaMs);
      }
    }
    this.drawAll();
  }

  /** Set which tile the pointer is hovering over. */
  setHoveredTile(row: number | null, col: number | null): void {
    for (const tile of this.tiles) {
      tile.hovered = row !== null && col !== null && tile.row === row && tile.col === col;
    }
    this.hoveredTile =
      row !== null && col !== null
        ? (this.tiles.find((t) => t.row === row && t.col === col) ?? null)
        : null;
  }

  /** Flash rejection feedback on a tile. */
  showRejection(row: number, col: number, _reason: RotationRejection): void {
    const tile = this.tiles.find((t) => t.row === row && t.col === col);
    if (tile) {
      tile.rejectFlashTimer = RotatableTileView.REJECT_DURATION_MS;
    }
  }

  private drawAll(): void {
    const cellSize = this.renderer.cellSize;
    const inset = 2;

    for (const tile of this.tiles) {
      const g = tile.graphics;
      g.clear();

      const tl = this.renderer.cellTopLeft({ row: tile.row, col: tile.col });
      const state = this.coordinator.getCellState(tile.row, tile.col);
      const tileState = state?.state ?? TileRotationState.Idle;

      // Determine color and alpha
      let color: number;
      let alpha: number;

      if (tile.rejectFlashTimer > 0) {
        color = RotatableTileView.REJECT_COLOR;
        alpha = RotatableTileView.REJECT_ALPHA;
      } else if (tileState === TileRotationState.Rotating) {
        color = RotatableTileView.ROTATING_COLOR;
        alpha = RotatableTileView.ROTATING_ALPHA;
      } else if (tileState === TileRotationState.Cooldown) {
        color = RotatableTileView.COOLDOWN_COLOR;
        alpha = RotatableTileView.COOLDOWN_ALPHA;
      } else if (tile.hovered) {
        color = RotatableTileView.HOVER_COLOR;
        alpha = RotatableTileView.HOVER_ALPHA;
      } else {
        color = RotatableTileView.IDLE_COLOR;
        alpha = RotatableTileView.IDLE_ALPHA;
      }

      // Draw border glow
      g.lineStyle(2, color, alpha);
      g.strokeRect(tl.x + inset, tl.y + inset, cellSize - inset * 2, cellSize - inset * 2);

      // Draw small corner rotation indicators (for idle/hover)
      if (tileState === TileRotationState.Idle || tile.hovered) {
        const cornerSize = cellSize * 0.12;
        const cx = tl.x + cellSize / 2;
        const cy = tl.y + cellSize / 2;
        const radius = cellSize * 0.35;

        g.lineStyle(1.5, color, alpha * 1.5);
        // Draw small arc indicator (simplified rotation arrow)
        g.beginPath();
        g.arc(cx, cy, radius, -Math.PI * 0.3, Math.PI * 0.3, false, 0.1);
        g.strokePath();

        // Arrow head
        const arrowAngle = Math.PI * 0.3;
        const ax = cx + Math.cos(arrowAngle) * radius;
        const ay = cy + Math.sin(arrowAngle) * radius;
        g.fillStyle(color, alpha * 1.5);
        g.fillTriangle(
          ax + cornerSize * 0.4,
          ay,
          ax - cornerSize * 0.2,
          ay - cornerSize * 0.3,
          ax - cornerSize * 0.2,
          ay + cornerSize * 0.3,
        );
      }
    }
  }

  /** Check if a grid position is a rotatable tile. */
  isRotatableTile(row: number, col: number): boolean {
    return this.tiles.some((t) => t.row === row && t.col === col);
  }

  destroy(): void {
    for (const tile of this.tiles) {
      tile.graphics.destroy();
    }
    this.tiles = [];
    this.hoveredTile = null;
  }
}
