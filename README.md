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

| Script                 | Description                         |
| ---------------------- | ----------------------------------- |
| `npm run dev`          | Start Vite dev server               |
| `npm run build`        | TypeScript check + production build |
| `npm run preview`      | Preview production build locally    |
| `npm run format`       | Format code with Prettier           |
| `npm run format:check` | Check formatting                    |
| `npm run lint`         | Lint with ESLint                    |
| `npm run typecheck`    | Type-check with `tsc --noEmit`      |
| `npm run test`         | Run Vitest unit tests               |
| `npm run test:browser` | Run Playwright browser smoke tests  |
| `npm run quality`      | Run all quality gates (CI-safe)     |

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

## Current State (Phase 03)

A gray-box 15x11 maze is rendered and the fish can navigate through it
using WASD or arrow keys. Walls block movement. The maze has a start position,
multiple intersections, loops, dead ends, and three exit anchors.

12 selected maze tiles are rotatable. Rotatable tiles glow with a subtle
blue border and a circular-arrow indicator. Click a glowing tile to rotate
it clockwise by 90 degrees. Rotation takes ~180ms and has a ~350ms cooldown.
Tiles occupied by the fish cannot be rotated. The graph updates atomically
when the rotation animation completes.

**Not yet implemented:** cat AI, blind-box endings, final art, audio.

## Scope Exclusions

- No backend, database, or server-side logic
- No authentication or user accounts
- No multiplayer
- No analytics, ads, or in-app purchases
- No cloud save
- No React, Next.js, or other UI frameworks

## Project Status

See `PROJECT_STATUS.md` for current phase and progress.
