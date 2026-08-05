/// <reference types="vite/client" />

/**
 * Build-time flag. When true, test mutation helpers (advanceTime) are stripped.
 * Set STRIP_TEST_HOOKS=true at build time for production deploys.
 */
declare const __STRIP_TEST_HOOKS__: boolean;
