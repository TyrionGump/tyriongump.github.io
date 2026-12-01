import { describe, expect, it } from "vitest";

import cascadeManifest from "./index.css?raw";

describe("the cascade manifest", () => {
  // `index.css` imports every stylesheet except the CSS Modules, which their components import.
  // A stylesheet missing from it ships unstyled with every other check green.
  const stylesheetsOnDisk = [
    ...Object.keys(import.meta.glob("./*.css")),
    ...Object.keys(import.meta.glob("../components/**/*.css")),
    ...Object.keys(import.meta.glob("../pages/**/*.css")),
  ].filter((path) => path !== "./index.css" && !path.endsWith(".module.css"));

  // Strip comments first: a commented-out `@import` is the orphan this test must catch.
  // The regex accepts `url(...)` and either quote, since the formatter picks the style.
  const active = cascadeManifest.replace(/\/\*[\s\S]*?\*\//g, "");
  const listedPaths = [...active.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g)].map((match) => match[1]);

  it("lists every stylesheet that exists", () => {
    expect(stylesheetsOnDisk.length).toBeGreaterThan(0);
    for (const path of stylesheetsOnDisk) expect(listedPaths).toContain(path);
  });

  // An @import inlines a CSS Module without hashing its classes, so the markup's hashed classes match nothing.
  it("imports no CSS Module", () => {
    expect(listedPaths.filter((path) => path?.endsWith(".module.css"))).toEqual([]);
  });

  it("lists nothing that does not exist", () => {
    for (const path of listedPaths) expect(stylesheetsOnDisk).toContain(path);
  });

  it("holds nothing but @import lines", () => {
    // An @import after any rule never loads, and the build only prints a warning.
    // `@` stops a match at the next @import, so a missing semicolon also fails.
    expect(active.replace(/@import\s[^;@]*;/g, "").trim()).toBe("");
  });
});
