import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer, type ViteDevServer } from "vite";

import { generatedHtmlPlugin } from "./generated-html-plugin";

// With the host "localhost", Vite's listen() sometimes took 5 seconds while other servers started on the machine, and
// the test timed out. An IP address skips the step that waited.
const TEST_SERVER = { host: "127.0.0.1" };

describe("generatedHtmlPlugin's options", () => {
  it("accepts paths relative to the project root", () => {
    const options = { prerenderEntry: "src/entry-prerender.tsx", browserEntry: "src/entry-browser.ts" };
    expect(() => generatedHtmlPlugin(options)).not.toThrow();
  });

  it.each([
    { prerenderEntry: "/src/entry-prerender.tsx", browserEntry: "src/entry-browser.ts" },
    { prerenderEntry: "src/entry-prerender.tsx", browserEntry: "./src/entry-browser.ts" },
  ])("rejects %o", (options) => {
    expect(() => generatedHtmlPlugin(options)).toThrow(/relative to the project root/);
  });
});

// The real project's dev server, so the pages go through the same ssr module runner as in `pnpm dev`.
describe("generatedHtmlPlugin's dev server", () => {
  let server: ViteDevServer;
  let origin = "";

  beforeAll(async () => {
    server = await createServer({ logLevel: "silent", server: TEST_SERVER });
    await server.listen();
    origin = server.resolvedUrls?.local[0]?.replace(/\/$/, "") ?? "";
  });

  afterAll(async () => {
    await server.close();
  });

  it.each([
    ["/", "home"],
    ["/work/", "work"],
    ["/work/index.html", "work"],
    ["/work/?from=home", "work"],
  ])("serves %s as the %s page, through Vite's HTML step", async (url, pageId) => {
    const response = await fetch(`${origin}${url}`);
    const body = await response.text();
    expect(response.headers.get("content-type")).toBe("text/html");
    expect(body).toContain(`data-page-id="${pageId}"`);
    expect(body).toContain("/@vite/client");
  });

  // The browser code never imports work-page.tsx, so without the plugin, an edit to it would change nothing on screen.
  it("reloads the browser after an edit to a file that only the pages import", async () => {
    await fetch(`${origin}/work/`);
    const send = vi.spyOn(server.environments.client.hot, "send");
    try {
      // The project has no Node type definitions, so the watcher's EventEmitter methods are not typed.
      const watcher = server.watcher as unknown as { emit(event: "change", path: string): void };
      watcher.emit("change", `${server.config.root}/src/pages/work-page/work-page.tsx`);
      await expect.poll(() => send.mock.calls.some(([payload]) => isFullReload(payload))).toBe(true);
    } finally {
      send.mockRestore();
    }
  });

  it.each(["/work", "/nope/"])("passes %s on to Vite", async (url) => {
    expect((await fetch(`${origin}${url}`)).status).toBe(404);
  });

  it("gives the markup the same CSS Module classes as the stylesheet that the page links", async () => {
    const page = await (await fetch(`${origin}/`)).text();
    const optionClass = /<a class="([^"]+)" href="[^"]*" data-home-terminal-menu-option/.exec(page)?.[1];
    const stylesheet = /<link rel="stylesheet" href="([^"]+\/navigation-menu\.module\.css)"/.exec(page)?.[1];
    expect(optionClass).toBeDefined();
    expect(stylesheet).toBeDefined();

    const css = await (await fetch(`${origin}${stylesheet}`, { headers: { Accept: "text/css" } })).text();
    expect(css).toContain(`.${optionClass}`);
  });
});

// Each fixture is a renderer that breaks one rule. The dev server must refuse the page with the plugin's message.
// The messages are matched without their quotes, because Vite's error page escapes quotes.
describe("generatedHtmlPlugin's checks on the pages", () => {
  const fixtures = new URL("./fixtures", import.meta.url).pathname;

  it.each([
    ["no-pages.ts", "prerenderPages() returned no pages."],
    ["not-html.ts", "must end in"],
    ["leading-slash.ts", "must be relative to the project root"],
    ["no-browser-entry.ts", "does not load"],
    ["other-browser-entry.ts", "does not load"],
  ])("rejects the pages of %s", async (prerenderEntry, message) => {
    const server = await createServer({
      configFile: false,
      root: fixtures,
      logLevel: "silent",
      server: TEST_SERVER,
      plugins: generatedHtmlPlugin({ prerenderEntry, browserEntry: "browser.ts" }),
    });
    try {
      await server.listen();
      const origin = server.resolvedUrls?.local[0]?.replace(/\/$/, "") ?? "";
      const response = await fetch(`${origin}/`);
      expect(response.status).toBe(500);
      expect(await response.text()).toContain(message);
    } finally {
      await server.close();
    }
  });
});

function isFullReload(payload: unknown): boolean {
  return (payload as { type?: string } | undefined)?.type === "full-reload";
}
