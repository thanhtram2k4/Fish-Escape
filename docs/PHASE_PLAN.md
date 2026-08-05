# Phase Plan

## Phase 00 — Environment Preflight
- Verify Node.js, npm, Vercel CLI, Git.
- Inspect workspace.
- Report environment.
- **Acceptance:** All tools available and versions documented.
- **Gate:** Human approval.

## Phase 01 — Web Foundation
- Initialize Phaser + TypeScript + Vite project.
- Create directory structure.
- Implement Bootstrap, Preload, MainMenu, Gameplay (placeholder), Result scenes.
- Responsive canvas with aspect ratio preservation.
- Keyboard focus (Enter, Escape, prevent scroll).
- Configure ESLint, Prettier, Vitest, Playwright.
- Unit tests for game state transitions.
- Browser smoke tests for scene flow.
- All quality gates pass.
- **Acceptance:** Game loads, shows menu, transitions through scenes, no JS errors.
- **Gate:** Human approval.

## Phase 02 — Maze Domain and Fish Movement
- Implement MazeGraph, MazeCell (pure TypeScript).
- Design a small playable maze layout.
- Render maze with Phaser tiles/shapes.
- Implement FishController with grid movement.
- WASD/arrow key input.
- Unit tests for maze connectivity and fish movement validation.
- **Acceptance:** Fish navigates a rendered maze respecting wall rules.
- **Gate:** Human approval.

## Phase 03 — Rotatable Maze Tiles
- Mark selected tiles as rotatable.
- Click-to-rotate with 90° CW animation.
- Connectivity updates on animation complete.
- Block rotation on occupied tiles.
- Graph version tracking.
- Unit tests for rotation logic.
- **Acceptance:** Tiles rotate, walls update, occupied tiles blocked.
- **Gate:** Human approval.

## Phase 04 — Cat Chase and A*
- Implement AStarPathfinder (pure TypeScript).
- CatController with 10-second delay.
- Cat chases fish, replans on rotation/movement.
- Catch detection and resolution.
- Unit tests for A*, replanning, edge cases.
- **Acceptance:** Cat chases fish intelligently, rotation forces replanning.
- **Gate:** Human approval.

## Phase 05 — Blind-Box Endings
- Three exits with shuffled outcomes.
- EndingRandomizer (pure TypeScript).
- Win/loss animations (placeholder).
- Result scene integration.
- Run resolves exactly once.
- Unit tests for shuffle guarantees.
- **Acceptance:** Each exit produces correct outcome, shuffled each run.
- **Gate:** Human approval.

## Phase 06 — Final UI, Art, Audio, Tutorial
- Replace placeholder shapes with original art.
- Main menu polish.
- How to Play overlay.
- Settings (volume, maybe speed).
- HUD timer and status.
- Sound effects and music (original or CC-licensed).
- Tutorial/onboarding.
- **Acceptance:** Visually complete, all UI functional, audio plays.
- **Gate:** Human approval.

## Phase 07 — QA, Accessibility, Browser Performance
- Cross-browser testing (Chrome, Firefox, Edge, Safari).
- Keyboard-only playability.
- Color contrast audit.
- Performance profiling (60fps target).
- Comprehensive Playwright test suite.
- Bug fixes.
- **Acceptance:** No critical bugs, accessible, 60fps on target browsers.
- **Gate:** Human approval.

## Phase 08 — Vercel Release Candidate
- Final production build.
- Vercel preview deployment.
- Browser verification on preview URL.
- Performance and size audit.
- Production deployment (HUMAN APPROVAL REQUIRED).
- **Acceptance:** Live, working, performant production deployment.
- **Gate:** Human approval for production deploy.
