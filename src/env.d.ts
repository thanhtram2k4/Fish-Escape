/// <reference types="vite/client" />

/**
 * Compile-time flag. True only in Vite "e2e" mode.
 * Controls whether the TestBridge global is created and updated.
 * False by default in both development and production builds.
 */
declare const __ENABLE_TEST_BRIDGE__: boolean;
