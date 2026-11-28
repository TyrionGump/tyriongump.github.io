import type { Plugin } from "vite";

export interface GeneratedHtmlOptions {
  /**
   * Each page's whole HTML, by the path of the file to make.
   *
   * Paths are relative to the project root, with no leading `/` or `./`.
   *
   * @example
   * { "work/index.html": "<!doctype html>…</html>" }
   */
  markupByHtmlPath: Readonly<Record<string, string>>;

  /**
   * The path of the script that every page loads, relative to the project root. The plugin checks that each page
   * loads it, and the dev server pre-bundles the packages that it imports.
   *
   * @example
   * "src/entry-browser.ts"
   */
  browserEntry: string;
}

/** Lets Vite build and serve pages that have no HTML file on disk. */
export function generatedHtmlPlugin(options: GeneratedHtmlOptions): Plugin {
  checkOptions(options);
  const { markupByHtmlPath, browserEntry } = options;
  const pages = new Map(Object.entries(markupByHtmlPath));

  let root = "";

  // How Vite gets a page. Every other file and request goes on to Vite.
  // - build: input work/index.html -> resolveId -> <root>/work/index.html -> load -> HTML
  // - dev server: GET /work/ -> middleware -> work/index.html -> transformIndexHtml -> response
  return {
    name: "generated-html",

    config: () => ({
      build: { rollupOptions: { input: Object.keys(markupByHtmlPath) } },

      // Vite looks for packages to pre-bundle in the HTML files on disk, and there are none.
      optimizeDeps: { entries: [browserEntry] },
    }),

    configResolved(config) {
      root = config.root;
    },

    resolveId(source) {
      return pages.has(source) ? `${root}/${source}` : null;
    },

    load(id) {
      if (!id.startsWith(`${root}/`)) return null;
      return pages.get(id.slice(root.length + 1)) ?? null;
    },

    // Vite's dev server serves only HTML files that are on disk.
    configureServer(server) {
      // The handler is not async, because the server ignores a returned promise, so a rejection would never
      // reach next().
      server.middlewares.use((request, response, next) => {
        const htmlPath = htmlPathOfRequest(request.originalUrl ?? "/");
        const markup = pages.get(htmlPath);
        if (markup === undefined) return next();

        // Vite changes each HTML page before the dev server sends it. transformIndexHtml makes those changes:
        // it runs every plugin's HTML hook and adds a script for hot updates and on-page errors.
        server
          .transformIndexHtml(`/${htmlPath}`, markup, request.originalUrl)
          .then((devMarkup) => {
            response.setHeader("Content-Type", "text/html");
            response.end(devMarkup);
          })
          .catch(next);
      });
    },
  };
}

function checkOptions({ markupByHtmlPath, browserEntry }: GeneratedHtmlOptions): void {
  checkRelativeToRoot(browserEntry);
  const pages = Object.entries(markupByHtmlPath);
  if (pages.length === 0) fail("markupByHtmlPath has no pages.");
  for (const [htmlPath, markup] of pages) {
    checkRelativeToRoot(htmlPath);
    if (!htmlPath.endsWith(".html")) fail(`"${htmlPath}" must end in ".html".`);
    if (!markup.includes(`/${browserEntry}`)) {
      fail(`"${htmlPath}" does not load "/${browserEntry}", the browserEntry.`);
    }
  }
}

// The plugin compares paths as plain text, so each path must have one spelling.
function checkRelativeToRoot(path: string): void {
  if (path.startsWith("/") || path.startsWith("./")) {
    fail(`"${path}" must be relative to the project root, with no leading "/" or "./".`);
  }
}

function fail(problem: string): never {
  throw new Error(`generated-html: ${problem}`);
}

const PLACEHOLDER_ORIGIN = "http://localhost";

/** The HTML file for a request URL: "/work/?a=1" -> "work/index.html". */
function htmlPathOfRequest(url: string): string {
  const { pathname } = new URL(url, PLACEHOLDER_ORIGIN);
  return (pathname.endsWith("/") ? `${pathname}index.html` : pathname).slice(1);
}
