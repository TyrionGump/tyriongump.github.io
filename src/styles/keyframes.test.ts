import { describe, expect, it } from "vitest";

import sharedKeyframes from "./keyframes.css?raw";

// A CSS Module renames every animation name in it, so a shared name such as `fade-in` would match no keyframes, and
// the element would not animate. Nothing else fails. Writing `global(fade-in)` keeps the shared name.
describe("the shared keyframes", () => {
  const names = [...new Set([...sharedKeyframes.matchAll(/@keyframes\s+([\w-]+)/g)].map((match) => match[1] ?? ""))];
  const cssModules = import.meta.glob("../**/*.module.css", {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>;

  it("and the CSS Modules are found", () => {
    expect(names.length).toBeGreaterThan(0);
    expect(Object.keys(cssModules).length).toBeGreaterThan(0);
  });

  it("are named with global() in every CSS Module", () => {
    const problems = Object.entries(cssModules).flatMap(([path, css]) =>
      [...css.matchAll(/animation(?:-name)?\s*:([^;}]*)/g)].flatMap(([, value = ""]) =>
        names
          .filter((name) => new RegExp(`(?<![\\w(-])${name}(?![\\w-])`).test(value))
          .map((name) => `${path} uses "${name}" without global(${name})`),
      ),
    );
    expect(problems).toEqual([]);
  });
});
