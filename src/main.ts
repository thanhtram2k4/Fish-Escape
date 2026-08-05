import Phaser from "phaser";
import { gameConfig } from "./game/config/game-config";
import { initTestBridge } from "./game/core/TestBridge";

// Initialize test bridge for Playwright
initTestBridge();

// Launch game
new Phaser.Game(gameConfig);
