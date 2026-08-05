/**
 * Handles pointer (mouse) input for tile rotation.
 * Converts pointer coordinates to grid positions and dispatches rotation requests.
 * Cleans up listeners on destroy.
 */

import Phaser from "phaser";
import { type CellPosition } from "../maze/domain";
import { type MazeRenderer } from "../maze/rendering/MazeRenderer";

export interface TileClickHandler {
  onTileClick(pos: CellPosition): void;
  onTileHover(pos: CellPosition | null): void;
}

export class TilePointerController {
  private scene: Phaser.Scene;
  private renderer: MazeRenderer;
  private handler: TileClickHandler;
  private rows: number;
  private cols: number;

  private pointerDownCallback: ((pointer: Phaser.Input.Pointer) => void) | null = null;
  private pointerMoveCallback: ((pointer: Phaser.Input.Pointer) => void) | null = null;

  constructor(
    scene: Phaser.Scene,
    renderer: MazeRenderer,
    rows: number,
    cols: number,
    handler: TileClickHandler,
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.handler = handler;
    this.rows = rows;
    this.cols = cols;

    this.pointerDownCallback = (pointer: Phaser.Input.Pointer) => {
      // Only left click
      if (!pointer.leftButtonDown()) return;

      const pos = this.pointerToGrid(pointer);
      if (pos) {
        this.handler.onTileClick(pos);
      }
    };

    this.pointerMoveCallback = (pointer: Phaser.Input.Pointer) => {
      const pos = this.pointerToGrid(pointer);
      this.handler.onTileHover(pos);
    };

    scene.input.on("pointerdown", this.pointerDownCallback);
    scene.input.on("pointermove", this.pointerMoveCallback);
  }

  /** Convert a pointer position to grid coordinates. Returns null if outside maze. */
  private pointerToGrid(pointer: Phaser.Input.Pointer): CellPosition | null {
    const cellSize = this.renderer.cellSize;
    const originX = this.renderer.originX;
    const originY = this.renderer.originY;

    const col = Math.floor((pointer.x - originX) / cellSize);
    const row = Math.floor((pointer.y - originY) / cellSize);

    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return null;
    }

    return { row, col };
  }

  destroy(): void {
    if (this.pointerDownCallback) {
      this.scene.input.off("pointerdown", this.pointerDownCallback);
      this.pointerDownCallback = null;
    }
    if (this.pointerMoveCallback) {
      this.scene.input.off("pointermove", this.pointerMoveCallback);
      this.pointerMoveCallback = null;
    }
  }
}
