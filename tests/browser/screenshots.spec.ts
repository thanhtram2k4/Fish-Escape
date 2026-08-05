import { test } from "@playwright/test";
import { goToGameplay, pressEscape, advanceTime } from "./helpers";

const SCREENSHOT_DIR = "docs/evidence/phase-04-1-screenshots";

test.describe("Phase 04.1 — Screenshot Evidence", () => {
  test("capture main menu", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.ready === true &&
        window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 10000 },
    );
    await page.screenshot({ path: `${SCREENSHOT_DIR}/01-main-menu.png` });
  });

  test("capture countdown at 10 seconds", async ({ page }) => {
    await goToGameplay(page);
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.countdown?.remainingSeconds === 10,
      { timeout: 5000 },
    );
    await page.screenshot({ path: `${SCREENSHOT_DIR}/02-countdown-10s.png` });
  });

  test("capture active cat chase", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);
    await page.waitForFunction(() => window.__FISH_ESCAPE_TEST__?.cat?.state === "Chasing", {
      timeout: 5000,
    });
    await advanceTime(page, 1500);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/03-cat-chasing.png` });
  });

  test("capture cat catch result", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);
    for (let i = 0; i < 50; i++) {
      await advanceTime(page, 500);
      const state = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.gameState);
      if (state === "RESOLVED") break;
    }
    await page.screenshot({ path: `${SCREENSHOT_DIR}/04-catch-result.png` });
  });

  test("capture restarted run", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);
    await pressEscape(page);
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 10000 },
    );
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene" &&
        window.__FISH_ESCAPE_TEST__?.mazeReady === true &&
        window.__FISH_ESCAPE_TEST__?.countdown?.remainingSeconds === 10,
      { timeout: 10000 },
    );
    await page.screenshot({ path: `${SCREENSHOT_DIR}/05-restarted-run.png` });
  });

  test("capture 1280x720 viewport", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await goToGameplay(page);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/06-viewport-1280x720.png` });
  });

  test("capture smaller viewport", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 600 });
    await goToGameplay(page);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/07-viewport-1024x600.png` });
  });
});
