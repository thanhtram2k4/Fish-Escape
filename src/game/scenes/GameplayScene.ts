import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/game-config";
import {
  updateTestBridge,
  updateTestBridgeFish,
  updateTestBridgeMaze,
  updateTestBridgeRotation,
} from "../core/TestBridge";
import {
  MazeGraph,
  type CellPosition,
  RotationCoordinator,
  type OccupancyQuery,
  type RotationRejection,
} from "../maze/domain";
import { validateMazeLevel } from "../maze/domain/MazeValidator";
import { MazeRenderer } from "../maze/rendering/MazeRenderer";
import { RotatableTileView } from "../maze/rendering/RotatableTileView";
import { FishController } from "../entities/fish/FishController";
import { InputController } from "../input/InputController";
import { TilePointerController, type TileClickHandler } from "../input/TilePointerController";
import { createPhase02Level, PHASE_02_ROWS, PHASE_02_COLS } from "../maze/domain/levels/phase02";

export class GameplayScene extends Phaser.Scene implements TileClickHandler {
  private mazeGraph: MazeGraph | null = null;
  private mazeRenderer: MazeRenderer | null = null;
  private fishController: FishController | null = null;
  private inputController: InputController | null = null;
  private tilePointerController: TilePointerController | null = null;
  private rotationCoordinator: RotationCoordinator | null = null;
  private rotatableTileView: RotatableTileView | null = null;
  private escapeKey: Phaser.Input.Keyboard.Key | null = null;
  private instructionsText: Phaser.GameObjects.Text | null = null;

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

    // Create rotation coordinator
    this.rotationCoordinator = new RotationCoordinator(this.mazeGraph);

    // Set occupancy query so coordinator checks fish position
    const fishCtrl = this.fishController;
    const occupancyQuery: OccupancyQuery = {
      isCellOccupiedOrTargeted(row: number, col: number): boolean {
        const fishPos = fishCtrl.gridPosition;
        if (fishPos.row === row && fishPos.col === col) return true;
        const target = fishCtrl.targetCell;
        if (target && target.row === row && target.col === col) return true;
        return false;
      },
      isEdgeTraversalConflict(row: number, col: number): boolean {
        if (!fishCtrl.isInTransit) return false;
        // If fish is moving, both source and target are protected
        const fishPos = fishCtrl.gridPosition;
        const target = fishCtrl.targetCell;
        if (fishPos.row === row && fishPos.col === col) return true;
        if (target && target.row === row && target.col === col) return true;
        return false;
      },
    };
    this.rotationCoordinator.setOccupancyQuery(occupancyQuery);
    this.rotationCoordinator.setGamePlayingCheck(() => true); // Always playing in Phase 03

    // Create rotatable tile view
    this.rotatableTileView = new RotatableTileView(
      this,
      this.mazeRenderer,
      this.rotationCoordinator,
    );

    // Create input controllers
    this.inputController = new InputController(this);
    this.tilePointerController = new TilePointerController(
      this,
      this.mazeRenderer,
      PHASE_02_ROWS,
      PHASE_02_COLS,
      this,
    );

    // Escape to return to menu
    this.escapeKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC, false);

    // Instructions
    this.instructionsText = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT - 16,
        "Move: WASD / Arrow Keys    Rotate: Click a glowing tile    Escape: Main Menu",
        {
          fontSize: "14px",
          color: "#81d4fa",
          fontFamily: "Arial, sans-serif",
        },
      )
      .setOrigin(0.5, 0.5);

    updateTestBridge("GameplayScene", true);
    updateTestBridgeMaze(true);
    this.updateFishTestBridge();
    this.updateRotationTestBridge();
  }

  // --- TileClickHandler implementation ---

  onTileClick(pos: CellPosition): void {
    if (!this.rotationCoordinator || !this.rotatableTileView) return;

    const result = this.rotationCoordinator.requestRotation(pos);
    if (!result.accepted) {
      // Show rejection feedback if it was a rotatable tile
      const cellState = this.rotationCoordinator.getCellState(pos.row, pos.col);
      if (cellState) {
        this.rotatableTileView.showRejection(pos.row, pos.col, result.reason as RotationRejection);
      }
    }
  }

  onTileHover(pos: CellPosition | null): void {
    if (!this.rotatableTileView) return;
    this.rotatableTileView.setHoveredTile(pos?.row ?? null, pos?.col ?? null);
  }

  // --- Update loop ---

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

    // Update rotation coordinator
    if (this.rotationCoordinator) {
      const completed = this.rotationCoordinator.update(delta);
      if (completed.length > 0 && this.mazeRenderer) {
        // Re-render maze when rotations commit
        this.mazeRenderer.refresh();
      }
    }

    // Update rotatable tile visuals
    if (this.rotatableTileView) {
      this.rotatableTileView.update(delta);
    }

    // Update test bridges
    this.updateFishTestBridge();
    this.updateRotationTestBridge();
  }

  private updateFishTestBridge(): void {
    if (!this.fishController) return;
    const pos = this.fishController.gridPosition;
    const target = this.fishController.targetCell;
    updateTestBridgeFish(
      pos.row,
      pos.col,
      this.fishController.movementState,
      this.fishController.getValidDirections(),
      target?.row,
      target?.col,
    );
  }

  private updateRotationTestBridge(): void {
    if (!this.rotationCoordinator || !this.mazeGraph) return;

    const rotatableCells = this.rotationCoordinator.getRotatableCells();
    const tiles = rotatableCells.map((cell) => {
      const state = this.rotationCoordinator!.getCellState(cell.row, cell.col);
      const graphCell = this.mazeGraph!.getCell({ row: cell.row, col: cell.col });
      return {
        row: cell.row,
        col: cell.col,
        state: state?.state ?? "Idle",
        committedOpenings: graphCell?.openings ?? 0,
        visualAngle: this.rotationCoordinator!.getVisualAngleDegrees(cell.row, cell.col),
      };
    });

    updateTestBridgeRotation(tiles, this.mazeGraph.version);
  }

  private cleanupAndTransition(scene: string): void {
    this.cleanup();
    this.scene.start(scene);
  }

  private cleanup(): void {
    this.tilePointerController?.destroy();
    this.tilePointerController = null;

    this.inputController?.destroy();
    this.inputController = null;

    this.fishController?.destroy();
    this.fishController = null;

    this.rotatableTileView?.destroy();
    this.rotatableTileView = null;

    this.rotationCoordinator = null;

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
