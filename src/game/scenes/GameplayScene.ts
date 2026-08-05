import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/game-config";
import { updateTestBridge } from "../core/TestBridge";

export class GameplayScene extends Phaser.Scene {
  constructor() {
    super({ key: "GameplayScene" });
  }

  create(): void {
    // Aquatic background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0a3d62);

    // Water effect — layered translucent ellipses
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        const x = 120 + col * 220 + (row % 2) * 110;
        const y = 100 + row * 180;
        this.add.ellipse(x, y, 200, 60, 0x1a5276, 0.15);
      }
    }

    // Maze area frame
    const mazeX = 140;
    const mazeY = 60;
    const mazeW = 1000;
    const mazeH = 600;

    const frame = this.add.rectangle(
      mazeX + mazeW / 2,
      mazeY + mazeH / 2,
      mazeW,
      mazeH,
      0x0d2137,
      0.8,
    );
    frame.setStrokeStyle(3, 0x4fc3f7);

    // Placeholder fish (simple triangle/diamond shape)
    const fishX = mazeX + 80;
    const fishY = mazeY + mazeH / 2;

    const fish = this.add.polygon(fishX, fishY, [0, -15, 25, 0, 0, 15, -10, 0], 0xff9800);
    fish.setStrokeStyle(2, 0xffb74d);

    // Fish eye
    this.add.circle(fishX + 8, fishY - 4, 3, 0xffffff);
    this.add.circle(fishX + 9, fishY - 4, 1.5, 0x000000);

    // Placeholder text
    const infoText = this.add.text(
      GAME_WIDTH / 2,
      mazeY + mazeH / 2,
      "Gameplay systems begin in Phase 02\n\nMaze, movement, cat AI, and blind-box exits\nwill be implemented in upcoming phases.",
      {
        fontSize: "22px",
        color: "#81d4fa",
        fontFamily: "Arial, sans-serif",
        align: "center",
        lineSpacing: 8,
      },
    );
    infoText.setOrigin(0.5, 0.5);

    // Phase indicator
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 30, "Phase 01 — Foundation", {
        fontSize: "14px",
        color: "#4fc3f7",
        fontFamily: "Arial, sans-serif",
      })
      .setOrigin(0.5, 0.5);

    // Escape to return to menu
    this.input.keyboard?.on("keydown-ESC", () => {
      this.scene.start("MainMenuScene");
    });

    // Prevent browser scroll
    this.input.keyboard?.on("keydown", (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
      }
    });

    // Temporary: press R to go to result scene (for testing flow)
    this.input.keyboard?.on("keydown-R", () => {
      this.scene.start("ResultScene", { outcome: "water" });
    });

    updateTestBridge("GameplayScene", true);
  }
}
