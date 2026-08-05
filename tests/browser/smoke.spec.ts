import { test, expect } from "@playwright/test";

test.describe("Fish Escape — Smoke Tests", () => {
  test("page loads without errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
    // Wait for Phaser to initialize
    await page.waitForFunction(() => window.__FISH_ESCAPE_TEST__?.ready === true, {
      timeout: 10000,
    });

    expect(errors).toEqual([]);
  });

  test("canvas element exists", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => window.__FISH_ESCAPE_TEST__?.ready === true, {
      timeout: 10000,
    });

    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
  });

  test("main menu scene is active", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.ready === true &&
        window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 10000 },
    );

    const scene = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.currentScene);
    expect(scene).toBe("MainMenuScene");
  });

  test("Enter key transitions to Gameplay scene", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.ready === true &&
        window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 10000 },
    );

    // Press Enter to activate Play (first selected button)
    await page.keyboard.press("Enter");

    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene",
      { timeout: 5000 },
    );

    const scene = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.currentScene);
    expect(scene).toBe("GameplayScene");
  });

  test("Escape returns from Gameplay to MainMenu", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.ready === true &&
        window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 10000 },
    );

    // Go to gameplay
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene",
      { timeout: 5000 },
    );

    // Press Escape to return
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 5000 },
    );

    const scene = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.currentScene);
    expect(scene).toBe("MainMenuScene");
  });
});
