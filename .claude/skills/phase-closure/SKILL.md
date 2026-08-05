# Phase Closure Skill

## When to Use
When a phase is complete and ready for human review.

## Steps

1. Run all quality gates:
   ```bash
   npm run quality
   npm run test:browser
   ```
2. Create evidence document at `docs/evidence/phase-XX-closure.md` with:
   - Environment versions (Node, npm, OS)
   - Files changed (`git diff --name-only`)
   - Change summary (`git diff --stat`)
   - Format check result (pass/fail)
   - Lint result (pass/fail)
   - Typecheck result (pass/fail)
   - Unit test result (pass/fail + count)
   - Build result (pass/fail)
   - Browser test result (pass/fail + count)
   - Known issues
   - Manual verification instructions
3. Update PROJECT_STATUS.md:
   - Mark current phase complete or awaiting approval.
   - Update quality gate results table.
   - Set next proposed phase.
   - Note that human approval is required.
4. Show git status and diff.
5. Stop and present findings to the human for approval.

## Do NOT
- Start the next phase.
- Commit without being asked.
- Deploy to production.
