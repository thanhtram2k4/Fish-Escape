/**
 * Runs browser tests 5 times consecutively with retries disabled.
 * Fails immediately on first failure. Used for Phase closure stability verification.
 *
 * Usage: node scripts/test-browser-stable.js
 */

import { execSync } from "child_process";

const RUNS = 5;

for (let i = 1; i <= RUNS; i++) {
  console.log(`\n=== Stability run ${i}/${RUNS} ===\n`);
  try {
    execSync("npx playwright test --retries=0", {
      stdio: "inherit",
      cwd: process.cwd(),
    });
    console.log(`\n=== Run ${i}/${RUNS} PASSED ===\n`);
  } catch {
    console.error(`\n=== Run ${i}/${RUNS} FAILED — aborting ===\n`);
    process.exit(1);
  }
}

console.log(`\n=== All ${RUNS} stability runs PASSED ===\n`);
