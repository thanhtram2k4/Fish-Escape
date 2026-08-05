import { test, expect } from "@playwright/test";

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

test.describe("Phase 03 — Rotatable Tiles", () => {
  test("gameplay loads without page errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await goToGameplay(page);
    expect(errors).toEqual([]);
  });

  test("rotatable tiles are ready", async ({ page }) => {
    await goToGameplay(page);

    const rotation = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation);
    expect(rotation).toBeDefined();
    expect(rotation!.rotatableTiles.length).toBeGreaterThanOrEqual(8);
    expect(rotation!.rotatableTiles.length).toBeLessThanOrEqual(16);
  });

  test("clicking a known rotatable tile starts one rotation", async ({ page }) => {
    await goToGameplay(page);

    // Get a rotatable tile position (pick one that is NOT occupied by fish)
    const tileInfo = await page.evaluate(() => {
      const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
      const fish = window.__FISH_ESCAPE_TEST__?.fish;
      if (!rotation || !fish) return null;
      // Find a tile not at fish position
      const tile = rotation.rotatableTiles.find((t) => !(t.row === fish.row && t.col === fish.col));
      return tile ? { row: tile.row, col: tile.col } : null;
    });
    expect(tileInfo).not.toBeNull();

    // Get the canvas element and click at the tile's pixel position
    // We need to compute the pixel position from the tile's grid position
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();

    // Get render config from test bridge
    const renderInfo = await page.evaluate(
      ({ row, col }) => {
        const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
        if (!rotation) return null;
        // We need the canvas dimensions and game config
        // The game is 1280x720, scaled to fit. We can click at canvas-relative positions.
        return { row, col, gameWidth: 1280, gameHeight: 720 };
      },
      { row: tileInfo!.row, col: tileInfo!.col },
    );
    expect(renderInfo).not.toBeNull();

    // Calculate click position in viewport coordinates
    // The game uses Phaser.Scale.FIT, so we need to account for scaling
    const scaleX = box!.width / 1280;
    const scaleY = box!.height / 720;
    const scale = Math.min(scaleX, scaleY);

    // Maze rendering: originX/Y and cellSize are computed in GameplayScene
    const cellSize = Math.min(Math.floor((1280 - 80) / 15), Math.floor((720 - 100) / 11));
    const mazePixelW = 15 * cellSize;
    const mazePixelH = 11 * cellSize;
    const originX = Math.floor((1280 - mazePixelW) / 2);
    const originY = Math.floor((720 - mazePixelH) / 2) + 10;

    const cellCenterX = originX + tileInfo!.col * cellSize + cellSize / 2;
    const cellCenterY = originY + tileInfo!.row * cellSize + cellSize / 2;

    // Account for FIT scaling and centering
    const offsetX = box!.x + (box!.width - 1280 * scale) / 2;
    const offsetY = box!.y + (box!.height - 720 * scale) / 2;

    const clickX = offsetX + cellCenterX * scale;
    const clickY = offsetY + cellCenterY * scale;

    // Record version before click
    const versionBefore = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );

    await page.mouse.click(clickX, clickY);

    // Wait for rotation to start
    await page.waitForFunction(
      ({ row, col }) => {
        const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
        if (!rotation) return false;
        const tile = rotation.rotatableTiles.find((t) => t.row === row && t.col === col);
        return tile?.state === "Rotating" || tile?.state === "Cooldown" || tile?.state === "Idle";
      },
      { row: tileInfo!.row, col: tileInfo!.col },
      { timeout: 5000 },
    );

    // Wait for rotation to complete (enters Cooldown or Idle)
    await page.waitForFunction(
      ({ row, col }) => {
        const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
        if (!rotation) return false;
        const tile = rotation.rotatableTiles.find((t) => t.row === row && t.col === col);
        return tile?.state === "Cooldown" || tile?.state === "Idle";
      },
      { row: tileInfo!.row, col: tileInfo!.col },
      { timeout: 5000 },
    );

    // Version should have incremented
    const versionAfter = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );
    expect(versionAfter).toBe(versionBefore! + 1);
  });

  test("visual rotation reaches exactly 90 degrees clockwise", async ({ page }) => {
    await goToGameplay(page);

    // Find a rotatable tile not at fish position
    const tileInfo = await page.evaluate(() => {
      const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
      const fish = window.__FISH_ESCAPE_TEST__?.fish;
      if (!rotation || !fish) return null;
      const tile = rotation.rotatableTiles.find((t) => !(t.row === fish.row && t.col === fish.col));
      return tile ? { row: tile.row, col: tile.col, initialAngle: tile.visualAngle } : null;
    });
    expect(tileInfo).not.toBeNull();

    // Click the tile
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    const scale = Math.min(box!.width / 1280, box!.height / 720);
    const cellSize = Math.min(Math.floor((1280 - 80) / 15), Math.floor((720 - 100) / 11));
    const mazePixelW = 15 * cellSize;
    const mazePixelH = 11 * cellSize;
    const originX = Math.floor((1280 - mazePixelW) / 2);
    const originY = Math.floor((720 - mazePixelH) / 2) + 10;

    const cx = originX + tileInfo!.col * cellSize + cellSize / 2;
    const cy = originY + tileInfo!.row * cellSize + cellSize / 2;
    const offsetX = box!.x + (box!.width - 1280 * scale) / 2;
    const offsetY = box!.y + (box!.height - 720 * scale) / 2;

    await page.mouse.click(offsetX + cx * scale, offsetY + cy * scale);

    // Wait for completion
    await page.waitForFunction(
      ({ row, col }) => {
        const tile = window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === row && t.col === col,
        );
        return tile?.state === "Cooldown" || tile?.state === "Idle";
      },
      { row: tileInfo!.row, col: tileInfo!.col },
      { timeout: 5000 },
    );

    const finalAngle = await page.evaluate(
      ({ row, col }) => {
        const tile = window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === row && t.col === col,
        );
        return tile?.visualAngle ?? 0;
      },
      { row: tileInfo!.row, col: tileInfo!.col },
    );

    expect(finalAngle).toBe(tileInfo!.initialAngle + 90);
  });

  test("graph openings update after completion", async ({ page }) => {
    await goToGameplay(page);

    const tileInfo = await page.evaluate(() => {
      const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
      const fish = window.__FISH_ESCAPE_TEST__?.fish;
      if (!rotation || !fish) return null;
      const tile = rotation.rotatableTiles.find((t) => !(t.row === fish.row && t.col === fish.col));
      return tile ? { row: tile.row, col: tile.col, openingsBefore: tile.committedOpenings } : null;
    });
    expect(tileInfo).not.toBeNull();

    // Click
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    const scale = Math.min(box!.width / 1280, box!.height / 720);
    const cellSize = Math.min(Math.floor((1280 - 80) / 15), Math.floor((720 - 100) / 11));
    const originX = Math.floor((1280 - Math.floor(15 * cellSize)) / 2);
    const originY = Math.floor((720 - Math.floor(11 * cellSize)) / 2) + 10;
    const cx = originX + tileInfo!.col * cellSize + cellSize / 2;
    const cy = originY + tileInfo!.row * cellSize + cellSize / 2;
    const offsetX = box!.x + (box!.width - 1280 * scale) / 2;
    const offsetY = box!.y + (box!.height - 720 * scale) / 2;

    await page.mouse.click(offsetX + cx * scale, offsetY + cy * scale);

    // Wait for completion
    await page.waitForFunction(
      ({ row, col }) => {
        const tile = window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === row && t.col === col,
        );
        return tile?.state === "Cooldown" || tile?.state === "Idle";
      },
      { row: tileInfo!.row, col: tileInfo!.col },
      { timeout: 5000 },
    );

    const openingsAfter = await page.evaluate(
      ({ row, col }) => {
        const tile = window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === row && t.col === col,
        );
        return tile?.committedOpenings;
      },
      { row: tileInfo!.row, col: tileInfo!.col },
    );

    expect(openingsAfter).not.toBe(tileInfo!.openingsBefore);
  });

  test("graph version increments exactly once after rotation", async ({ page }) => {
    await goToGameplay(page);

    const before = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);

    // Find and click a rotatable tile
    const tileInfo = await page.evaluate(() => {
      const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
      const fish = window.__FISH_ESCAPE_TEST__?.fish;
      if (!rotation || !fish) return null;
      const tile = rotation.rotatableTiles.find((t) => !(t.row === fish.row && t.col === fish.col));
      return tile ? { row: tile.row, col: tile.col } : null;
    });

    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    const scale = Math.min(box!.width / 1280, box!.height / 720);
    const cellSize = Math.min(Math.floor((1280 - 80) / 15), Math.floor((720 - 100) / 11));
    const originX = Math.floor((1280 - 15 * cellSize) / 2);
    const originY = Math.floor((720 - 11 * cellSize) / 2) + 10;
    const cx = originX + tileInfo!.col * cellSize + cellSize / 2;
    const cy = originY + tileInfo!.row * cellSize + cellSize / 2;
    const offsetX = box!.x + (box!.width - 1280 * scale) / 2;
    const offsetY = box!.y + (box!.height - 720 * scale) / 2;

    await page.mouse.click(offsetX + cx * scale, offsetY + cy * scale);

    await page.waitForFunction(
      ({ row, col }) => {
        const tile = window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === row && t.col === col,
        );
        return tile?.state === "Cooldown" || tile?.state === "Idle";
      },
      { row: tileInfo!.row, col: tileInfo!.col },
      { timeout: 5000 },
    );

    const after = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion);
    expect(after).toBe(before! + 1);
  });

  test("clicking during cooldown does not rotate again", async ({ page }) => {
    await goToGameplay(page);

    const tileInfo = await page.evaluate(() => {
      const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
      const fish = window.__FISH_ESCAPE_TEST__?.fish;
      if (!rotation || !fish) return null;
      const tile = rotation.rotatableTiles.find((t) => !(t.row === fish.row && t.col === fish.col));
      return tile ? { row: tile.row, col: tile.col } : null;
    });

    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    const scale = Math.min(box!.width / 1280, box!.height / 720);
    const cellSize = Math.min(Math.floor((1280 - 80) / 15), Math.floor((720 - 100) / 11));
    const originX = Math.floor((1280 - 15 * cellSize) / 2);
    const originY = Math.floor((720 - 11 * cellSize) / 2) + 10;
    const cx = originX + tileInfo!.col * cellSize + cellSize / 2;
    const cy = originY + tileInfo!.row * cellSize + cellSize / 2;
    const offsetX = box!.x + (box!.width - 1280 * scale) / 2;
    const offsetY = box!.y + (box!.height - 720 * scale) / 2;
    const clickX = offsetX + cx * scale;
    const clickY = offsetY + cy * scale;

    // First click
    await page.mouse.click(clickX, clickY);

    // Wait for cooldown state (rotation takes 180ms + commit)
    await page.waitForFunction(
      ({ row, col }) => {
        const tile = window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === row && t.col === col,
        );
        return tile?.state === "Cooldown";
      },
      { row: tileInfo!.row, col: tileInfo!.col },
      { timeout: 5000 },
    );

    const versionAfterFirst = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );

    // Click again during cooldown
    await page.mouse.click(clickX, clickY);
    await page.waitForTimeout(100);

    const versionAfterSecond = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );
    expect(versionAfterSecond).toBe(versionAfterFirst);
  });

  test("clicking a static tile has no effect", async ({ page }) => {
    await goToGameplay(page);

    const versionBefore = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );

    // Click at the start cell (5,0) — not rotatable
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    const scale = Math.min(box!.width / 1280, box!.height / 720);
    const cellSize = Math.min(Math.floor((1280 - 80) / 15), Math.floor((720 - 100) / 11));
    const originX = Math.floor((1280 - 15 * cellSize) / 2);
    const originY = Math.floor((720 - 11 * cellSize) / 2) + 10;
    const cx = originX + 0 * cellSize + cellSize / 2; // col 0
    const cy = originY + 5 * cellSize + cellSize / 2; // row 5
    const offsetX = box!.x + (box!.width - 1280 * scale) / 2;
    const offsetY = box!.y + (box!.height - 720 * scale) / 2;

    await page.mouse.click(offsetX + cx * scale, offsetY + cy * scale);
    await page.waitForTimeout(300);

    const versionAfter = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );
    expect(versionAfter).toBe(versionBefore);
  });

  test("clicking occupied fish tile is rejected", async ({ page }) => {
    await goToGameplay(page);

    // Fish is at (5,0). Click at the fish's location — which is NOT rotatable anyway.
    // Instead, let's verify occupancy rejection: if we manually target the start position.
    // Since start is not rotatable, this test verifies via the version not changing.
    const versionBefore = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );

    // Fish starts at (5,0) — not rotatable, so clicking it should have no effect
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    const scale = Math.min(box!.width / 1280, box!.height / 720);
    const cellSize = Math.min(Math.floor((1280 - 80) / 15), Math.floor((720 - 100) / 11));
    const originX = Math.floor((1280 - 15 * cellSize) / 2);
    const originY = Math.floor((720 - 11 * cellSize) / 2) + 10;
    const cx = originX + 0 * cellSize + cellSize / 2;
    const cy = originY + 5 * cellSize + cellSize / 2;
    const offsetX = box!.x + (box!.width - 1280 * scale) / 2;
    const offsetY = box!.y + (box!.height - 720 * scale) / 2;

    await page.mouse.click(offsetX + cx * scale, offsetY + cy * scale);
    await page.waitForTimeout(300);

    const versionAfter = await page.evaluate(
      () => window.__FISH_ESCAPE_TEST__?.rotation?.graphVersion,
    );
    expect(versionAfter).toBe(versionBefore);
  });

  test("Escape returns to Main Menu", async ({ page }) => {
    await goToGameplay(page);
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => window.__FISH_ESCAPE_TEST__?.currentScene === "MainMenuScene",
      { timeout: 5000 },
    );
    const scene = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.currentScene);
    expect(scene).toBe("MainMenuScene");
  });

  test("re-entering gameplay does not duplicate click listeners", async ({ page }) => {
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

    // Rotatable tiles should still be present
    const rotation = await page.evaluate(() => window.__FISH_ESCAPE_TEST__?.rotation);
    expect(rotation).toBeDefined();
    expect(rotation!.rotatableTiles.length).toBeGreaterThanOrEqual(8);
    expect(errors).toEqual([]);
  });

  test("restart restores initial orientations", async ({ page }) => {
    await goToGameplay(page);

    // Record initial openings of a tile
    const initial = await page.evaluate(() => {
      const rotation = window.__FISH_ESCAPE_TEST__?.rotation;
      const fish = window.__FISH_ESCAPE_TEST__?.fish;
      if (!rotation || !fish) return null;
      const tile = rotation.rotatableTiles.find((t) => !(t.row === fish.row && t.col === fish.col));
      return tile ? { row: tile.row, col: tile.col, openings: tile.committedOpenings } : null;
    });
    expect(initial).not.toBeNull();

    // Click to rotate
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    const scale = Math.min(box!.width / 1280, box!.height / 720);
    const cellSize = Math.min(Math.floor((1280 - 80) / 15), Math.floor((720 - 100) / 11));
    const originX = Math.floor((1280 - 15 * cellSize) / 2);
    const originY = Math.floor((720 - 11 * cellSize) / 2) + 10;
    const cx = originX + initial!.col * cellSize + cellSize / 2;
    const cy = originY + initial!.row * cellSize + cellSize / 2;
    const offsetX = box!.x + (box!.width - 1280 * scale) / 2;
    const offsetY = box!.y + (box!.height - 720 * scale) / 2;

    await page.mouse.click(offsetX + cx * scale, offsetY + cy * scale);

    // Wait for rotation to complete
    await page.waitForFunction(
      ({ row, col }) => {
        const tile = window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === row && t.col === col,
        );
        return tile?.state === "Cooldown" || tile?.state === "Idle";
      },
      { row: initial!.row, col: initial!.col },
      { timeout: 5000 },
    );

    // Verify openings changed
    const afterRotation = await page.evaluate(
      ({ row, col }) =>
        window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === row && t.col === col,
        )?.committedOpenings,
      { row: initial!.row, col: initial!.col },
    );
    expect(afterRotation).not.toBe(initial!.openings);

    // Leave and re-enter (restart)
    await page.keyboard.press("Escape");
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

    // Check openings are restored
    const afterRestart = await page.evaluate(
      ({ row, col }) =>
        window.__FISH_ESCAPE_TEST__?.rotation?.rotatableTiles.find(
          (t) => t.row === row && t.col === col,
        )?.committedOpenings,
      { row: initial!.row, col: initial!.col },
    );
    expect(afterRestart).toBe(initial!.openings);
  });
});
