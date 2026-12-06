/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Served from https://wayansam.github.io/dn-overview/
  base: "/dn-overview/",
  build: {
    // Keep CRA's output folder so the gh-pages deploy script is unchanged.
    outDir: "build",
  },
  // Charts load lazily, so Vite would only discover the library on the first
  // chart visit and re-optimise mid-session ("504 Outdated Optimize Dep").
  optimizeDeps: {
    include: ["@ant-design/charts"],
  },
  server: {
    port: 3000,
    open: true,
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/setupTests.ts",
    // Screen tests render full antd pages; under coverage instrumentation
    // several take 5-8s, so the default 5s timeout made them fail at random.
    testTimeout: 30000,
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/**/*.d.ts",
        "src/setupTests.ts",
        "src/testUtils.tsx",
      ],
      reporter: ["text-summary", "html"],
      // `npm run coverage` fails below these.
      thresholds: {
        lines: 80,
        statements: 80,
      },
    },
  },
});
