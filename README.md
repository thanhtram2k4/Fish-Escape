# Fish Escape: Blindbox Maze

A 2D browser maze-chase game built with Phaser 3, TypeScript, and Vite.

## Core Gameplay

Guide a small fish through a top-down maze. Rotate selected junction tiles
clockwise by 90 degrees to create escape routes or block a chasing cat.

After a 10-second head start, a cat enters and chases the fish using A*
pathfinding. At the far end are three visually similar blind-box exits,
shuffled each run:

1. **Clean Water** — the fish survives (win)
2. **Soda** — the fish becomes dizzy and faints (lose)
3. **Frying Pan** — a harmless cartoon smoke-puff (lose)

The signature mechanic is rotating maze tiles while escaping a cat.

## Tech Stack

| Layer    | Tool            |
| -------- | --------------- |
| Engine   | Phaser 3        |
| Language | TypeScript      |
| Bundler  | Vite            |
| Tests    | Vitest          |
| E2E      | Playwright      |
| Lint     | ESLint          |
| Format   | Prettier        |
| Hosting  | Vercel (static) |

## Local Setup

```bash
cd fish-escape-maze
npm install
npm run dev
```

Open `http://localhost:3000` in a browser.

## Available Scripts

| Script                 | Description                                |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Start Vite dev server (no test bridge)     |
| `npm run dev:e2e`      | Start dev server with test bridge enabled  |
| `npm run build`        | Production build (no test instrumentation) |
| `npm run build:e2e`    | E2E build (test bridge included)           |
| `npm run preview`      | Preview production build locally           |
| `npm run format`       | Format code with Prettier                  |
| `npm run format:check` | Check formatting                           |
| `npm run lint`         | Lint with ESLint                           |
| `npm run typecheck`    | Type-check with `tsc --noEmit`             |
| `npm run test`         | Run Vitest unit tests                      |
| `npm run test:browser` | Build E2E + run Playwright browser tests   |
| `npm run quality`      | Run all quality gates (CI-safe)            |

### Test Instrumentation

Test instrumentation (TestBridge, advanceTime) is **opt-in** via Vite's `e2e` mode.
`npm run build` produces a production-safe build with no test bridge — no manual
environment variable is needed. Playwright tests use `npm run build:e2e` automatically.

## Development Workflow

1. Work one phase at a time (see `docs/PHASE_PLAN.md`).
2. Run `npm run quality` before closing a phase.
3. Get human approval before starting the next phase.
4. Never deploy to production without explicit approval.

## Vercel Preview Deployment

```bash
vercel            # preview deployment (requires approval)
vercel --prod     # production deployment (HUMAN APPROVAL REQUIRED)
```

## Current State (Phase 04)

A gray-box 15x11 maze is rendered and the fish can navigate through it
using WASD or arrow keys. Walls block movement. The maze has a start position,
multiple intersections, loops, dead ends, and three exit anchors.

12 selected maze tiles are rotatable. Click a glowing tile to rotate it
clockwise by 90 degrees. Rotation takes ~180ms with a ~350ms cooldown.
Tiles occupied by the fish or cat cannot be rotated.

After a 10-second countdown, a cat spawns and chases the fish using A*
pathfinding on the maze graph. The cat replans when tiles rotate, the fish
moves, or a fallback interval expires. Rotating tiles can block the cat's
path. If no path exists, the cat waits and retries. If the cat catches the
fish, a loss result is shown with options to restart or return to the menu.

**Not yet implemented:** blind-box endings, final art, audio.

## Controls

| Input         | Action                         |
| ------------- | ------------------------------ |
| WASD / Arrows | Move fish                      |
| Mouse click   | Rotate a rotatable tile 90° CW |
| Escape        | Return to Main Menu            |

## Scope Exclusions

- No backend, database, or server-side logic
- No authentication or user accounts
- No multiplayer
- No analytics, ads, or in-app purchases
- No cloud save
- No React, Next.js, or other UI frameworks

## Project Status

See `PROJECT_STATUS.md` for current phase and progress.
