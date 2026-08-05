import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      "@game": resolve(__dirname, "src/game"),
    },
  },
  define: {
    // Test bridge is enabled only in explicit "e2e" mode.
    // npm run dev / npm run build: __ENABLE_TEST_BRIDGE__ = false (no bridge)
    // npm run dev:e2e / npm run build:e2e: __ENABLE_TEST_BRIDGE__ = true
    __ENABLE_TEST_BRIDGE__: JSON.stringify(mode === "e2e"),
  },
  build: {
    outDir: "dist",
    sourcemap: true,
    target: "es2020",
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ["phaser"],
        },
      },
    },
  },
  server: {
    port: 3000,
    open: true,
  },
}));
