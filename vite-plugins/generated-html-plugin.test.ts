import { describe, expect, it } from "vitest";

import { generatedHtmlPlugin, type GeneratedHtmlOptions } from "./generated-html-plugin";

const page = (pageId: string): string =>
  `<!doctype html><html data-page-id="${pageId}"><script type="module" src="/src/entry-browser.ts"></script></html>`;

const validOptions: GeneratedHtmlOptions = {
  markupByHtmlPath: { "index.html": page("home"), "work/index.html": page("work") },
  browserEntry: "src/entry-browser.ts",
};

// The hooks here are plain functions that do not use `this`.
const callHook = (hook: unknown, ...args: unknown[]): unknown => (hook as (...hookArgs: unknown[]) => unknown)(...args);

function startPlugin(options: GeneratedHtmlOptions) {
  const plugin = generatedHtmlPlugin(options);
  callHook(plugin.configResolved, { root: "/project" });
  return {
    resolveId: (source: string) => callHook(plugin.resolveId, source),
    load: (id: string) => callHook(plugin.load, id),
  };
}

describe("generatedHtmlPlugin's options", () => {
  it("accepts paths relative to the project root", () => {
    expect(() => generatedHtmlPlugin(validOptions)).not.toThrow();
  });

  it.each(["/work/index.html", "./work/index.html"])("rejects the page path %s", (htmlPath) => {
    const options = { ...validOptions, markupByHtmlPath: { [htmlPath]: page("work") } };
    expect(() => generatedHtmlPlugin(options)).toThrow(/relative to the project root/);
  });

  it("rejects a page path that is not an HTML file", () => {
    const options = { ...validOptions, markupByHtmlPath: { "work/": page("work") } };
    expect(() => generatedHtmlPlugin(options)).toThrow(/must end in "\.html"/);
  });

  it("rejects an empty page list", () => {
    const options = { ...validOptions, markupByHtmlPath: {} };
    expect(() => generatedHtmlPlugin(options)).toThrow(/no pages/);
  });

  it("rejects a browser entry with a leading slash", () => {
    const options = { ...validOptions, browserEntry: "/src/entry-browser.ts" };
    expect(() => generatedHtmlPlugin(options)).toThrow(/relative to the project root/);
  });

  it("rejects a page that does not load the browser entry", () => {
    const options = { ...validOptions, browserEntry: "src/app.ts" };
    expect(() => generatedHtmlPlugin(options)).toThrow(/"index.html" does not load "\/src\/app\.ts"/);
  });
});

describe("generatedHtmlPlugin's pages", () => {
  it("gives Vite the HTML for each page path", () => {
    const plugin = startPlugin(validOptions);
    expect(plugin.resolveId("work/index.html")).toBe("/project/work/index.html");
    expect(plugin.load("/project/work/index.html")).toContain('data-page-id="work"');
  });

  it("leaves every other file to Vite", () => {
    const plugin = startPlugin(validOptions);
    expect(plugin.resolveId("src/entry-browser.ts")).toBeNull();
    expect(plugin.load("/project/src/entry-browser.ts")).toBeNull();
  });
});

type Middleware = (
  request: { originalUrl: string },
  response: { setHeader(name: string, value: string): void; end(body: string): void },
  next: (error?: unknown) => void,
) => void;

/**
 * Captures the dev middleware with a fake server.
 * Returns a function that sends the middleware a request and waits until it ends the response or calls next().
 */
function startDevServer(
  options: GeneratedHtmlOptions,
  transformIndexHtml = async (_url: string, markup: string) => `${markup}<!-- dev -->`,
) {
  let middleware: Middleware | undefined;
  const server = {
    middlewares: { use: (fn: Middleware) => (middleware = fn) },
    transformIndexHtml,
  };
  callHook(generatedHtmlPlugin(options).configureServer, server);

  if (!middleware) throw new Error("The plugin added no dev middleware.");
  const handle = middleware;

  return (url: string) =>
    new Promise<{ body?: string; contentType?: string | undefined; passedOn?: { error: unknown } }>((resolve) => {
      const headers: Record<string, string> = {};
      handle(
        { originalUrl: url },
        {
          setHeader: (name, value) => (headers[name] = value),
          end: (body) => resolve({ body, contentType: headers["Content-Type"] }),
        },
        (error) => resolve({ passedOn: { error } }),
      );
    });
}

describe("generatedHtmlPlugin's dev server", () => {
  it.each([
    ["/", "home"],
    ["/work/", "work"],
    ["/work/index.html", "work"],
    ["/work/?from=home", "work"],
  ])("serves %s as the %s page, through Vite's HTML step", async (url, pageId) => {
    const { body, contentType, passedOn } = await startDevServer(validOptions)(url);
    expect(body).toContain(`data-page-id="${pageId}"`);
    expect(body).toContain("<!-- dev -->");
    expect(contentType).toBe("text/html");
    expect(passedOn).toBeUndefined();
  });

  it.each(["/src/entry-browser.ts", "/work", "/nope/", "/constructor"])("passes %s on", async (url) => {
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
