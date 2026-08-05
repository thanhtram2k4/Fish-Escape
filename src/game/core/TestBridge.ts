/**
 * Test bridge — exposes minimal game state for Playwright tests.
 * Not visible in production UI.
 */

import { type Direction } from "../maze/domain";

export interface TestBridgeRotatableTile {
  row: number;
  col: number;
  state: string;
  committedOpenings: number;
  visualAngle: number;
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
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.mazeReady = ready;
  }
}

export function updateTestBridgeRotation(
  rotatableTiles: TestBridgeRotatableTile[],
  graphVersion: number,
): void {
  if (typeof window !== "undefined" && window.__FISH_ESCAPE_TEST__) {
    window.__FISH_ESCAPE_TEST__.rotation = {
      rotatableTiles,
      graphVersion,
    };
  }
}
