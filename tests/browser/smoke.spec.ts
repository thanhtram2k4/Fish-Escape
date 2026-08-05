import { test, expect } from "@playwright/test";

test.describe("Fish Escape — Smoke Tests", () => {
  test("page loads without errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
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

    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene",
      { timeout: 5000 },
    );

    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 5000 },
    );

    const scene = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.currentScene);
    expect(scene).toBe("MainMenuScene");
  });
});

test.describe("Phase 02 — Maze and Fish", () => {
  async function goToGameplay(page: import("@playwright/test").Page) {
    await page.goto("/");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.ready === true &&
        window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 10000 },
    );
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene" &&
        window.__FISH_ESCAPE_TEST__?.mazeReady === true,
      { timeout: 10000 },
    );
  }

  test("maze readiness is exposed", async ({ page }) => {
    await goToGameplay(page);
    const mazeReady = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.mazeReady);
    expect(mazeReady).toBe(true);
  });

  test("fish starts at expected position", async ({ page }) => {
    await goToGameplay(page);
    const fish = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.fish);
    expect(fish).toBeDefined();
    expect(fish!.row).toBe(5);
    expect(fish!.col).toBe(0);
  });

  test("valid key press moves fish to connected cell", async ({ page }) => {
    await goToGameplay(page);

    // Fish starts at (5,0), which opens EAST -> (5,1)
    await page.keyboard.press("ArrowRight");

    // Wait for movement to complete
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.fish?.col === 1 &&
        window.__FISH_ESCAPE_TEST__?.fish?.movementState === "idle",
      { timeout: 3000 },
    );

    const fish = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.fish);
    expect(fish!.row).toBe(5);
    expect(fish!.col).toBe(1);
  });

  test("invalid wall direction keeps fish in same cell", async ({ page }) => {
    await goToGameplay(page);

    // Fish starts at (5,0). NORTH is walled.
    await page.keyboard.press("ArrowUp");

    // Small wait to verify no movement occurs
    await page.waitForTimeout(300);

    const fish = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.fish);
    expect(fish!.row).toBe(5);
    expect(fish!.col).toBe(0);
  });

  test("multiple valid movements stay grid-aligned", async ({ page }) => {
    await goToGameplay(page);

    // Move east twice: (5,0) -> (5,1) -> (5,2)
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.fish?.col === 1 &&
        window.__FISH_ESCAPE_TEST__?.fish?.movementState === "idle",
      { timeout: 3000 },
    );

    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.fish?.col === 2 &&
        window.__FISH_ESCAPE_TEST__?.fish?.movementState === "idle",
      { timeout: 3000 },
    );

    const fish = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.fish);
    expect(fish!.row).toBe(5);
    expect(fish!.col).toBe(2);
  });

  test("Escape returns to Main Menu from gameplay", async ({ page }) => {
    await goToGameplay(page);
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 5000 },
    );
    const scene = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.currentScene);
    expect(scene).toBe("MainMenuScene");
  });

  test("restarting gameplay does not create duplicate input behavior", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    // First visit
    await goToGameplay(page);
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 5000 },
    );

    // Second visit
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene" &&
        window.__FISH_ESCAPE_TEST__?.mazeReady === true,
      { timeout: 10000 },
    );

    // Fish should start at (5,0) again
    const fish = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.fish);
    expect(fish!.row).toBe(5);
    expect(fish!.col).toBe(0);

    // Move and verify normal behavior
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.fish?.col === 1 &&
        window.__FISH_ESCAPE_TEST__?.fish?.movementState === "idle",
      { timeout: 3000 },
    );

    expect(errors).toEqual([]);
  });
});
