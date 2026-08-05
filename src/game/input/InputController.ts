/**
 * Input controller — maps keyboard events to movement intent.
 * Prevents browser scrolling on arrow keys.
 * Cleans up listeners on destroy.
 */

import Phaser from "phaser";
import { Direction } from "../maze/domain";

export class InputController {
  private scene: Phaser.Scene;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasd: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  } | null = null;
  private keydownHandler: ((event: KeyboardEvent) => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.wasd = {
        W: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
        A: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
        S: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
        D: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
      };
    }

    // Prevent browser scrolling on arrow keys
    this.keydownHandler = (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", this.keydownHandler);
  }

  /** Returns the currently pressed direction, or null if no direction is held. */
  getDirection(): Direction | null {
    if (!this.cursors || !this.wasd) return null;

    // Check in priority order: most recent press wins
    if (this.cursors.up.isDown || this.wasd.W.isDown) return Direction.NORTH;
    if (this.cursors.down.isDown || this.wasd.S.isDown) return Direction.SOUTH;
    if (this.cursors.left.isDown || this.wasd.A.isDown) return Direction.WEST;
    if (this.cursors.right.isDown || this.wasd.D.isDown) return Direction.EAST;

    return null;
  }

  /** Returns true if any movement key is currently held. */
  isMoving(): boolean {
    return this.getDirection() !== null;
  }

  destroy(): void {
    if (this.keydownHandler) {
      window.removeEventListener("keydown", this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.scene.input.keyboard && this.wasd) {
      this.scene.input.keyboard.removeKey(this.wasd.W);
      this.scene.input.keyboard.removeKey(this.wasd.A);
      this.scene.input.keyboard.removeKey(this.wasd.S);
      this.scene.input.keyboard.removeKey(this.wasd.D);
    }
    this.cursors = null;
    this.wasd = null;
  }
}
