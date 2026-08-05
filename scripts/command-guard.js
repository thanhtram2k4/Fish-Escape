#!/usr/bin/env node

/**
 * Command guard for Claude Code hooks.
 * Blocks dangerous commands and requires human approval.
 *
 * Usage: node scripts/command-guard.js "<command>"
 * Exit 0 = allowed, Exit 2 = blocked (with message on stderr).
 */

const command = process.argv.slice(2).join(" ");

const BLOCKED_PATTERNS = [
  // Production deployment
  { pattern: /vercel\s+(--prod|deploy\s+--prod)/, message: "Production deployment requires human approval. Run `vercel --prod` manually after review." },
  // Destructive git
  { pattern: /git\s+push(\s|$)/, message: "git push requires human approval. Push manually after review." },
  { pattern: /git\s+push\s+--force/, message: "git push --force requires human approval." },
  { pattern: /git\s+reset\s+--hard/, message: "git reset --hard requires human approval. This is destructive." },
  { pattern: /git\s+clean\s+-f/, message: "git clean -f requires human approval. This deletes untracked files." },
  { pattern: /git\s+checkout\s+--\s+\./, message: "git checkout -- . requires human approval. This discards all changes." },
  { pattern: /git\s+restore\s+\./, message: "git restore . requires human approval. This discards all changes." },
  // Destructive deletion of project
  { pattern: /rm\s+-rf\s+(\.|\/|\\)/, message: "Recursive deletion of project root requires human approval." },
  // Secret exposure
  { pattern: /printenv|env\s*\||echo\s+\$[A-Z_]*TOKEN|echo\s+\$[A-Z_]*SECRET|echo\s+\$[A-Z_]*KEY|echo\s+\$[A-Z_]*PASSWORD/, message: "Commands that may expose secrets are blocked. Request human approval." },
];

for (const { pattern, message } of BLOCKED_PATTERNS) {
  if (pattern.test(command)) {
    process.stderr.write(`BLOCKED: ${message}\n`);
    process.exit(2);
  }
}

process.exit(0);
