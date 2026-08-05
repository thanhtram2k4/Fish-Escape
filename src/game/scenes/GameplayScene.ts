import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/game-config";
import { updateTestBridge, updateTestBridgeFish, updateTestBridgeMaze } from "../core/TestBridge";
import { MazeGraph } from "../maze/domain";
import { validateMazeLevel } from "../maze/domain/MazeValidator";
import { MazeRenderer } from "../maze/rendering/MazeRenderer";
import { FishController } from "../entities/fish/FishController";
import { InputController } from "../input/InputController";
import { createPhase02Level, PHASE_02_ROWS, PHASE_02_COLS } from "../maze/domain/levels/phase02";

export class GameplayScene extends Phaser.Scene {
  private mazeGraph: MazeGraph | null = null;
  private mazeRenderer: MazeRenderer | null = null;
  private fishController: FishController | null = null;
  private inputController: InputController | null = null;
  private escapeKey: Phaser.Input.Keyboard.Key | null = null;

  constructor() {
    super({ key: "GameplayScene" });
  }

  create(): void {
    // Aquatic background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0a3d62);

    // Water effect — layered translucent ellipses
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const x = 130 + col * 280 + (row % 2) * 140;
        const y = 80 + row * 280;
        this.add.ellipse(x, y, 260, 50, 0x1a5276, 0.08);
      }
    }

    // Create maze
    const levelCells = createPhase02Level();
    const validation = validateMazeLevel(PHASE_02_ROWS, PHASE_02_COLS, levelCells);
    if (!validation.valid) {
      console.error("Maze validation failed:", validation.errors);
      // Still render what we can, but log errors
    }

    this.mazeGraph = new MazeGraph({
      rows: PHASE_02_ROWS,
      cols: PHASE_02_COLS,
      cells: levelCells,
    });

    // Calculate render config to center maze
    const cellSize = Math.min(
      Math.floor((GAME_WIDTH - 80) / PHASE_02_COLS),
      Math.floor((GAME_HEIGHT - 100) / PHASE_02_ROWS),
    );
    const mazePixelW = PHASE_02_COLS * cellSize;
    const mazePixelH = PHASE_02_ROWS * cellSize;
    const originX = Math.floor((GAME_WIDTH - mazePixelW) / 2);
    const originY = Math.floor((GAME_HEIGHT - mazePixelH) / 2) + 10;

    this.mazeRenderer = new MazeRenderer(this, this.mazeGraph, {
      originX,
      originY,
      cellSize,
    });

    // Create fish
    this.fishController = new FishController(this, this.mazeGraph, this.mazeRenderer);

    // Create input
    this.inputController = new InputController(this);

    // Escape to return to menu
    this.escapeKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC, false);

    // Instructions
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 16, "Move: WASD / Arrow Keys    Escape: Main Menu", {
        fontSize: "14px",
        color: "#81d4fa",
        fontFamily: "Arial, sans-serif",
      })
      .setOrigin(0.5, 0.5);

    updateTestBridge("GameplayScene", true);
    updateTestBridgeMaze(true);
    this.updateFishTestBridge();
  }

  update(_time: number, delta: number): void {
    if (!this.fishController || !this.inputController || !this.mazeGraph) return;

    // Check escape
    if (this.escapeKey && Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.cleanupAndTransition("MainMenuScene");
      return;
    }

    // Read input and request movement
    const dir = this.inputController.getDirection();
    if (dir !== null) {
      this.fishController.requestMove(dir);
    }

    // Update fish
    this.fishController.update(delta);

    // Update test bridge
    this.updateFishTestBridge();
  }

  private updateFishTestBridge(): void {
    if (!this.fishController) return;
    const pos = this.fishController.gridPosition;
    updateTestBridgeFish(
      pos.row,
      pos.col,
      this.fishController.movementState,
      this.fishController.getValidDirections(),
    );
  }

  private cleanupAndTransition(scene: string): void {
    this.cleanup();
    this.scene.start(scene);
  }

  private cleanup(): void {
    this.inputController?.destroy();
    this.inputController = null;

    this.fishController?.destroy();
    this.fishController = null;

    this.mazeRenderer?.destroy();
    this.mazeRenderer = null;

    if (this.escapeKey) {
      this.input.keyboard?.removeKey(this.escapeKey);
      this.escapeKey = null;
    }

    this.mazeGraph = null;
  }

  shutdown(): void {
    this.cleanup();
  }
}
