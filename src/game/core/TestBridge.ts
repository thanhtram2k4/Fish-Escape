/**
 * Test bridge — exposes game state for Playwright tests.
 * Only active when __ENABLE_TEST_BRIDGE__ is true (Vite "e2e" mode).
 * In normal dev and production builds, all functions are no-ops
 * and dead-code eliminated by the bundler.
 */

import { type Direction } from "../maze/domain";

export interface TestBridgeRotatableTile {
  row: number;
  col: number;
  state: string;
  committedOpenings: number;
  visualAngle: number;
}

export interface TestBridgeCat {
  state: string;
  currentCell: { row: number; col: number } | null;
  targetCell: { row: number; col: number } | null;
  isInTransit: boolean;
  pathStatus: string | null;
  pathLength: number;
  plannedGraphVersion: number;
  catchTriggered: boolean;
}

export interface TestBridgeCountdown {
  state: string;
  remainingMs: number;
  remainingSeconds: number;
  hasActivated: boolean;
}

export interface TestBridge {
  ready: boolean;
  currentScene: string;
  fish?: {
    row: number;
    col: number;
    movementState: string;
    validDirections: Direction[];
    targetRow?: number;
    targetCol?: number;
  };
  mazeReady?: boolean;
  rotation?: {
    rotatableTiles: TestBridgeRotatableTile[];
    graphVersion: number;
  };
  cat?: TestBridgeCat;
  countdown?: TestBridgeCountdown;
  gameState?: string;
  resultOutcome?: string | null;
  catchCount?: number;
  advanceTime?: (ms: number) => void;
}

declare global {
  interface Window {
    __FISH_ESCAPE_TEST__?: TestBridge;
  }
}

export function initTestBridge(): void {
  if (typeof window !== "undefined") {
    window.__FISH_ESCAPE_TEST__ = {
      ready: false,
      currentScene: "",
    };
  }
}

export function updateTestBridge(sceneName: string, ready: boolean): void {
  if (!__ENABLE_TEST_BRIDGE__) return;
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.currentScene = sceneName;
    window.__FISH_ESCAPE_TEST__.ready = ready;
  }
}

export function updateTestBridgeFish(
  row: number,
  col: number,
  movementState: string,
  validDirections: Direction[],
  targetRow?: number,
  targetCol?: number,
): void {
  if (!__ENABLE_TEST_BRIDGE__) return;
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.fish = {
      row,
      col,
      movementState,
      validDirections,
      targetRow,
      targetCol,
    };
  }
}

export function updateTestBridgeMaze(ready: boolean): void {
  if (!__ENABLE_TEST_BRIDGE__) return;
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.mazeReady = ready;
  }
}

export function updateTestBridgeRotation(
  rotatableTiles: TestBridgeRotatableTile[],
  graphVersion: number,
): void {
  if (!__ENABLE_TEST_BRIDGE__) return;
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.rotation = {
      rotatableTiles,
      graphVersion,
    };
  }
}

export function updateTestBridgeCat(cat: TestBridgeCat): void {
  if (!__ENABLE_TEST_BRIDGE__) return;
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.cat = cat;
  }
}

export function updateTestBridgeCountdown(countdown: TestBridgeCountdown): void {
  if (!__ENABLE_TEST_BRIDGE__) return;
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.countdown = countdown;
  }
}

export function updateTestBridgeGameState(state: string): void {
  if (!__ENABLE_TEST_BRIDGE__) return;
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.gameState = state;
  }
}

export function updateTestBridgeResult(outcome: string | null): void {
  if (!__ENABLE_TEST_BRIDGE__) return;
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.resultOutcome = outcome;
  }
}

export function updateTestBridgeCatchCount(count: number): void {
  if (!__ENABLE_TEST_BRIDGE__) return;
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.catchCount = count;
  }
}
