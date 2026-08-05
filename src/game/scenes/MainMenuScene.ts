import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT } from "../config/game-config";
import { updateTestBridge } from "../core/TestBridge";

export class MainMenuScene extends Phaser.Scene {
  private buttons: Phaser.GameObjects.Container[] = [];
  private selectedIndex = 0;

  constructor() {
    super({ key: "MainMenuScene" });
  }

  create(): void {
    this.buttons = [];
    this.selectedIndex = 0;

    // Background gradient effect using rectangles
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x16213e);
    // Decorative water-like shapes
    for (let i = 0; i < 5; i++) {
      const waveY = GAME_HEIGHT - 60 + Math.sin(i * 1.2) * 15;
      this.add.ellipse(150 + i * 250, waveY, 300, 40, 0x0a3d62, 0.3).setOrigin(0.5, 0.5);
    }

    // Title
    const title = this.add.text(GAME_WIDTH / 2, 140, "Fish Escape", {
      fontSize: "64px",
      color: "#4fc3f7",
      fontFamily: "Arial, sans-serif",
      fontStyle: "bold",
    });
    title.setOrigin(0.5, 0.5);

    const subtitle = this.add.text(GAME_WIDTH / 2, 200, "Blindbox Maze", {
      fontSize: "28px",
      color: "#81d4fa",
      fontFamily: "Arial, sans-serif",
    });
    subtitle.setOrigin(0.5, 0.5);

    // Menu buttons
    const buttonData = [
      { label: "Play", action: () => this.scene.start("GameplayScene") },
      { label: "How to Play", action: () => this.showHowToPlay() },
      { label: "Settings", action: () => this.showSettings() },
    ];

    buttonData.forEach((data, index) => {
      const btn = this.createButton(GAME_WIDTH / 2, 320 + index * 80, data.label, data.action);
      this.buttons.push(btn);
    });

    this.highlightButton(0);

    // Keyboard input
    this.input.keyboard?.on("keydown-ENTER", () => {
      this.activateButton(this.selectedIndex);
    });

    this.input.keyboard?.on("keydown-UP", () => {
      this.selectedIndex = (this.selectedIndex - 1 + this.buttons.length) % this.buttons.length;
      this.highlightButton(this.selectedIndex);
    });

    this.input.keyboard?.on("keydown-DOWN", () => {
      this.selectedIndex = (this.selectedIndex + 1) % this.buttons.length;
      this.highlightButton(this.selectedIndex);
    });

    // Prevent browser scrolling
    this.input.keyboard?.on("keydown", (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
      }
    });

    updateTestBridge("MainMenuScene", true);
  }

  private createButton(
    x: number,
    y: number,
    label: string,
    action: () => void,
  ): Phaser.GameObjects.Container {
    const bg = this.add.rectangle(0, 0, 260, 50, 0x1a5276, 1);
    bg.setStrokeStyle(2, 0x4fc3f7);

    const text = this.add.text(0, 0, label, {
      fontSize: "24px",
      color: "#ffffff",
      fontFamily: "Arial, sans-serif",
    });
    text.setOrigin(0.5, 0.5);

    const container = this.add.container(x, y, [bg, text]);
    container.setSize(260, 50);
    container.setInteractive();
    container.setData("action", action);
    container.setData("bg", bg);

    container.on("pointerover", () => {
      this.selectedIndex = this.buttons.indexOf(container);
      this.highlightButton(this.selectedIndex);
    });

    container.on("pointerdown", () => {
      action();
    });

    return container;
  }

  private highlightButton(index: number): void {
    this.buttons.forEach((btn, i) => {
      const bg = btn.getData("bg") as Phaser.GameObjects.Rectangle;
      if (i === index) {
        bg.setFillStyle(0x2980b9);
        bg.setStrokeStyle(3, 0x4fc3f7);
      } else {
        bg.setFillStyle(0x1a5276);
        bg.setStrokeStyle(2, 0x4fc3f7);
      }
    });
  }

  private activateButton(index: number): void {
    const btn = this.buttons[index];
    const action = btn.getData("action") as () => void;
    action();
  }

  private showHowToPlay(): void {
    // Simple overlay
    const overlay = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x000000,
      0.8,
    );

    const instructions = [
      "How to Play",
      "",
      "WASD or Arrow Keys — Move the fish",
      "Mouse Click — Rotate maze tiles",
      "Escape — Return to menu / Pause",
      "",
      "Guide your fish to an exit before the cat catches you!",
      "After 10 seconds, a cat will chase you.",
      "Three exits hide different outcomes — choose wisely!",
      "",
      "Press Escape to close",
    ];

    const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, instructions.join("\n"), {
      fontSize: "20px",
      color: "#ffffff",
      fontFamily: "Arial, sans-serif",
      align: "center",
      lineSpacing: 6,
    });
    text.setOrigin(0.5, 0.5);

    const closeHandler = () => {
      overlay.destroy();
      text.destroy();
      this.input.keyboard?.off("keydown-ESC", closeHandler);
    };

    this.input.keyboard?.on("keydown-ESC", closeHandler);
    overlay.setInteractive();
    overlay.on("pointerdown", closeHandler);
  }

  private showSettings(): void {
    const overlay = this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x000000,
      0.8,
    );

    const text = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      "Settings\n\nSettings will be available in a future phase.\n\nPress Escape to close",
      {
        fontSize: "24px",
        color: "#ffffff",
        fontFamily: "Arial, sans-serif",
        align: "center",
        lineSpacing: 8,
      },
    );
    text.setOrigin(0.5, 0.5);

    const closeHandler = () => {
      overlay.destroy();
      text.destroy();
      this.input.keyboard?.off("keydown-ESC", closeHandler);
    };

    this.input.keyboard?.on("keydown-ESC", closeHandler);
    overlay.setInteractive();
    overlay.on("pointerdown", closeHandler);
  }
}
