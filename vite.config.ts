import { defineConfig } from "vite";

import { prerenderPagesPlugin } from "./vite-plugins/prerender-pages-plugin";
import { BROWSER_ENTRY } from "./src/render-page-document";
import { renderPageFiles } from "./src/render-page-files";

export default defineConfig({
  // One HTML file per page: an unknown path gets a 404, with no fallback to index.html.
  appType: "mpa",

  // Pages render when Vite loads this file, so the dev server restarts after a content edit.
  plugins: [
    prerenderPagesPlugin({ markupByHtmlPath: renderPageFiles(), browserEntry: BROWSER_ENTRY }),
  ],
});
