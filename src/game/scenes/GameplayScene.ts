import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/game-config";
import {
  CAT_SPEED,
  CAT_DELAY_MS,
  CAT_REPLAN_FALLBACK_MS,
  CATCH_RADIUS_PIXELS,
  CAT_BLOCKED_RETRY_MS,
} from "../config/gameplay-config";
import {
  updateTestBridge,
  updateTestBridgeFish,
  updateTestBridgeMaze,
  updateTestBridgeRotation,
  updateTestBridgeCat,
  updateTestBridgeCountdown,
  updateTestBridgeGameState,
  updateTestBridgeResult,
  updateTestBridgeCatchCount,
} from "../core/TestBridge";
import { GameStateMachine, GamePhase } from "../core/GameState";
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
import { AStarPathfinder } from "../ai/pathfinding";
import { CountdownController } from "../entities/cat/CountdownController";
import { CatChaseController, type CellToPixelFn } from "../entities/cat/CatChaseController";
import { CatState } from "../entities/cat/CatStateMachine";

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

  // Phase 04: Cat systems
  private gameState: GameStateMachine | null = null;
  private countdownController: CountdownController | null = null;
  private catChaseController: CatChaseController | null = null;
  private catGraphics: Phaser.GameObjects.Graphics | null = null;
  private countdownText: Phaser.GameObjects.Text | null = null;
  private threatText: Phaser.GameObjects.Text | null = null;
  private resultOverlay: Phaser.GameObjects.Container | null = null;
  private blockedIndicator: Phaser.GameObjects.Text | null = null;
  private catchCount: number = 0;
  private lastDisplayedCountdownSecond: number = -1;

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

    // Initialize game state
    this.gameState = new GameStateMachine();
    this.gameState.transition(GamePhase.COUNTDOWN);

    // Create countdown controller
    this.countdownController = new CountdownController(CAT_DELAY_MS);
    this.countdownController.start();

    // Create cat chase controller
    const renderer = this.mazeRenderer;
    const cellToPixel: CellToPixelFn = Object.assign(
      (pos: CellPosition) => renderer.cellCenter(pos),
      { cellSize: renderer.cellSize },
    );

    // Cat spawns at start position (same as fish start — we'll pick a nearby cell instead)
    // Use an appropriate spawn position for the cat (top-left area of the maze)
    const catSpawn: CellPosition = { row: 0, col: 1 };

    const pathfinder = new AStarPathfinder(this.mazeGraph);
    this.catChaseController = new CatChaseController(
      {
        speedPixelsPerSecond: CAT_SPEED,
        replanFallbackMs: CAT_REPLAN_FALLBACK_MS,
        catchRadiusPixels: CATCH_RADIUS_PIXELS,
        blockedRetryMs: CAT_BLOCKED_RETRY_MS,
        spawnPosition: catSpawn,
      },
      this.mazeGraph,
      pathfinder,
      cellToPixel,
    );

    // Set up combined occupancy query
    this.setupOccupancyQuery();

    // Set game playing check
    this.rotationCoordinator.setGamePlayingCheck(() => {
      if (!this.gameState) return false;
      const phase = this.gameState.phase;
      return (
        phase === GamePhase.COUNTDOWN ||
        phase === GamePhase.PLAYING ||
        phase === GamePhase.CAT_ACTIVE
      );
    });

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

    // Cat graphics
    this.catGraphics = this.add.graphics();

    // Countdown text
    this.countdownText = this.add
      .text(GAME_WIDTH / 2, 16, `Cat arrives in 10`, {
        fontSize: "18px",
        color: "#ffab40",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0);

    // Threat indicator (hidden initially)
    this.threatText = this.add
      .text(GAME_WIDTH / 2, 16, "CAT IS CHASING!", {
        fontSize: "16px",
        color: "#ff5252",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0)
      .setVisible(false);

    // Blocked indicator — reusable single text object (hidden until needed)
    this.blockedIndicator = this.add
      .text(0, 0, "?", {
        fontSize: "14px",
        color: "#ffeb3b",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0.5)
      .setVisible(false)
      .setDepth(50);

    // Instructions
    this.instructionsText = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT - 16,
        "Move: WASD / Arrow Keys    Rotate: Click a glowing tile    Escape: Main Menu    Cat arrives in 10s",
        {
          fontSize: "14px",
          color: "#81d4fa",
          fontFamily: "Arial, sans-serif",
        },
      )
      .setOrigin(0.5, 0.5);

    // Transition to PLAYING immediately (countdown handles cat delay)
    this.gameState.transition(GamePhase.PLAYING);

    // Set up test bridge time advancement (stripped with STRIP_TEST_HOOKS=true)
    if (__ENABLE_TEST_BRIDGE__ && typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
      window.__FISH_ESCAPE_TEST__.advanceTime = (ms: number) => {
        this.advanceGameTime(ms);
      };
    }

    updateTestBridge("GameplayScene", true);
    updateTestBridgeMaze(true);
    this.updateAllTestBridges();
  }

  private setupOccupancyQuery(): void {
    if (!this.rotationCoordinator || !this.fishController) return;

    const fishCtrl = this.fishController;
    const catCtrl = this.catChaseController;
    const occupancyQuery: OccupancyQuery = {
      isCellOccupiedOrTargeted(row: number, col: number): boolean {
        // Fish occupancy
        const fishPos = fishCtrl.gridPosition;
        if (fishPos.row === row && fishPos.col === col) return true;
        const fishTarget = fishCtrl.targetCell;
        if (fishTarget && fishTarget.row === row && fishTarget.col === col) return true;

        // Cat occupancy
        if (catCtrl && catCtrl.state !== CatState.Dormant && catCtrl.state !== CatState.Disabled) {
          const catPos = catCtrl.currentCell;
          if (catPos.row === row && catPos.col === col) return true;
          const catTarget = catCtrl.targetCell;
          if (catTarget && catTarget.row === row && catTarget.col === col) return true;
        }

        return false;
      },
      isEdgeTraversalConflict(row: number, col: number): boolean {
        // Fish traversal
        if (fishCtrl.isInTransit) {
          const fishPos = fishCtrl.gridPosition;
          const fishTarget = fishCtrl.targetCell;
          if (fishPos.row === row && fishPos.col === col) return true;
          if (fishTarget && fishTarget.row === row && fishTarget.col === col) return true;
        }

        // Cat traversal
        if (catCtrl && catCtrl.isInTransit) {
          const catPos = catCtrl.currentCell;
          const catTarget = catCtrl.targetCell;
          if (catPos.row === row && catPos.col === col) return true;
          if (catTarget && catTarget.row === row && catTarget.col === col) return true;
        }

        return false;
      },
    };
    this.rotationCoordinator.setOccupancyQuery(occupancyQuery);
  }

  // --- TileClickHandler implementation ---

  onTileClick(pos: CellPosition): void {
    if (!this.rotationCoordinator || !this.rotatableTileView) return;

    const result = this.rotationCoordinator.requestRotation(pos);
    if (!result.accepted) {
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
    if (!this.fishController || !this.inputController || !this.mazeGraph || !this.gameState) {
      return;
    }

    const phase = this.gameState.phase;

    // Check escape
    if (this.escapeKey && Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.cleanupAndTransition("MainMenuScene");
      return;
    }

    // Don't update gameplay if resolved
    if (phase === GamePhase.RESOLVED) return;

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
        this.mazeRenderer.refresh();
      }
    }

    // Update rotatable tile visuals
    if (this.rotatableTileView) {
      this.rotatableTileView.update(delta);
    }

    // Update countdown
    if (this.countdownController) {
      const activated = this.countdownController.update(delta);
      this.updateCountdownDisplay();

      if (activated && this.catChaseController) {
        // Spawn the cat
        this.catChaseController.spawn(this.fishController.gridPosition);
        if (this.gameState.canTransition(GamePhase.CAT_ACTIVE)) {
          this.gameState.transition(GamePhase.CAT_ACTIVE);
        }
        // Update display
        if (this.countdownText) this.countdownText.setVisible(false);
        if (this.threatText) this.threatText.setVisible(true);
      }
    }

    // Update cat
    if (
      this.catChaseController &&
      this.catChaseController.state !== CatState.Dormant &&
      this.catChaseController.state !== CatState.Disabled
    ) {
      const fishPos = this.fishController.gridPosition;
      const caught = this.catChaseController.update(
        delta,
        fishPos,
        this.fishController.visualX,
        this.fishController.visualY,
      );

      if (caught) {
        this.handleCatch();
      }

      this.drawCat();
    }

    // Update test bridges
    this.updateAllTestBridges();
  }

  /** Advance game time by a given amount (used by test bridge). */
  private advanceGameTime(ms: number): void {
    // Simulate multiple small steps for accuracy
    const stepSize = 16; // ~60fps
    let remaining = ms;
    while (remaining > 0) {
      const step = Math.min(remaining, stepSize);
      this.update(0, step);
      remaining -= step;
    }
  }

  private updateCountdownDisplay(): void {
    if (!this.countdownController || !this.countdownText) return;

    if (this.countdownController.state === "counting") {
      const seconds = this.countdownController.remainingSeconds;
      if (seconds !== this.lastDisplayedCountdownSecond) {
        this.lastDisplayedCountdownSecond = seconds;
        this.countdownText.setText(`Cat arrives in ${seconds}`);
      }
    }
  }

  private handleCatch(): void {
    if (!this.gameState) return;

    this.catchCount++;

    // Stop fish
    if (this.fishController) {
      this.fishController.enabled = false;
    }

    // Resolve game
    this.gameState.resolve("caught");

    // Show result overlay
    this.showCatchResult();
  }

  private showCatchResult(): void {
    if (this.resultOverlay) return; // Already showing

    this.resultOverlay = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);

    // Semi-transparent background
    const bg = this.add.rectangle(0, 0, 400, 300, 0x000000, 0.8);
    bg.setStrokeStyle(2, 0xff5252);
    this.resultOverlay.add(bg);

    // Title
    const title = this.add
      .text(0, -80, "Caught by the cat!", {
        fontSize: "32px",
        color: "#ff5252",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0.5);
    this.resultOverlay.add(title);

    // Description
    const desc = this.add
      .text(0, -30, "The cat was too fast this time.", {
        fontSize: "18px",
        color: "#b0bec5",
        fontFamily: "Arial, sans-serif",
      })
      .setOrigin(0.5, 0.5);
    this.resultOverlay.add(desc);

    // Restart button
    const restartBg = this.add.rectangle(0, 40, 200, 40, 0x1a5276);
    restartBg.setStrokeStyle(2, 0x4fc3f7);
    restartBg.setInteractive();
    restartBg.on("pointerdown", () => this.restartGameplay());
    restartBg.on("pointerover", () => restartBg.setFillStyle(0x2980b9));
    restartBg.on("pointerout", () => restartBg.setFillStyle(0x1a5276));
    this.resultOverlay.add(restartBg);

    const restartLabel = this.add
      .text(0, 40, "Restart", {
        fontSize: "20px",
        color: "#ffffff",
        fontFamily: "Arial, sans-serif",
      })
      .setOrigin(0.5, 0.5);
    this.resultOverlay.add(restartLabel);

    // Main Menu button
    const menuBg = this.add.rectangle(0, 100, 200, 40, 0x1a5276);
    menuBg.setStrokeStyle(2, 0x4fc3f7);
    menuBg.setInteractive();
    menuBg.on("pointerdown", () => this.cleanupAndTransition("MainMenuScene"));
    menuBg.on("pointerover", () => menuBg.setFillStyle(0x2980b9));
    menuBg.on("pointerout", () => menuBg.setFillStyle(0x1a5276));
    this.resultOverlay.add(menuBg);

    const menuLabel = this.add
      .text(0, 100, "Main Menu", {
        fontSize: "20px",
        color: "#ffffff",
        fontFamily: "Arial, sans-serif",
      })
      .setOrigin(0.5, 0.5);
    this.resultOverlay.add(menuLabel);

    // Bring to top
    this.resultOverlay.setDepth(100);

    // Hide threat text
    if (this.threatText) this.threatText.setVisible(false);
  }

  private restartGameplay(): void {
    // Clean up current state
    this.destroyResultOverlay();

    // Reset game state
    if (this.gameState) {
      this.gameState.restart();
      this.gameState.transition(GamePhase.COUNTDOWN);
      this.gameState.transition(GamePhase.PLAYING);
    }

    // Reset countdown
    if (this.countdownController) {
      this.countdownController.reset();
      this.countdownController.start();
    }
    this.lastDisplayedCountdownSecond = -1;

    // Reset cat
    if (this.catChaseController) {
      this.catChaseController.reset();
    }
    this.catchCount = 0;

    // Reset maze graph (rotations)
    if (this.rotationCoordinator) {
      this.rotationCoordinator.reset();
    }
    if (this.mazeGraph) {
      this.mazeGraph.clearOccupants();
    }

    // Reset fish
    if (this.fishController) {
      this.fishController.reset();
    }

    // Refresh maze visuals
    if (this.mazeRenderer) {
      this.mazeRenderer.refresh();
    }
    if (this.rotatableTileView) {
      this.rotatableTileView.update(0);
    }

    // Reset cat graphics
    if (this.catGraphics) {
      this.catGraphics.clear();
    }
    if (this.blockedIndicator) {
      this.blockedIndicator.setVisible(false);
    }

    // Reset countdown display
    if (this.countdownText) {
      this.countdownText.setText("Cat arrives in 10");
      this.countdownText.setVisible(true);
    }
    if (this.threatText) {
      this.threatText.setVisible(false);
    }

    // Update occupancy query (re-bind since controllers were reset)
    this.setupOccupancyQuery();

    this.updateAllTestBridges();
  }

  private drawCat(): void {
    if (!this.catGraphics || !this.catChaseController) return;

    const g = this.catGraphics;
    g.clear();

    const catState = this.catChaseController.state;
    if (catState === CatState.Dormant || catState === CatState.Disabled) return;

    const pos = this.catChaseController.positionInfo;
    const x = pos.pixelX;
    const y = pos.pixelY;
    const size = this.mazeRenderer!.cellSize * 0.35;

    // Cat body - dark gray circle
    g.fillStyle(0x424242);
    g.fillEllipse(x, y, size * 1.8, size * 1.4);

    // Ears (triangles)
    g.fillStyle(0x616161);
    g.fillTriangle(
      x - size * 0.6,
      y - size * 0.5,
      x - size * 0.3,
      y - size * 1.0,
      x - size * 0.0,
      y - size * 0.5,
    );
    g.fillTriangle(
      x + size * 0.0,
      y - size * 0.5,
      x + size * 0.3,
      y - size * 1.0,
      x + size * 0.6,
      y - size * 0.5,
    );

    // Inner ears
    g.fillStyle(0xff8a80);
    g.fillTriangle(
      x - size * 0.45,
      y - size * 0.55,
      x - size * 0.3,
      y - size * 0.85,
      x - size * 0.15,
      y - size * 0.55,
    );
    g.fillTriangle(
      x + size * 0.15,
      y - size * 0.55,
      x + size * 0.3,
      y - size * 0.85,
      x + size * 0.45,
      y - size * 0.55,
    );

    // Eyes
    g.fillStyle(0xffeb3b);
    g.fillCircle(x - size * 0.25, y - size * 0.1, size * 0.18);
    g.fillCircle(x + size * 0.25, y - size * 0.1, size * 0.18);

    // Pupils (vertical slits)
    g.fillStyle(0x000000);
    g.fillEllipse(x - size * 0.25, y - size * 0.1, size * 0.06, size * 0.2);
    g.fillEllipse(x + size * 0.25, y - size * 0.1, size * 0.06, size * 0.2);

    // Nose
    g.fillStyle(0xff8a80);
    g.fillTriangle(
      x,
      y + size * 0.05,
      x - size * 0.08,
      y + size * 0.15,
      x + size * 0.08,
      y + size * 0.15,
    );

    // Blocked state: show reusable confusion indicator
    if (this.blockedIndicator) {
      if (catState === CatState.Blocked) {
        const time = this.time.now;
        const wobble = Math.sin(time * 0.01) * 3;
        this.blockedIndicator.setPosition(x + size * 0.6 + wobble, y - size * 0.8);
        this.blockedIndicator.setVisible(true);
      } else {
        this.blockedIndicator.setVisible(false);
      }
    }

    // Catching state: brief pose
    if (catState === CatState.Catching) {
      g.lineStyle(2, 0xff5252, 0.8);
      g.strokeCircle(x, y, size * 1.2);
    }
  }

  private destroyResultOverlay(): void {
    if (this.resultOverlay) {
      this.resultOverlay.destroy(true);
      this.resultOverlay = null;
    }
  }

  private updateAllTestBridges(): void {
    this.updateFishTestBridge();
    this.updateRotationTestBridge();
    this.updateCatTestBridge();
    this.updateCountdownTestBridge();
    this.updateGameStateTestBridge();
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

  private updateCatTestBridge(): void {
    if (!this.catChaseController) return;

    const catState = this.catChaseController.state;
    const pos = this.catChaseController.positionInfo;

    updateTestBridgeCat({
      state: catState,
      currentCell:
        catState !== CatState.Dormant && catState !== CatState.Disabled ? pos.currentCell : null,
      targetCell: pos.targetCell,
      isInTransit: pos.isInTransit,
      pathStatus: this.catChaseController.pathStatus,
      pathLength: this.catChaseController.path.length,
      plannedGraphVersion: this.catChaseController.plannedVersion,
      catchTriggered: this.catChaseController.catchTriggered,
    });
    updateTestBridgeCatchCount(this.catchCount);
  }

  private updateCountdownTestBridge(): void {
    if (!this.countdownController) return;

    updateTestBridgeCountdown({
      state: this.countdownController.state,
      remainingMs: this.countdownController.remainingMs,
      remainingSeconds: this.countdownController.remainingSeconds,
      hasActivated: this.countdownController.hasActivated,
    });
  }

  private updateGameStateTestBridge(): void {
    if (!this.gameState) return;
    updateTestBridgeGameState(this.gameState.phase);
    updateTestBridgeResult(this.gameState.outcome);
  }

  private cleanupAndTransition(scene: string): void {
    this.cleanup();
    this.scene.start(scene);
  }

  private cleanup(): void {
    // Disable cat
    if (this.catChaseController) {
      this.catChaseController.disable();
    }

    // Disable countdown
    if (this.countdownController) {
      this.countdownController.disable();
    }

    // Clean up test bridge advanceTime
    if (__ENABLE_TEST_BRIDGE__ && typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
      window.__FISH_ESCAPE_TEST__.advanceTime = undefined;
    }

    this.destroyResultOverlay();

    this.tilePointerController?.destroy();
    this.tilePointerController = null;

    this.inputController?.destroy();
    this.inputController = null;

    this.fishController?.destroy();
    this.fishController = null;

    this.rotatableTileView?.destroy();
    this.rotatableTileView = null;

    this.rotationCoordinator = null;

    this.catGraphics?.destroy();
    this.catGraphics = null;

    this.blockedIndicator?.destroy();
    this.blockedIndicator = null;

    this.countdownText?.destroy();
    this.countdownText = null;

    this.threatText?.destroy();
    this.threatText = null;

    this.mazeRenderer?.destroy();
    this.mazeRenderer = null;

    if (this.escapeKey) {
      this.input.keyboard?.removeKey(this.escapeKey);
      this.escapeKey = null;
    }

    this.mazeGraph = null;
    this.gameState = null;
    this.countdownController = null;
    this.catChaseController = null;
    this.catchCount = 0;
    this.lastDisplayedCountdownSecond = -1;
  }

  shutdown(): void {
    this.cleanup();
  }
}
