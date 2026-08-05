# Gameplay State Machine Skill

## When to Use
When implementing or modifying the game state machine.

## States
- `IDLE` — before a run starts.
- `COUNTDOWN` — run starting, countdown visible.
- `PLAYING` — fish moving, cat not yet active.
- `CAT_ACTIVE` — cat is chasing, fish still moving.
- `RESOLVED` — outcome determined, run ended.
- `PAUSED` — game paused via Escape.

## Transitions
- IDLE -> COUNTDOWN: Play pressed.
- COUNTDOWN -> PLAYING: Countdown finishes.
- PLAYING -> CAT_ACTIVE: 10-second timer fires.
- PLAYING | CAT_ACTIVE -> RESOLVED: Exit reached or fish caught.
- Any (except RESOLVED) -> PAUSED: Escape pressed.
- PAUSED -> previous state: Resume.
- RESOLVED -> IDLE: Restart.

## Rules
- GameStateMachine is pure TypeScript — no Phaser imports.
- A run resolves exactly once.
- Restart resets: timers, actors, rotations, endings, UI, listeners.
- Invalid transitions are rejected (not silently ignored).

## Verification
- Unit test every valid transition.
- Unit test that invalid transitions throw or return false.
- Unit test restart resets state to IDLE.
