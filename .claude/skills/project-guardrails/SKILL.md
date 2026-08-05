# Project Guardrails Skill

## When to Use
Before implementing any task, verify it complies with project constraints.

## Steps

1. Read CLAUDE.md for hard constraints and gameplay invariants.
2. Verify the task is within the current phase scope (check docs/PHASE_PLAN.md).
3. Check that no unapproved dependencies are being added.
4. Verify no backend, database, auth, analytics, or paid service is introduced.
5. Verify no Pac-Man visual or audio references are introduced.
6. Verify pure domain logic (maze, pathfinding, endings) has no Phaser imports.
7. Verify loss animations are playful and non-graphic.
8. If any constraint is violated, stop and report the violation.

## Blocked Actions
- Installing unapproved dependencies
- Adding backend/server code
- Production deployment without approval
- Destructive Git operations
- Storing secrets or credentials
