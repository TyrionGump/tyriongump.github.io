import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "vite-plugins/**/*.test.ts"],

    // Without this, `index.css?raw` reads as `''`, and CSS Modules have no class names, so
    // `css-module-classes.test.ts` reports every `styles.name` as a class that does not exist.
    css: true,
  },
});
