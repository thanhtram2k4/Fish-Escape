import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@game": resolve(__dirname, "src/game"),
    },
  },
  define: {
    // Test mutation helpers (advanceTime) are included unless explicitly stripped.
    // For a real production deploy, build with: STRIP_TEST_HOOKS=true npm run build
    __STRIP_TEST_HOOKS__: JSON.stringify(process.env.STRIP_TEST_HOOKS === "true"),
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
});
