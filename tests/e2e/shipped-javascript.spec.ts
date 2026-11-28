import { expect, test, type APIRequestContext } from "@playwright/test";

// Today's JavaScript is about 88 KB before compression. The limit leaves room to grow, but fails on a
// build-time tool, such as the highlighter, leaking into what visitors download.
const MAXIMUM_BYTES = 100_000;

// Names found only in build-time code: the highlighter (shiki and its tokenizer) and the prerenderer.
const BUILD_TIME_MARKERS = ["shiki", "tokenizeLine", "renderToString"];

test("the shipped JavaScript stays small and holds no build-time code", async ({ page, request }) => {
  await page.goto("/");
  const entryUrls = await page
    .locator('script[type="module"][src]')
    .evaluateAll((elements) => elements.map((element) => (element as HTMLScriptElement).src));
  expect(entryUrls.length).toBeGreaterThan(0);

  let totalBytes = 0;
  for (const [url, source] of await fetchWithImports(entryUrls, request)) {
    totalBytes += source.length;
    const leaked = BUILD_TIME_MARKERS.filter((marker) => source.includes(marker));
    expect(leaked, `build-time code in ${url}`).toEqual([]);
  }
  expect(totalBytes).toBeLessThan(MAXIMUM_BYTES);
});

// The build names each script that another one loads as "./name.js", or as "/assets/name.js" for a worker.
const SCRIPT_REFERENCE = /["'](\.?\/[^"'\s]+\.js)["']/g;

/** Fetches each script and every script that it loads, so a file that loads later is checked too. */
async function fetchWithImports(entryUrls: readonly string[], request: APIRequestContext) {
  const sources = new Map<string, string>();

  const fetchScript = async (url: string): Promise<void> => {
    if (sources.has(url)) return;
    // Claim the URL before the fetch, so a script that two others load is fetched once.
    sources.set(url, "");
    const response = await request.get(url);
    expect(response.ok(), `${url} loads`).toBe(true);
    const source = await response.text();
    sources.set(url, source);
    const loadedUrls = [...source.matchAll(SCRIPT_REFERENCE)].map(([, path = ""]) => new URL(path, url).href);
    await Promise.all(loadedUrls.map(fetchScript));
  };

  await Promise.all(entryUrls.map(fetchScript));
  return sources;
}
