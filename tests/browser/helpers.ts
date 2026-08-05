import type { Page } from "@playwright/test";

/** Navigate to the GameplayScene with full readiness. */
export async function goToGameplay(page: Page): Promise<void> {
  await page.goto("/");
  await page.waitForFunction(
    () =>
      window.__FISH_ESCAPE_TEST__?.ready === true &&
      window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
    { timeout: 10000 },
  );
  await page.locator("canvas").click();
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () =>
      window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene" &&
      window.__FISH_ESCAPE_TEST__?.mazeReady === true,
    { timeout: 10000 },
  );
}

/**
 * Press Escape reliably — holds key long enough for Phaser's JustDown to detect it.
 * Phaser checks key state per-frame; a too-fast press/release can be missed.
 */
export async function pressEscape(page: Page): Promise<void> {
  await page.locator("canvas").focus();
  await page.keyboard.down("Escape");
  await page.waitForTimeout(100);
  await page.keyboard.up("Escape");
}

/** Advance game time by ms using the test bridge, then wait for a render frame. */
export async function advanceTime(page: Page, ms: number): Promise<void> {
  await page.evaluate((ms) => {
    window.__FISH_ESCAPE_TEST__?.advanceTime?.(ms);
  }, ms);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
}

/** Compute viewport click coordinates for a maze cell. */
export function getMazeClickCoords(
  box: { x: number; y: number; width: number; height: number },
  row: number,
  col: number,
): { x: number; y: number } {
  const scale = Math.min(box.width / 1280, box.height / 720);
  const cellSize = Math.min(Math.floor((1280 - 80) / 15), Math.floor((720 - 100) / 11));
  const mazePixelW = 15 * cellSize;
  const mazePixelH = 11 * cellSize;
  const originX = Math.floor((1280 - mazePixelW) / 2);
  const originY = Math.floor((720 - mazePixelH) / 2) + 10;
  const cx = originX + col * cellSize + cellSize / 2;
  const cy = originY + row * cellSize + cellSize / 2;
  const offsetX = box.x + (box.width - 1280 * scale) / 2;
  const offsetY = box.y + (box.height - 720 * scale) / 2;
  return { x: offsetX + cx * scale, y: offsetY + cy * scale };
}
