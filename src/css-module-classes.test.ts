import { describe, expect, it } from "vitest";

// A CSS Module gives back an object of class names, and a missing name is just `undefined`, so the element is unstyled
// and nothing fails. This test compares each module's classes with the `styles.x` uses in the files that import it.
// It checks every branch of the markup, rendered or not. It also finds dead CSS: a class or a local keyframe that
// nothing uses.

const cssModules = import.meta.glob("./**/*.module.css", { import: "default", eager: true }) as Record<
  string,
  Readonly<Record<string, string>>
>;
// Vite also exports each local @keyframes name, so the test needs the CSS text to tell keyframes from classes.
const cssModuleTexts = import.meta.glob("./**/*.module.css", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const sources = import.meta.glob(["./**/*.{ts,tsx}", "!./**/*.test.{ts,tsx}"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const MODULE_IMPORT_PATTERN = /import\s+(\w+)\s+from\s+["']([^"']+\.module\.css)["']/g;
// `(?<!:)` keeps the `//` in a URL such as "https://…".
const COMMENT_PATTERN = /\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm;

describe("CSS Modules", () => {
  const imports = Object.entries(sources).flatMap(([file, source]) => moduleImportsIn(file, source));
  const usedClasses = new Map<string, Set<string>>();
  for (const { cssModule, classes } of imports) {
    const used = usedClasses.get(cssModule) ?? new Set<string>();
    for (const name of classes) used.add(name);
    usedClasses.set(cssModule, used);
  }

  // Without this check, a glob that matches no files would let every other test pass.
  it("finds the CSS Modules and the files that import them", () => {
    expect(Object.keys(cssModules).length).toBeGreaterThan(0);
    expect(imports.length).toBeGreaterThan(0);
  });

  // Other forms, such as `styles["a-b"]`, `const { a } = styles` or `use(styles)`, hide a class from this test.
  it("are imported as `styles` by a relative path, and read only as `styles.name`", () => {
    const problems = imports.flatMap(({ file, cssModule, name, path, otherMentions }) => [
      ...(name === "styles" ? [] : [`${file} imports ${cssModule} as "${name}". Import it as "styles".`]),
      ...(path.startsWith(".") ? [] : [`${file} imports "${path}". Import a CSS Module by a relative path.`]),
      ...(otherMentions > 0
        ? [`${file} uses ${name} other than as ${name}.name. Read each class as ${name}.name, in camelCase.`]
        : []),
    ]);
    expect(problems).toEqual([]);
  });

  it("are used only for classes that they define", () => {
    const problems = imports.flatMap(({ file, cssModule, classes }) =>
      classes
        .filter((name) => !(cssModule in cssModules && Object.hasOwn(cssModules[cssModule] ?? {}, name)))
        .map((name) => `${file} uses styles.${name}, but ${cssModule} has no .${name} class`),
    );
    expect(problems).toEqual([]);
  });

  it("have no unused class or keyframe", () => {
    const problems = Object.entries(cssModules).flatMap(([cssModule, exportedNames]) => {
      const css = cssModuleTexts[cssModule] ?? "";
      const keyframes = keyframesIn(css);
      const animations = animationValuesIn(css);
      return Object.keys(exportedNames).flatMap((name) => {
        if (keyframes.has(name) && !isClassIn(css, name)) {
          return animations.some((value) => usesName(value, name))
            ? []
            : [`${cssModule} defines @keyframes ${name}, but no animation in it uses ${name}`];
        }
        return usedClasses.get(cssModule)?.has(name)
          ? []
          : [`${cssModule} defines .${name}, but no file that imports it uses styles.${name}`];
      });
    });
    expect(problems).toEqual([]);
  });
});

interface ModuleImport {
  file: string;
  path: string;
  cssModule: string;
  name: string;
  classes: string[];
  /** How often the file names the import other than in the import itself or as `name.class`. */
  otherMentions: number;
}

function moduleImportsIn(file: string, rawSource: string): ModuleImport[] {
  const source = rawSource.replace(COMMENT_PATTERN, "");
  return [...source.matchAll(MODULE_IMPORT_PATTERN)].map(([, name = "", path = ""]) => {
    const uses = [...source.matchAll(new RegExp(`\\b${name}\\.(\\w+)`, "g"))].map((match) => match[1] ?? "");
    const mentions = source.match(new RegExp(`\\b${name}\\b`, "g"))?.length ?? 0;
    return {
      file,
      path,
      cssModule: resolve(file, path),
      name,
      classes: [...new Set(uses)],
      otherMentions: mentions - 1 - uses.length,
    };
  });
}

function keyframesIn(css: string): Set<string> {
  return new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((match) => match[1] ?? ""));
}

function animationValuesIn(css: string): string[] {
  return [...css.matchAll(/animation(?:-name)?\s*:([^;}]*)/g)].map((match) => match[1] ?? "");
}

function isClassIn(css: string, name: string): boolean {
  return new RegExp(`\\.${name}(?![\\w-])`).test(css);
}

/** True when `value` names `name` on its own, not inside a longer name or inside `global(…)`. */
function usesName(value: string, name: string): boolean {
  return new RegExp(`(?<![\\w(-])${name}(?![\\w-])`).test(value);
}

/** Turns "./x.module.css" in "./pages/a/a.tsx" into "./pages/a/x.module.css", the key that `import.meta.glob` uses. */
function resolve(file: string, path: string): string {
  const parts = file.split("/").slice(0, -1);
  for (const part of path.split("/")) {
    if (part === "..") parts.pop();
    else if (part !== ".") parts.push(part);
  }
  return parts.join("/");
}
