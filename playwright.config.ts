import { defineConfig } from "@playwright/test";

const PORT = 4173;

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: true,

  use: {
    baseURL: `http://localhost:${PORT}`,
    // Skips the typing animations, so tests see the final state at once.
    reducedMotion: "reduce",
  },

  webServer: {
    // Builds first, so the tests never run against a stale dist/.
    command: `vite build && vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
  },
});
