import Phaser from "phaser";
import { gameConfig } from "./game/config/game-config";
import { initTestBridge } from "./game/core/TestBridge";

// Initialize test bridge for Playwright and diagnostics.
// Mutation helpers (advanceTime) are gated on __STRIP_TEST_HOOKS__.
// Build with STRIP_TEST_HOOKS=true to strip them for production deploys.
initTestBridge();

// Launch game
new Phaser.Game(gameConfig);
