import { isRunnableDevEnvironment, type Plugin, type Rollup, type ViteBuilder, type ViteDevServer } from "vite";

export interface GeneratedHtmlOptions {
  /**
   * The module that renders every page, relative to the project root. It must export `prerenderPages()`, which
   * returns each page's whole HTML by the path of the file to make, such as
   * `{ "work/index.html": "<!doctype html>…</html>" }`.
   *
   * Vite runs this module, so its imports work as they do in browser code: CSS Modules, `import.meta.glob`, `?raw`.
   *
   * @example
   * "src/entry-prerender.tsx"
   */
  prerenderEntry: string;

  /**
   * The path of the script that every page loads, relative to the project root. The plugin checks that each page
   * loads it with `src="/…"`, and the dev server pre-bundles the packages that it imports.
   *
   * @example
   * "src/entry-browser.ts"
   */
  browserEntry: string;
}

interface PrerenderModule {
  prerenderPages(): Record<string, string>;
}

// Inside node_modules, so that Node finds the packages that the built renderer imports.
const RENDERER_OUT_DIR = "node_modules/.generated-html";

/**
 * Lets Vite build and serve pages that have no HTML file on disk. The renderer is prerenderEntry, which Vite runs in
 * Node, in the environment that it calls `ssr`. Vite uses the build plugin for `vite build` and the dev-server plugin
 * for `vite`. `vite preview` also loads the dev-server plugin, but it only serves the built files.
 */
export function generatedHtmlPlugin(options: GeneratedHtmlOptions): Plugin[] {
  checkRelativeToRoot(options.prerenderEntry);
  checkRelativeToRoot(options.browserEntry);
  return [buildPlugin(options), devServerPlugin(options)];
}

/** Builds the renderer for Node, runs it, and then builds the browser code with each page as an input. */
function buildPlugin({ prerenderEntry, browserEntry }: GeneratedHtmlOptions): Plugin {
  let root = "";
  let pages = new Map<string, string>();

  return {
    name: "generated-html:build",
    apply: "build",

    // The renderer's build and the browser build share this instance, so the browser build sees the pages.
    sharedDuringBuild: true,

    config: () => ({
      builder: {},
      environments: {
        ssr: { build: { outDir: RENDERER_OUT_DIR, copyPublicDir: false, rollupOptions: { input: prerenderEntry } } },
      },
    }),

    configResolved(config) {
      root = config.root;
    },

    async buildApp(builder) {
      const output = await builder.build(environmentOf(builder, "ssr"));
      // Vite normalizes root to forward slashes. A Windows path would need pathToFileURL from node:url.
      const renderer: PrerenderModule = await import(
        /* @vite-ignore */ `file://${root}/${RENDERER_OUT_DIR}/${entryFileName(output)}`
      );
      pages = renderPages(renderer, browserEntry);
      await builder.build(environmentOf(builder, "client"));
    },

    options(rollupOptions) {
      if (this.environment.name !== "client") return null;
      return { ...rollupOptions, input: [...pages.keys()] };
    },

    resolveId(source) {
      return pages.has(source) ? `${root}/${source}` : null;
    },

    load(id) {
      if (!id.startsWith(`${root}/`)) return null;
      return pages.get(id.slice(root.length + 1)) ?? null;
    },
  };
}

/** Renders the requested page on each request, and reloads the browser after an edit that only the renderer sees. */
function devServerPlugin({ prerenderEntry, browserEntry }: GeneratedHtmlOptions): Plugin {
  let server: ViteDevServer | undefined;

  return {
    name: "generated-html:dev-server",
    apply: "serve",

    // Vite looks for packages to pre-bundle in the HTML files on disk, and there are none.
    config: () => ({ optimizeDeps: { entries: [browserEntry] } }),

    // Vite's dev server serves only HTML files that are on disk.
    configureServer(devServer) {
      server = devServer;
      const ssr = devServer.environments.ssr;
      if (!ssr || !isRunnableDevEnvironment(ssr)) fail("the dev server has no ssr environment that can run modules.");

      // The handler is not async, because the server ignores a returned promise, so a rejection would never
      // reach next().
      devServer.middlewares.use((request, response, next) => {
        const htmlPath = htmlPathOfRequest(request.originalUrl ?? "/");
        if (!htmlPath.endsWith(".html")) return next();

        ssr.runner
          .import<PrerenderModule>(`/${prerenderEntry}`)
          .then(async (module) => {
            const markup = renderPages(module, browserEntry).get(htmlPath);
            if (markup === undefined) return next();
            // transformIndexHtml runs every plugin's HTML hook and adds a script for hot updates and on-page errors.
            const devMarkup = await devServer.transformIndexHtml(`/${htmlPath}`, markup, request.originalUrl);
            response.setHeader("Content-Type", "text/html");
            response.end(devMarkup);
          })
          .catch(next);
      });
    },

    // A module that only the renderer imports, such as a page's markup, is not in the browser's module graph.
    // Without this reload, an edit to it would change nothing on screen.
    hotUpdate({ modules }) {
      if (this.environment.name !== "ssr" || modules.length === 0) return;
      // Vite drops the renderer's old modules only after every hook has run, and the reload can arrive first.
      const ssr = server?.environments.ssr;
      if (ssr && isRunnableDevEnvironment(ssr)) ssr.runner.clearCache();
      server?.environments.client.hot.send({ type: "full-reload" });
    },
  };
}

function environmentOf(builder: ViteBuilder, name: string) {
  const environment = builder.environments[name];
  if (!environment) fail(`the build has no ${name} environment.`);
  return environment;
}

function entryFileName(output: Rollup.RollupOutput | Rollup.RollupOutput[] | Rollup.RollupWatcher): string {
  const [first] = Array.isArray(output) ? output : [output];
  const entry = first && "output" in first ? first.output.find((file) => file.type === "chunk" && file.isEntry) : null;
  if (!entry) fail("the build of the renderer made no entry chunk.");
  return entry.fileName;
}

/** Runs the renderer and checks each page that it returns. Both plugins use it. */
function renderPages(renderer: PrerenderModule, browserEntry: string): Map<string, string> {
  const pages = Object.entries(renderer.prerenderPages());
  if (pages.length === 0) fail("prerenderPages() returned no pages.");
  for (const [htmlPath, markup] of pages) {
    checkRelativeToRoot(htmlPath);
    if (!htmlPath.endsWith(".html")) fail(`"${htmlPath}" must end in ".html".`);
    if (!markup.includes(`src="/${browserEntry}"`)) {
      fail(`"${htmlPath}" does not load "/${browserEntry}", the browserEntry.`);
    }
  }
  return new Map(pages);
}

const PLACEHOLDER_ORIGIN = "http://localhost";

/** The HTML file for a request URL: "/work/?a=1" -> "work/index.html". */
function htmlPathOfRequest(url: string): string {
  const { pathname } = new URL(url, PLACEHOLDER_ORIGIN);
  return (pathname.endsWith("/") ? `${pathname}index.html` : pathname).slice(1);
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
