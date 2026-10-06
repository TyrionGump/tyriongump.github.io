import { describe, expect, it } from "vitest";

import cascadeManifest from "./index.css?raw";

describe("the cascade manifest", () => {
  // `index.css` is the only file that imports CSS, so a stylesheet missing
  // from it ships unstyled with every other check green.
  const stylesheetsOnDisk = [
    ...Object.keys(import.meta.glob("./*.css")),
    ...Object.keys(import.meta.glob("../components/*/*.css")),
    ...Object.keys(import.meta.glob("../pages/*/*.css")),
  ].filter((path) => path !== "./index.css");

  // Strip comments first: a commented-out `@import` is the orphan this test must catch.
  // The regex accepts `url(...)` and either quote, since the formatter picks the style.
  const active = cascadeManifest.replace(/\/\*[\s\S]*?\*\//g, "");
  const listedPaths = [...active.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g)].map((match) => match[1]);

  it("lists every stylesheet that exists", () => {
    expect(stylesheetsOnDisk.length).toBeGreaterThan(0);
    for (const path of stylesheetsOnDisk) expect(listedPaths).toContain(path);
  });

  it("lists nothing that does not exist", () => {
    for (const path of listedPaths) expect(stylesheetsOnDisk).toContain(path);
  });
});
