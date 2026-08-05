import Phaser from "phaser";
import { BootstrapScene } from "../scenes/BootstrapScene";
import { PreloadScene } from "../scenes/PreloadScene";
import { MainMenuScene } from "../scenes/MainMenuScene";
import { GameplayScene } from "../scenes/GameplayScene";
import { ResultScene } from "../scenes/ResultScene";

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game-container",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#16213e",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootstrapScene, PreloadScene, MainMenuScene, GameplayScene, ResultScene],
  input: {
    keyboard: true,
    mouse: true,
  },
};
