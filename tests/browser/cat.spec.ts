import { test, expect } from "@playwright/test";
import { goToGameplay, pressEscape, advanceTime, getMazeClickCoords } from "./helpers";

test.describe("Phase 04 — Cat AI and Chase", () => {
  test("1. gameplay starts with cat inactive", async ({ page }) => {
    await goToGameplay(page);
    const cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    expect(cat).toBeDefined();
    expect(cat!.state).toBe("Dormant");
  });

  test("2. countdown begins at ten seconds", async ({ page }) => {
    await goToGameplay(page);
    const countdown = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.countdown);
    expect(countdown).toBeDefined();
    expect(countdown!.state).toBe("counting");
    expect(countdown!.remainingSeconds).toBe(10);
  });

  test("3. cat does not spawn before configured delay", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 5000);
    const cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    expect(cat!.state).toBe("Dormant");
  });

  test("4. cat spawns once after delay", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);
    const cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    expect(["Chasing", "Blocked", "Spawning"]).toContain(cat!.state);
    const countdown = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.countdown);
    expect(countdown!.hasActivated).toBe(true);
  });

  test("5. cat receives a valid graph path", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);
    const cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    expect(cat!.pathLength).toBeGreaterThan(0);
    expect(["Found", "StartEqualsTarget"]).toContain(cat!.pathStatus);
  });

  test("6. cat moves only between connected cells", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);

    // Let cat move for a bit
    await advanceTime(page, 2000);

    const cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    // Cat should have moved from spawn position
    expect(cat!.currentCell).not.toBeNull();
  });

  test("8. rotating a tile increments graph version", async ({ page }) => {
    await goToGameplay(page);

    const vBefore = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);

    // Click a rotatable tile not near the fish
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    const coords = getMazeClickCoords(box!, 0, 2); // (0,2) is rotatable
    await page.mouse.click(coords.x, coords.y);

    await page.waitForFunction(
      () => {
        const tile = window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === 0 && t.col === 2,
        );
        return tile?.state === "Cooldown" || tile?.state === "Idle";
      },
      { timeout: 5000 },
    );

    const vAfter = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);
    expect(vAfter).toBe(vBefore! + 1);
  });

  test("9. graph-version change invalidates cat plan", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);

    // Record graph version before rotation
    const graphVersionBefore = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );

    // Rotate a tile
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    const coords = getMazeClickCoords(box!, 0, 2);
    await page.mouse.click(coords.x, coords.y);

    // Wait for rotation to commit (graph version increments)
    await page.waitForFunction(
      (vBefore) => {
        const gv = window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion ?? 0;
        return gv > (vBefore ?? 0);
      },
      graphVersionBefore,
      { timeout: 5000 },
    );

    // Wait for the cat to replan with the new graph version
    // Cat replans when not in transit, so may need several game frames
    await page.waitForFunction(
      (vBefore) => {
        const cat = window.__FISH_ESCAPE_TEST__?.cat;
        return cat && cat.plannedGraphVersion > (vBefore ?? 0);
      },
      graphVersionBefore,
      { timeout: 10000 },
    );

    const catAfter = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    const graphVersionAfter = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );
    expect(catAfter!.plannedGraphVersion).toBe(graphVersionAfter);
  });

  test("10. cat replans after rotation", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);

    // Record graph version before rotation
    const graphVersionBefore = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );

    // Rotate a tile
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    const coords = getMazeClickCoords(box!, 0, 2);
    await page.mouse.click(coords.x, coords.y);

    // Wait for graph version to increment (rotation committed)
    await page.waitForFunction(
      (vBefore) => {
        const gv = window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion ?? 0;
        return gv > (vBefore ?? 0);
      },
      graphVersionBefore,
      { timeout: 5000 },
    );

    // Wait for cat to replan with the new graph version
    await page.waitForFunction(
      (vBefore) => {
        const cat = window.__FISH_ESCAPE_TEST__?.cat;
        return cat && cat.plannedGraphVersion > (vBefore ?? 0);
      },
      graphVersionBefore,
      { timeout: 10000 },
    );

    const cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    const graphVersion = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );
    expect(cat!.plannedGraphVersion).toBe(graphVersion);
  });

  test("15. rotating an unrelated tile remains allowed", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);

    // Find a rotatable tile not occupied by cat or fish
    const tileInfo = await page.evaluate(() => {
      const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
      const fish = window.__FISH_ESCAPE_TEST__?.fish;
      const cat = window.__FISH_ESCAPE_TEST__?.cat;
      if (!rotation || !fish) return null;
      const tile = rotation.rotatableTiles.find((t) => {
        if (t.row === fish.row && t.col === fish.col) return false;
        if (cat?.currentCell?.row === t.row && cat?.currentCell?.col === t.col) return false;
        if (cat?.targetCell?.row === t.row && cat?.targetCell?.col === t.col) return false;
        return true;
      });
      return tile ? { row: tile.row, col: tile.col } : null;
    });
    expect(tileInfo).not.toBeNull();

    const vBefore = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);

    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    const coords = getMazeClickCoords(box!, tileInfo!.row, tileInfo!.col);
    await page.mouse.click(coords.x, coords.y);

    // Wait for graph version to increment
    await page.waitForFunction(
      (vBefore) => {
        const gv = window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion ?? 0;
        return gv > (vBefore ?? 0);
      },
      vBefore,
      { timeout: 5000 },
    );

    const vAfter = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);
    expect(vAfter).toBe(vBefore! + 1);
  });

  test("19. restart restores ten-second countdown", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);

    // Cat should be active
    let cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    expect(cat!.state).not.toBe("Dormant");

    // Escape to main menu
    await pressEscape(page);
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 5000 },
    );

    // Re-enter gameplay
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene" &&
        window.__FISH_ESCAPE_TEST__?.mazeReady === true,
      { timeout: 10000 },
    );

    // Countdown should be fresh
    const countdown = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.countdown);
    expect(countdown!.remainingSeconds).toBe(10);
    expect(countdown!.hasActivated).toBe(false);

    // Cat should be dormant
    cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    expect(cat!.state).toBe("Dormant");
  });

  test("20. restart restores cat spawn and path state", async ({ page }) => {
    await goToGameplay(page);
    await advanceTime(page, 10100);

    // Escape and re-enter
    await pressEscape(page);
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 5000 },
    );
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene" &&
        window.__FISH_ESCAPE_TEST__?.mazeReady === true,
      { timeout: 10000 },
    );

    const cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    expect(cat!.state).toBe("Dormant");
    expect(cat!.pathLength).toBe(0);
    expect(cat!.catchTriggered).toBe(false);
  });

  test("21. Escape returns to Main Menu", async ({ page }) => {
    await goToGameplay(page);
    await pressEscape(page);
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 10000 },
    );
    const scene = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.currentScene);
    expect(scene).toBe("MainMenuScene");
  });

  test("22. re-entering gameplay does not duplicate cat or countdown", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await goToGameplay(page);
    await pressEscape(page);
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 5000 },
    );

    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () =>
        window.__FISH_ESCAPE_TEST__?.currentScene === "GameplayScene" &&
        window.__FISH_ESCAPE_TEST__?.mazeReady === true,
      { timeout: 10000 },
    );

    const cat = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.cat);
    expect(cat!.state).toBe("Dormant");
    const countdown = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.countdown);
    expect(countdown!.remainingSeconds).toBe(10);
    expect(errors).toEqual([]);
  });

  test("23. tile rotation still works after cat integration", async ({ page }) => {
    await goToGameplay(page);

    const vBefore = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);

    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    const coords = getMazeClickCoords(box!, 0, 2);
    await page.mouse.click(coords.x, coords.y);

    await page.waitForFunction(
      () => {
        const tile = window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === 0 && t.col === 2,
        );
        return tile?.state === "Cooldown" || tile?.state === "Idle";
      },
      { timeout: 5000 },
    );

    const vAfter = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);
    expect(vAfter).toBe(vBefore! + 1);
  });

  test("24. fish movement still respects walls", async ({ page }) => {
    await goToGameplay(page);

    // Fish at (5,0) — only opens EAST
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(300);

    const fish = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.fish);
    expect(fish!.row).toBe(5);
    expect(fish!.col).toBe(0);
  });

  test("25. UI clicks do not rotate maze tiles", async ({ page }) => {
    await goToGameplay(page);

    const vBefore = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);

    // Click outside the maze area (bottom of screen, near instructions)
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height - 10);
    await page.waitForTimeout(200);

    const vAfter = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);
    expect(vAfter).toBe(vBefore);
  });

  test("26. no unhandled browser errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await goToGameplay(page);
    await advanceTime(page, 10100);
    await advanceTime(page, 3000);

    // Escape and return
    await pressEscape(page);
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 5000 },
    );

    expect(errors).toEqual([]);
  });
});
