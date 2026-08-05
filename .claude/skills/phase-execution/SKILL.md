# Phase Execution Skill

## When to Use
When starting work on any phase.

## Steps

1. Read CLAUDE.md and docs/PHASE_PLAN.md.
2. Identify the current phase and its acceptance criteria.
3. List all files expected to change.
4. List all systems that must NOT change.
5. Implement only the current phase scope.
6. Run quality gates: `npm run quality`.
7. Fix all failures within scope.
8. Run browser tests: `npm run test:browser`.
9. Show `git diff --stat` and `git diff --name-only`.
10. Create/update evidence document in docs/evidence/.
11. Update PROJECT_STATUS.md.
12. Stop and request human approval before the next phase.

## Do NOT
- Implement features from future phases.
- Skip quality gates.
- Advance without human approval.
