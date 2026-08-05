import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/game-config";
import { updateTestBridge } from "../core/TestBridge";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: "PreloadScene" });
  }

  preload(): void {
    // Show loading bar
    const barWidth = 320;
    const barHeight = 20;
    const barX = GAME_WIDTH / 2 - barWidth / 2;
    const barY = GAME_HEIGHT / 2;

    const bg = this.add.rectangle(GAME_WIDTH / 2, barY, barWidth, barHeight, 0x333333);
    bg.setOrigin(0.5, 0.5);

    const progressBar = this.add.rectangle(barX, barY, 0, barHeight, 0x4fc3f7);
    progressBar.setOrigin(0, 0.5);

    const loadingText = this.add.text(GAME_WIDTH / 2, barY - 40, "Loading...", {
      fontSize: "24px",
      color: "#ffffff",
      fontFamily: "Arial, sans-serif",
    });
    loadingText.setOrigin(0.5, 0.5);

    this.load.on("progress", (value: number) => {
      progressBar.width = barWidth * value;
    });

    // No assets to load in Phase 01 — placeholder loading completes instantly.
    // Future phases will load sprites, audio, etc. here.
  }

  create(): void {
    updateTestBridge("PreloadScene", true);
    this.scene.start("MainMenuScene");
  }
}
