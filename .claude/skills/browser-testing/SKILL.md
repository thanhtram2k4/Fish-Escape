# Browser Testing Skill

## When to Use
When writing or running Playwright browser smoke tests.

## Setup
Tests live in `tests/browser/`. Configuration is in `playwright.config.ts`.

## Required Smoke Tests
1. Page loads without errors.
2. Phaser canvas element exists in the DOM.
3. No unhandled JavaScript errors during load.
4. Main menu is visible (test via readiness marker `data-testid="game-ready"`).
5. Play button transitions to Gameplay scene.
6. Escape key returns to Main Menu from Gameplay.

## Running
```bash
npm run build                # Build first
npm run test:browser         # Run Playwright tests
```

## Readiness Interface
The game exposes `window.__FISH_ESCAPE_TEST__` with:
- `ready: boolean` — true when current scene is fully initialized.
- `currentScene: string` — name of the active scene.

This interface is for test use only. It is not exposed in production UI.

## Rules
- Tests must not depend on pixel-perfect rendering.
- Tests must wait for readiness markers, not arbitrary timeouts.
- Tests must clean up (no leaked browser instances).
