/**
 * Test bridge — exposes minimal game state for Playwright tests.
 * Not visible in production UI.
 */

export interface TestBridge {
  ready: boolean;
  currentScene: string;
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
