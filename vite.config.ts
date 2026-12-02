import { defineConfig } from "vite";

import { generatedHtmlPlugin } from "./vite-plugins/generated-html-plugin";

export default defineConfig({
  // One HTML file per page: an unknown path gets a 404, with no fallback to index.html.
  appType: "mpa",

  plugins: [generatedHtmlPlugin({ prerenderEntry: "src/entry-prerender.tsx", browserEntry: "src/entry-browser.ts" })],
});
