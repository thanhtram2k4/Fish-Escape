/**
 * Verifies the production build (npm run build) contains no test bridge symbols.
 * Run after npm run build (not build:e2e).
 *
 * Usage: node scripts/verify-production-build.js
 */

import { readFileSync, readdirSync } from "fs";
import { join } from "path";

const distDir = "dist/assets";
const FORBIDDEN = [
  "__FISH_ESCAPE_TEST__",
  "advanceTime",
  "initTestBridge",
  "updateTestBridge",
  "forceCatSpawn",
  "forceCatch",
  "forceGameState",
];

let hasError = false;
const files = readdirSync(distDir).filter(
  (f) => f.endsWith(".js") && !f.includes("phaser"),
);

for (const file of files) {
  const content = readFileSync(join(distDir, file), "utf-8");
  for (const symbol of FORBIDDEN) {
    const count = (content.match(new RegExp(symbol, "g")) || []).length;
    if (count > 0) {
      console.error(`FAIL: ${file} contains "${symbol}" (${count} occurrences)`);
      hasError = true;
    }
  }
}

if (hasError) {
  console.error("\nProduction build contains test symbols. Build is NOT safe.");
  process.exit(1);
} else {
  console.log("PASS: Production build contains no test symbols.");
}
