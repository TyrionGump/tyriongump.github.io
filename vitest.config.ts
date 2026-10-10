import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "vite-plugins/**/*.test.ts"],

    // Without this, `index.css?raw` reads as `''`, and `styles/cascade.test.ts`
    // fails with a confusing empty-array mismatch.
    css: true,
  },
});
