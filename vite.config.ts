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
    include: ["@ant-design/plots"],
  },
  server: {
    port: 3000,
    open: true,
    // Local Supabase through the app's own address, so sync also works where
    // the browser can't reach this machine's port 54321 (Codespaces opened in
    // a browser, a phone). Used by VITE_SUPABASE_URL=/supabase.
    proxy: {
      "/supabase": {
        target: "http://127.0.0.1:54321",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/supabase/, ""),
      },
    },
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
      // `npm run coverage` fails below these. Each is set a little under the
      // coverage at the time, so a drop fails but run-to-run noise does not:
      // raise them as coverage grows, never lower them to get a change in.
      thresholds: {
        lines: 90,
        statements: 90,
        branches: 80,
        functions: 85,
        // Shared code, used by many screens. `perFile` adds a minimum every
        // single file must meet, so one weak file cannot hide behind the
        // folder's total.
        "src/components/**": {
          lines: 92,
          statements: 92,
          branches: 84,
          functions: 88,
          perFile: { lines: 80, statements: 80, branches: 55, functions: 65 },
        },
        "src/utils/**": {
          lines: 93,
          statements: 92,
          branches: 90,
          functions: 88,
          perFile: { lines: 80, statements: 80, branches: 45, functions: 60 },
        },
        "src/hooks/**": {
          lines: 95,
          statements: 95,
          branches: 90,
          functions: 95,
          perFile: { lines: 85, statements: 85 },
        },
        "src/slice/**": {
          lines: 95,
          statements: 94,
          branches: 80,
          functions: 95,
        },
      },
    },
  },
});
