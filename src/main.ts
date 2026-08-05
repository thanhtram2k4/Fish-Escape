import Phaser from "phaser";
import { gameConfig } from "./game/config/game-config";
import { initTestBridge } from "./game/core/TestBridge";

// Initialize test bridge only in E2E mode (vite --mode e2e).
// Normal dev and production builds have no TestBridge global.
if (__ENABLE_TEST_BRIDGE__) {
  initTestBridge();
}

// Launch game
new Phaser.Game(gameConfig);
