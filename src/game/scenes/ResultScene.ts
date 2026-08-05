import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/game-config";
import { updateTestBridge } from "../core/TestBridge";

interface ResultSceneData {
  outcome?: string;
}

export class ResultScene extends Phaser.Scene {
  constructor() {
    super({ key: "ResultScene" });
  }

  create(data: ResultSceneData): void {
    const outcome = data.outcome ?? "unknown";

    // Background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x16213e);

    // Result title
    const isWin = outcome === "water";
    const titleText = isWin ? "You Escaped!" : "Game Over";
    const titleColor = isWin ? "#4caf50" : "#f44336";

    this.add
      .text(GAME_WIDTH / 2, 180, titleText, {
        fontSize: "56px",
        color: titleColor,
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0.5);

    // Outcome description
    const descriptions: Record<string, string> = {
      water: "The fish found clean water and survived!",
      soda: "The fish drank soda, got dizzy, and fainted!",
      pan: "A cartoon smoke-puff! The fish got pan-fried!",
      caught: "The cat caught the fish!",
      unknown: "Result pending — gameplay begins in Phase 02.",
    };

    this.add
      .text(GAME_WIDTH / 2, 280, descriptions[outcome] ?? descriptions["unknown"], {
        fontSize: "22px",
        color: "#b0bec5",
        fontFamily: "Arial, sans-serif",
        align: "center",
      })
      .setOrigin(0.5, 0.5);

    // Restart button
    this.createButton(GAME_WIDTH / 2, 400, "Play Again", () => {
      this.scene.start("GameplayScene");
    });

    // Main menu button
    this.createButton(GAME_WIDTH / 2, 480, "Main Menu", () => {
      this.scene.start("MainMenuScene");
    });

    // Enter restarts
    this.input.keyboard?.on("keydown-ENTER", () => {
      this.scene.start("GameplayScene");
    });

    // Escape goes to menu
    this.input.keyboard?.on("keydown-ESC", () => {
      this.scene.start("MainMenuScene");
    });

    updateTestBridge("ResultScene", true);
  }

  private createButton(x: number, y: number, label: string, action: () => void): void {
    const bg = this.add.rectangle(x, y, 260, 50, 0x1a5276);
    bg.setStrokeStyle(2, 0x4fc3f7);
    bg.setInteractive();

    const text = this.add.text(x, y, label, {
      fontSize: "24px",
      color: "#ffffff",
      fontFamily: "Arial, sans-serif",
    });
    text.setOrigin(0.5, 0.5);

    bg.on("pointerover", () => {
      bg.setFillStyle(0x2980b9);
      bg.setStrokeStyle(3, 0x4fc3f7);
    });

    bg.on("pointerout", () => {
      bg.setFillStyle(0x1a5276);
      bg.setStrokeStyle(2, 0x4fc3f7);
    });

    bg.on("pointerdown", action);
  }
}
