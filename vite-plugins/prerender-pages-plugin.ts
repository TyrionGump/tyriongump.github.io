import type { Plugin } from "vite";

export interface PrerenderPagesOptions {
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
   * The script that every page loads, relative to the project root.
   *
   * Each page's HTML must load it. The dev server pre-bundles the packages that it imports.
   *
   * @example
   * "src/main.ts"
   */
  browserEntry: string;
}

const fail = (problem: string): never => {
  throw new Error(`prerender-pages: ${problem}`);
};

// The plugin compares paths as plain text, so each path must have one spelling.
function checkRelativeToRoot(path: string): void {
  if (path.startsWith("/") || path.startsWith("./")) {
    fail(`"${path}" must be relative to the project root, with no leading "/" or "./".`);
  }
}

function checkOptions({ markupByHtmlPath, browserEntry }: PrerenderPagesOptions): void {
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

const PLACEHOLDER_ORIGIN = "http://localhost";

// "/work/?a=1" -> "work/index.html"
function htmlPathOfRequest(url: string): string {
  const { pathname } = new URL(url, PLACEHOLDER_ORIGIN);
  return (pathname.endsWith("/") ? `${pathname}index.html` : pathname).slice(1);
}

/** Lets Vite build and serve pages that have no HTML file on disk. */
export function prerenderPagesPlugin(options: PrerenderPagesOptions): Plugin {
  checkOptions(options);
  const { markupByHtmlPath, browserEntry } = options;
  const pages = new Map(Object.entries(markupByHtmlPath));

  let root = "";

  // How Vite gets a page. Every other file and request goes on to Vite.
  // - build: input work/index.html -> resolveId -> <root>/work/index.html -> load -> HTML
  // - dev: GET /work/ -> middleware -> work/index.html -> transformIndexHtml -> response
  return {
    name: "prerender-pages",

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
      server.middlewares.use(async (request, response, next) => {
        const htmlPath = htmlPathOfRequest(request.originalUrl ?? "/");
        const markup = pages.get(htmlPath);
        if (markup === undefined) return next();

        try {
          // Vite changes each HTML page before the dev server sends it. This asks for that change:
          // it runs every plugin's HTML hook and adds a script for hot updates and on-page errors.
          const devMarkup = await server.transformIndexHtml(
            `/${htmlPath}`,
            markup,
            request.originalUrl,
          );
          response.setHeader("Content-Type", "text/html");
          response.end(devMarkup);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
