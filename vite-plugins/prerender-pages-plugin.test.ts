import { describe, expect, it } from "vitest";

import { prerenderPagesPlugin, type PrerenderPagesOptions } from "./prerender-pages-plugin";

const page = (pageId: string): string =>
  `<!doctype html><html data-page="${pageId}"><script type="module" src="/src/main.ts"></script></html>`;

const validOptions: PrerenderPagesOptions = {
  markupByHtmlPath: { "index.html": page("home"), "work/index.html": page("work") },
  browserEntry: "src/main.ts",
};

// The hooks here are plain functions that do not use `this`.
const callHook = (hook: unknown, ...args: unknown[]): unknown =>
  (hook as (...hookArgs: unknown[]) => unknown)(...args);

function startPlugin(options: PrerenderPagesOptions) {
  const plugin = prerenderPagesPlugin(options);
  callHook(plugin.configResolved, { root: "/project" });
  return {
    resolveId: (source: string) => callHook(plugin.resolveId, source),
    load: (id: string) => callHook(plugin.load, id),
  };
}

describe("prerenderPagesPlugin's options", () => {
  it("accepts paths relative to the project root", () => {
    expect(() => prerenderPagesPlugin(validOptions)).not.toThrow();
  });

  it.each(["/work/index.html", "./work/index.html"])("rejects the page path %s", (htmlPath) => {
    const options = { ...validOptions, markupByHtmlPath: { [htmlPath]: page("work") } };
    expect(() => prerenderPagesPlugin(options)).toThrow(/relative to the project root/);
  });

  it("rejects a page path that is not an HTML file", () => {
    const options = { ...validOptions, markupByHtmlPath: { "work/": page("work") } };
    expect(() => prerenderPagesPlugin(options)).toThrow(/must end in "\.html"/);
  });

  it("rejects an empty page list", () => {
    const options = { ...validOptions, markupByHtmlPath: {} };
    expect(() => prerenderPagesPlugin(options)).toThrow(/no pages/);
  });

  it("rejects a browser entry with a leading slash", () => {
    const options = { ...validOptions, browserEntry: "/src/main.ts" };
    expect(() => prerenderPagesPlugin(options)).toThrow(/relative to the project root/);
  });

  it("rejects a page that does not load the browser entry", () => {
    const options = { ...validOptions, browserEntry: "src/app.ts" };
    expect(() => prerenderPagesPlugin(options)).toThrow(
      /"index.html" does not load "\/src\/app\.ts"/,
    );
  });
});

describe("prerenderPagesPlugin's pages", () => {
  it("gives Vite the HTML for each page path", () => {
    const plugin = startPlugin(validOptions);
    expect(plugin.resolveId("work/index.html")).toBe("/project/work/index.html");
    expect(plugin.load("/project/work/index.html")).toContain('data-page="work"');
  });

  it("leaves every other file to Vite", () => {
    const plugin = startPlugin(validOptions);
    expect(plugin.resolveId("src/main.ts")).toBeNull();
    expect(plugin.load("/project/src/main.ts")).toBeNull();
  });
});

type Middleware = (
  request: { originalUrl: string },
  response: { setHeader(name: string, value: string): void; end(body: string): void },
  next: (error?: unknown) => void,
) => Promise<void>;

/**
 * Captures the dev middleware with a fake server.
 * Returns a function that sends the middleware a request.
 */
function startDevServer(
  options: PrerenderPagesOptions,
  transformIndexHtml = async (_url: string, markup: string) => `${markup}<!-- dev -->`,
) {
  let middleware: Middleware | undefined;
  const server = {
    middlewares: { use: (fn: Middleware) => (middleware = fn) },
    transformIndexHtml,
  };
  callHook(prerenderPagesPlugin(options).configureServer, server);

  return async (url: string) => {
    const headers: Record<string, string> = {};
    let body: string | undefined;
    let passedOn: { error: unknown } | undefined;
    await middleware?.(
      { originalUrl: url },
      { setHeader: (name, value) => (headers[name] = value), end: (text) => (body = text) },
      (error) => (passedOn = { error }),
    );
    return { body, contentType: headers["Content-Type"], passedOn };
  };
}

describe("prerenderPagesPlugin's dev server", () => {
  it.each([
    ["/", "home"],
    ["/work/", "work"],
    ["/work/index.html", "work"],
    ["/work/?from=home", "work"],
  ])("serves %s as the %s page, through Vite's HTML step", async (url, pageId) => {
    const { body, contentType, passedOn } = await startDevServer(validOptions)(url);
    expect(body).toContain(`data-page="${pageId}"`);
    expect(body).toContain("<!-- dev -->");
    expect(contentType).toBe("text/html");
    expect(passedOn).toBeUndefined();
  });

  it.each(["/src/main.ts", "/work", "/nope/", "/constructor"])("passes %s on", async (url) => {
    const { body, passedOn } = await startDevServer(validOptions)(url);
    expect(body).toBeUndefined();
    expect(passedOn).toEqual({ error: undefined });
  });

  it("passes an error on to Vite's error page", async () => {
    const failure = new Error("transform failed");
    const request = startDevServer(validOptions, async () => {
      throw failure;
    });
    expect((await request("/work/")).passedOn).toEqual({ error: failure });
  });
});
