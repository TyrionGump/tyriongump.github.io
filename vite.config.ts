import { defineConfig } from "vite";

import { generatedHtmlPlugin } from "./vite-plugins/generated-html-plugin";
import { BROWSER_ENTRY } from "./src/html-document";

export default defineConfig({
  // One HTML file per page: an unknown path gets a 404, with no fallback to index.html.
  appType: "mpa",

  plugins: [generatedHtmlPlugin({ prerenderEntry: "src/entry-prerender.tsx", browserEntry: BROWSER_ENTRY })],
});
