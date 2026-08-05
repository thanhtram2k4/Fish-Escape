import { test, expect } from "@playwright/test";

/**
 * Production boundary tests — verify that the production build
 * (served by the normal Playwright webServer) does NOT expose test hooks.
 *
 * These tests rely on the E2E build served by Playwright's webServer.
 * The actual production-boundary assertion uses a separate production build.
 */

test.describe("Production Boundary", () => {
  test("E2E mode exposes TestBridge", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => window.__FISH_ESCAPE_TEST__?.ready === true, {
      timeout: 10000,
    });
    const bridge = await page.evaluate(() => typeof window.__FISH_ESCAPE_TEST__);
    expect(bridge).toBe("object");
  });

  test("E2E mode exposes advanceTime", async ({ page }) => {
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
    const hasAdvanceTime = await page.evaluate(
      () => typeof window.__FISH_ESCAPE_TEST__?.advanceTime,
    );
    expect(hasAdvanceTime).toBe("function");
  });

  test("no visible cheat controls rendered", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => window.__FISH_ESCAPE_TEST__?.ready === true, {
      timeout: 10000,
    });
    // No cheat-related text in the DOM
    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).not.toContain("cheat");
    expect(bodyText).not.toContain("debug");
    expect(bodyText).not.toContain("advanceTime");
  });
});
