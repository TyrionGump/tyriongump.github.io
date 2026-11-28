import { defineConfig } from "vite";

import { generatedHtmlPlugin } from "./vite-plugins/generated-html-plugin";
import { BROWSER_ENTRY } from "./src/html-document";
import { prerenderPages } from "./src/entry-prerender";

export default defineConfig({
  // One HTML file per page: an unknown path gets a 404, with no fallback to index.html.
  appType: "mpa",

  // Pages render when Vite loads this file, so the dev server restarts after an edit to any file that they come from.
  plugins: [generatedHtmlPlugin({ markupByHtmlPath: prerenderPages(), browserEntry: BROWSER_ENTRY })],
});
