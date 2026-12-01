import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "vite-plugins/**/*.test.ts"],

    // Without this, `index.css?raw` reads as `''`, and CSS Modules have no class names, so `strictClassNames` throws
    // for every class.
    css: true,
  },
});
